#!/usr/bin/env node

// Install this repository's skills as the organon plugin in the runtimes that
// load them, and retire the per-skill links an earlier install left behind.
//
// Claude Code reads a plugin from a local directory marketplace in place, so a
// source edit takes effect at the next session. Codex copies the plugin into
// its own cache; re-adding the plugin replaces that copy, and the gate compares
// it byte for byte. A per-skill link left in a runtime's skills directory
// would load every skill twice, once bare and once as organon:<skill>.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { compareTree, inSync, refreshCodexCache } = require("./plugin-cache.cjs");

const ROOT = path.join(__dirname, "..");
const { inspectRules, showRules } = require("./host-rules.cjs");
const PLUGIN = "organon";
const PLUGIN_ID = `${PLUGIN}@${PLUGIN}`;
const DEV = "organon-dev";
const links = require("./install-links.cjs");

// Windows refuses directory symlinks without Developer Mode or elevation; a
// junction needs neither, Node reports it via isSymbolicLink(), and readdir
// resolves through it — which is all the drift check relies on.
const LINK_TYPE = process.platform === "win32" ? "junction" : "dir";

const fold = (value) => (process.platform === "win32" ? value.toLowerCase() : value);

function pathKeys(value) {
  const keys = new Set([fold(path.resolve(value))]);
  try {
    keys.add(fold(fs.realpathSync(value)));
  } catch {}
  return keys;
}

function samePath(a, b) {
  const right = pathKeys(b);
  return [...pathKeys(a)].some((key) => right.has(key));
}

// Classify what currently occupies an install path, so the caller can tell a
// no-op from a replacement and never reports "installed" for a stale copy.
function classify(installPath, sourceDir) {
  let stat;
  try {
    stat = fs.lstatSync(installPath);
  } catch {
    return "absent";
  }
  if (stat.isSymbolicLink()) {
    try {
      // realpath both sides: a symlinked ancestor (macOS /var -> /private/var,
      // ~/.claude/skills -> ~/.agents/skills) must not make a correct link
      // read as pointing elsewhere.
      return fs.realpathSync(installPath) === fs.realpathSync(sourceDir) ? "linked" : "relinked";
    } catch {
      return "relinked"; // dangling link
    }
  }
  return "copy";
}

function linkSkill(installPath, sourceDir, io = fs) {
  io.mkdirSync(path.dirname(installPath), { recursive: true });
  // Build the link at a staged sibling first: if creation fails (Windows
  // permissions, locked path, bad target), the existing install must survive
  // rather than having been deleted ahead of a link that never appeared.
  const stagedPath = `${installPath}.staged-link`;
  // The staged path may hold a leftover from a previous failed run — ours to
  // replace only when it is a link back at this skill's source. Anything else
  // there is not ours to delete: stop rather than destroy an unrelated
  // sibling.
  let stagedStat = null;
  try {
    stagedStat = io.lstatSync(stagedPath);
  } catch {}
  if (stagedStat) {
    if (stagedStat.isSymbolicLink() && classify(stagedPath, sourceDir) === "linked") {
      io.rmSync(stagedPath, { recursive: true, force: true });
    } else {
      throw new Error(`staged path ${stagedPath} exists and is not this skill's staged link; move it aside and re-run`);
    }
  }
  io.symlinkSync(sourceDir, stagedPath, LINK_TYPE);
  // From here the old install may be partially or fully deleted at any point
  // (a recursive rmSync can fail halfway through), so on any failure the
  // staged link stays on disk as the recovery path — readdir resolves through
  // it, so the skill's content remains reachable — and the next run reuses or
  // replaces it. Retry the whole destructive sequence once for transient
  // locks, then give up without discarding the staged link.
  try {
    io.rmSync(installPath, { recursive: true, force: true });
    io.renameSync(stagedPath, installPath);
  } catch (error) {
    try {
      io.rmSync(installPath, { recursive: true, force: true });
      io.renameSync(stagedPath, installPath);
    } catch {
      throw new Error(
        `failed to replace ${installPath}; the old install may be incomplete, staged link kept at ${stagedPath}`,
        { cause: error },
      );
    }
  }
}

function findLinkedSkills(home = os.homedir(), root = ROOT, prior) {
  const roots = [root];
  // An upgrade runs from the new checkout. Include the registered old sources.
  for (const dir of [claudeState(home, root)?.registeredPath, codexRegistration(home).registeredPath, prior]) {
    if (!dir) continue;
    // Before plugin packaging, only an explicitly selected checkout qualifies.
    if (dir === prior && path.isAbsolute(dir) &&
        readJson(path.join(dir,".claude-plugin/plugin.json")).name === "asdf-skills" &&
        fs.lstatSync(path.join(dir,"scripts/install-skills.cjs"), {throwIfNoEntry:false})?.isFile() &&
        fs.lstatSync(path.join(dir,"skills"), {throwIfNoEntry:false})?.isDirectory()) {
      roots.push(dir);
      continue;
    }
    if (!path.isAbsolute(dir) || ![".claude-plugin", ".codex-plugin"].every(name =>
      readJson(path.join(dir, "plugins", PLUGIN, name, "plugin.json")).name === PLUGIN)) {
      if (dir === prior) throw Error("Expected an absolute Organon checkout for --legacy-root");
      continue;
    }
    roots.push(dir);
  }
  return links.findLinkedSkills(home, roots.flatMap(dir => [path.join(dir, "skills"), path.join(dir, "plugins", PLUGIN, "skills")]));
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

function matchesCodexMarket(root, name) {
  const market = readJson(path.join(root, ".agents/plugins/marketplace.json"));
  const entry = market?.plugins?.[0];
  return market?.name === name && Array.isArray(market.plugins) && market.plugins.length === 1 && entry?.name === PLUGIN &&
    entry.source?.source === "local" && entry.source?.path === "./plugins/organon";
}

function marketplaceState(registeredPath, root) {
  if (registeredPath == null) return "absent";
  return samePath(registeredPath, root) ? "current" : "elsewhere";
}

function claudeState(home = os.homedir(), root = ROOT) {
  if (!fs.existsSync(path.join(home, ".claude"))) return null;
  const plugins = path.join(home, ".claude", "plugins");
  const registeredPath = readJson(path.join(plugins, "known_marketplaces.json"))[PLUGIN]?.source?.path ?? null;
  const installed = Boolean(readJson(path.join(plugins, "installed_plugins.json")).plugins?.[PLUGIN_ID]?.length);
  const enabled = readJson(path.join(home, ".claude", "settings.json")).enabledPlugins?.[PLUGIN_ID] ?? null;
  return { runtime: "claude", registeredPath, marketplace: marketplaceState(registeredPath, root), installed, enabled };
}

function codexRegistration(home) {
  let config = "";
  try {
    config = fs.readFileSync(path.join(home, ".codex", "config.toml"), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") return { registeredPath:null, registered:false, enabled:null, unknown:true };
  }
  // Read only local marketplace and plugin tables, ending at the next header.
  const sections = config.split(/(?=^[ \t]*\[)/mu);
  const entries = sections.map(s => [s, s.match(/^[ \t]*\[\s*marketplaces\s*\.\s*(['"]?)(organon(?:-pinned|-dev)?)\1\s*\][ \t]*(?:#.*)?$/mu)?.[2]]);
  const plugins = sections.filter(s => /^[ \t]*\[\s*plugins\s*\.\s*(["'])organon@organon(?:-pinned|-dev)?\1\s*\][ \t]*(?:#.*)?$/mu.test(s));
  const ids = new Set(entries.map(([,name]) => name).filter(Boolean));
  const market = plugins[0]?.match(/organon@(organon(?:-pinned|-dev)?)/)?.[1] ??
    (ids.has("organon-pinned") ? "organon-pinned" : ids.has(DEV) ? DEV : PLUGIN);
  const tables = entries.filter(([,name]) => name === market);
  const table = tables[0]?.[0];
  const source = table?.match(/^[ \t]*source\s*=\s*(?:'([^']*)'|"([^"]*)")/mu);
  const registeredPath = source ? (source[1] ?? source[2]).replace(/^\\\\\?\\/u, "") : null;
  const values = plugins.length === 1
    ? [...plugins[0].matchAll(/^[ \t]*(?:enabled|"enabled"|'enabled')\s*=\s*(true|false)[ \t]*(?:#.*)?$/gmu)] : [];
  const enabled = values.length === 1 ? values[0][1] === "true" : null;
  // Unsupported syntax (e.g. an inline table) is not evidence of a fresh install.
  // Codex can retain hook trust records after uninstall. They are not plugin registrations.
  const lines = config.split(/\r?\n/).filter(line =>
    !/^\s*#/.test(line) && !/^\s*\[\s*hooks\.state\.["']organon@organon(?:-pinned|-dev)?:/.test(line));
  const unknown = plugins.length > 1 || lines.filter(l => l.includes("organon@organon")).length !== plugins.length ||
    (market !== "organon-pinned" && ids.has("organon-pinned")) ||
    (ids.has(DEV) && ids.size > 1) || tables.length > 1 ||
    (market !== PLUGIN && (tables.length !== 1 || !registeredPath ||
      !/^[ \t]*source_type\s*=\s*(["'])local\1[ \t]*(?:#.*)?$/mu.test(table)));
  return { market, registeredPath, registered: plugins.length > 0, enabled, unknown };
}

function codexState(home = os.homedir(), root = ROOT, pluginRoot = path.join(root, "plugins", PLUGIN)) {
  if (!fs.existsSync(path.join(home, ".codex"))) return null;
  const manifest = readJson(path.join(pluginRoot, ".codex-plugin", "plugin.json"));
  if (!manifest.version) return null;
  const { market = PLUGIN, registeredPath, registered, enabled, unknown } = codexRegistration(home);
  const cacheDir = path.join(home, ".codex", "plugins", "cache", market, PLUGIN, manifest.version);
  const tree = compareTree(pluginRoot, cacheDir);
  let marketplace = marketplaceState(registeredPath, root);
  if (marketplace === "current" && market !== "organon-pinned" && !matchesCodexMarket(root, market))
    marketplace = "mismatch";
  if (market === "organon-pinned" && registered && !unknown) {
    const { identities, inventory } = require("./installation-identity.cjs");
    const [info] = identities(home);
    marketplace = enabled && info?.market === market && ["RELEASE","SNAPSHOT"].includes(info.status) && info.loadedPlugin === inventory(pluginRoot)
      ? "current" : "elsewhere";
  }
  return {
    runtime: "codex",
    registeredPath, market, marketplace,
    cacheDir,
    registered, enabled, unknown,
    ...tree,
    installed: registered && tree.installed,
  };
}

function singleVersionCache(home, state) {
  const base = path.join(home, ".codex", "plugins", "cache", state.market, PLUGIN);
  if (path.dirname(state.cacheDir) !== base) return false;
  if (!fs.existsSync(base)) return false;
  const entries = fs.readdirSync(base, { withFileTypes: true });
  return entries.length === 0 || (entries.length === 1 && entries[0].isDirectory()
    && entries[0].name === path.basename(state.cacheDir));
}

function planActions(home = os.homedir(), root = ROOT, runtime) {
  const linked = findLinkedSkills(home, root);
  if (linked.length) throw Error("Resolve linked skills with node scripts/install-plugin.cjs --unlink-legacy first: " +
    linked.map(row => row.installPath).join(", "));
  const states = [claudeState(home, root), codexState(home, root)]
    .filter(state => state && (!runtime || state.runtime === runtime));
  if (runtime && !states.length) throw new Error("Unavailable runtime: " + runtime);
  const actions = [];
  const cli = (runtime, args) => actions.push({ kind: "cli", runtime, args });
  for (const state of states) {
    const command = state.runtime;
    if (state.market === "organon-pinned") throw Error("Use --runtime=codex --pin-source=PATH for a pinned installation");
    if (state.unknown || ((state.registered || state.installed) && typeof state.enabled !== "boolean"))
      throw Error(command + " plugin enabled state unknown; inspect before upgrading");
    if (state.enabled === false) throw Error(command + " plugin is disabled; preserve this state before upgrading");
    if (command === "codex") {
      if (!matchesCodexMarket(root, DEV))
        throw Error("Expected the local organon-dev marketplace");
      if (state.market !== DEV && (state.registered || state.registeredPath))
        throw Error("Refusing to replace organon@organon with organon-dev; use an isolated development home");
    }
    if (state.marketplace === "elsewhere") cli(command, ["plugin", "marketplace", "remove", state.market ?? PLUGIN]);
    if (state.marketplace !== "current") cli(command, ["plugin", "marketplace", "add", root]);
    // Removing a marketplace can take its plugin with it; reinstalling an installed plugin is a no-op.
    if (command === "claude" && (state.marketplace !== "current" || !state.installed)) {
      cli(command, ["plugin", "install", PLUGIN_ID]);
    }
    if (command === "codex" && (state.marketplace !== "current" || !inSync(state))) {
      if (state.marketplace === "current" && state.registered && singleVersionCache(home, state)) {
        actions.push({ kind: "refresh-cache", sourceDir: path.join(root, "plugins", PLUGIN), cacheDir: state.cacheDir });
      } else {
        cli(command, ["plugin", "add", PLUGIN + "@" + DEV]);
      }
    }
  }
  return actions;
}

function describe(action) {
  if (action.kind === "refresh-cache") return `refresh Codex cache: ${action.cacheDir}`;
  return `run: ${action.runtime} ${action.args.join(" ")}`;
}

function runCli(action) {
  // The runtimes install as .cmd shims on Windows, which only a shell resolves.
  const result = process.platform === "win32"
    ? spawnSync([action.runtime, ...action.args.map((arg) => (/\s/u.test(arg) ? `"${arg}"` : arg))].join(" "), {
      stdio: "inherit",
      shell: true,
    })
    : spawnSync(action.runtime, action.args, { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`${describe(action)} exited with ${result.status ?? result.error}`);
}

function main(argv) {
  if (!showRules(inspectRules(os.homedir(), ROOT))) {
    process.exitCode = 1;
    return;
  }
  const apply = argv.includes("--apply");
  const home = os.homedir();
  const args = argv.filter(a => a !== "--apply");
  const option = key => args.find(a => a.startsWith("--" + key + "="))?.slice(key.length + 3);
  const restore = option("restore-legacy");
  if (restore && args.length === 1 && argv.length === 1 + Number(apply)) return links.restore(home, restore, apply);
  if (args.includes("--unlink-legacy")) {
    const prior = option("legacy-root"), token = option("confirm");
    if (argv.length !== 1 + Number(apply) + Number(Boolean(prior)) + Number(Boolean(token)) ||
        args.filter(a => a === "--unlink-legacy").length !== 1 || (token && !apply))
      throw Error("Usage: --unlink-legacy [--legacy-root=PATH] [--apply --confirm=DIGEST]");
    const scan = () => findLinkedSkills(home, ROOT, prior);
    return links.move(scan(), home, token, apply, scan);
  }
  const targets = argv.filter(arg => /^--runtime=(claude|codex)$/u.test(arg));
  const source = option("pin-source");
  if (source && targets[0] === "--runtime=codex") {
    const confirm = option("confirm");
    if (argv.length !== 2 + Number(apply) + Number(Boolean(confirm)) || (!apply && confirm) || !path.isAbsolute(source))
      throw Error("Usage: --runtime=codex --pin-source=ABSOLUTE_PATH [--apply --confirm=TOKEN]");
    if (process.env.CODEX_HOME && !samePath(process.env.CODEX_HOME, path.join(home, ".codex")))
      throw Error("CODEX_HOME differs from the inspected Codex home");
    if (findLinkedSkills(home, ROOT, source).length) throw Error("Resolve linked skills with --unlink-legacy first");
    return require("./codex-pin.cjs").pin(home, source, confirm, apply, runCli);
  }
  if (targets.length > 1 || argv.length !== targets.length + Number(apply)) {
    throw new Error("Usage: install-plugin.cjs [--runtime=claude|--runtime=codex] [--apply]");
  }
  const runtime = targets[0]?.split("=")[1];
  const hosts = ["claude", "codex"].filter(name => fs.existsSync(path.join(os.homedir(), "." + name)));
  if (runtime !== "claude" && hosts.includes("codex") && process.env.CODEX_HOME &&
      !samePath(process.env.CODEX_HOME, path.join(home, ".codex")))
    throw Error("CODEX_HOME differs from the inspected Codex home");
  const actions = planActions(os.homedir(), ROOT, runtime);
  if (apply && !runtime && hosts.length !== 1) {
    throw new Error("Select one runtime with --runtime=claude or --runtime=codex; verify it before switching another");
  }
  for (const action of actions) {
    process.stdout.write(`${apply ? "DO" : "would"} ${describe(action)}\n`);
    if (!apply) continue;
    if (action.kind === "refresh-cache") refreshCodexCache(action.sourceDir, action.cacheDir, PLUGIN);
    else runCli(action);
  }
  const runtimes = runtime ? [runtime] : hosts;
  process.stdout.write(
    `${apply ? "applied" : "plan"}: ${runtimes.map(r => r + " " + (r === "codex" ? "organon@" + DEV : PLUGIN_ID)).join(", ") || "no runtime"} — ` +
      `${actions.length} change(s)\n`,
  );
  if (!apply && actions.length) process.stdout.write("preview one --runtime target, then repeat that command with --apply\n");
  if (apply) process.stdout.write("Stop here. Verify activation in a fresh session before switching another runtime.\n");
}

// require.main is a module identity, not a path comparison, so it stays correct
// when this script is reached through a symlink or junction, and on Windows,
// where drive-letter casing and MSYS path translation make any
// argv-versus-module-URL comparison unreliable. The ESM form this replaced
// silently exited 0 without running, which for a gate or an installer is the
// worst failure available.
module.exports = { PLUGIN, samePath, classify, linkSkill, findLinkedSkills, compareTree, claudeState, codexState, codexRegistration, matchesCodexMarket, planActions };

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) {
    console.error(error.message.replace(/[\r\n]+/g, " "));
    process.exitCode = 1;
  }
}
