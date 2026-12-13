#!/usr/bin/env node

// Offline P2 rehearsal. Node probes and the pinned trail tool run on fixtures.
// No model, installer, live collector or runtime selection is involved.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import protection from "./trial-protection.cjs";
import { calibrateTrail } from "./trial-evidence.cjs";

const { inventory, installedSnapshot, verifyExport, guardedRun } = protection;
const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== "--protect-installed")) {
  throw new Error("Usage: node scripts/contract-trial-isolation.mjs [--protect-installed]");
}
assert.notEqual(process.platform, "win32", "This offline rehearsal requires POSIX signals");

const repo = fileURLToPath(new URL("../", import.meta.url));
const parentDir = protection.temporaryParent(repo, args.length > 0);
const release = "00db8d61e36d36265a26de5858039676640afe6a"; // v0.9.0
const git = (...args) => execFileSync("git", ["--no-replace-objects", ...args], { cwd: repo });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

// Read blobs, not the checkout, filters, an installed cache, or a movable tag.
const names = git("ls-tree", "-rz", "--name-only", release + ":plugins/organon")
  .toString().split("\0").filter(Boolean).sort();
const blobs = new Map(names.map(name => [name, git("show", release + ":plugins/organon/" + name)]));
const digest = sha(JSON.stringify(names.map(name => [name, sha(blobs.get(name))])));
assert.equal(digest, "5ecad349c4fc2e068265da1089dd91d0100b27ff7405cefb3e2168fb9dc50dc5");
assert.equal(names.filter(name => /^skills\/[^/]+\/SKILL\.md$/u.test(name)).length, 9);

// The plan is also the allowlist for teardown. Never recursively remove a
// workspace or follow a link left in it. A partial setup stays for inspection.
function profile(runtime, arm) {
  const root = fs.mkdtempSync(path.join(parentDir, "organon-" + runtime + "-" + arm + "-"));
  const initial = fs.lstatSync(root, { bigint: true });
  const entries = new Map();
  function put(name, data = null) {
    if (typeof data === "string") data = Buffer.from(data);
    const parent = path.dirname(name);
    if (parent !== "." && !entries.has(parent)) put(parent);
    const target = path.join(root, name);
    if (data === null) fs.mkdirSync(target);
    else fs.writeFileSync(target, data, { flag: "wx" });
    entries.set(name, data);
  }
  function verify() {
    const now = fs.lstatSync(root, { bigint: true });
    assert(now.isDirectory() && now.dev === initial.dev && now.ino === initial.ino, "profile replaced");
    for (const [name, data] of entries) {
      const file = path.join(root, name);
      const stat = fs.lstatSync(file);
      if (data === null) assert(stat.isDirectory(), "unexpected directory type: " + name);
      else {
        assert(stat.isFile() && stat.nlink === 1, "unexpected file type or link: " + name);
        assert(fs.readFileSync(file).equals(data), "changed file: " + name);
      }
    }
    // Inspect only known directories. Never descend into an unexpected link.
    const found = fs.readdirSync(root);
    for (const [name, data] of entries) {
      if (data === null) {
        for (const entry of fs.readdirSync(path.join(root, name))) found.push(path.join(name, entry));
      }
    }
    assert.deepEqual(found.sort(), [...entries.keys()].sort(), "unexpected profile contents");
  }
  function close() {
    verify();
    for (const [name, data] of [...entries].reverse()) {
      const file = path.join(root, name);
      if (data === null) fs.rmdirSync(file);
      else fs.unlinkSync(file);
    }
    fs.rmdirSync(root);
    assert(!fs.existsSync(root));
  }
  try {
    verifyExport(root);
    const plugin = runtime === "codex" ? "config/plugins/cache/organon/organon/0.9.0" : "marketplace/plugins/organon";
    for (const dir of ["config", "cache", "work", "out", path.dirname(plugin)]) {
      if (!entries.has(dir)) put(dir);
    }
    if (arm === "release") {
      for (const [name, bytes] of blobs) put(path.join(plugin, name), bytes);
    }
    verify();
    return { root, close, put, verify, plugin };
  } catch (error) {
    console.error("Setup failed; inspect", root);
    throw error;
  }
}

const child = `
  const fs = require("node:fs");
  const runtime = process.argv[2];
  const codex = runtime === "codex";
  const base = codex ? "../config/plugins/cache/organon/organon" : "../marketplace/plugins";
  const sources = fs.readdirSync(base).map(dir => {
    const plugin = base + "/" + dir;
    const { name, version } = JSON.parse(fs.readFileSync(plugin + "/." + runtime + "-plugin/plugin.json"));
    return { name, version, skills: fs.readdirSync(plugin + "/skills").sort() };
  });
  fs.writeSync(1, JSON.stringify(sources));
  if (process.argv[1] === "interrupt") process.kill(process.pid, "SIGTERM");
`;

function exercise(runtime, arm, mode) {
  const { root, close, plugin } = profile(runtime, arm);
  try {
    const run = spawnSync(process.execPath, [...readOnly([path.dirname(path.join(root, plugin))]), "-e", child, mode, runtime], {
      cwd: path.join(root, "work"), env: {}, encoding: "utf8", timeout: 10000,
    });
    assert.ifError(run.error);
    const interrupted = mode === "interrupt";
    assert.equal(run.status, interrupted ? null : 0, run.stderr);
    assert.equal(run.signal, interrupted ? "SIGTERM" : null);
    assert.deepEqual(JSON.parse(run.stdout), arm === "bare" ? [] : [{
      name: "organon", version: "0.9.0",
      skills: ["arche", "diairesis", "dokimasia", "euthyna", "historia", "horos", "ichnos", "kybernesis", "tekton"],
    }]);
  } finally {
    try { close(); } catch (error) {
      console.error("Cleanup stopped; inspect", root);
      throw error;
    }
  }
}

// Red controls use only files this process supplied. close() must reject the
// surprise before touching even the first known file.
function challenge() {
  const { root, close } = profile("claude", "release");
  try {
    const name = "skills/arche/SKILL.md";
    const skill = path.join(root, "marketplace/plugins/organon", name);
    fs.appendFileSync(skill, "\n");
    assert.throws(close, /changed file:/u);
    fs.writeFileSync(skill, blobs.get(name));

    const other = path.join(root, "marketplace/plugins/other");
    fs.symlinkSync("../../cache", other);
    assert.throws(close, /unexpected profile contents/u);
    assert.equal(fs.readlinkSync(other), "../../cache");
    assert(fs.readFileSync(skill).equals(blobs.get(name)));
    fs.unlinkSync(other);
    close();
  } catch (error) {
    console.error("Control failed; inspect", root);
    throw error;
  }
}

// Keep the simulated external rule inside our private profile. A retarget to
// identical bytes and a chmod are both invisible to a content-only digest.
function challengeProtection() {
  const { root, close } = profile("control", "bare");
  try {
    const file = path.join(root, "config", "rule.md");
    const twin = path.join(root, "config", "same.md");
    const rule = path.join(root, "work", "AGENTS.md");
    const hooks = path.join(root, "work", "hooks");
    const marker = path.join(root, ".git");
    const alias = path.join(root, "tmp-alias");
    fs.symlinkSync("cache", alias);
    assert.throws(() => protection.trialParent(alias, [path.join(root, "cache")]), /overlaps/u);
    fs.unlinkSync(alias);
    assert.equal(protection.trialParent(root, [path.join(root, "cache")]), root);
    const payload = "private fixture content";
    fs.writeFileSync(file, payload, { flag: "wx" });
    fs.copyFileSync(file, twin, fs.constants.COPYFILE_EXCL);
    fs.symlinkSync(file, rule);
    const capture = () => inventory([["rule", rule, "file"], ["hooks", hooks]]);
    const clean = guardedRun(capture, () => {});
    assert.equal(clean.unchanged, true);
    assert(!JSON.stringify(clean).includes(payload));
    assert(!JSON.stringify(clean).includes(root));
    function drift(key, change) {
      assert.throws(() => guardedRun(capture, change),
        error => error.code === "TRIAL_DRIFT" && error.changed.includes(key));
    }
    drift("rule/@target", () => fs.appendFileSync(file, "\n"));
    fs.writeFileSync(file, payload);
    const mode = fs.statSync(file).mode & 0o777;
    drift("rule/@target", () => fs.chmodSync(file, mode ^ 0o100));
    fs.chmodSync(file, mode);
    drift("rule", () => {
      fs.unlinkSync(rule);
      fs.symlinkSync(twin, rule);
    });
    drift("hooks", () => {
      fs.mkdirSync(hooks);
      throw new Error("interrupted after write");
    });
    fs.rmdirSync(hooks);
    fs.unlinkSync(rule);
    fs.unlinkSync(twin);
    fs.unlinkSync(file);

    fs.writeFileSync(marker, "gitdir: ../shared\n", { flag: "wx" });
    assert.throws(() => verifyExport(root), /discover Git metadata/u);
    fs.unlinkSync(marker);
    verifyExport(root);
    close();
  } catch (error) {
    console.error("Protection control failed; inspect", root);
    throw error;
  }
}

// Scope the permission flags to reviewed probes on sealed inputs. They do
// not sandbox arbitrary code, symlinks or spawned Git processes.
function readOnly(roots) {
  return ["--permission", ...roots.map(dir => {
    assert(!/[*,:]/u.test(dir), "Ambiguous permission path");
    return "--allow-fs-read=" + dir;
  })];
}

function challengeReads() {
  const { root, put, verify, close } = profile("sessions", "bare");
  const input = ["codex", "claude"].map(name => path.join(root, "inputs", name));
  const sink = path.join(root, "out");
  const decoy = path.join(root, "inputs", "codex-other", "events");
  const run = (sources, output) => {
    assert.deepEqual(sources, input, "Invalid input roots");
    assert.equal(output, sink, "Invalid output root");
    verify(); // Reject unexpected files and aliases before granting directory reads.
    const probe = `
      const fs = require("node:fs");
      const [a, b, denied, out] = process.argv.slice(1);
      function observe(fn) {
        try { return fn(); } catch (error) { return error.code; }
      }
      const read = file => fs.readFileSync(file, "utf8");
      console.log(JSON.stringify({
        inputs: [read(a + "/events"), read(b + "/events")],
        decoy: observe(() => read(denied)),
        listing: observe(() => fs.readdirSync(require("node:path").dirname(denied))),
        write: observe(() => fs.writeFileSync(out + "/unexpected", "leak", {flag:"wx"})),
        homeReadable: process.permission.has("fs.read", require("node:os").homedir()),
        canSpawn: process.permission.has("child"),
      }));
    `;
    const result = spawnSync(process.execPath, [...readOnly(sources), "-e", probe, ...sources, decoy, output],
      { cwd: path.join(root, "work"), encoding: "utf8", env: {}, timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    assert.deepEqual(JSON.parse(result.stdout), {
      inputs: ["codex:allowed", "claude:allowed"], decoy: "ERR_ACCESS_DENIED",
      listing: "ERR_ACCESS_DENIED", write: "ERR_ACCESS_DENIED", homeReadable: false, canSpawn: false,
    });
    verify();
  };
  try {
    put("inputs/codex/events", "codex:allowed");
    put("inputs/claude/events", "claude:allowed");
    put("inputs/codex-other/events", "out of scope");
    for (const invalid of [[], input.slice(1), [input[0], input[0]], [input[0], path.dirname(decoy)]]) {
      assert.throws(() => run(invalid, sink), /Invalid input roots/u);
    }
    for (const invalid of [undefined, input[0], path.dirname(root)]) {
      assert.throws(() => run(input, invalid), /Invalid output root/u);
    }
    const alias = path.join(input[0], "alias");
    fs.symlinkSync(decoy, alias);
    assert.throws(() => run(input, sink), /unexpected profile contents/u);
    fs.unlinkSync(alias);
    fs.linkSync(path.join(input[0], "events"), alias);
    assert.throws(() => run(input, sink), /unexpected file type or link/u);
    fs.unlinkSync(alias);
    run(input, sink);
    close();
  } catch (error) {
    console.error("Read control failed; inspect", root);
    throw error;
  }
}

function rehearse() {
  for (const runtime of ["codex", "claude"]) {
    for (const arm of ["bare", "release"]) {
      for (const mode of ["normal", "interrupt"]) exercise(runtime, arm, mode);
    }
  }
  challenge();
  challengeProtection();
  challengeReads();
  calibrateTrail(profile, blobs.get("skills/ichnos/scripts/trail.cjs"));
}

function challengeRegistration() {
  const header = '[marketplaces.organon]\nsource_type="local"\nsource="/fixture"\n' +
    '[plugins."organon@organon"]\n';
  const next = '  [plugins.other]\n  enabled = true\n';
  const { codexRegistration, checkRegistration } = protection;
  assert.throws(() => codexRegistration(header + next), /Cannot verify Codex/u);
  assert.deepEqual(codexRegistration(header + "  enabled = false\n" + next), ["local", "/fixture", false]);

  const source = fs.realpathSync(repo);
  const registered = { source, codexMarket: ["local", source, true], claudeFlag: true,
    claudeMarket: { source: "directory", path: path.dirname(source) } };
  assert.throws(() => checkRegistration(registered), /Marketplace does not point/u);
  registered.claudeMarket.path = source;
  registered.installs = [{ scope: "user", version: "0.9.0", installPath: source }];
  assert.throws(() => checkRegistration({ ...registered, claude: source }), /outside verified cache/u);
}

if (args.length) {
  challengeRegistration();
  const protected_manifest = guardedRun(() => installedSnapshot(repo), rehearse);
  console.log(JSON.stringify({ release, digest, protected_manifest }));
} else {
  rehearse();
  console.log("PASS: offline profiles, exits, drift, confined reads, isolated Git and pinned trail evidence controls");
  console.log("v0.9.0 plugin SHA-256:", digest);
}
