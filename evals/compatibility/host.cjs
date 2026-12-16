// Exercise the shipping CLIs against private synthetic homes, never a developer's home.
const a = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "../..");

function check() {
  const temp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "organon-rules-"));
  const home = path.join(temp, "home");
  const codex = path.join(home, ".codex/AGENTS.md");
  const claude = path.join(home, ".claude/CLAUDE.md");
  const old = path.join(root, "USER-AGENT-RULES.md");
  const kit = path.join(temp, "agent-kit");
  const shared = path.join(kit, "AGENTS.md");
  const entry = path.join(kit, "CLAUDE.md");
  function run(script, ...args) {
    const env = { ...process.env, HOME: home, USERPROFILE: home, PATH: home };
    delete env.CODEX_HOME; // Use the fixture's default Codex directory, never the caller's.
    const result = spawnSync(process.execPath, [path.join(root, "scripts", script + ".cjs"), ...args], {
      cwd: home, timeout: 15000, encoding: "utf8",
      env
    });
    a.ifError(result.error);
    return result;
  }
  function inspect(status, expected) {
    const result = run("assert-installation-state", "--json");
    a.equal(result.status, status, result.stdout + result.stderr);
    const data = JSON.parse(result.stdout);
    a.equal(data.pass, status === 0);
    a.deepEqual(data.rules.map(r => r.state), expected);
  }
  function blocked() {
    for (const script of ["install-plugin", "install-agent-tools"]) {
      for (const args of [[], ["--apply"]]) {
        const result = run(script, ...args);
        a.equal(result.status, 1, script);
        a.match(result.stderr, /legacy-broken/);
        a.doesNotMatch(result.stdout, /DO |would /);
        a.equal(fs.existsSync(path.join(home, ".agents")), false);
      }
    }
  }
  try {
    for (const f of [codex, claude, shared]) fs.mkdirSync(path.dirname(f), { recursive: true });
    const original = "Private custom rules\n";
    fs.writeFileSync(claude, original + "@" + old.split(path.sep).join("/") + "\r\n");
    blocked();
    inspect(1, ["legacy-broken"]);
    fs.unlinkSync(claude);
    inspect(0, []);
    const custom = original + "See @USER-AGENT-RULES.md for an example.\n~~~\n@" + old + "\n~~~\n    @" + old + "\n";
    fs.writeFileSync(claude, custom);
    fs.writeFileSync(codex, original);
    inspect(0, []);
    a.equal(run("install-agent-tools", "--apply").status, 0);
    a.equal(fs.readFileSync(codex, "utf8"), original);
    a.equal(fs.readFileSync(claude, "utf8"), custom);
    fs.writeFileSync(path.join(temp, "USER-AGENT-RULES.md"), original);
    fs.writeFileSync(claude, "@" + path.join(temp, "USER-AGENT-RULES.md") + "\n");
    inspect(0, ["unverified"]);
    fs.writeFileSync(claude, "@AGENTS.md\n");
    inspect(0, ["host-broken"]);
    if (process.platform !== "win32") {
      fs.writeFileSync(claude, "@../absent/AGENTS.md\n");
      inspect(0, ["host-broken"]);
      fs.writeFileSync(claude, "@~/" + path.relative(home, old) + "\n");
      inspect(1, ["legacy-broken"]);
      fs.unlinkSync(codex);
      fs.unlinkSync(claude);
      fs.symlinkSync("\\\\example.invalid\\share\\CLAUDE.md", claude);
      inspect(0, ["unverified"]);
      fs.unlinkSync(claude);
      const middle = path.join(kit, "shared.md");
      fs.symlinkSync(middle, claude);
      inspect(0, ["host-broken"]);
      fs.symlinkSync("\\\\example.invalid\\share\\CLAUDE.md", middle);
      inspect(0, ["unverified"]);
      fs.unlinkSync(middle);
      fs.unlinkSync(claude);
      fs.symlinkSync(old, middle);
      fs.symlinkSync(middle, codex);
      inspect(1, ["legacy-broken"]);
      fs.unlinkSync(codex);
      fs.symlinkSync(path.join(home, "unrelated.jsonl"), claude);
      fs.writeFileSync(path.join(home, "unrelated.jsonl"), "@" + old);
      inspect(0, ["unverified"]);
      fs.unlinkSync(claude);
      fs.symlinkSync(path.relative(path.dirname(codex), old), codex);
      inspect(1, ["legacy-broken"]);
      const refusal = run("install-plugin", "--apply");
      a.equal(refusal.status, 1);
      a.match(refusal.stderr, /legacy-broken/);
      a.doesNotMatch(refusal.stdout, /DO /);
      a.equal(fs.readlinkSync(codex), path.relative(path.dirname(codex), old));
      fs.unlinkSync(codex);
      fs.writeFileSync(shared, original, { mode: 0o600 });
      fs.writeFileSync(entry, "@AGENTS.md\n");
      fs.symlinkSync(shared, codex);
      fs.symlinkSync(entry, claude);
      inspect(0, []);
      const entryMode = fs.statSync(entry).mode;
      a.equal(run("install-plugin").status, 0);
      a.equal(run("install-agent-tools", "--apply").status, 0);
      a.equal(fs.realpathSync(codex), fs.realpathSync(shared));
      a.equal(fs.readlinkSync(claude), entry);
      a.equal(fs.readFileSync(entry, "utf8"), "@AGENTS.md\n");
      a.equal(fs.statSync(entry).mode, entryMode);
      a.equal(fs.readFileSync(shared, "utf8"), original);
      a.equal(fs.statSync(shared).mode & 0o777, 0o600);
      fs.unlinkSync(shared);
      inspect(0, ["host-broken", "host-broken"]);
      fs.unlinkSync(codex);
      fs.symlinkSync(codex, codex);
      inspect(0, ["unverified", "host-broken"]);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
module.exports = { check };
if (require.main === module) check();
