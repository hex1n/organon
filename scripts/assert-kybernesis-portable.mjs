#!/usr/bin/env node

// Run kybernesis's session scripts end to end on every platform the gate runs on.
//
// The skill's own tests use records copied from real sessions and stay local.
// This gate uses synthetic records with the same shapes (Claude Code project
// JSONL, Codex rollout JSONL) and no personal content, so CI can show the
// collector and the window reader run on Linux, macOS and Windows: homes come
// from CLAUDE_CONFIG_DIR and CODEX_HOME, headless sessions are excluded, and
// pointers resolve back to the right line.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPTS = path.join(ROOT, "plugins", "organon", "skills", "kybernesis", "scripts");
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kybernesis-gate-"));
const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60e3).toISOString();
const writeJsonl = (file, records) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, records.map((r) => JSON.stringify(r)).join("\n") + "\n");
};

try {
  const claudeHome = path.join(tmp, "claude");
  const codexHome = path.join(tmp, "codex");
  const cl = (type, minutesAgo, message, extra = {}) => ({ type, timestamp: at(minutesAgo), cwd: "/work/app", entrypoint: "cli", message, ...extra });
  const edit = (m) => cl("assistant", m, { role: "assistant", content: [{ type: "tool_use", id: `e${m}`, name: "Edit", input: { file_path: "/work/app/src/a.js" } }] });
  writeJsonl(path.join(claudeHome, "projects", "-work-app", "interactive.jsonl"), [
    cl("assistant", 60, { role: "assistant", content: [{ type: "tool_use", id: "s1", name: "Skill", input: { skill: "organon:tekton" } }] }),
    cl("user", 59, { role: "user", content: [{ type: "text", text: "[Request interrupted by user]" }] }),
    cl("user", 58, { role: "user", content: "不要改人家的" }),
    edit(57), edit(56), edit(55), edit(54),
    cl("user", 53, { role: "user", content: [{ type: "tool_result", tool_use_id: "e54", is_error: true, content: "Exit code 1" }] }),
  ]);
  // A task split across runtimes: Claude researches and designs, Codex implements; both write one task folder.
  const skill = (m, name) => cl("assistant", m, { role: "assistant", content: [{ type: "tool_use", id: `k${m}`, name: "Skill", input: { skill: name } }] });
  writeJsonl(path.join(claudeHome, "projects", "-work-app", "loop.jsonl"), [
    cl("user", 50, { role: "user", content: "research it" }),
    skill(49, "research-skill"), skill(48, "support-skill"),
    cl("assistant", 47, { role: "assistant", content: [{ type: "tool_use", id: "w1", name: "Write", input: { file_path: "/work/app/.scratch/20260101-demo/notes.md" } }] }),
    cl("user", 46, { role: "user", content: "design it" }),
    skill(45, "design-skill"),
    cl("user", 44.8, { role: "user", content: "refine the design" }),
    skill(44.6, "design-skill"),
    // Typed after the Codex session implemented, so the task's turns interleave the two sessions.
    cl("user", 42.5, { role: "user", content: "verify it" }),
    cl("assistant", 42.4, { role: "assistant", content: [{ type: "tool_use", id: "b1", name: "Bash", input: { command: "node --test tests/" } }] }),
  ]);
  writeJsonl(path.join(claudeHome, "projects", "-work-app", "headless.jsonl"), [
    { type: "user", timestamp: at(30), cwd: "/work/app", entrypoint: "sdk-cli", message: { role: "user", content: "review sessions" } },
  ]);
  const userMsg = (id, minutesAgo, text) => ({ timestamp: at(minutesAgo), type: "response_item", payload: { type: "message", id, role: "user", content: [{ type: "input_text", text }], internal_chat_message_metadata_passthrough: { content_item_metadata: [{ provenance: { type: "user" } }] } } });
  const day = new Date().toISOString().slice(0, 10);
  const codexDir = path.join(codexHome, "sessions", ...day.split("-"));
  writeJsonl(path.join(codexDir, `rollout-${day}T00-00-00-tui.jsonl`), [
    { timestamp: at(40), type: "session_meta", payload: { cwd: "/work/app", originator: "codex-tui", thread_source: "user" } },
    userMsg("m1", 39, "add the export"),
    { timestamp: at(38), type: "event_msg", payload: { type: "turn_aborted", reason: "interrupted" } },
    userMsg("m2", 37, "revert that"),
    userMsg("m2", 37, "revert that"),
  ]);
  writeJsonl(path.join(codexDir, `rollout-${day}T00-00-02-loop.jsonl`), [
    { timestamp: at(44), type: "session_meta", payload: { cwd: "/work/app", originator: "codex-tui", thread_source: "user" } },
    userMsg("m4", 43, "implement it"),
    { timestamp: at(42), type: "response_item", payload: { type: "custom_tool_call", name: "exec", input: "read /home/u/.codex/plugins/cache/x/skills/impl-skill/SKILL.md" } },
    { timestamp: at(41), type: "response_item", payload: { type: "custom_tool_call", name: "exec", input: "apply_patch(\"*** Add File: /work/app/.scratch/20260101-demo/plan.md\nok\")" } },
  ]);
  writeJsonl(path.join(codexDir, `rollout-${day}T00-00-01-exec.jsonl`), [
    { timestamp: at(20), type: "session_meta", payload: { cwd: "/work/app", originator: "codex_exec", thread_source: "user" } },
    userMsg("m3", 19, "review sessions"),
  ]);

  const out = path.join(tmp, "out");
  const env = { ...process.env, CLAUDE_CONFIG_DIR: claudeHome, CODEX_HOME: codexHome };
  const run = spawnSync(process.execPath, [path.join(SCRIPTS, "collect.cjs"), "--out", out, "--days", "1"], { encoding: "utf8", env });
  check(run.status === 0, `collect.cjs exited ${run.status}: ${run.stderr.trim()}`);
  if (run.status === 0) {
    const data = JSON.parse(fs.readFileSync(path.join(out, "sessions.json"), "utf8"));
    const named = (n) => data.sessions.find((s) => path.basename(s.file).includes(n));
    const claude = named("interactive");
    const codex = named("tui");
    check(data.sessions.length === 4, `expected 4 interactive sessions, got ${data.sessions.length}`);
    const loop = data.tasks.find((t) => t.folders.includes("20260101-demo"));
    check(loop && loop.sessions.length === 2 && loop.runtimes.join("+") === "claude+codex", `sessions sharing a task folder not joined across runtimes: ${JSON.stringify(loop && loop.sessions)}`);
    check(loop && JSON.stringify(loop.seq) === JSON.stringify(["research-skill", "design-skill", "impl-skill"]), `stage sequence wrong (support skills must not open a stage): ${JSON.stringify(loop && loop.seq)}`);
    const turnShape = loop && loop.turns.map((t) => [t.text, t.skills, t.docs, t.code, t.cmds]);
    check(JSON.stringify(turnShape) === JSON.stringify([
      ["research it", ["research-skill", "support-skill"], ["20260101-demo/notes.md"], 0, []],
      ["design it", ["design-skill"], [], 0, []],
      ["refine the design", ["design-skill"], [], 0, []],
      ["implement it", ["impl-skill"], ["20260101-demo/plan.md"], 0, []],
      ["verify it", [], [], 0, ["test"]],
    ]), `task turns wrong: ${JSON.stringify(turnShape)}`);
    check(JSON.stringify(data.excluded) === JSON.stringify({ subagent: 0, headless: 2 }), `expected 2 headless exclusions, got ${JSON.stringify(data.excluded)}`);
    check(claude && JSON.stringify(claude.typed.map((t) => [t.line, t.hints])) === JSON.stringify([[3, ["scope", "after-interrupt"]]]), "claude correction after interruption not hinted at line 3");
    check(claude && claude.m.churn.length === 1 && claude.m.churn[0].edits === 4, "claude repeated edits not counted as churn");
    check(claude && claude.toolErrors.length === 1 && claude.toolErrors[0].line === 8, "claude tool error not recorded at line 8");
    check(codex && JSON.stringify(codex.typed.map((t) => [t.text, t.hints])) === JSON.stringify([["add the export", []], ["revert that", ["revert", "after-interrupt"]]]), "codex messages not deduplicated or not hinted after turn_aborted");
    const show = spawnSync(process.execPath, [path.join(SCRIPTS, "show.cjs"), `${claude ? claude.file : ""}:3`, "--before", "1", "--after", "0"], { encoding: "utf8" });
    const rows = show.stdout.trimEnd().split("\n").map((l) => l.replace(/^([> ]\d+) \S+ /u, "$1 "));
    check(show.status === 0 && JSON.stringify(rows) === JSON.stringify([" 2 user: [Request interrupted by user]", ">3 user: 不要改人家的"]), `show.cjs window wrong: ${JSON.stringify(rows)} ${show.stderr.trim()}`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

for (const message of failures) process.stdout.write(`FAIL: kybernesis portable run: ${message}\n`);
if (failures.length > 0) process.exitCode = 1;
else process.stdout.write(`PASS: kybernesis collector and window reader on ${process.platform} with CLAUDE_CONFIG_DIR/CODEX_HOME homes\n`);
