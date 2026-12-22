#!/usr/bin/env node

// Optional user-level Stop hook for Claude Code and Codex. Run the delivery gates
// in docs/tools/run-agent-gates.mjs, only for repositories named with --repo.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

// Stay below the 180 seconds that the runtimes allow this hook.
const DEFAULT_TIMEOUT_MS = 170_000;
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;

function readInput() {
  const raw = fs.readFileSync(0, "utf8").trim();
  if (!raw) return { raw: "", value: {} };
  try {
    return { raw, value: JSON.parse(raw) };
  } catch {
    return { raw, value: {} };
  }
}

// Claude Code sets stop_hook_active on a Stop that follows a block and stops
// the session through continue:false; Codex reads decision:"block".
function blockingPayload(input, reason) {
  return input.stop_hook_active
    ? { continue: false, stopReason: reason }
    : { decision: "block", reason };
}

// A git that cannot start is a failed check, not a directory outside any repository.
// The native realpath also expands Windows short names, which Git reports in full.
function gitPath(cwd, flag) {
  const result = spawnSync("git", ["rev-parse", flag], { cwd, encoding: "utf8", windowsHide: true });
  if (result.error) throw new Error("git could not start: " + result.error.message);
  return result.status === 0 ? fs.realpathSync.native(path.resolve(cwd, result.stdout.trim())) : null;
}

// Linked worktrees share the common directory of the repository the user named.
function isTrusted(cwd, repos) {
  const current = gitPath(cwd, "--git-common-dir");
  return current !== null && repos.some((repo) => fs.existsSync(repo) && gitPath(repo, "--git-common-dir") === current);
}

function parseStructuredOutput(output) {
  const text = String(output || "").trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {}
  for (const line of text.split(/\r?\n/).reverse()) {
    try {
      return JSON.parse(line);
    } catch {}
  }
  return null;
}

function oneLine(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function summarizeDispatcherFailure(output) {
  const label = "Repository delivery gates failed";
  const structured = parseStructuredOutput(output);
  if (structured && Array.isArray(structured.failures)) {
    const failures = structured.failures;
    const lines = failures.slice(0, 8).map((failure) => {
      const id = oneLine(failure.id) || "unknown";
      const title = oneLine(failure.title);
      const detail = oneLine(failure.detail);
      return "- " + id + (title ? " " + title : "") + (detail ? ": " + detail : "");
    });
    if (failures.length > lines.length) lines.push("- ... " + (failures.length - lines.length) + " more failure(s)");
    return label + ": " + failures.length + " failure(s)" + (lines.length > 0 ? "\n" + lines.join("\n") : ".");
  }
  const text = oneLine(output);
  return label + (text ? ": " + text.slice(-1600) : ": checker exited without structured failure details.");
}

function runRepositoryDispatcher(repoRoot, dispatcher, rawInput, timeout) {
  const result = spawnSync(process.execPath, [dispatcher], {
    cwd: repoRoot,
    encoding: "utf8",
    windowsHide: true,
    input: rawInput,
    timeout,
    killSignal: "SIGKILL",
    maxBuffer: MAX_OUTPUT_BYTES,
    // Repository dispatchers read this to call the shared user-level formatter.
    env: { ...process.env, ASDF_SHARED_JAVA_FORMATTER: "1" },
  });
  if (result.error?.code === "ETIMEDOUT") {
    throw new Error("Repository delivery gates did not finish within " + timeout / 1000 + " seconds.");
  }
  if (result.status !== 0) {
    const output = [result.error && result.error.message, result.stdout, result.stderr]
      .filter(Boolean).join("\n").trim();
    throw new Error(summarizeDispatcherFailure(output));
  }
  const output = String(result.stdout || "").trim();
  if (!output || output === "{}") return null;
  try {
    return JSON.parse(output);
  } catch {
    throw new Error("Repository delivery gates returned invalid hook JSON:\n" + output.slice(-4000));
  }
}

function main() {
  const input = readInput();
  try {
    const { values } = parseArgs({ options: { repo: { type: "string", multiple: true }, "timeout-ms": { type: "string" } } });
    const cwd = process.cwd();
    if (!values.repo?.length) throw new Error("name at least one trusted repository with --repo");
    if (!isTrusted(cwd, values.repo)) {
      process.stdout.write("{}\n");
      return;
    }
    const repoRoot = gitPath(cwd, "--show-toplevel");
    const dispatcher = path.join(repoRoot, "docs", "tools", "run-agent-gates.mjs");
    const result = fs.existsSync(dispatcher)
      ? runRepositoryDispatcher(repoRoot, dispatcher, input.raw, Number(values["timeout-ms"] || DEFAULT_TIMEOUT_MS))
      : null;
    process.stdout.write(JSON.stringify(result || {}) + "\n");
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const reason = "Repository gates hook failed.\n\n" + detail.slice(-6000);
    process.stdout.write(JSON.stringify(blockingPayload(input.value, reason)) + "\n");
  }
}

main();
