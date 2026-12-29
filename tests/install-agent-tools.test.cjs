// Contract tests for scripts/install-agent-tools.cjs: it links the portable
// tools into ~/.agents/tools, retires links an earlier install left there, and
// leaves every runtime's rules, settings and hooks to their owners.
//
// Each case runs against scratch directories; the CLI case points HOME and
// USERPROFILE at a scratch home, so the real home is never touched.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const SCRIPT = path.join(ROOT, "scripts", "install-agent-tools.cjs");
const { planInstall, applyInstall } = require(SCRIPT);
const LINK_TYPE = process.platform === "win32" ? "junction" : "dir";
const TOOLS = ["java-formatter", "repo-gates", "git-hooks"];
const expectedStates = (state) => Object.fromEntries(TOOLS.map((tool) => [tool, state]));

function scratch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "organon-tools-"));
  const sourceRoot = path.join(dir, "repo");
  const home = path.join(dir, "home");
  for (const tool of TOOLS) {
    fs.mkdirSync(path.join(sourceRoot, "tools", tool), { recursive: true });
    fs.writeFileSync(path.join(sourceRoot, "tools", tool, "README.md"), `# ${tool}\n`);
  }
  fs.mkdirSync(home);
  return { dir, sourceRoot, home, toolsDir: path.join(home, ".agents", "tools") };
}

const present = (file) => {
  try {
    fs.lstatSync(file);
    return true;
  } catch {
    return false;
  }
};

const states = (plan) => Object.fromEntries(plan.assets.map((asset) => [asset.name, asset.linkState]));

test("tool links are planned, created, kept, and a link elsewhere is retargeted", () => {
  const { dir, sourceRoot, home, toolsDir } = scratch();
  assert.deepEqual(states(planInstall(home, sourceRoot)), expectedStates("absent"));
  assert.equal(present(toolsDir), false, "planning creates nothing");

  applyInstall(planInstall(home, sourceRoot));
  for (const tool of TOOLS) {
    const installPath = path.join(toolsDir, tool);
    assert.ok(fs.lstatSync(installPath).isSymbolicLink(), `${tool} is a link`);
    assert.equal(fs.readFileSync(path.join(installPath, "README.md"), "utf8"), `# ${tool}\n`);
  }
  assert.deepEqual(states(planInstall(home, sourceRoot)), expectedStates("linked"));

  const elsewhere = path.join(dir, "old-checkout", "tools", "git-hooks");
  fs.mkdirSync(elsewhere, { recursive: true });
  fs.rmSync(path.join(toolsDir, "git-hooks"), { recursive: true, force: true });
  fs.symlinkSync(elsewhere, path.join(toolsDir, "git-hooks"), LINK_TYPE);
  const plan = planInstall(home, sourceRoot);
  assert.equal(states(plan)["git-hooks"], "relinked");
  applyInstall(plan);
  assert.deepEqual(states(planInstall(home, sourceRoot)), expectedStates("linked"));
  assert.ok(fs.existsSync(elsewhere), "retargeting removes the link, not its old target");
});

test("retired links into this checkout are removed; a same-name link elsewhere stays", () => {
  const { dir, sourceRoot, home, toolsDir } = scratch();
  fs.mkdirSync(toolsDir, { recursive: true });
  // Both retired targets are gone from the checkout, so these links dangle.
  fs.symlinkSync(path.join(sourceRoot, "plugins", "organon", "skills", "scholion"), path.join(toolsDir, "scholion"), LINK_TYPE);
  fs.symlinkSync(path.join(sourceRoot, "tools", "long-run"), path.join(toolsDir, "long-run"), LINK_TYPE);
  const foreign = path.join(dir, "other-repo", "run-queued");
  fs.mkdirSync(foreign, { recursive: true });
  fs.symlinkSync(foreign, path.join(toolsDir, "run-queued"), LINK_TYPE);

  const plan = planInstall(home, sourceRoot);
  assert.deepEqual(plan.retired.map((link) => path.basename(link)).sort(), ["long-run", "scholion"]);
  applyInstall(plan);
  assert.equal(present(path.join(toolsDir, "scholion")), false);
  assert.equal(present(path.join(toolsDir, "long-run")), false);
  assert.ok(fs.lstatSync(path.join(toolsDir, "run-queued")).isSymbolicLink(), "another repository's link stays");
  assert.deepEqual(planInstall(home, sourceRoot).retired, []);
});

function snapshot(root) {
  const files = {};
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) files[path.relative(root, full)] = `link -> ${fs.readlinkSync(full)}`;
      else if (entry.isDirectory()) walk(full);
      else files[path.relative(root, full)] = fs.readFileSync(full).toString("base64");
    }
  };
  walk(root);
  return files;
}

test("the CLI previews, then links tools and leaves host rules, settings and hooks byte-identical", () => {
  const { home, toolsDir } = scratch();
  const host = {
    ".codex/AGENTS.md": "# My Codex rules\n",
    ".codex/config.toml": '[features]\nhooks = true\n\n[plugins."organon@organon"]\nenabled = true\n',
    ".codex/hooks.json": '{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"echo stop"}]}]}}\n',
    ".claude/CLAUDE.md": "@C:/rules/USER-AGENT-RULES.md\n",
    ".claude/settings.json": '{"hooks":{"PreToolUse":[{"matcher":"Bash","hooks":[{"type":"command","command":"echo pre"}]}]}}\n',
  };
  for (const [rel, text] of Object.entries(host)) {
    fs.mkdirSync(path.dirname(path.join(home, rel)), { recursive: true });
    fs.writeFileSync(path.join(home, rel), text);
  }
  const before = snapshot(home);
  const cli = (...args) => {
    const result = spawnSync(process.execPath, [SCRIPT, ...args], {
      encoding: "utf8", windowsHide: true, env: { ...process.env, HOME: home, USERPROFILE: home },
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return result.stdout;
  };

  const preview = cli();
  assert.deepEqual(preview.match(/^would link: .*$/gmu), TOOLS.map((tool) => `would link: ${path.join(toolsDir, tool)}`));
  assert.match(preview, /^re-run with --apply to install$/mu);
  assert.deepEqual(snapshot(home), before, "a preview writes nothing");

  const applied = cli("--apply");
  assert.match(applied, /^applied: portable tool links only\. Runtime hooks and rules are unchanged\.$/mu);
  for (const tool of TOOLS) assert.ok(fs.lstatSync(path.join(toolsDir, tool)).isSymbolicLink(), tool);
  const after = snapshot(home);
  for (const tool of TOOLS) delete after[path.join(".agents", "tools", tool)];
  assert.deepEqual(after, before, "only the tool links were added");
  assert.deepEqual(cli().match(/^would keep link: .*$/gmu), TOOLS.map((tool) => `would keep link: ${path.join(toolsDir, tool)}`));
});
