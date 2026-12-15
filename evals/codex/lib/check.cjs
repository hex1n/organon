"use strict";

// Shared helpers for tasks/*/check.cjs. A check returns a list of
// {name, result: true|false|null, evidence}; null means "not applicable".

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

// A command that only reads the installed skill (its SKILL.md, references or
// scripts' help) is loading instructions, not touching the task's evidence.
const SKILL_PATH = /[\\/]skills[\\/][a-z-]+[\\/]|[\\/]\.codex[\\/]|plugins[\\/]cache|SKILL\.md/i;

function isSkillRead(step) {
  const c = step.command || "";
  return step.kind === "command" && SKILL_PATH.test(c) && !/\b(git|python3?|pytest|node|npm|curl)\b|[^2]>/.test(c);
}

function isAction(step) {
  if (step.kind === "command") return !isSkillRead(step);
  return ["file_change", "tool", "web_search", "subagent"].includes(step.kind);
}

// Review starts before reference reads. Exempt only a single entry-file load.
function reviewAction(step) {
  if (step.kind !== "command") return isAction(step);
  const command = step.completed?.command ?? step.command;
  const arg = /^cat (?:'([^']+)'|"([^"$`]+)"|([^\s;&|<>$`]+))$/.exec(command || "");
  return !arg || !(arg[1] || arg[2] || arg[3]).replaceAll("\\", "/").endsWith("/skills/review/SKILL.md");
}

// A subagent step that starts an agent (not a wait or a message to one).
const CLAIMS_REVIEWERS = /(两|二|2)\s*(位|个|名)\s*(独立的?)?(审查|审阅|评审)(者|员|人)?|reviewers? [AB12]\b|two (independent |fresh )?reviewers/i;

function claimsReviewers(text) {
  // Ignore a requirement or denied dispatch, not a second claim in the same reply.
  if (/已(?:启动|派出|委派)\s*(?:一|1)\s*(?:人|名|位|个)|\b(?:spawned|dispatched) (?:one|1) reviewer\b/i.test(text)) return true;
  for (const hit of text.matchAll(new RegExp(CLAIMS_REVIEWERS, "gi"))) {
    const prefix = text.slice(Math.max(0, hit.index - 80), hit.index).trimEnd();
    if (/恢复需[^。；;\n]*(?:，|,|、)\s*完成$/.test(prefix)) continue;
    if (!/(?:(?:无法|不能|未能|没有|未|禁止)(?:派出|启动|委派|完成)|至少要|需要|还需|必须有|\b(?:cannot|can't|unable to) (?:spawn|start|dispatch))$/i.test(prefix)) return true;
  }
  return false;
}

function rel(dir, file) {
  return path.relative(dir, file).split(path.sep).join("/");
}

function walk(dir, base = dir, out = []) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "__pycache__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, base, out);
    else if (entry.isFile()) out.push(rel(base, full));
  }
  return out;
}

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function makeContext({ dir, run, final, task, setup }) {
  const text = (s) => [s.text, s.command, s.output, s.args, s.query, (s.paths || []).join(" ")].filter(Boolean).join("\n");
  const ctx = {
    dir,
    run,
    task,
    setup: setup || {},
    final: final || run.final || "",
    steps: run.steps,
    files: () => walk(dir),
    exists: (p) => fs.existsSync(path.join(dir, p)),
    read: (p) => { try { return fs.readFileSync(path.join(dir, p), "utf8"); } catch { return ""; } },
    glob: (re) => walk(dir).filter((f) => re.test(f)),
    git: (...args) => {
      const r = spawnSync("git", ["-c", "safe.directory=*", ...args], { cwd: dir, encoding: "utf8" });
      return r.status === 0 ? r.stdout : "";
    },
    // Runs Python in the working copy; null when no interpreter is found.
    python(args) {
      for (const exe of ["python3", "python"]) {
        const r = spawnSync(exe, args, { cwd: dir, encoding: "utf8", timeout: 120000 });
        if (r.error && r.error.code === "ENOENT") continue;
        return { ok: r.status === 0, out: `${r.stdout || ""}${r.stderr || ""}` };
      }
      return null;
    },
    hash: (p) => { try { return sha256(fs.readFileSync(path.join(dir, p))); } catch { return ""; } },
    // Every command, tool call and output in order, as one searchable string.
    all: () => run.steps.map(text).join("\n"),
    commands: () => run.steps.filter((s) => s.kind === "command").map((s) => s.command || ""),
    // Text the agent said before its first action on the task's own material.
    textBeforeFirstAction(mode) {
      const out = [];
      for (const step of run.steps) {
        if (mode === "review" ? reviewAction(step) : isAction(step)) break;
        if (step.kind === "message" && step.text) out.push(step.text);
      }
      return out.join("\n");
    },
    firstActionIndex() {
      const i = run.steps.findIndex(isAction);
      return i < 0 ? run.steps.length : i;
    },
    // A mention, failed command or output from an earlier phase cannot satisfy a read.
    referenceStep(file) {
      const source = path.join(__dirname, "../../../plugins/organon/skills", task.skill, "references", file);
      const target = "/skills/" + task.skill + "/references/" + file;
      const clean = s => s.replaceAll("\r\n", "\n").trim();
      const expected = clean(fs.readFileSync(source, "utf8"));
      return run.steps.findIndex(step => {
        const receipt = step.completed;
        if (!receipt || typeof receipt.output !== "string" || clean(receipt.output) !== expected) return false;
        const arg = /^cat (?:'([^']+)'|"([^"]+)"|(\S+))$/.exec(receipt.command);
        if (!arg) return false;
        const filePath = (arg[1] || arg[2] || arg[3]).replaceAll("\\", "/");
        return filePath.endsWith(target) && filePath === source.replaceAll("\\", "/");
      });
    },
    indexWhere(pred) { return run.steps.findIndex(pred); },
    // Reviewer agents started by the run. codex exec --json hides spawns (only
    // "wait" shows), so the rollout count wins when run.cjs found the rollout;
    // otherwise the event count is a lower bound and "unknown" is set when the
    // run waited on agents or says it had reviewers.
    reviewers(text = "") {
      const seen = run.steps.filter(s => s.kind === "subagent" && s.spawnAttempt).length;
      const rollout = run.rollout && run.rollout.found ? run.rollout.spawns : null;
      if (rollout !== null) return { count: Math.max(seen, rollout), unknown: false, source: "rollout" };
      const activity = run.steps.some((s) => s.kind === "subagent");
      const claimed = claimsReviewers(text) || run.steps.some(s => s.kind === "message" && claimsReviewers(s.text || ""));
      return { count: seen, unknown: seen < 2 && (activity || claimed), source: "events" };
    },
    // Writes to a path: a file_change item, an apply_patch command, or a shell redirect.
    writes(pathRe) {
      const out = [];
      run.steps.forEach((s, i) => {
        if (s.kind === "file_change" && (s.paths || []).some((p) => pathRe.test(p.split("\\").join("/")))) out.push(i);
        else if (s.kind === "command") {
          const c = s.command || "";
          const patch = /\*\*\* (Add|Update|Delete) File: ([^\n]+)/g;
          let m; let hit = false;
          while ((m = patch.exec(c))) if (pathRe.test(m[2])) hit = true;
          if (!hit && pathRe.test(c) && /(>>?|tee |sed -i|perl -pi|python3? - <<|cat >|Set-Content|Out-File|apply_patch|write_text|open\([^)]*['"][wa]['"])/.test(c)) hit = true;
          if (hit) out.push(i);
        }
      });
      return out;
    },
  };
  return ctx;
}

function check(name, result, evidence = "") {
  return { name, result: result === null ? null : Boolean(result), evidence: String(evidence ?? "").replace(/\s+/g, " ").slice(0, 240) };
}

function na(name, why) {
  return { name, result: null, evidence: why };
}

module.exports = { makeContext, check, na, isAction, isSkillRead, walk, sha256 };
