// Read-only P1 inventory. Never persist file contents, config values or link targets.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync, spawnSync } = require("node:child_process");
const { isDeepStrictEqual } = require("node:util");

const hash = value => createHash("sha256").update(value).digest("hex");

// Only explicit rules and formatter entries may be links. Do not walk links
// discovered inside a protected tree, or accept a broken link as absence.
function inventory(items) {
  const entries = Object.create(null);
  function visit(key, file, linkType) {
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    const row = entries[key] = { location: hash(file) };
    if (!stat) {
      row.type = "absent";
      return;
    }
    row.mode = stat.mode & 0o7777;
    row.resolved = hash(fs.realpathSync(file));
    if (stat.isSymbolicLink()) {
      if (!linkType) throw new Error("Unexpected link in " + key);
      row.type = "link";
      row.link = hash(fs.readlinkSync(file));
      const target = fs.realpathSync(file);
      if (linkType === "directory" && target !== fs.realpathSync(path.join(__dirname, "../tools/java-formatter"))) {
        throw new Error("Unverified formatter target");
      }
      const dest = fs.statSync(target);
      if (linkType === "file" ? !dest.isFile() : !dest.isDirectory()) {
        throw new Error("Unexpected target type in " + key);
      }
      visit(key + "/@target", target);
    } else if (stat.isDirectory()) {
      row.type = "directory";
      for (const name of fs.readdirSync(file).sort()) visit(key + "/" + name, path.join(file, name));
    } else if (stat.isFile()) {
      row.type = "file";
      row.sha256 = hash(fs.readFileSync(file));
    } else throw new Error("Unsupported protected entry in " + key);
  }
  for (const [key, file, linkType] of items) visit(key, file, linkType);
  return entries;
}

// Check the real parent before mkdtemp: a temporary write inside a cache
// would be invisible to a before/after comparison after successful cleanup.
function trialParent(temp, protectedRoots) {
  const parent = fs.realpathSync(temp);
  for (const root of protectedRoots) {
    if (!fs.lstatSync(root, { throwIfNoEntry: false })) continue;
    const relative = path.relative(fs.realpathSync(root), parent);
    if (relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep))) {
      throw new Error("Temporary directory overlaps a protected root");
    }
  }
  verifyGitBoundary(parent);
  return parent;
}

function runtimePaths() {
  const user = os.homedir();
  return {
    user, codex: process.env.CODEX_HOME || path.join(user, ".codex"),
    claude: process.env.CLAUDE_CONFIG_DIR || path.join(user, ".claude"),
  };
}

function temporaryParent(repo, protect) {
  const { user, codex, claude } = runtimePaths();
  const roots = [repo, codex, claude, path.join(user, ".agents")];
  if (protect) {
    for (const file of [path.join(codex, "AGENTS.md"), path.join(claude, "CLAUDE.md")]) {
      if (fs.existsSync(file)) roots.push(path.dirname(fs.realpathSync(file)));
    }
    for (const base of [codex, claude]) roots.push(path.join(base, "plugins/cache/organon"));
    roots.push(path.join(user, ".agents/tools/java-formatter"));
  }
  return trialParent(os.tmpdir(), roots);
}

// The protected mode uses a TOML parser rather than guessing table boundaries.
// Return only the local marketplace and flag. Never echo TOML or parser errors.
function codexRegistration(bytes) {
  const result = spawnSync("python3", ["-I", "-S", "-B", "-c", [
    "import sys, json, tomllib",
    "cfg = tomllib.load(sys.stdin.buffer)",
    "market = cfg['marketplaces']['organon']",
    "enabled = cfg['plugins']['organon@organon']['enabled']",
    "print(json.dumps([market['source_type'], market['source'], enabled]))",
  ].join("\n")], { input: bytes, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
  if (result.status !== 0) throw new Error("Cannot verify Codex registration (requires Python 3.11+ and valid TOML)");
  return JSON.parse(result.stdout);
}

function checkRegistration({ source, codex, claude, codexMarket, claudeMarket, installs, claudeFlag }) {
  const [type, codexSource, codexFlag] = codexMarket;
  if (typeof codexFlag !== "boolean" || typeof claudeFlag !== "boolean") {
    throw new Error("Cannot establish both Organon enablement flags");
  }
  if (type !== "local" || claudeMarket?.source !== "directory" ||
      ![codexSource, claudeMarket.path].every(p => typeof p === "string" &&
        path.isAbsolute(p) && fs.realpathSync(p) === source)) {
    throw new Error("Marketplace does not point to this checkout");
  }
  const cache = runtime => path.join(runtime, "plugins/cache/organon/organon");
  if (!Array.isArray(installs) || installs.length !== 1 || installs[0].scope !== "user" ||
      typeof installs[0].version !== "string" ||
      !/^[0-9][A-Za-z0-9.+-]*$/u.test(installs[0].version) ||
      installs[0].installPath !== path.join(cache(claude), installs[0].version) ||
      !fs.statSync(installs[0].installPath).isDirectory()) {
    throw new Error("Claude installation outside verified cache layout");
  }
  const versions = fs.readdirSync(cache(codex), { withFileTypes: true });
  if (versions.length !== 1 || !versions[0].isDirectory()) {
    throw new Error("Unverified Codex release cache");
  }
  return { codexFlag, claudeFlag };
}

function installedSnapshot(repo) {
  const git = (...args) => execFileSync("git", ["--no-replace-objects", ...args], {
    cwd: repo, encoding: "utf8",
  }).trimEnd();
  const locate = (...args) => git("rev-parse", "--path-format=absolute", ...args);
  const common = locate("--git-common-dir");
  const hooks = locate("--git-path", "hooks");
  const source = fs.realpathSync(repo);
  if (locate("--show-toplevel") !== source) throw new Error("Unexpected source repository");
  // A hooksPath override may point anywhere. Only inspect bounded project hooks.
  if (hooks !== path.join(common, "hooks") && hooks !== path.join(source, "hooks")) {
    throw new Error("Unverified hooks path; review the protection scope first");
  }

  if (common !== path.join(source, ".git") || locate("--git-dir") !== common) {
    throw new Error("Verify the primary checkout, not a linked worktree");
  }
  const { user, codex, claude } = runtimePaths();
  const local = ["AGENTS.md", "CLAUDE.md", "CONTEXT.md", "USER-AGENT-RULES.md",
    ".agents/plugins", ".claude-plugin", ".codex-plugin", "plugins/organon", "tools",
    "scripts/install-plugin.cjs", "scripts/install-agent-tools.cjs"];
  const entries = inventory([
    ...local.map(name => ["source/" + name, path.join(source, name)]),
    ["git/config", path.join(common, "config")],
    ["git/worktree-config", locate("--git-path", "config.worktree")],
    ["git/default-hooks", path.join(common, "hooks")],
    ["git/effective-hooks", hooks],
    ["codex/config", path.join(codex, "config.toml")],
    ["codex/hooks", path.join(codex, "hooks.json")],
    ["codex/rules", path.join(codex, "AGENTS.md"), "file"],
    ["claude/config", path.join(claude, "settings.json")],
    ["claude/registry", path.join(claude, "plugins/installed_plugins.json")],
    ["claude/marketplaces", path.join(claude, "plugins/known_marketplaces.json")],
    ["claude/rules", path.join(claude, "CLAUDE.md"), "file"],
    ["claude/cache", path.join(claude, "plugins/cache/organon")],
    ["codex/cache", path.join(codex, "plugins/cache/organon")],
    ["formatter", path.join(user, ".agents/tools/java-formatter"), "directory"],
  ]);
  // Read only the two native user-scope switches. Missing or ambiguous state
  // is not evidence of a disabled plugin. Never log configuration text.
  const read = (key, file) => {
    const bytes = fs.readFileSync(file);
    if (hash(bytes) !== entries[key].sha256) throw new Error("Unstable " + key);
    return bytes.toString("utf8");
  };
  function json(key, file) {
    try { return JSON.parse(read(key, file)); }
    catch { throw new Error("Cannot verify " + key); }
  }
  const marketplace = json("claude/marketplaces", path.join(claude, "plugins/known_marketplaces.json"));
  const registry = json("claude/registry", path.join(claude, "plugins/installed_plugins.json"));
  const settings = json("claude/config", path.join(claude, "settings.json"));
  const flags = checkRegistration({
    source, codex, claude, codexMarket: codexRegistration(read("codex/config", path.join(codex, "config.toml"))),
    claudeMarket: marketplace.organon?.source, installs: registry.plugins?.["organon@organon"],
    claudeFlag: settings.enabledPlugins?.["organon@organon"],
  });
  entries["codex/config"].enabled = flags.codexFlag;
  entries["claude/config"].enabled = flags.claudeFlag;
  return entries;
}

// This rehearsal uses only exported blobs. Reject linked worktrees as well as
// ordinary Git checkouts above the export. No Git command runs inside it.
function verifyExport(root) {
  const dir = fs.lstatSync(root);
  if (!dir.isDirectory() || dir.uid !== process.getuid() || (dir.mode & 0o077) ||
      fs.realpathSync(root) !== root) throw new Error("Unsafe profile root");
  verifyGitBoundary(root);
}

function verifyGitBoundary(root) {
  for (let current = root; ; current = path.dirname(current)) {
    const present = name => fs.lstatSync(path.join(current, name), { throwIfNoEntry: false });
    if (present(".git") || (present("HEAD") && present("objects") && present("refs"))) {
      throw new Error("Export would discover Git metadata");
    }
    if (current === path.dirname(current)) break;
  }
}

// Always check again, including failed or interrupted child processes. A
// difference proves drift, not who caused it. This tool never restores files.
function guardedRun(capture, run) {
  const before = capture();
  try {
    run();
  } finally {
    const after = capture();
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    const changed = [...keys].filter(key => !isDeepStrictEqual(before[key], after[key]));
    if (changed.length) {
      const error = new Error("Protected state changed; stop and investigate: " + changed.join(", "));
      error.code = "TRIAL_DRIFT";
      error.changed = changed;
      throw error;
    }
  }
  return { entries: before, sha256: hash(JSON.stringify(before)), unchanged: true };
}

module.exports = { inventory, installedSnapshot, temporaryParent, trialParent, verifyExport,
  guardedRun, codexRegistration, checkRegistration };
