#!/usr/bin/env node

const fs = require("node:fs");
const os = require("node:os");
const { inspectRules, showRules } = require("./host-rules.cjs");
const path = require("node:path");

const { classify, linkSkill, samePath } = require("./install-plugin.cjs");

const ROOT = path.join(__dirname, "..");
// User instructions are not installation assets.
const ASSET_SPECS = [
  { name: "java-formatter", source: ["tools", "java-formatter"], install: [".agents", "tools", "java-formatter"] },
  { name: "repo-gates", source: ["tools", "repo-gates"], install: [".agents", "tools", "repo-gates"] },
  { name: "git-hooks", source: ["tools", "git-hooks"], install: [".agents", "tools", "git-hooks"] },
];
// Earlier installs wrote a global Stop handler, a separate Scholion tool link,
// and the long-run / run-queued links to the removed tools/long-run.
const RETIRED_LINKS = [
  { source: ["plugins", "organon", "skills", "scholion"], install: [".agents", "tools", "scholion"] },
  { source: ["tools", "long-run"], install: [".agents", "tools", "long-run"] },
  { source: ["tools", "long-run"], install: [".agents", "tools", "run-queued"] },
];
function isRetiredToolLink(installPath, sourceDir) {
  try {
    const storedTarget = fs.readlinkSync(installPath);
    const target = path.resolve(fs.realpathSync(path.dirname(installPath)), storedTarget);
    if (samePath(target, sourceDir)) return true;
    // Resolve directory aliases while the removed skill itself is dangling.
    const targetParent = fs.realpathSync(path.dirname(target));
    const sourceParent = fs.realpathSync(path.dirname(sourceDir));
    return samePath(path.join(targetParent, path.basename(target)), path.join(sourceParent, path.basename(sourceDir)));
  } catch {
    return false;
  }
}

function planInstall(home = os.homedir(), sourceRoot = ROOT) {
  const assets = ASSET_SPECS.map((spec) => {
    const source = path.join(sourceRoot, ...spec.source);
    const installPath = path.join(home, ...spec.install);
    return { name: spec.name, source, installPath, linkState: classify(installPath, source) };
  });
  const retired = RETIRED_LINKS.map((link) => ({
    installPath: path.join(home, ...link.install),
    source: path.join(sourceRoot, ...link.source),
  })).filter((link) => isRetiredToolLink(link.installPath, link.source)).map((link) => link.installPath);
  return { assets, retired };
}

function applyInstall(plan) {
  for (const asset of plan.assets) {
    if (asset.linkState !== "linked") linkSkill(asset.installPath, asset.source);
  }
  for (const link of plan.retired || []) fs.unlinkSync(link);
}

function main(args) {
  if (!showRules(inspectRules(os.homedir(), ROOT))) {
    process.exitCode = 1;
    return;
  }
  const apply = args.includes("--apply");
  const plan = planInstall();
  for (const asset of plan.assets) {
    const linkVerb = asset.linkState === "linked" ? "keep link" : "link";
    process.stdout.write((apply ? "DO " : "would ") + linkVerb + ": " + asset.installPath + "\n");
  }
  for (const link of plan.retired) {
    process.stdout.write((apply ? "DO " : "would ") + "remove retired link: " + link + "\n");
  }
  if (apply) {
    applyInstall(plan);
    process.stdout.write("applied: portable tool links only. Runtime hooks and rules are unchanged.\n");
  } else {
    process.stdout.write("re-run with --apply to install\n");
  }
}

// require.main is a module identity, not a path comparison, so it stays correct
// when this script is reached through a symlink or junction, and on Windows,
// where drive-letter casing and MSYS path translation make any
// argv-versus-module-URL comparison unreliable. The ESM form this replaced
// silently exited 0 without running, which for a gate or an installer is the
// worst failure available.
if (require.main === module) main(process.argv.slice(2));

module.exports = { planInstall, applyInstall };
