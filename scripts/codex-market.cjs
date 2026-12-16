"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { releases } = require("./baselines.cjs");
const { identify, inventory } = require("./installation-identity.cjs");

const file = ".agents/plugins/marketplace.json";
const plugin = "plugins/organon";

function manifest(name, displayName) {
  return JSON.stringify({
    name, interface: { displayName },
    plugins: [{ name: "organon", source: { source: "local", path: "./plugins/organon" },
      policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: "Developer Tools" }]
  }, null, 2) + "\n";
}

const official = manifest("organon", "Organon");

// A Git-free export proves the registered release bytes, not the checkout's history.
function inspectExport(root) {
  const bad = { root, status: "DRIFT", reason: "invalid Codex release export" };
  try {
    for (const dir of [root, path.join(root, ".agents"), path.join(root, ".agents/plugins"), path.join(root, "plugins")])
      if (!fs.lstatSync(dir).isDirectory()) return bad;
    const market = path.join(root, file);
    if (!fs.lstatSync(market).isFile() || fs.readFileSync(market, "utf8") !== official) return bad;
    const digest = inventory(path.join(root, plugin));
    const release = Object.entries(releases).find(([, entry]) => entry.plugin === digest);
    if (!release) return bad;
    const [tag, entry] = release;
    return { root, status: "RELEASE", revision: entry.revision, version: tag.slice(1), plugin: digest, source: "export" };
  } catch { return bad; }
}

function build(source, output) {
  const info = identify(source);
  if (info.status !== "RELEASE") throw Error("Expected a verified release checkout from baselines.cjs");
  const parent = fs.realpathSync(path.dirname(output));
  const target = path.join(parent, path.basename(output));
  const relative = path.relative(fs.realpathSync(source), target);
  if (!relative.startsWith(".." + path.sep) && !path.isAbsolute(relative) && relative !== "..")
    throw Error("Export outside the source checkout");
  fs.mkdirSync(target);
  try {
    const dest = path.join(target, plugin);
    fs.cpSync(path.join(source, plugin), dest, { recursive: true });
    if (inventory(dest) !== info.plugin) throw Error("Plugin changed during export");
    fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    fs.writeFileSync(path.join(target, file), official, { flag: "wx" });
    const result = inspectExport(target);
    if (result.revision !== info.revision) throw Error("Cannot verify exported release");
    return result;
  } catch (error) {
    fs.rmSync(target, { recursive: true, force: true });
    throw error;
  }
}

if (require.main === module) {
  try {
    const [source, output] = process.argv.slice(2);
    if (process.argv.length !== 4 || !source || !output)
      throw Error("Usage: node scripts/codex-market.cjs RELEASE_CHECKOUT NEW_DIRECTORY");
    console.log(JSON.stringify(build(path.resolve(source), path.resolve(output))));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { manifest, build, inspectExport };
