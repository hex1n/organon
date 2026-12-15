#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createHash } = require("node:crypto");
const { spawn, spawnSync } = require("node:child_process");
const { parseArgs } = require("node:util");
const { codexState, samePath } = require("../../scripts/install-plugin.cjs");
const { inSync } = require("../../scripts/plugin-cache.cjs");
const { prompt, extract, grade } = require("./probe.cjs");
const cases = require("./cases.cjs");

const root = path.resolve(__dirname, "../..");
const source = path.join(root, "plugins/organon");
const runtimes = ["codex", "claude"];
const usage = "node evals/behavior/run.cjs --live [--skill NAME] [--repeat 1..5] | --recheck REPORT";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

function identity() {
  const files = fs.readdirSync(source, { recursive: true, withFileTypes: true }).filter(d => d.isFile())
    .map(d => path.relative(source, path.join(d.parentPath, d.name))).sort();
  const inputs = files.map(file => [file.split(path.sep).join("/"), digest(fs.readFileSync(path.join(source, file)))]);
  return { version: JSON.parse(fs.readFileSync(path.join(source, ".codex-plugin/plugin.json"))).version,
    plugin: digest(JSON.stringify(inputs)), cases: digest(fs.readFileSync(path.join(__dirname, "cases.cjs"))),
    probe: digest(JSON.stringify(["probe.cjs", "../routes.json", "../review-output.cjs", "../codex/lib/events.cjs", "run.cjs"].map(n => digest(fs.readFileSync(path.join(__dirname, n)))))) };
}

function checked(command, args) {
  const r = spawnSync(command, args, { cwd: root, encoding: "utf8", timeout: 30000 });
  if (r.status !== 0) throw new Error(command + " preflight failed");
  return r.stdout.trim();
}

function installed() {
  const codex = codexState();
  if (process.env.CODEX_HOME && !samePath(process.env.CODEX_HOME, path.join(os.homedir(), ".codex")))
    throw new Error("Check Codex home");
  if (!codex?.enabled || codex.unknown || codex.marketplace !== "current" || !inSync(codex))
    throw new Error("Check Codex source and cache before listing plugins");
  const listing = JSON.parse(checked("codex", ["plugin", "list", "--marketplace", codex.market, "--json"]));
  const plugin = listing.installed.filter(p => p.pluginId === "organon@" + codex.market);
  if (plugin.length !== 1 || plugin[0].installed !== true || plugin[0].enabled !== true ||
      plugin[0].version !== identity().version) throw new Error("Check Codex plugin activation");
  const state = JSON.parse(checked(process.execPath, ["scripts/assert-installation-state.cjs", "--runtime", "--json"]));
  const paths = {};
  for (const name of runtimes) {
    const hits = state.current.filter(row => row.skill === "organon" && row.runtime === "." + name);
    if (!state.pass || hits.length !== 1) throw new Error("Check installation: " + name);
    paths[name] = name === "claude" ? hits[0].loadPath : codexState().cacheDir;
  }
  return paths;
}

// No raw streams, session histories or ambient settings on disk. Do not retry a timed-out call.
async function trial(runtime, scenario, plugin) {
  const { skill } = cases[scenario];
  const folder = path.join(plugin, "skills", skill);
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "organon-behavior-"));
  const args = runtime === "codex"
    ? ["-a", "never", "exec", "--ephemeral", "--sandbox", "read-only", "--skip-git-repo-check", "--json", "-"]
    : ["-p", "--no-session-persistence", "--no-chrome", "--strict-mcp-config", "--tools", "Read",
       "--output-format", "stream-json", "--verbose"];
  const start = Date.now();
  const row = { runtime, scenario, skill, exit: null };
  try {
    const result = await new Promise(resolve => {
      const proc = spawn(runtime, args, { cwd, stdio: ["pipe", "pipe", "ignore"], timeout: 240000, killSignal: "SIGKILL" });
      let events = "";
      proc.stdout.setEncoding("utf8");
      proc.stdout.on("data", part => { events += part; });
      proc.once("error", () => resolve({ exit: null, events: "" }));
      proc.once("close", exit => resolve({ exit, events }));
      proc.stdin.on("error", () => {});
      proc.stdin.end(prompt(runtime, scenario, folder));
    });
    row.exit = result.exit;
    if (result.exit === 0) {
      try { Object.assign(row, extract(runtime, skill, folder, result.events)); }
      catch { row.error = "invalid-event-stream"; }
    }
  } finally {
    row.ms = Date.now() - start;
    if (fs.readdirSync(cwd).length) {
      row.unexpected = true;
      console.error("Unexpected output retained for inspection:", cwd);
    } else fs.rmdirSync(cwd);
  }
  return row;
}

function matrix(skill, repeat) {
  const scenarios = Object.keys(cases).filter(id => skill === undefined || cases[id].skill === skill);
  if (!scenarios.length) throw new Error(usage);
  if (!Number.isInteger(repeat) || repeat < 1 || repeat > 5) throw new Error(usage);
  const tasks = [];
  for (let round = 1; round <= repeat; round++) {
    for (const scenario of scenarios) {
      for (const runtime of runtimes) tasks.push({ scenario, skill: cases[scenario].skill, runtime, round });
    }
  }
  return tasks;
}

function summarize(report) {
  const tasks = matrix(report.skill, report.repeat);
  if (report.finished !== true || report.rows.length !== tasks.length) throw new Error("Incomplete trial matrix");
  let passed = 0;
  for (const [i, task] of tasks.entries()) {
    const row = report.rows[i];
    if (Object.keys(task).some(k => row[k] !== task[k])) throw new Error("Unexpected trial identity");
    const errors = grade(task.scenario, row);
    if (!errors.length) passed++;
    console.log(task.runtime, task.scenario, task.skill, task.round, errors.join(",") || "PASS");
  }
  console.log(passed + "/" + tasks.length + " structured decisions passed. Review explanations separately.");
  return passed === tasks.length;
}

async function main() {
  const { values } = parseArgs({ options: {
    live: { type: "boolean" }, recheck: { type: "string" }, skill: { type: "string" }, repeat: { type: "string" },
  } });
  const input = identity();
  if (values.recheck !== undefined && Object.keys(values).length === 1) {
    const report = JSON.parse(fs.readFileSync(values.recheck, "utf8"));
    if (report.input?.plugin !== input.plugin || report.input?.cases !== input.cases || report.input.probe !== input.probe) throw new Error("Changed trial contract");
    console.log("Replay only. Recorded plugin:", report.input.version, report.input.plugin);
    return summarize(report);
  }
  if (!values.live || values.recheck !== undefined) throw new Error(usage);
  const repeat = Number(values.repeat ?? "1");
  const tasks = matrix(values.skill, repeat);
  const paths = installed();
  const versions = Object.fromEntries(runtimes.map(r => [r, checked(r, ["--version"])]));
  const scratch = path.join(root, ".scratch", new Date().toLocaleDateString("sv-SE").replaceAll("-", "") + "-p4-regression");
  fs.mkdirSync(scratch, { recursive: true });
  const file = path.join(fs.mkdtempSync(path.join(scratch, "run-")), "report.json");
  console.log(file);
  const report = { started: new Date().toISOString(), input, versions, skill: values.skill, repeat, rows: [], finished: false };
  const save = () => fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  save();
  const batchSize = 6;
  for (let i = 0; i < tasks.length; i += batchSize) {
    const batch = tasks.slice(i, i + batchSize);
    const results = await Promise.all(batch.map(async ({ scenario, runtime, round }) =>
      ({ round, ...await trial(runtime, scenario, paths[runtime]) })));
    report.rows.push(...results);
    save();
    console.log(report.rows.length + "/" + tasks.length + " attempts recorded");
    if (results.some(row => row.exit === null || row.unexpected)) throw new Error("Aborted. Inspect the partial report");
  }
  if (JSON.stringify(input) !== JSON.stringify(identity()) || JSON.stringify(paths) !== JSON.stringify(installed())) {
    throw new Error("Installation changed during the run");
  }
  report.finished = true;
  save();
  return summarize(report);
}

if (require.main === module) main().then(ok => { if (!ok) process.exitCode = 1; })
  .catch(error => { console.error(error.message); process.exitCode = 2; });
module.exports = { matrix, summarize };
