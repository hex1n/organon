#!/usr/bin/env node

// Offline P2 rehearsal. Only the child Node process runs in the fixture.
// It is not a model, installer, shell, or proof of a runtime's plugin selection.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import protection from "./trial-protection.cjs";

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
        assert(stat.isFile(), "unexpected file type: " + name);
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
    return { root, close };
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
  const { root, close } = profile(runtime, arm);
  try {
    const run = spawnSync(process.execPath, ["-e", child, mode, runtime], {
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

function rehearse() {
  for (const runtime of ["codex", "claude"]) {
    for (const arm of ["bare", "release"]) {
      for (const mode of ["normal", "interrupt"]) exercise(runtime, arm, mode);
    }
  }
  challenge();
  challengeProtection();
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
  console.log("PASS: offline profiles, normal and interrupted exits, drift, link, mode and Git isolation controls");
  console.log("v0.9.0 plugin SHA-256:", digest);
}
