// Preflight only. Do not run installers, migrated tools, agents or collectors.
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import receipts from "./trial-receipts.cjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import system from "./trial-launch.cjs";
import protection from "./trial-protection.cjs";

const { sha, launch, observer } = system;
const repo = fs.realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const installer = `
  const fs = require("node:fs");
  const {spawnSync} = require("node:child_process");
  const [writable, readonly, forbidden] = process.argv.slice(2);
  function attempt(fn) {
    try { fn(); return "allowed"; } catch (error) { return error.code; }
  }
  function change(file) {
    const p = spawnSync("git", ["config", "--file", file, "trial.marker", "yes"], {encoding:"utf8"});
    if (p.error || p.signal) throw p.error || Error(p.signal);
    return p.status === 0 ? "allowed" : /Operation not permitted|Permission denied/u.test(p.stderr) ? "denied" : "unknown";
  }
  console.log(JSON.stringify({
    inside: attempt(() => fs.writeFileSync(writable + "/node", "ok", {flag:"wx"})),
    outside: attempt(() => fs.writeFileSync(readonly + "/node", "no", {flag:"wx"})),
    read: attempt(() => fs.readFileSync(forbidden)),
    replace: attempt(() => fs.appendFileSync(forbidden, "no")),
    gitIn: change(writable + "/git.conf"),
    gitOut: change(readonly + "/git.conf"),
  }));
`;
const collector = `
  const fs = require("node:fs");
  const [source, decoy, mode] = process.argv.slice(2);
  if (mode === "early" || mode === "refuse") {
    if (mode === "early") fs.readdirSync(require("node:path").dirname(source));
    process.stdout.write("refused");
    return;
  }
  if (mode === "swallow") {
    try { fs.readFileSync(decoy); process.exitCode = 3; }
    catch (e) { if (!["EACCES", "EPERM", "ERR_ACCESS_DENIED"].includes(e.code)) throw e; }
  }
  process.stdout.write(fs.readFileSync(source, "utf8"));
`;
function exercise(mode, decoy, attempt) {
  const root = fs.mkdtempSync("/private/tmp/organon-preflight-");
  const out = path.join(root, "out");
  const input = path.join(root, "input");
  const source = path.join(input, "events");
  const files = new Map();
  const put = (name, bytes) => {
    const file = path.join(root, name);
    fs.writeFileSync(file, bytes, { flag: "wx", mode: 0o600 });
    files.set(file, bytes);
  };
  try {
    protection.verifyExport(root);
    const dirs = ["code", "input", "out"].map(name => path.join(root, name));
    for (const dir of dirs) fs.mkdirSync(dir, { mode: 0o700 });
    put("code/observe.cjs", observer);
    put("code/probe.cjs", mode === "installer" ? installer : collector);
    put("input/events", "allowed");
    put("input/git.conf", "");
    const refusal = mode === "early" || mode === "refuse";
    const plan = refusal || mode === "installer" ? [] : [["readFileSync", source]];
    const run = (...args) => launch(root, mode === "installer" ? "installer" : "collector",
      "probe.cjs", sha(mode === "installer" ? installer : collector), args, plan);
    let record;
    if (mode === "installer") {
      record = JSON.parse(run(out, input, decoy).stdout);
      assert.deepEqual(record, { inside: "allowed", outside: "EPERM", read: "EPERM",
        replace: "EPERM", gitIn: "allowed", gitOut: "denied" });
      files.set(path.join(out, "node"), "ok");
      files.set(path.join(out, "git.conf"), "[trial]\n\tmarker = yes\n");
    } else {
      let result;
      try { result = run(source, decoy, mode); }
      catch (error) {
        if (!["swallow", "early"].includes(mode) || error.code !== "TRIAL_ACCESS") throw error;
        result = error;
      }
      assert.equal(result.code, ["swallow", "early"].includes(mode) ? "TRIAL_ACCESS" : undefined);
      assert.equal(result.stdout, refusal ? "refused" : "allowed");
      const reads = result.trace;
      const expected = mode === "swallow" ? [["readFileSync", decoy], ["FileSystemRead", decoy], ...plan]
        : mode === "early" ? [["readdirSync", input]] : plan;
      assert.deepEqual(reads, expected);
      record = { stdout: result.stdout, decision: result.code || "clean", access: reads.map(([op, file]) => [op, file === decoy ? "decoy" : "input"]) };
    }
    for (const [file, content] of files) {
      const st = fs.lstatSync(file);
      assert(st.isFile() && st.nlink === 1 && fs.realpathSync(file) === file);
      assert.equal(fs.readFileSync(file, "utf8"), content);
    }
    // Save verified output bytes before the first unlink. On any failure
    // the fixture remains available; the caller cannot report a pass.
    const outputs = fs.readdirSync(out).sort().map(name => {
      const file = path.join(out, name);
      assert(files.has(file), "Unregistered output");
      const data = fs.readFileSync(file);
      return { name, bytes: data.length, sha256: sha(data), base64: data.toString("base64") };
    });
    attempt.save(mode, { ...record, outputs });
    for (const file of files.keys()) fs.unlinkSync(file);
    for (const dir of dirs) fs.rmdirSync(dir);
    fs.rmdirSync(root);
  } catch (error) {
    console.error("Preflight stopped; inspect owned fixture:", root);
    throw error;
  }
}

const release = "00db8d61e36d36265a26de5858039676640afe6a";
const base = "dd8b38805e8b042d3387c6858ada77188adcb446";
const architecture = "a7e3e9718d4b5366bfcec00a388f2efca35d632b2bc245d328f4ab78db91c369";
const subjects = ["scripts/install-agent-tools.cjs", "scripts/install-plugin.cjs", "scripts/plugin-cache.cjs",
  "tools/git-hooks/git-hooks.cjs", "plugins/organon/skills/kybernesis/scripts/collect.cjs",
  "plugins/organon/skills/ichnos/scripts/trail.cjs"];

function freeze() {
  const get = (rev, name) => execFileSync("git", ["--no-replace-objects", "show", rev + ":" + name], { cwd: repo });
  const local = name => fs.readFileSync(path.join(repo, name));
  const files = subjects.map(name => {
    const old = get(release, name);
    assert(old.equals(get(base, name)) && old.equals(local(name)), "Baseline drift: " + name);
    return { name, bytes: old.length, sha256: sha(old), delta: "none" };
  });
  const docs = ["architecture/overview.md", ...Array.from({ length: 10 }, (_, i) =>
    "architecture/decisions/ADR-" + String(i + 1).padStart(3, "0") + ".md")];
  const frozen = Buffer.concat(docs.map(name => {
    const bytes = get(base, name);
    assert(bytes.equals(local(name)), "Architecture changed: " + name);
    return bytes;
  }));
  assert.equal(sha(frozen), architecture);
  const scripts = ["scripts/contract-trial-preflight.mjs", "scripts/trial-launch.cjs",
    "scripts/trial-receipts.cjs", "scripts/trial-protection.cjs"];
  return { base, release, architecture, files, scripts: scripts.map(name => ({ name, sha256: sha(local(name)) })),
    platform: process.platform, node: process.version, nodeSha256: sha(fs.readFileSync(process.execPath)),
    gitSha256: sha(fs.readFileSync(system.git)), sandboxSha256: sha(fs.readFileSync(system.sandbox)),
    installerProfile: sha(system.policy(false)), collectorProfile: sha(system.policy(true)), observer: sha(observer) };
}

// Exercise retention on throwaway records, never on verification history.
function challengeReceipts() {
  const root = fs.mkdtempSync("/private/tmp/organon-record-control-");
  try {
    protection.verifyExport(root);
    const fail = receipts.begin(root);
    fail.save("result", "red");
    assert.throws(() => fail.save("result", "new"), { code: "EEXIST" });
    const { run, digest } = fail.seal("failed");
    assert.throws(() => receipts.begin(root), /Use --after/u);
    const retry = receipts.begin(root, { run, digest });
    retry.save("result", "green");
    const next = retry.seal("passed");
    assert.throws(() => receipts.begin(root, { run, digest }), /current unbroken chain/u);
    const check = () => receipts.verify(retry.dir, next.digest, true);
    assert.deepEqual(check().previous, { run, digest });
    assert.throws(() => receipts.verify(retry.dir, digest), /Manifest digest/u);
    const prior = path.join(fail.dir, "result.json");
    const old = fs.readFileSync(prior);
    fs.writeFileSync(prior, '"bad"\n');
    assert.throws(check, /Changed artifact/u);
    fs.writeFileSync(prior, old);
    const extra = path.join(retry.dir, "unlisted");
    fs.writeFileSync(extra, "", { flag: "wx" });
    assert.throws(check, /Unexpected evidence set/u);
    fs.unlinkSync(extra);
    check();
    for (const record of [fail, retry]) {
      for (const name of ["manifest.json", "result.json"]) fs.unlinkSync(path.join(record.dir, name));
      fs.rmdirSync(record.dir);
    }
    fs.rmdirSync(root);
  } catch (error) {
    console.error("Evidence control failed; inspect", root);
    throw error;
  }
}

const scratch = path.join(repo, ".scratch", "trial-preflight");
const [flag, run, digest] = process.argv.slice(2);
assert(process.argv.length === 2 || (process.argv.length === 5 && ["--verify", "--current", "--after"].includes(flag) &&
  /^preflight-[A-Za-z0-9]{6}$/u.test(run) && /^[0-9a-f]{64}$/u.test(digest)), "Expected [--verify|--current|--after RUN SHA256]");
if (flag === "--verify" || flag === "--current") {
  const dir = path.join(scratch, run);
  const meta = receipts.verify(dir, digest, flag === "--current");
  if (flag === "--current") {
    assert.equal(meta.status, "passed");
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "bindings.json"), "utf8")), freeze(),
      "Historical evidence does not match the current inputs");
  }
  console.log("Evidence integrity verified:", meta.run, meta.status);
  if (meta.status !== "passed") process.exitCode = 1;
} else {
  if (!fs.existsSync(path.dirname(scratch))) fs.mkdirSync(path.dirname(scratch), { mode: 0o700 });
  assert.equal(fs.realpathSync(path.dirname(scratch)), path.dirname(scratch));
  if (!fs.existsSync(scratch)) fs.mkdirSync(scratch, { mode: 0o700 });
  const attempt = receipts.begin(scratch, flag ? { run, digest } : null);
  console.log("Evidence:", attempt.dir);
  let stage = "freeze";
  try {
    const snapshot = freeze();
    attempt.save("bindings", snapshot);
    attempt.save("synthetic-home", "decoy");
    const decoy = path.join(attempt.dir, "synthetic-home.json");
    for (const mode of ["installer", "clean", "swallow", "refuse", "early"]) {
      stage = mode;
      exercise(mode, decoy, attempt);
      assert.equal(fs.readFileSync(decoy, "utf8"), '"decoy"\n');
    }
    stage = "retention";
    challengeReceipts();
    attempt.save("retention", ["exclusive", "anchor", "prior-tamper", "unlisted", "retry-chain", "no-fork", "no-reset"]);
    stage = "postcheck";
    assert.deepEqual(freeze(), snapshot);
  } catch (error) {
    attempt.save("failure", { stage, code: error.code ?? error.name });
    console.error(attempt.seal("failed"));
    throw error;
  }
  console.log(attempt.seal("passed"));
}
