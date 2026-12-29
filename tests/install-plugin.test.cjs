// Contract tests for scripts/install-plugin.cjs, run through its CLI against a
// scratch home directory. Registration remains a preview; same-version cache
// refreshes exercise the real filesystem without calling a runtime CLI.
//
// The linked-skill shape is the one the move to plugins/organon left on a real
// machine on 2026-10-15: 16 junctions in ~/.agents/skills and ~/.claude/skills
// pointing into this repository's former skills/ tree. The Codex config and
// Claude registry shapes are copied from that machine's files after
// `codex plugin add organon@organon` and `claude plugin install organon@organon`.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const PLUGIN_ROOT = path.join(ROOT, "plugins", "organon");
const SCRIPT = path.join(ROOT, "scripts", "install-plugin.cjs");
const LINK_TYPE = process.platform === "win32" ? "junction" : "dir";
const VERSION = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, ".codex-plugin", "plugin.json"), "utf8")).version;
// Fixtures edit files of skills the plugin ships. A release that renames them
// must fail here, not pass against a directory a test created in the checkout.
const SKILL = "design";
const OVERRIDE = "review";
const SKILL_MD = path.join("skills", SKILL, "SKILL.md");
const SKILL_REFERENCE = path.join("skills", SKILL, "references", "choice.md");
for (const rel of [SKILL_MD, SKILL_REFERENCE, path.join("skills", OVERRIDE, "SKILL.md")]) {
  assert.ok(fs.existsSync(path.join(PLUGIN_ROOT, rel)), `fixture source missing: ${rel}`);
}

function scratchHome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "organon-install-"));
  const home = path.join(dir, "home");
  fs.mkdirSync(home);
  const bin = path.join(home, "bin");
  fs.mkdirSync(bin);
  for (const runtime of ["codex", "claude"]) {
    if (process.platform === "win32") {
      fs.writeFileSync(path.join(bin, `${runtime}.cmd`), "@echo unexpected runtime CLI invocation 1>&2\r\n@exit /b 79\r\n");
    } else {
      fs.writeFileSync(path.join(bin, runtime), "#!/bin/sh\necho unexpected runtime CLI invocation >&2\nexit 79\n", { mode: 0o755 });
    }
  }
  return { dir, home };
}

function invoke(home, args, preload) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toUpperCase() !== "PATH"));
  return spawnSync(process.execPath, [...(preload ? ["--require", preload] : []), SCRIPT, ...args], {
    encoding: "utf8",
    env: { ...env, HOME: home, USERPROFILE: home, CODEX_HOME: path.join(home, ".codex"),
      PATH: path.join(home, "bin") + path.delimiter + process.env.PATH },
  });
}

function run(home, ...args) {
  const result = invoke(home, args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

const present = (file) => {
  try {
    fs.lstatSync(file);
    return true;
  } catch {
    return false;
  }
};

function installCodex(home, marketplacePath = ROOT) {
  fs.mkdirSync(path.join(home, ".codex"), { recursive: true });
  // Non-Windows fixtures use the native absolute path instead of the captured Windows prefix.
  const registeredPath = process.platform === "win32" ? "\\\\?\\" + marketplacePath : marketplacePath;
  fs.writeFileSync(
    path.join(home, ".codex", "config.toml"),
    `[marketplaces.organon-dev]\nsource_type = "local"\nsource = '${registeredPath}'\n\n[plugins."organon@organon-dev"]\nenabled = true\n`,
  );
  const cache = path.join(home, ".codex", "plugins", "cache", "organon-dev", "organon", VERSION);
  // A current cache carries no skill's local tests/.
  fs.cpSync(PLUGIN_ROOT, cache, {
    recursive: true,
    filter: (source) => !(path.basename(source) === "tests" && fs.lstatSync(source).isDirectory()),
  });
  return cache;
}

function installClaude(home, marketplacePath = ROOT) {
  const plugins = path.join(home, ".claude", "plugins");
  fs.mkdirSync(plugins, { recursive: true });
  fs.writeFileSync(path.join(home, ".claude/settings.json"), JSON.stringify({enabledPlugins: {"organon@organon": true}}));
  fs.writeFileSync(
    path.join(plugins, "known_marketplaces.json"),
    JSON.stringify({ organon: { source: { source: "directory", path: marketplacePath } } }),
  );
  fs.writeFileSync(
    path.join(plugins, "installed_plugins.json"),
    JSON.stringify({ version: 2, plugins: { "organon@organon": [{ scope: "user", version: VERSION }] } }),
  );
}

test("linked skills of ours are removed on --apply; foreign links and real directories stay", () => {
  const { dir, home } = scratchHome();
  const skills = path.join(home, ".agents", "skills");
  fs.mkdirSync(skills, { recursive: true });
  // Dangling into the former skills/ tree, and live into the plugin tree: both ours.
  fs.symlinkSync(path.join(ROOT, "skills", "arche"), path.join(skills, "arche"), LINK_TYPE);
  fs.symlinkSync(path.join(PLUGIN_ROOT, "skills", SKILL), path.join(skills, SKILL), LINK_TYPE);
  // Another repository's link that also dangles: not ours.
  fs.symlinkSync(path.join(dir, "other-repo", "skills", "assayer"), path.join(skills, "assayer"), LINK_TYPE);
  // A same-name real directory may be a local override.
  fs.mkdirSync(path.join(skills, OVERRIDE));
  fs.writeFileSync(path.join(skills, OVERRIDE, "SKILL.md"), `---\nname: ${OVERRIDE}\n---\n`);
  // ~/.claude/skills aliasing ~/.agents/skills is scanned once.
  fs.mkdirSync(path.join(home, ".claude"));
  fs.symlinkSync(skills, path.join(home, ".claude", "skills"), LINK_TYPE);
  installClaude(home);

  assert.equal(invoke(home, ["--apply"]).status, 1);
  const preview = run(home, "--unlink-legacy");
  const digest = preview.match(/--confirm=([a-f0-9]{64})/u)[1];
  assert.deepEqual(preview.split(/\r?\n/u).filter(l => l.includes(" -> ")).map(l => l.split(" -> ")[0]),
    [path.join(skills, "arche"), path.join(skills, SKILL)]);
  assert.ok(present(path.join(skills, "arche")), "a preview removes nothing");

  run(home, "--unlink-legacy", "--apply", "--confirm=" + digest);
  assert.equal(present(path.join(skills, "arche")), false);
  assert.equal(present(path.join(skills, SKILL)), false);
  assert.ok(fs.lstatSync(path.join(skills, "assayer")).isSymbolicLink());
  assert.equal(fs.readFileSync(path.join(skills, OVERRIDE, "SKILL.md"), "utf8"), `---\nname: ${OVERRIDE}\n---\n`);
});

test("a current install plans nothing; a drifted Codex cache is refreshed without editing config", () => {
  const { home } = scratchHome();
  const cache = installCodex(home);
  installClaude(home);
  assert.match(run(home), / 0 change\(s\)$/mu);

  fs.appendFileSync(path.join(cache, SKILL_MD), "\nstale\n");
  const preview = run(home);
  assert.deepEqual(preview.match(/^would refresh Codex cache: .*$/gmu), [`would refresh Codex cache: ${cache}`]);
  const config = path.join(home, ".codex", "config.toml");
  const before = fs.readFileSync(config);
  fs.writeFileSync(path.join(cache, "extra.txt"), "old generated output\n");
  fs.unlinkSync(path.join(cache, SKILL_REFERENCE));
  const applied = run(home, "--runtime=codex", "--apply");
  assert.match(applied, /^DO refresh Codex cache:/mu);
  assert.deepEqual(fs.readFileSync(config), before);
  const { compareTree } = require(SCRIPT);
  assert.deepEqual(compareTree(PLUGIN_ROOT, cache), { installed: true, drift: [], missing: [], extra: [] });
  assert.match(run(home), / 0 change\(s\)$/mu);
});

test("a cache holding skills' local tests is refreshed without them; an in-place source compares clean", () => {
  // Built in scratch space: a probe written into the checkout outlived its
  // cleanup as an empty skill directory that later checks tripped on.
  const { dir, home } = scratchHome();
  const cache = installCodex(home);
  installClaude(home);
  const probe = path.join("skills", SKILL, "tests", "probe.test.cjs");
  fs.mkdirSync(path.dirname(path.join(cache, probe)), { recursive: true });
  fs.writeFileSync(path.join(cache, probe), "// probe\n");
  assert.deepEqual(run(home).match(/^would refresh Codex cache: .*$/gmu), [`would refresh Codex cache: ${cache}`]);
  assert.match(run(home, "--runtime=codex", "--apply"), /^DO refresh Codex cache:/mu);
  assert.equal(fs.existsSync(path.join(cache, "skills", SKILL, "tests")), false);
  assert.match(run(home), / 0 change\(s\)$/mu);

  const { compareTree } = require(SCRIPT);
  const clean = { installed: true, drift: [], missing: [], extra: [] };
  const source = path.join(dir, "source");
  fs.cpSync(PLUGIN_ROOT, source, { recursive: true });
  fs.mkdirSync(path.dirname(path.join(source, probe)), { recursive: true });
  fs.writeFileSync(path.join(source, probe), "// probe\n");
  assert.deepEqual(compareTree(source, cache), clean, "a source's local tests are not owed to the cache");
  assert.deepEqual(compareTree(source, source), clean, "an in-place source compares clean");
});

test("multiple cache versions retain the CLI activation path", () => {
  const { home } = scratchHome();
  const cache = installCodex(home);
  fs.mkdirSync(path.join(path.dirname(cache), "9.0.0"));
  fs.appendFileSync(path.join(cache, SKILL_MD), "\nstale\n");
  assert.deepEqual(run(home).match(/^would run: .*$/gmu), ["would run: codex plugin add organon@organon-dev"]);
});

test("same-version refresh preserves an explicitly disabled plugin and unrelated settings", () => {
  const { home } = scratchHome();
  const cache = installCodex(home);
  const config = path.join(home, ".codex", "config.toml");
  const before = fs.readFileSync(config, "utf8").replace("enabled = true", "enabled = false")
    + '\n[plugins."other@market"]\nenabled = true\n';
  fs.writeFileSync(config, before);
  fs.appendFileSync(path.join(cache, SKILL_MD), "\nstale\n");
  const original = fs.readFileSync(path.join(cache, SKILL_MD));
  assert.equal(invoke(home, ["--apply"]).status, 1);
  assert.equal(fs.readFileSync(config, "utf8"), before);
  assert.deepEqual(fs.readFileSync(path.join(cache, SKILL_MD)), original);
});

test("activation failure restores the entire previous cache without a manual recovery", () => {
  const { dir, home } = scratchHome();
  const cache = installCodex(home);
  fs.appendFileSync(path.join(cache, SKILL_MD), "\nprevious cached content\n");
  fs.writeFileSync(path.join(cache, "extra.txt"), "previous generated content\n");
  const previous = path.join(dir, "previous");
  fs.cpSync(cache, previous, { recursive: true });
  const preload = path.join(dir, "activation-fault.cjs");
  fs.writeFileSync(preload, `
const fs = require("node:fs");
const original = fs.renameSync;
let failed = false;
fs.renameSync = function(from, to) {
  if (!failed && to === ${JSON.stringify(cache)} && from !== to) {
    failed = true;
    const error = new Error("injected activation denial");
    error.code = "EACCES";
    throw error;
  }
  return original.apply(this, arguments);
};
`);
  const result = invoke(home, ["--apply"], preload);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const { compareTree } = require(SCRIPT);
  assert.deepEqual(compareTree(previous, cache), { installed: true, drift: [], missing: [], extra: [] });
  run(home, "--apply");
  assert.deepEqual(compareTree(PLUGIN_ROOT, cache), { installed: true, drift: [], missing: [], extra: [] });
});

test("a staged copy that differs from source never replaces the old cache", () => {
  const { dir, home } = scratchHome();
  const cache = installCodex(home);
  fs.appendFileSync(path.join(cache, SKILL_MD), "\nprevious cached content\n");
  const previous = path.join(dir, "previous");
  fs.cpSync(cache, previous, { recursive: true });
  const preload = path.join(dir, "copy-fault.cjs");
  fs.writeFileSync(preload, `
const fs = require("node:fs");
const path = require("node:path");
const original = fs.cpSync;
fs.cpSync = function(from, to) {
  const result = original.apply(this, arguments);
  if (from === ${JSON.stringify(PLUGIN_ROOT)}) {
    fs.appendFileSync(path.join(to, ${JSON.stringify(SKILL_MD)}), "\\ncopy changed before activation\\n");
  }
  return result;
};
`);
  const result = invoke(home, ["--apply"], preload);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const { compareTree } = require(SCRIPT);
  assert.deepEqual(compareTree(previous, cache), { installed: true, drift: [], missing: [], extra: [] });
});

test("an interrupted version switch is completed by rerunning the installer", () => {
  const { dir, home } = scratchHome();
  const cache = installCodex(home);
  fs.appendFileSync(path.join(cache, SKILL_MD), "\nprevious cached content\n");
  const config = path.join(home, ".codex", "config.toml");
  const before = fs.readFileSync(config);
  const preload = path.join(dir, "interrupt.cjs");
  fs.writeFileSync(preload, `
const fs = require("node:fs");
const original = fs.renameSync;
fs.renameSync = function(from, to) {
  const result = original.apply(this, arguments);
  if (from === ${JSON.stringify(cache)}) process.exit(73);
  return result;
};
`);
  const result = invoke(home, ["--apply"], preload);
  assert.equal(result.status, 73, result.stdout + result.stderr);
  assert.equal(present(cache), false);
  run(home, "--apply");
  const { compareTree } = require(SCRIPT);
  assert.deepEqual(compareTree(PLUGIN_ROOT, cache), { installed: true, drift: [], missing: [], extra: [] });
  assert.deepEqual(fs.readFileSync(config), before);
});

test("rollback failure retains the old cache and rerunning completes activation", () => {
  const { dir, home } = scratchHome();
  const cache = installCodex(home);
  fs.appendFileSync(path.join(cache, SKILL_MD), "\nprevious cached content\n");
  const previous = path.join(dir, "previous");
  fs.cpSync(cache, previous, { recursive: true });
  const preload = path.join(dir, "rollback-fault.cjs");
  fs.writeFileSync(preload, `
const fs = require("node:fs");
const original = fs.renameSync;
fs.renameSync = function(from, to) {
  if (to === ${JSON.stringify(cache)}) {
    const error = new Error("injected activation and rollback denial");
    error.code = "EACCES";
    throw error;
  }
  return original.apply(this, arguments);
};
`);
  const result = invoke(home, ["--apply"], preload);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const retained = result.stderr.match(/^cache activation and rollback failed; previous cache retained at (.+)$/mu)?.[1].trim();
  assert.ok(retained && path.isAbsolute(retained), result.stderr);
  const { compareTree } = require(SCRIPT);
  assert.deepEqual(compareTree(previous, retained), { installed: true, drift: [], missing: [], extra: [] });
  run(home, "--apply");
  assert.deepEqual(compareTree(PLUGIN_ROOT, cache), { installed: true, drift: [], missing: [], extra: [] });
  assert.deepEqual(compareTree(previous, retained), { installed: true, drift: [], missing: [], extra: [] });
});

test("a marketplace registered at another checkout is replaced, and a missing install is installed", () => {
  const { dir, home } = scratchHome();
  installCodex(home, path.join(dir, "old-checkout"));
  // Still recorded as installed: the move alone must plan the reinstall.
  installClaude(home, path.join(dir, "old-checkout"));

  const preview = run(home);
  assert.deepEqual(preview.match(/^would run: .*$/gmu), [
    "would run: claude plugin marketplace remove organon",
    `would run: claude plugin marketplace add ${ROOT}`,
    "would run: claude plugin install organon@organon",
    "would run: codex plugin marketplace remove organon-dev",
    `would run: codex plugin marketplace add ${ROOT}`,
    "would run: codex plugin add organon@organon-dev",
  ]);
});
