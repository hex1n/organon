"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { releases } = require("./baselines.cjs");
const { codexRegistration, claudeState, samePath, matchesCodexMarket } = require("./install-plugin.cjs");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

// Include directories and all file bytes, even untracked files. No Git filters.
function inventory(dir, objects, { skipTests = false } = {}) {
  if (!fs.lstatSync(dir).isDirectory()) throw Error("Not a plugin directory");
  const paths = fs.readdirSync(dir, { recursive: true }).map(p => p.split(path.sep).join("/")).sort();
  const rows = paths.filter(name => !skipTests || !name.split("/").includes("tests")).map(name => {
    const file = path.join(dir, name);
    const st = fs.lstatSync(file);
    if (st.isDirectory()) return [name, null];
    if (!st.isFile()) throw Error("Unsupported plugin entry");
    const bytes = fs.readFileSync(file);
    if (objects) objects.set(name, createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex"));
    return [name, sha(bytes)];
  });
  return sha(JSON.stringify(rows));
}

function identify(root) {
  const info = { root, status: "UNKNOWN" };
  try {
    if (!root || !path.isAbsolute(root) || !fs.existsSync(path.join(root, ".git"))) return info;
    const git = (...args) => execFileSync("git", ["--no-replace-objects", "-C", root, ...args], {
      encoding: "utf8", stdio: ["ignore","pipe","ignore"], timeout: 60_000,
      env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))), GIT_NO_LAZY_FETCH: "1" }
    });
    if (!samePath(git("rev-parse","--show-toplevel").trim(), root)) return info;
    info.revision = git("rev-parse","--verify","HEAD").trim();
    if (!/^[a-f0-9]{40}$/.test(info.revision)) return info;
    const source = path.join(root, "plugins", "organon");
    const objects = new Map();
    info.plugin = inventory(source, objects);
    const [a,b] = ["claude","codex"].map(host =>
      JSON.parse(fs.readFileSync(path.join(source, "." + host + "-plugin", "plugin.json"))));
    info.version = a.version;
    const blobs = git("ls-tree", "-rz", info.revision + ":plugins/organon").split("\0").filter(Boolean);
    const release = Object.entries(releases).find(([,value]) => value.revision === info.revision);
    const matches = blobs.length === objects.size && blobs.every(row => {
      const match = /^100(?:644|755) blob ([0-9a-f]{40})\t(.+)$/u.exec(row);
      return match && objects.get(match[2]) === match[1];
    });
    if (!matches || a.name !== "organon" || b.name !== a.name || a.version !== b.version ||
        typeof a.version !== "string" || !/^\d+\.\d+\.\d+$/.test(a.version) ||
        (release && (release[0] !== "v" + a.version || release[1].plugin !== info.plugin)))
      return { ...info, status: "DRIFT", reason: "source differs from revision or manifests" };
    return { ...info, status: release ? "RELEASE" : "DEVELOPMENT" };
  } catch (error) {
    const reason = error.code === "ETIMEDOUT" ? "Git identity check timed out after 60 s"
      : "cannot verify Git source or plugin inventory";
    return { ...info, reason };
  }
}

function identities(home, report) {
  const rows = [];
  const codex = codexRegistration(home);
  if (codex.unknown || codex.registered || codex.registeredPath) {
    const root = codex.registeredPath;
    let source = { status: "UNKNOWN" };
    if (!codex.unknown && root && path.isAbsolute(root)) {
      if (codex.market === "organon" && !fs.existsSync(path.join(root, ".git")) &&
          fs.existsSync(path.join(root, ".agents/plugins/marketplace.json")))
        source = require("./codex-market.cjs").inspectExport(root);
      else {
        source = identify(root);
        if (source.status !== "UNKNOWN" && !matchesCodexMarket(root, codex.market))
          Object.assign(source, { status: "DRIFT", reason: "checkout marketplace differs from registration" });
      }
    }
    const row = { runtime: "codex", market:codex.market, verification: "cache", enabled: codex.enabled, ...source };
    const base = path.join(home, ".codex/plugins/cache", codex.market ?? "organon", "organon");
    if (codex.unknown || !codex.registered || !["RELEASE","DEVELOPMENT"].includes(row.status)) {
      if (codex.unknown || !codex.registered) Object.assign(row, { status:"UNKNOWN", reason:codex.unknown ? "unrecognized configuration" : "plugin not registered" });
    } else {
      try {
        const entries = fs.readdirSync(base);
        if (entries.length !== 1 || entries[0] !== row.version) throw Error();
        row.loadedPlugin = inventory(path.join(base, row.version));
        if (row.loadedPlugin !== row.plugin) Object.assign(row, { status:"DRIFT", reason:"cache differs from registered source" });
      } catch {
        Object.assign(row, { status:"UNKNOWN", reason:"missing, unreadable or ambiguous cache" });
      }
    }
    rows.push(row);
  }
  const claude = claudeState(home);
  if (claude?.registeredPath || claude?.installed || report) {
    const source = identify(claude?.registeredPath);
    const row = { runtime:"claude", verification:report ? "runtime" : "registration", ...source };
    if (!report) {
      row.enabled = claude?.enabled;
      if (!claude?.installed) Object.assign(row, { status:"UNKNOWN", reason:"plugin not registered" });
    } else {
      const matches = report.plugins?.filter(p => p?.id === "organon@organon") ?? [];
      if (matches.length !== 1) Object.assign(row, { status:"UNKNOWN", reason:"missing or ambiguous runtime report" });
      else {
        const [entry] = matches;
        row.enabled = entry.enabled;
        row.loadedVersion = entry.readFromFolder ? entry.folderVersion : entry.version;
        const dir = entry.readFromFolder || entry.installPath;
        try {
          if (!dir || !path.isAbsolute(dir) || !row.root || !row.plugin) throw Error();
          row.loadedPlugin = inventory(dir);
          if (entry.errors?.length || row.loadedVersion !== row.version || row.loadedPlugin !== row.plugin ||
              (entry.readFromFolder && !samePath(dir, path.join(row.root,"plugins/organon"))))
            Object.assign(row,{ status:"DRIFT", reason:"runtime differs from registered source" });
        } catch { Object.assign(row, { status:"UNKNOWN", reason:"unverified load path" }); }
      }
    }
    rows.push(row);
  }
  return rows;
}

module.exports = { identify, identities, inventory };
