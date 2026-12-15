// Recognize entry links and the standalone imports written by the old installer.
// Never execute imports, follow import chains, print rule text or repair host files.
const fs = require("node:fs");
const path = require("node:path");

const legacy = /^(?:user-agent-rules|global-agent-rules)\.md$/i;
const same = (a, b) => process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
const missing = e => e.code === "ENOENT" || e.code === "ENOTDIR";
const remote = value => /^(?:[\\/]{2}|[a-z]+:\/\/)/i.test(value);

function inspectRules(home, root) {
  const issues = [];
  const report = (runtime, state) => { issues.push({ runtime, state }); };
  const targets = new Set();
  function linkTarget(file) {
    const stored = fs.readlinkSync(file);
    if (remote(stored)) throw Error("nonlocal rule target");
    return path.resolve(fs.realpathSync(path.dirname(file)), stored);
  }
  function inspect(runtime, target) {
    // realpath cannot resolve the final missing file. Resolve each link's parent instead.
    for (let depth = 0; depth < 32; depth++) {
      try {
        if (remote(target)) return report(runtime, "unverified");
        if (!fs.lstatSync(target).isSymbolicLink()) break;
        if (depth === 31) return report(runtime, "unverified");
        target = linkTarget(target);
      } catch (error) {
        if (!missing(error)) return report(runtime, "unverified");
        break;
      }
    }
    const key = runtime + ":" + target;
    if (targets.has(key)) return;
    targets.add(key);
    const old = legacy.test(path.basename(target));
    try {
      if (!fs.statSync(target).isFile()) return report(runtime, "unverified");
      if (old) {
        const here = same(fs.realpathSync(path.dirname(target)), fs.realpathSync(root));
        report(runtime, here ? "legacy-present" : "unverified");
        return;
      }
      return target;
    } catch (error) {
      if (!missing(error)) return report(runtime, "unverified");
      if (!old) return report(runtime, "host-broken");
      // A matching basename in another checkout is not proof of ownership.
      try {
        const parent = fs.realpathSync(path.dirname(target));
        if (same(parent, fs.realpathSync(root))) return report(runtime, "legacy-broken");
      } catch {}
      report(runtime, "unverified");
    }
  }
  for (const [runtime, name] of [["codex", "AGENTS.md"], ["claude", "CLAUDE.md"]]) {
    const entry = path.resolve(home, "." + runtime, name);
    if (remote(entry)) { report(runtime, "unverified"); continue; }
    let st;
    try { st = fs.lstatSync(entry); }
    catch (error) {
      if (error.code !== "ENOENT") report(runtime, "unverified");
      continue;
    }
    try {
      const target = st.isSymbolicLink() ? linkTarget(entry) : entry;
      const resolved = inspect(runtime, target);
      if (!resolved || runtime === "codex") continue;
      const file = fs.realpathSync(resolved);
      if (!/^(?:CLAUDE|AGENTS)\.md$/i.test(path.basename(file))) {
        report(runtime, "unverified");
        continue;
      }
      const info = fs.statSync(file);
      if (!info.isFile() || info.size > 1024 * 1024) {
        report(runtime, "unverified");
        continue;
      }
      let fence = "";
      for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
        if (/^(?: {4}|\t)/.test(raw)) continue;
        const line = raw.trim();
        if (fence) {
          if (line.startsWith(fence) && [...line].every(c => c === fence[0])) fence = "";
          continue;
        }
        const marker = /^(?:\x60{3,}|~{3,})/.exec(line);
        if (marker) { fence = marker[0]; continue; }
        if (!line.startsWith("@")) continue;
        const ref = line.slice(1);
        if (/\.md$/i.test(ref)) {
          // Never probe network shares or expand environment substitutions.
          if (remote(ref) || ref.includes("$")) {
            report(runtime, "unverified");
            continue;
          }
          inspect(runtime, ref.startsWith("~/") ? path.resolve(home, ref.slice(2)) : path.resolve(path.dirname(file), ref));
        }
      }
    } catch { report(runtime, "unverified"); }
  }
  return issues;
}

function showRules(issues) {
  for (const { runtime, state } of issues) {
    const hint = state.startsWith("legacy-") ? "Migrate USER-AGENT-RULES.md to host-owned rules; see MIGRATION.md."
      : "Check the host instruction link or import. Organon will not repair it.";
    process.stderr.write(runtime + " rules: " + state + ". " + hint + "\n");
  }
  return !issues.some(r => r.state === "legacy-broken");
}
module.exports = { inspectRules, showRules };
