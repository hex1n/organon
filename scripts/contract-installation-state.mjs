#!/usr/bin/env node

// The default check requires the installed Claude CLI; the default gate checks
// registrations without starting an external runtime. --self-test exercises the
// CLI contract with isolated platform-native fixtures, without installed agents.
// --codex-refresh <codex.exe> exercises Windows cache refresh with real handles.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CHECK = fileURLToPath(new URL("./assert-installation-state.cjs", import.meta.url));
const CONTRACT = fileURLToPath(import.meta.url);
const ROOT = fileURLToPath(new URL("../", import.meta.url));

async function selfTest() {
  const { test, after } = await import("node:test");
  const { planInstall, applyInstall } = await import("./install-agent-tools.cjs");
  const scratch = path.join(ROOT, ".scratch");
  fs.mkdirSync(scratch, { recursive: true });
  const temporary = fs.mkdtempSync(path.join(scratch, "installation-state-contract-"));
  after(() => {
    assert.equal(path.dirname(fs.realpathSync(temporary)), fs.realpathSync(scratch));
    fs.rmSync(temporary, { recursive: true, force: true });
  });
  function fixture(registration = "installed") {
    const dir = fs.mkdtempSync(path.join(temporary, "case-"));
    const home = path.join(dir, "home space-中文");
    const root = path.join(dir, "repo space-中文");
    const source = path.join(root, "plugins/organon");
    const cache = path.join(home, ".claude/plugins/cache/organon/organon/0.1.0");
    const bin = path.join(dir, "bin space-中文");
    for (const entry of [source, home, bin]) fs.mkdirSync(entry, { recursive: true });
    fs.mkdirSync(path.join(source, ".claude-plugin"));
    fs.mkdirSync(path.join(source, ".codex-plugin"));
    fs.writeFileSync(path.join(source, ".codex-plugin/plugin.json"), JSON.stringify({ name: "organon", version: "0.7.8" }));
    fs.writeFileSync(path.join(source, ".claude-plugin/plugin.json"), JSON.stringify({ name: "organon", version: "0.7.8" }));
    fs.writeFileSync(path.join(source, "skill.md"), "current\n");
    const plugins = path.join(home, ".claude/plugins");
    if (registration !== "no-directory") {
      fs.mkdirSync(cache, { recursive: true });
      fs.writeFileSync(path.join(cache, "skill.md"), "stale\n");
      fs.writeFileSync(path.join(plugins, "known_marketplaces.json"), JSON.stringify({ organon: { source: { source: "directory", path: root } } }));
      if (registration !== "missing") {
        const installed = { plugins: registration === "installed" ? {
          "organon@organon": [{ scope: "user", installPath: cache, version: "0.1.0" }],
        } : {} };
        fs.writeFileSync(path.join(plugins, "installed_plugins.json"), registration === "malformed" ? "{bad" : JSON.stringify(installed));
      }
    }
    // Field names and the old-record/current-folder split come from the local
    // Claude Code 2.1.300 report captured on 2026-10-27; paths relocate that shape.
    const report = [{ id: "organon@organon", version: "0.1.0", scope: "user", enabled: true,
      installPath: cache, readFromFolder: source, folderVersion: "0.7.8" }];
    const reportFile = path.join(dir, "report.json");
    const shim = path.join(bin, "claude.cjs");
    fs.writeFileSync(shim, `const fs = require('node:fs');
  if (JSON.stringify(process.argv.slice(2)) !== JSON.stringify(['plugin', 'list', '--json'])) process.exit(91);
  process.stdout.write(fs.readFileSync(${JSON.stringify(reportFile)}));
  `);
    if (process.platform === "win32") {
      fs.writeFileSync(path.join(bin, "claude.cmd"), '@"%ORGANON_CONTRACT_NODE%" "%~dp0claude.cjs" %*\r\n');
    } else {
      const quote = (value) => "'" + value.replaceAll("'", "'\\''") + "'";
      fs.writeFileSync(path.join(bin, "claude"), `#!/bin/sh\nexec ${quote(process.execPath)} ${quote(shim)} "$@"\n`, { mode: 0o755 });
    }
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toUpperCase() !== "PATH"));
    env.PATH = bin;
    env.ORGANON_CONTRACT_NODE = process.execPath;
    function run(runtime = true, raw = JSON.stringify(report)) {
      fs.writeFileSync(reportFile, raw);
      const result = spawnSync(process.execPath, [runtime ? CONTRACT : CHECK, `--root=${root}`, `--home=${home}`, "--json"], {
        encoding: "utf8", env, windowsHide: true,
      });
      assert.equal(result.error, undefined);
      return { status: result.status, output: JSON.parse(result.stdout), stderr: result.stderr };
    }
    return { root, home, source, cache, bin, report, run };
  }

  function registerCodex({ root, home, source }, market = "organon") {
    const file = path.join(root, ".agents/plugins/marketplace.json");
    if (!fs.existsSync(file)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ name: market, plugins: [
        { name: "organon", source: { source: "local", path: "./plugins/organon" } }
      ] }));
    }
    const { version } = JSON.parse(fs.readFileSync(path.join(source, ".codex-plugin/plugin.json"), "utf8"));
    const cache = path.join(home, ".codex/plugins/cache", market, "organon", version);
    fs.cpSync(source, cache, { recursive: true });
    const registered = process.platform === "win32" ? "\\\\?\\" + root : root;
    const config = path.join(home, ".codex/config.toml");
    fs.writeFileSync(config,
      "[marketplaces." + market + "]\nsource_type = \"local\"\nsource = '" + registered +
      "'\n\n[plugins.\"organon@" + market + "\"]\nenabled = true\n\n[unrelated]\nkeep = true\n");
    return { cache, config };
  }

  function snapshot(directory) {
    return new Map(fs.readdirSync(directory, { recursive: true, withFileTypes: true }).map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      return [path.relative(directory, file), entry.isDirectory() ? null : fs.readFileSync(file)];
    }));
  }

  function developmentMarket(root) {
    fs.mkdirSync(path.join(root, ".agents/plugins"), { recursive: true });
    fs.copyFileSync(path.join(ROOT, ".agents/plugins/marketplace.json"), path.join(root, ".agents/plugins/marketplace.json"));
  }

  function codexRefreshFixture() {
    const f = fixture("no-directory");
    developmentMarket(f.root);
    const { cache, config } = registerCodex(f, "organon-dev");
    fs.writeFileSync(path.join(cache, "skill.md"), "stale\n");
    fs.unlinkSync(path.join(cache, ".claude-plugin/plugin.json"));
    fs.writeFileSync(path.join(cache, "extra.md"), "extra\n");
    const before = fs.readFileSync(config);
    const scripts = path.join(f.root, "scripts");
    fs.mkdirSync(scripts);
    for (const name of ["install-plugin.cjs", "plugin-cache.cjs", "host-rules.cjs", "install-links.cjs", "installation-identity.cjs", "baselines.cjs", "codex-market.cjs"]) {
      fs.copyFileSync(path.join(ROOT, "scripts", name), path.join(scripts, name));
    }
    const preload = path.join(scripts, "contract-preload.cjs");
    const fault = path.join(f.home, "activation-fault");
    const externalAttempt = path.join(f.home, "external-runtime-attempt");
    fs.writeFileSync(preload, `
      const fs = require("node:fs");
      const assert = require("node:assert/strict");
      const cache = ${JSON.stringify(cache)};
      require("node:os").homedir = () => ${JSON.stringify(f.home)};
      const processes = require("node:child_process");
      for (const method of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]) {
        processes[method] = (file) => {
          fs.writeFileSync(${JSON.stringify(externalAttempt)}, String(file));
          throw new Error("unexpected external runtime: " + file);
        };
      }
      if (process.env.ORGANON_CONTRACT_FAIL_ACTIVATION === "link") {
        const rename = fs.renameSync;
        let calls = 0;
        fs.renameSync = (from, to) => {
          if (++calls === 2) throw Error("blocked second link");
          rename(from, to);
        };
      }
      if (process.env.ORGANON_CONTRACT_FAIL_ACTIVATION === "1") {
        const rename = fs.renameSync;
        let retired;
        fs.renameSync = (from, to) => {
          if (retired && to === cache && from !== retired) {
            assert.equal(fs.existsSync(cache), false);
            assert.equal(fs.existsSync(retired), true);
            retired = undefined;
            fs.writeFileSync(${JSON.stringify(fault)}, "EBUSY");
            throw Object.assign(new Error("fixture blocked cache activation"), { code: "EBUSY" });
          }
          rename(from, to);
          if (from === cache) retired = to;
        };
      }
    `);
    function run(args = [], failActivation = false) {
      const result = spawnSync(process.execPath, ["--require", preload, path.join(scripts, "install-plugin.cjs"), ...args], {
        cwd: f.root, encoding: "utf8", windowsHide: true, timeout: 60_000,
        env: { ...process.env, CODEX_HOME: path.join(f.home, ".codex"), ORGANON_CONTRACT_FAIL_ACTIVATION: failActivation === "link" ? "link" : failActivation ? "1" : "0" },
      });
      assert.ifError(result.error);
      assert.equal(fs.existsSync(externalAttempt), false, "same-version refresh must avoid the runtime CLI");
      assert.deepEqual(fs.readFileSync(config), before);
      return result;
    }
    return { home: f.home, root: f.root, source: f.source, cache, fault, run };
  }

  test("offline checks identify registration-only results without claiming a runtime check", () => {
    const { run } = fixture();
    const result = run(false);
    assert.equal(result.status, 0, JSON.stringify(result.output) + result.stderr);
    assert.equal(result.output.unverified.length, 1);
    assert.equal(result.output.unverified[0].runtime, ".claude");
  });

  test("runtime check accepts the current source folder despite a stale installed version", () => {
    const { run, source } = fixture();
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.unverified.length, 0);
    assert.equal(result.output.current[0].loadPath, source);
    assert.equal(result.output.current[0].loadedVersion, "0.7.8");
    assert.equal(result.output.current[0].recordedVersion, "0.1.0");
  });

  test("runtime reports are checked without installation records while offline absence remains allowed", () => {
    for (const registration of ["no-directory", "missing", "empty", "malformed"]) {
      const f = fixture(registration);
      const offline = f.run(false);
      assert.equal(offline.status, 0, registration + JSON.stringify(offline.output));
      assert.equal(offline.output.pass, true);

      const absent = f.run(true, "[]");
      assert.equal(absent.status, 1, registration + JSON.stringify(absent.output));
      assert.equal(absent.output.pass, false);
      assert.equal(absent.output.dirty[0].verification, "runtime");

      const current = f.run();
      assert.equal(current.status, 0, registration + JSON.stringify(current.output));
      assert.equal(current.output.current[0].loadPath, f.source);
      assert.equal(current.output.current[0].loadedVersion, "0.7.8");
      assert.equal(current.output.current[0].verification, "runtime");

      fs.unlinkSync(path.join(f.bin, process.platform === "win32" ? "claude.cmd" : "claude"));
      const unavailable = f.run();
      assert.equal(unavailable.status, 1, registration + JSON.stringify(unavailable.output));
      assert.equal(unavailable.output.pass, false);
      assert(unavailable.output.dirty[0].drift.some((reason) => reason.startsWith("claude plugin list failed:")));
    }
  });

  test("runtime check rejects wrong source folders, stale versions, missing plugins and load errors", () => {
    const f = fixture();
    fs.cpSync(f.source, f.cache, { recursive: true });
    const cases = [
      [{ ...f.report[0], readFromFolder: f.cache }],
      [{ ...f.report[0], folderVersion: "0.1.0" }],
      [],
      [{ ...f.report[0], errors: ["plugin failed to load"] }],
      [{ ...f.report[0], enabled: false }],
      [{ ...f.report[0], readFromFolder: undefined, installPath: undefined, version: "0.7.8" }],
      [{ ...f.report[0], readFromFolder: undefined, installPath: path.join(f.home, "missing-cache"), version: "0.7.8" }],
    ];
    for (const report of cases) {
      const result = f.run(true, JSON.stringify(report));
      assert.equal(result.status, 1, JSON.stringify({ report, result }));
      assert.equal(result.output.pass, false);
      assert.equal(result.output.dirty.length, 1);
    }
  });

  test("runtime check accepts a source-directory alias and inspects every reported scope", () => {
    const f = fixture();
    const alias = path.join(f.home, "source-alias");
    fs.symlinkSync(f.source, alias, process.platform === "win32" ? "junction" : "dir");
    f.report[0].readFromFolder = alias;
    const current = f.run();
    assert.equal(current.status, 0, JSON.stringify(current.output) + current.stderr);
    f.report.push({ ...f.report[0], scope: "project", errors: ["project plugin load failed"] });
    const result = f.run();
    assert.equal(result.status, 1);
    assert.equal(result.output.current.length, 1);
    assert.equal(result.output.dirty[0].scope, "project");
  });

  test("runtime verification preserves the registered marketplace ownership check", () => {
    const f = fixture();
    const registeredPath = path.join(f.root, "other-checkout");
    fs.writeFileSync(path.join(f.home, ".claude/plugins/known_marketplaces.json"),
      JSON.stringify({ organon: { source: { source: "directory", path: registeredPath } } }));
    for (const runtime of [false, true]) {
      const result = f.run(runtime);
      assert.equal(result.status, 1, JSON.stringify(result.output));
      assert(result.output.dirty[0].drift.includes("marketplace " + registeredPath));
    }
    const { cache } = registerCodex(f);
    const inspect = () => spawnSync(process.execPath, [CHECK, `--root=${f.root}`, `--home=${f.home}`], { encoding: "utf8" });
    const hint = inspect();
    assert.equal(hint.status, 1);
    assert.match(hint.stdout, /install-plugin\.cjs --runtime=claude/);
    assert.doesNotMatch(hint.stdout, /install-plugin\.cjs --apply/);
    assert.match(hint.stdout, /fresh session/);
    fs.writeFileSync(path.join(cache,"skill.md"), "stale\n");
    assert.match(inspect().stdout, /install-plugin\.cjs --runtime=codex/);
  });

  test("cached runtime plugins must match source bytes, including missing and extra files", () => {
    const f = fixture();
    fs.cpSync(f.source, f.cache, { recursive: true });
    delete f.report[0].readFromFolder;
    delete f.report[0].folderVersion;
    f.report[0].version = "0.7.8";
    const current = f.run();
    assert.equal(current.status, 0, JSON.stringify(current.output) + current.stderr);
    fs.writeFileSync(path.join(f.cache, "skill.md"), "stale\n");
    fs.writeFileSync(path.join(f.cache, "extra.md"), "extra\n");
    fs.unlinkSync(path.join(f.cache, ".claude-plugin/plugin.json"));
    const result = f.run();
    assert.equal(result.status, 1);
    assert.deepEqual(result.output.dirty[0].missing, [".claude-plugin/plugin.json"]);
    assert.deepEqual(result.output.dirty[0].extra, ["extra.md"]);
    assert(result.output.dirty[0].drift.includes("skill.md"));
  });

  test("runtime failures and invalid output fail instead of reverting to registration-only", () => {
    const f = fixture();
    for (const raw of ["not json", "{}"]) {
      const result = f.run(true, raw);
      assert.equal(result.status, 1);
      assert.equal(result.output.pass, false);
    }
    fs.unlinkSync(path.join(f.bin, process.platform === "win32" ? "claude.cmd" : "claude"));
    assert.equal(f.run().status, 1);
  });

  test("Codex cache checks use the native platform path representation", () => {
    const f = fixture();
    const { cache } = registerCodex(f);
    const current = f.run(false);
    assert.equal(current.status, 0, current.stderr);
    assert(current.output.current.some((entry) => entry.runtime === ".codex"));
    fs.writeFileSync(path.join(cache, "skill.md"), "stale\n");
    const stale = f.run(false);
    assert.equal(stale.status, 1);
    assert(stale.output.dirty.some((entry) => entry.runtime === ".codex" && entry.drift.includes("skill.md")));
  });

  test("registered Codex requires the target cache even when an older version remains", () => {
    const f = fixture("no-directory");
    fs.mkdirSync(path.join(f.home, ".codex"));
    const empty = f.run(false);
    assert.equal(empty.status, 0);
    assert.deepEqual(empty.output.absent.map(entry => entry.runtime), [".codex"]);
    const { cache, config } = registerCodex(f);
    const old = path.join(path.dirname(cache), "0.7.7");
    fs.renameSync(cache, old);
    fs.writeFileSync(path.join(old, ".codex-plugin/plugin.json"), JSON.stringify({ name: "organon", version: "0.7.7" }));
    const before = snapshot(f.home);
    for (const runtime of [false, true]) {
      const { status, output } = f.run(runtime);
      assert.equal(status, 1, JSON.stringify(output));
      assert.equal(output.pass, false);
      assert.deepEqual(output.dirty.map(entry => entry.runtime), [".codex"]);
      assert.equal(output.dirty[0].installed, false);
      assert(!output.current.some(entry => entry.runtime === ".codex"));
      assert.match(output.dirty[0].drift.join(" "), /cache.*0\.7\.8/u);
      assert.deepEqual(output.absent, []);
    }
    assert.deepEqual(snapshot(f.home), before);

    fs.cpSync(f.source, cache, { recursive: true });
    const repaired = f.run(false);
    assert.equal(repaired.status, 0);
    assert.deepEqual(repaired.output.current.map(entry => entry.runtime), [".codex"]);

    fs.writeFileSync(config, fs.readFileSync(config, "utf8").split("[plugins.")[0]);
    const unregistered = f.run(false);
    assert.equal(unregistered.status, 0);
    assert.deepEqual(unregistered.output.absent.map(entry => entry.runtime), [".codex"]);
  });

  test("both installer entry points preview without modifying the isolated home", () => {
    const f = fixture();
    fs.writeFileSync(path.join(f.home,".claude/settings.json"),JSON.stringify({enabledPlugins:{"organon@organon":true}}));
    const registry = ["known_marketplaces.json", "installed_plugins.json"].map((file) => path.join(f.home, ".claude/plugins", file));
    const before = registry.map((file) => fs.readFileSync(file));
    for (const name of ["install-plugin.cjs", "install-agent-tools.cjs"]) {
      const result = spawnSync(process.execPath, [path.join(ROOT, "scripts", name)], {
        encoding: "utf8", windowsHide: true, env: { ...process.env, HOME: f.home, USERPROFILE: f.home },
      });
      assert.equal(result.status, 0, result.stdout + result.stderr);
      assert.equal(fs.existsSync(path.join(f.home, ".codex")), false);
      for (let i = 0; i < registry.length; i++) assert.deepEqual(fs.readFileSync(registry[i]), before[i]);
    }
  });

  test("the tools installer retires only its dangling Scholion link", () => {
    const { root, home } = fixture("no-directory");
    const link = path.join(home, ".agents", "tools", "scholion");
    const source = path.join(root, "plugins", "organon", "skills", "scholion");
    const alias = path.join(path.dirname(root), "repo alias");
    const linkType = process.platform === "win32" ? "junction" : "dir";
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.mkdirSync(source, { recursive: true });
    fs.symlinkSync(root, alias, linkType);
    fs.symlinkSync(path.join(alias, path.relative(root, source)), link, linkType);
    fs.rmdirSync(source);

    const { retired } = planInstall(home, root);
    assert.deepEqual(retired, [link]);
    assert(fs.lstatSync(link).isSymbolicLink());
    applyInstall({ assets: [], retired });
    assert.throws(() => fs.lstatSync(link), { code: "ENOENT" });

    const foreign = path.join(path.dirname(root), "foreign", "scholion");
    fs.mkdirSync(foreign, { recursive: true });
    fs.symlinkSync(foreign, link, linkType);
    fs.rmdirSync(foreign);
    assert.deepEqual(planInstall(home, root).retired, []);
    assert(fs.lstatSync(link).isSymbolicLink());

    fs.unlinkSync(link);
    fs.mkdirSync(link);
    assert.deepEqual(planInstall(home, root).retired, []);
  });

  test("scoped upgrades stop before touching a second runtime or shared links", () => {
    const f = codexRefreshFixture();
    assert.notEqual(f.run(["--runtime=claude", "--apply"]).status, 0);
    const other = path.join(f.home, ".claude");
    fs.mkdirSync(other);
    const before = snapshot(f.home);
    for (const args of [[], ["--runtime=both"], ["--runtime=codex", "--runtime=claude"],
      ["--runtime=codex", "--runtime=codex"], ["--runtim=codex"], ["--runtime=codex", "--apply"]]) {
      const result = f.run([...args, "--apply"]);
      assert.notEqual(result.status, 0);
      assert.doesNotMatch(result.stdout, /DO /);
      assert.deepEqual(snapshot(f.home), before);
    }
    const preview = f.run(["--runtime=claude"]);
    assert.equal(preview.status, 0);
    assert.match(preview.stdout, /would run: claude plugin marketplace add/);
    assert.doesNotMatch(preview.stdout, /Codex cache|run: codex/);
    const codexPreview = f.run(["--runtime=codex"]);
    assert.equal(codexPreview.status, 0, codexPreview.stderr);
    assert.match(codexPreview.stdout, /would refresh Codex cache/);
    assert.doesNotMatch(codexPreview.stdout, /run: claude/);
    assert.deepEqual(snapshot(f.home), before);
    const shared = path.join(f.home, ".agents/skills");
    const original = path.join(f.source, "skills/design");
    fs.mkdirSync(shared, { recursive: true });
    fs.mkdirSync(original, { recursive: true });
    const link = path.join(shared, "design");
    fs.symlinkSync(original, link, process.platform === "win32" ? "junction" : "dir");
    const refused = f.run(["--runtime=codex", "--apply"]);
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /linked skills/);
    assert.equal(fs.realpathSync(link), fs.realpathSync(original));
    fs.unlinkSync(link);
    const applied = f.run(["--runtime=codex", "--apply"]);
    assert.equal(applied.status, 0, applied.stderr);
    assert.match(applied.stdout, /DO refresh Codex cache/);
    assert.deepEqual(fs.readdirSync(other), []);
    assert.deepEqual(snapshot(f.cache), snapshot(f.source));
  });

  test("legacy cleanup previews, confirms, recovers and leaves scoped upgrades independent", () => {
    const f = codexRefreshFixture();
    const type = process.platform === "win32" ? "junction" : "dir";
    const link = (host, name, target) => {
      const file = path.join(f.home, host, "skills", name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.symlinkSync(target, file, type);
      return file;
    };
    const target = path.join(f.source, "skills/review");
    fs.mkdirSync(target, { recursive: true });
    const one = link(".codex", "review", target);
    const two = link(".claude", "review", target);
    const keep = [link(".other", "review", target), link(".claude", "personal", target),
      link(".codex", "design", f.root)];
    const cache = snapshot(f.cache);
    const cmd = ["--unlink-legacy"];
    for (const args of [["--apply"], ["--runtime=claude","--apply"], [...cmd,"--runtime=codex"], [...cmd,"--apply"]]) {
      const bad = f.run(args);
      assert.equal(bad.status, 1);
      assert.match(bad.stderr, /--unlink-legacy/);
      assert.doesNotMatch(bad.stderr, /\n +at /);
    }
    const preview = f.run(cmd);
    assert.equal(preview.status, 0, preview.stderr);
    const token = preview.stdout.match(/--confirm=[a-f0-9]{64}/)[0];
    const apply = [...cmd, "--apply", token];
    assert.equal(fs.realpathSync(one), fs.realpathSync(target));
    fs.unlinkSync(two);
    assert.equal(f.run(apply).status, 1);
    assert.equal(fs.realpathSync(one), fs.realpathSync(target));
    link(".claude", "review", target);
    apply[2] = f.run(cmd).stdout.match(/--confirm=[a-f0-9]{64}/)[0];
    const failed = f.run(apply, "link");
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /blocked second link/);
    for (const file of [one,two]) assert.equal(fs.realpathSync(file), fs.realpathSync(target));
    apply[2] = f.run(cmd).stdout.match(/--confirm=[a-f0-9]{64}/)[0];
    const result = f.run(apply);
    assert.equal(result.status, 0, result.stderr);
    const restore = result.stdout.match(/--restore-legacy=[\w-]+/)[0];
    for (const file of [one,two]) assert.equal(fs.lstatSync(file,{throwIfNoEntry:false}), undefined);
    assert.equal(f.run([...cmd,"--apply"]).status, 0);
    assert.deepEqual(snapshot(f.cache), cache);
    fs.mkdirSync(two);
    assert.equal(f.run([restore, "--apply"]).status, 1);
    assert(!fs.existsSync(one));
    fs.rmdirSync(two);
    for (const args of [[restore], [restore,"--apply"], [restore,"--apply"]]) assert.equal(f.run(args).status, 0);
    for (const file of [one,two]) assert.equal(fs.realpathSync(file), fs.realpathSync(target));
    apply[2] = f.run(cmd).stdout.match(/--confirm=[a-f0-9]{64}/)[0];
    assert.equal(f.run(apply).status, 0);
    assert.equal(f.run(["--runtime=codex","--apply"]).status, 0);
    assert.deepEqual(snapshot(f.cache), snapshot(f.source));
    for (const file of keep) assert(fs.lstatSync(file).isSymbolicLink());
  });

  test("prior checkouts, aliases, disabled hosts and foreign links keep their ownership", () => {
    const f = codexRefreshFixture();
    const prior = path.join(path.dirname(f.root), "prior");
    const old = path.join(prior, "plugins/organon");
    fs.cpSync(f.source, old, {recursive:true});
    fs.mkdirSync(path.join(old,"skills/tekton"), {recursive:true});
    const shared = path.join(f.home,".agents/skills");
    const type = process.platform === "win32" ? "junction" : "dir";
    fs.mkdirSync(shared,{recursive:true});
    fs.mkdirSync(path.join(f.home,".claude/plugins"),{recursive:true});
    fs.symlinkSync(shared,path.join(f.home,".claude/skills"),type);
    const link = path.join(shared, "tekton");
    const source = path.join(old, "skills/tekton");
    const raw = process.platform === "win32" ? source : path.relative(shared,source);
    fs.symlinkSync(raw,link,type);
    assert.match(f.run(["--unlink-legacy"]).stdout,/No matching/);
    assert.equal(f.run(["--unlink-legacy","--legacy-root=" + f.home]).status,1);
    const cmd = ["--unlink-legacy","--legacy-root=" + prior];
    assert.equal(f.run(cmd).stdout.split(" -> ").length,2);
    fs.writeFileSync(path.join(f.home,".claude/plugins/known_marketplaces.json"),
      JSON.stringify({organon:{source:{source:"directory",path:prior}}}));
    const refusal = f.run(["--runtime=codex","--apply"]);
    assert.equal(refusal.status,1);
    assert.match(refusal.stderr,/tekton/);
    const token = f.run(["--unlink-legacy"]).stdout.match(/--confirm=[a-f0-9]{64}/)[0];
    const applied = f.run(["--unlink-legacy","--apply",token]);
    assert.equal(applied.status,0,applied.stderr);
    assert.equal(fs.lstatSync(link,{throwIfNoEntry:false}),undefined);
    fs.writeFileSync(path.join(f.home,".claude/settings.json"),JSON.stringify({enabledPlugins:{"organon@organon":false}}));
    assert.match(f.run(["--runtime=claude","--apply"]).stderr,/disabled/);
    const restore = applied.stdout.match(/--restore-legacy=[\w-]+/)[0];
    assert.equal(f.run([restore,"--apply"]).status,0);
    assert.equal(fs.realpathSync(link),fs.realpathSync(source));
    if (process.platform !== "win32") assert.equal(fs.readlinkSync(link),raw);
    const foreign = path.join(path.dirname(prior),"foreign/skills");
    fs.mkdirSync(foreign,{recursive:true});
    fs.symlinkSync(foreign,path.join(f.home,".codex/skills"),type);
    fs.symlinkSync(source,path.join(foreign,"tekton"),type);
    assert.equal(f.run(cmd).stdout.split(" -> ").length,2);
  });

  test("explicit pre-plugin checkouts work without a modern marketplace", () => {
    const f = codexRefreshFixture();
    const root = path.join(path.dirname(f.root),"pre-plugin");
    fs.mkdirSync(path.join(root,".claude-plugin"),{recursive:true});
    fs.writeFileSync(path.join(root,".claude-plugin/plugin.json"), JSON.stringify({name:"asdf-skills",version:"0.0.0-eval"}));
    fs.mkdirSync(path.join(root,"scripts"));
    fs.writeFileSync(path.join(root,"scripts/install-skills.cjs"),"");
    const dir = path.join(f.home,".agents/skills");
    fs.mkdirSync(dir,{recursive:true});
    for (const name of ["peira","scholion"]) {
      const source = path.join(root,"skills",name);
      fs.mkdirSync(source,{recursive:true});
      fs.symlinkSync(source,path.join(dir,name),process.platform === "win32" ? "junction" : "dir");
    }
    const args = ["--unlink-legacy","--legacy-root=" + root];
    const preview = f.run(args);
    assert.equal(preview.status,0,preview.stderr);
    assert.equal(preview.stdout.split(" -> ").length,3);
    const token = preview.stdout.match(/--confirm=[a-f0-9]{64}/)[0];
    assert.equal(f.run([...args,"--apply",token]).status,0);
    assert.deepEqual(fs.readdirSync(dir),[]);
  });

  test("disabled registrations survive table comments and quoted keys", async () => {
    const { planActions, codexRegistration } = await import("./install-plugin.cjs");
    const f = fixture();
    const {config} = registerCodex(f);
    fs.writeFileSync(config,'[plugins]\n"organon@organon" = { enabled = false }\n');
    assert.throws(() => planActions(f.home,f.root,"codex"), /unknown/);
    assert.throws(() => planActions(f.home,path.dirname(f.root),"claude"), /unknown/);
    for (const header of ['[plugins."organon@organon"] # keep', "  [ plugins . 'organon@organon' ]"]) {
      fs.writeFileSync(config, header + "\n enabled = false # disabled\n[next]\nenabled = true\n");
      assert.equal(codexRegistration(f.home).enabled,false);
      assert.throws(() => planActions(f.home,f.root,"codex"), /disabled/);
      fs.writeFileSync(config, header + "\n[next]\nenabled = true\n");
      assert.throws(() => planActions(f.home,f.root,"codex"), /unknown/);
    }
  });

  test("behavior preflight refuses stale bytes or a different home before invoking any client", () => {
    const f = fixture("no-directory");
    const { config } = registerCodex(f);
    fs.writeFileSync(config, fs.readFileSync(config,"utf8").replace(f.root, path.resolve(ROOT)));
    const runner = path.join(ROOT,"evals/behavior/run.cjs");
    const preload = path.join(f.home,"offline.cjs");
    fs.writeFileSync(preload, `
      require("node:os").homedir = () => ${JSON.stringify(f.home)};
      const cp = require("node:child_process");
      cp.spawn = cp.spawnSync = () => process.exit(99);
    `);
    for (const [dir, reason] of [[path.join(f.home,".codex"), /source and cache/], [f.root,/Codex home/]]) {
      const result = spawnSync(process.execPath,["--require",preload,runner,"--live"],{
        cwd:f.home, encoding:"utf8", env:{ ...process.env, CODEX_HOME:dir, PATH:f.bin }, timeout:15000
      });
      assert.equal(result.status,2,result.stderr);
      assert.match(result.stderr,reason);
    }
  });

  function commitFixture(f) {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
    env.GIT_CONFIG_NOSYSTEM = "1";
    env.GIT_CONFIG_GLOBAL = process.platform === "win32" ? "NUL" : "/dev/null";
    const git = (...args) => {
      const result = spawnSync("git",["-C",f.root,"-c","core.hooksPath=.no-hooks",...args],{encoding:"utf8",env});
      assert.equal(result.status,0,result.stderr);
      return result.stdout.trim();
    };
    git("init","--quiet","--template=","--object-format=sha1");
    assert.equal(fs.realpathSync(git("rev-parse","--absolute-git-dir")),fs.realpathSync(path.join(f.root,".git")));
    git("-c","core.autocrlf=false","add","plugins");
    // Construct a private fixture revision without running hooks or committing project changes.
    const tree = git("write-tree");
    const revision = git("-c","user.name=fixture","-c","user.email=fixture@example.invalid",
      "commit-tree",tree,"-m","fixture");
    git("update-ref","HEAD",revision);
    return revision;
  }

  test("development cannot upgrade or remove another Codex identity", async () => {
    const { planActions, codexRegistration } = await import("./install-plugin.cjs");
    const f = fixture("no-directory");
    developmentMarket(f.root);
    fs.mkdirSync(path.join(f.home, ".codex"));
    const plan = () => planActions(f.home, f.root, "codex");
    assert.deepEqual(plan().map(a => a.args), [
      ["plugin", "marketplace", "add", f.root], ["plugin", "add", "organon@organon-dev"]
    ]);
    const { config } = registerCodex(f);
    const before = snapshot(f.home);
    assert.throws(plan, /Refusing to replace/);
    assert.deepEqual(snapshot(f.home), before);
    fs.appendFileSync(config, '[plugins."organon@organon-dev"]\nenabled = true\n');
    assert(codexRegistration(f.home).unknown);
    assert.equal(codexRegistration(f.home).conflict, "multiple Organon plugin registrations");
    assert.throws(plan, /multiple Organon plugin registrations/);
    assert.throws(plan, /unknown/);
    registerCodex(f, "organon-dev");
    assert.deepEqual(plan(), []);
    commitFixture(f);
    const { identities } = await import("./installation-identity.cjs");
    assert.equal(identities(f.home)[0].status, "DEVELOPMENT");
    const file = path.join(f.root, ".agents/plugins/marketplace.json");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("organon-dev", "organon"));
    assert.equal(identities(f.home)[0].status, "DRIFT");
    assert.equal(f.run(false).status, 1);
    assert.throws(plan, /organon-dev/);
  });

  test("a Codex experiment cannot fall back to the caller's installation", () => {
    const f = codexRefreshFixture();
    const before = snapshot(f.home);
    const preview = f.run(["--experiment", "--", "node", "--version"]);
    assert.equal(preview.status, 0, preview.stderr);
    assert.match(preview.stdout, /temporary/i);
    for (const args of [["--experiment", "--apply"], ["--experiment", "--runtime=claude", "--apply", "--", "node"],
      ["--source=", "--apply"], ["--runtime=claude", "--source=" + f.root, "--apply"]]) {
      assert.notEqual(f.run(args).status, 0);
    }
    assert.deepEqual(snapshot(f.home), before);
  });

  test("Codex exports bind approved releases to a standalone, verified marketplace", async () => {
    const { build, inspectExport } = await import("./codex-market.cjs");
    const { releases } = await import("./baselines.cjs");
    const { identities, inventory } = await import("./installation-identity.cjs");
    const f = fixture("no-directory");
    const revision = commitFixture(f);
    const target = path.join(f.home, "standalone");
    assert.throws(() => build(f.root, target), /verified release/);
    assert(!fs.existsSync(target));
    releases["v0.7.8"] = { revision, plugin: inventory(f.source) };
    try {
      assert.throws(() => build(f.root, path.join(f.root, "nested")), /outside/);
      assert.equal(build(f.root, target).revision, revision);
      const { planActions, codexSource } = await import("./install-plugin.cjs");
      const fresh = path.join(f.home, "fresh");
      fs.mkdirSync(path.join(fresh, ".codex"), {recursive:true});
      assert.deepEqual(planActions(fresh, target, "codex").map(x => x.args), [
        ["plugin", "marketplace", "add", target], ["plugin", "add", "organon@organon"]
      ]);
      const links = path.join(fresh, ".agents/skills");
      fs.mkdirSync(links, { recursive: true });
      const design = path.join(links, "design");
      fs.symlinkSync(path.join(ROOT, "plugins/organon/skills/design"), design, process.platform === "win32" ? "junction" : "dir");
      assert.throws(() => planActions(fresh, target, "codex"), /linked skills/);
      fs.unlinkSync(design);
      const partial = path.join(fresh, ".codex/config.toml");
      for (const table of ["", '[marketplaces.organon-dev]', '[marketplaces.organon]']) {
        const spec = table ? table + '\nsource_type = "local"\nsource = ' + JSON.stringify(path.join(fresh, "missing")).replaceAll("\\\\", "/") + '\n' : "";
        fs.writeFileSync(partial, spec + '[plugins."organon@organon"]\nenabled = true\n');
        const unchanged = snapshot(fresh);
        assert.throws(() => planActions(fresh, target, "codex"), /unknown|verified release/);
        assert.deepEqual(snapshot(fresh), unchanged);
      }
      for (const header of ['[marketplaces]\norganon-dev', 'marketplaces."organon-dev"']) {
        fs.writeFileSync(partial, header + ' = { source_type = "local", source = "/checkout" }\n');
        assert.throws(() => planActions(fresh, target, "codex"), /unknown/);
      }
      fs.writeFileSync(partial, 'marketplaces = { organon-dev.source_type = "local", organon-dev.source = "/checkout" }\n');
      assert.throws(() => planActions(fresh, target, "codex"), /unknown/);
      const before = snapshot(target);
      assert.throws(() => build(f.root, target), /EEXIST/);
      assert.deepEqual(snapshot(target), before);
      const source = path.join(target, "plugins/organon");
      const { cache } = registerCodex({ ...f, root: target, source });
      assert.equal(identities(f.home)[0].status, "RELEASE");
      assert.equal(codexSource(f.home, f.root), target);
      assert.deepEqual(planActions(f.home, target, "codex"), []);
      registerCodex({ ...f, home: fresh }, "organon-dev");
      assert.throws(() => planActions(fresh, target, "codex"), /Refusing to replace/);
      fs.appendFileSync(path.join(cache, "skill.md"), "changed");
      assert.equal(identities(f.home)[0].status, "DRIFT");
      assert.equal(planActions(f.home, target, "codex")[0].kind, "refresh-cache");
      fs.appendFileSync(path.join(source, "skill.md"), "changed");
      assert.throws(() => planActions(f.home, target, "codex"), /verified release/);
      assert.throws(() => codexSource(f.home, f.root), /verified release/);
      assert.equal(inspectExport(target).status, "DRIFT");
      fs.copyFileSync(path.join(f.source, "skill.md"), path.join(source, "skill.md"));
      developmentMarket(target);
      assert.equal(inspectExport(target).status, "DRIFT");
    } finally { delete releases["v0.7.8"]; }
  });

  test("retired Codex registrations stop migration without blocking inactive hook records", async () => {
    const { identities } = await import("./installation-identity.cjs");
    const { planActions } = await import("./install-plugin.cjs");
    const f = fixture("no-directory");
    developmentMarket(f.root);
    const { config } = registerCodex(f, "organon-dev");
    const current = fs.readFileSync(config, "utf8");
    const market = "[marketplaces.organon-pinned]\nsource_type = 'local'\nsource = '" + f.root + "'\n";
    const plugin = '[plugins."organon@organon-pinned"]\nenabled = true\n';
    for (const content of [market, plugin, market + plugin, current + market, current + plugin]) {
      fs.writeFileSync(config, content);
      const before = snapshot(f.home);
      assert.throws(() => planActions(f.home, f.root, "codex"), /unknown/);
      assert.equal(identities(f.home)[0].status, "UNKNOWN");
      assert.equal(f.run(false).status, 1);
      assert.deepEqual(snapshot(f.home), before);
    }
    fs.writeFileSync(config, current + '[hooks.state."organon@organon-pinned:plugin.json#hooks[0]:stop:0:0"]\ntrusted_hash = "fixture"\n');
    assert.deepEqual(planActions(f.home, f.root, "codex"), []);
    const refresh = codexRefreshFixture();
    const before = snapshot(refresh.home);
    const result = refresh.run(["--runtime=codex", "--pin-source=" + f.root, "--apply"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Usage/);
    assert.deepEqual(snapshot(refresh.home), before);
  });

  test("identity distinguishes the source revision, effective bytes and runtime evidence", async () => {
    const { identities, identify } = await import("./installation-identity.cjs");
    const f = fixture();
    const {cache,config} = registerCodex(f);
    assert.equal(identify(f.root).status,"UNKNOWN");
    const revision = commitFixture(f);
    const [codex,claude] = identities(f.home, {plugins:f.report});
    assert.equal(codex.status,"DEVELOPMENT");
    assert.equal(codex.revision,revision);
    assert.equal(claude.status,"DEVELOPMENT");
    assert.equal(claude.loadedVersion,"0.7.8");
    assert.equal(claude.loadedPlugin,codex.loadedPlugin);
    assert.equal(identities(f.home)[1].verification,"registration");
    assert.equal(identities(f.home,{plugins:[]})[1].status,"UNKNOWN");
    assert.equal(identities(f.home,{plugins:[{...f.report[0],folderVersion:"0.1.0"}]})[1].status,"DRIFT");
    fs.writeFileSync(path.join(cache,"skill.md"),"different\n");
    assert.equal(identities(f.home)[0].status,"DRIFT");
    fs.writeFileSync(config,fs.readFileSync(config,"utf8").replace("enabled = true","enabled = false"));
    assert.equal(identities(f.home)[0].enabled,false);
    const { planActions } = await import("./install-plugin.cjs");
    assert.throws(() => planActions(f.home,f.root,"codex"),/disabled/);
    fs.writeFileSync(path.join(f.source,"skill.md"),"different\n");
    assert.equal(identify(f.root).status,"DRIFT");
    assert.equal(identities(f.home)[0].status,"DRIFT");
  });

  test("the installer previews and applies a same-version Codex cache refresh directly", () => {
    const f = codexRefreshFixture();
    const old = snapshot(f.cache);
    const source = snapshot(f.source);
    const preview = f.run();
    assert.equal(preview.status, 0, preview.stderr);
    assert.match(preview.stdout, /^would refresh Codex cache:/mu);
    assert.match(preview.stdout, /1 change\(s\)/u);
    assert.deepEqual(snapshot(f.cache), old);

    const apply = f.run(["--apply"]);
    assert.equal(apply.status, 0, apply.stderr);
    assert.deepEqual(snapshot(f.cache), source);

    const again = f.run(["--apply"]);
    assert.equal(again.status, 0, again.stderr);
    assert.match(again.stdout, /0 change\(s\)/u);
    assert.deepEqual(snapshot(f.cache), source);
  });

  test("a failed Codex cache activation restores the previous cache and permits retry", () => {
    const f = codexRefreshFixture();
    const old = snapshot(f.cache);
    const source = snapshot(f.source);
    const failed = f.run(["--apply"], true);
    assert.equal(failed.status, 1, failed.stdout + failed.stderr);
    assert.ok(fs.existsSync(f.fault), `Cache activation fault was not injected. ${failed.stderr}`);
    assert.equal(fs.readFileSync(f.fault, "utf8"), "EBUSY");
    assert.deepEqual(snapshot(f.cache), old);

    const retry = f.run(["--apply"]);
    assert.equal(retry.status, 0, retry.stderr);
    assert.deepEqual(snapshot(f.cache), source);
  });

}

async function codexRefreshContract(executable, scratch) {
  if (process.platform !== "win32") {
    process.stdout.write("SKIP: Codex cache handle contract requires Windows\n");
    return;
  }
  assert(executable && fs.statSync(executable).isFile(), "pass an installed codex.exe after --codex-refresh");
  fs.mkdirSync(scratch, { recursive: true });
  const temporary = fs.mkdtempSync(path.join(scratch, "cache-refresh-"));
  process.stdout.write(`Codex cache refresh receipts: ${temporary}\n`);
  const home = path.join(temporary, "home space-中文");
  const source = path.join(ROOT, "plugins/organon");
  const version = JSON.parse(fs.readFileSync(path.join(source, ".codex-plugin/plugin.json"), "utf8")).version;
  const cache = path.join(home, ".codex/plugins/cache/organon-dev/organon", version);
  const config = path.join(home, ".codex/config.toml");
  const installer = path.join(ROOT, "scripts/install-plugin.cjs");
  const { compareTree } = await import("./install-plugin.cjs");
  fs.cpSync(source, cache, { recursive: true });
  fs.writeFileSync(config, `[marketplaces.organon-dev]\nsource_type = "local"\nsource = '${ROOT}'\n\n[plugins."organon@organon-dev"]\nenabled = true\n`);
  const configBefore = fs.readFileSync(config);
  const payload = path.join(cache, "skills/design/SKILL.md");
  const planFile = path.join(temporary, "plan.json");
  const helper = path.join(temporary, "handles.ps1");
  fs.writeFileSync(helper, String.raw`
param([string]$PlanFile)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$plan = Get-Content -Raw -Encoding UTF8 -LiteralPath $PlanFile | ConvertFrom-Json
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class CacheReadHandle {
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  static extern SafeFileHandle CreateFile(string path, uint access, uint share, IntPtr security, uint creation, uint flags, IntPtr template);
  public static SafeFileHandle Open(string path, bool directory) {
    SafeFileHandle handle = CreateFile(path, 0x80000000u, 3, IntPtr.Zero, 3, directory ? 0x02000000u : 0u, IntPtr.Zero);
    if (handle.IsInvalid) throw new System.ComponentModel.Win32Exception();
    return handle;
  }
}
'@
function Invoke-Child([string]$executable, [string[]]$commandArguments) {
  $child = [Diagnostics.Process]::new()
  $child.StartInfo.FileName = $executable
  $child.StartInfo.Arguments = ($commandArguments | ForEach-Object { '"' + $_ + '"' }) -join ' '
  $child.StartInfo.UseShellExecute = $false
  $child.StartInfo.CreateNoWindow = $true
  $child.StartInfo.RedirectStandardOutput = $true
  $child.StartInfo.RedirectStandardError = $true
  $child.StartInfo.StandardOutputEncoding = [Text.Encoding]::UTF8
  $child.StartInfo.StandardErrorEncoding = [Text.Encoding]::UTF8
  $child.StartInfo.EnvironmentVariables['HOME'] = $plan.home
  $child.StartInfo.EnvironmentVariables['USERPROFILE'] = $plan.home
  $child.StartInfo.EnvironmentVariables['CODEX_HOME'] = $plan.codexHome
  $null = $child.Start()
  $output = $child.StandardOutput.ReadToEndAsync()
  $errors = $child.StandardError.ReadToEndAsync()
  if (-not $child.WaitForExit(120000)) { $child.Kill(); throw 'Isolated process timed out' }
  $result = [pscustomobject]@{status=$child.ExitCode; stdout=$output.Result; stderr=$errors.Result}
  $child.Dispose()
  return $result
}
$held = [CacheReadHandle]::Open($plan.heldPath, $plan.directory)
try {
  $original = $null
  if ($plan.mode -ne 'version') {
    $original = Invoke-Child $plan.codex @('plugin','add','organon@organon-dev','--json')
    if ($plan.mode -eq 'config') { [IO.File]::AppendAllText($plan.payload, "stale after native install") }
  }
  $updated = Invoke-Child $plan.node @($plan.installer,'--apply')
} finally { $held.Dispose() }
[pscustomobject]@{original=$original; updated=$updated} | ConvertTo-Json -Depth 5 -Compress
`);
  const receipts = [];
  for (const mode of ["base", "config", "version"]) {
    fs.appendFileSync(payload, "\nstale cache\n");
    const previous = path.join(temporary, `${mode}-before`);
    fs.cpSync(cache, previous, { recursive: true });
    fs.writeFileSync(planFile, JSON.stringify({
      mode, home, codexHome: path.join(home, ".codex"), codex: executable,
      node: process.execPath, installer, payload,
      heldPath: mode === "base" ? path.dirname(cache) : mode === "config" ? config : cache,
      directory: mode !== "config",
    }));
    const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-File", helper, planFile], {
      encoding: "utf8", windowsHide: true, timeout: 240000, maxBuffer: Infinity,
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const receipt = { mode, ...JSON.parse(result.stdout.replace(/^\uFEFF/u, "").trim()) };
    receipts.push(receipt);
    fs.writeFileSync(path.join(temporary, `${mode}.json`), JSON.stringify(receipt, null, 2));
    if (mode === "version") {
      assert.equal(receipt.updated.status, 1, JSON.stringify(receipt));
      assert.deepEqual(compareTree(previous, cache), { installed: true, drift: [], missing: [], extra: [] });
      const retry = spawnSync(process.execPath, [installer, "--apply"], {
        encoding: "utf8", windowsHide: true,
        env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: path.join(home, ".codex") },
      });
      assert.equal(retry.status, 0, retry.stdout + retry.stderr);
    } else {
      assert.equal(receipt.original.status, 1, JSON.stringify(receipt));
      assert.match(receipt.original.stderr, mode === "base" ? /os error 32/u : /os error 5/u);
      if (mode === "base") assert.match(receipt.original.stderr, /failed to back up plugin cache entry/u);
      assert.equal(receipt.updated.status, 0, JSON.stringify(receipt));
    }
    assert.deepEqual(compareTree(source, cache), { installed: true, drift: [], missing: [], extra: [] });
    assert.deepEqual(fs.readFileSync(config), configBefore);
    process.stdout.write(`PASS: ${mode} handle, cache contents and unchanged registration\n`);
  }
  const probe = path.join(temporary, "child.cjs");
  fs.writeFileSync(probe, `
    const fs = require("node:fs"), path = require("node:path");
    const dir = process.env.CODEX_HOME;
    const installed = path.join(dir, "plugins/cache/organon-dev/organon", process.argv[3]);
    const tree = require(process.argv[4]).compareTree(process.argv[5], installed);
    fs.writeFileSync(process.argv[2], JSON.stringify({dir, cwd:process.cwd(), tree}));
    process.exitCode = Number(process.argv[6]);
  `);
  for (const code of [0, 7]) {
    const report = path.join(temporary, "experiment-" + code + ".json");
    const args = [installer, "--experiment", "--apply", "--", process.execPath, probe, report,
      version, path.join(ROOT, "scripts/plugin-cache.cjs"), source, String(code)];
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toUpperCase() !== "PATH"));
    const result = spawnSync(process.execPath, args, {
      encoding:"utf8", windowsHide:true, timeout:120000,
      env:{...env, HOME:home, USERPROFILE:home, CODEX_HOME:path.join(home, ".codex"),
        PATH:path.dirname(executable) + path.delimiter + process.env.PATH},
    });
    assert.equal(result.status, code === 0 ? 0 : 1, result.stdout + result.stderr);
    const {dir, cwd, tree} = JSON.parse(fs.readFileSync(report, "utf8"));
    assert.notEqual(dir, path.join(home, ".codex"));
    assert.deepEqual(tree, {installed:true, drift:[], missing:[], extra:[]});
    assert(!fs.existsSync(path.dirname(dir)) && !fs.existsSync(cwd));
    assert.deepEqual(fs.readFileSync(config), configBefore);
    assert.deepEqual(compareTree(source, cache), tree);
    console.log("PASS: temporary Codex home and cleanup after child exit", code);
  }
  fs.writeFileSync(path.join(temporary, "results.json"), JSON.stringify(receipts, null, 2));
  process.stdout.write(`Codex cache refresh contract OK; receipts: ${temporary}\n`);
}

const refreshIndex = process.argv.indexOf("--codex-refresh");
const scratchIndex = process.argv.indexOf("--scratch");
if (refreshIndex >= 0) {
  await codexRefreshContract(process.argv[refreshIndex + 1], scratchIndex >= 0
    ? path.resolve(process.argv[scratchIndex + 1]) : path.join(ROOT, ".scratch"));
} else if (process.argv.includes("--self-test")) {
  await selfTest();
} else {
  const result = spawnSync(process.execPath, [CHECK, "--runtime", ...process.argv.slice(2)], { stdio: "inherit", windowsHide: true });
  if (result.error) process.stderr.write(result.error.message + "\n");
  process.exitCode = result.status ?? 1;
}
