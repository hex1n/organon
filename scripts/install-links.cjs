"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const hosts = [".agents", ".claude", ".codex"];
const names = new Set(("arche diairesis dokimasia euthyna historia horos ichnos kybernesis tekton peira scholion " +
  "design document-api implement investigate review review-sessions").split(" "));
const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });
const fold = file => process.platform === "win32" ? file.toLowerCase() : file;
const key = rows => createHash("sha256").update(JSON.stringify(rows)).digest("hex");

function directories(home) {
  const base = fs.realpathSync(home);
  const result = new Map();
  for (const host of hosts) {
    const from = path.join(base, host, "skills");
    if (!stat(from)) continue;
    const dir = fs.realpathSync(from);
    // Shared .agents/skills is normal. Never move entries out of a foreign tree.
    if (hosts.some(name => fold(path.join(base, name, "skills")) === fold(dir))) result.set(dir, path.basename(path.dirname(dir)));
  }
  return result;
}

function findLinkedSkills(home, roots) {
  const ours = new Set();
  for (const root of roots) {
    const info = stat(root);
    if (info && !info.isDirectory()) continue;
    ours.add(fold(root));
    if (info) ours.add(fold(fs.realpathSync(root)));
  }
  const links = [];
  for (const [dir, runtime] of directories(home)) {
    for (const skill of names) {
      const installPath = path.join(dir, skill);
      const info = stat(installPath);
      if (!info?.isSymbolicLink()) continue;
      const raw = fs.readlinkSync(installPath);
      const target = path.resolve(dir, raw);
      if (path.basename(target) !== skill || !ours.has(fold(path.dirname(target)))) continue;
      if (stat(target)?.isSymbolicLink()) continue;
      if (fs.existsSync(installPath) && fs.realpathSync(installPath) !== fs.realpathSync(target)) continue;
      links.push({ runtime, skill, installPath, target, raw, dev: info.dev, ino: info.ino });
    }
  }
  return links;
}

function move(links, home, token, apply, rescan) {
  for (const row of links) console.log(row.installPath + " -> " + row.raw);
  if (!links.length) return console.log("No matching legacy links.");
  const pin = key(links);
  console.log("Uninstalled hosts lose these skills until plugin installation or link restoration.");
  if (!apply) return console.log("Repeat --unlink-legacy with --apply --confirm=" + pin);
  if (token !== pin) throw Error("Missing or changed plan. Preview --unlink-legacy again.");
  const backup = fs.mkdtempSync(path.join(fs.realpathSync(home), ".organon-legacy-"));
  const id = path.basename(backup).slice(-6);
  const recovery = "--restore-legacy=" + id;
  console.log("Backup: " + backup + ". Restore with " + recovery + " then repeat with --apply.");
  const moved = [];
  try {
    for (const row of links) {
      if (key(rescan().filter(x => x.installPath === row.installPath)) !== key([row]))
        throw Error("Link changed: " + row.installPath);
      const parked = path.join(backup, row.runtime + "-" + row.skill);
      fs.renameSync(row.installPath, parked);
      moved.push({ ...row, parked });
      const info = stat(parked);
      if (info.dev !== row.dev || info.ino !== row.ino || !info.isSymbolicLink() || fs.readlinkSync(parked) !== row.raw)
        throw Error("Unexpected entry retained in " + backup);
    }
    if (rescan().length) throw Error("Link set changed during cleanup");
  } catch (error) {
    for (const row of moved.reverse()) {
      try {
        if (!directories(home).has(path.dirname(row.installPath)) || fs.readlinkSync(row.parked) !== row.raw) throw Error();
        // Never replace a new owner, even if one appears while compensating.
        fs.symlinkSync(row.raw, row.installPath, process.platform === "win32" ? "junction" : "dir");
      } catch {
        console.error("Rollback incomplete; inspect " + backup + " before " + recovery);
      }
    }
    throw error;
  }
}

function restore(home, id, apply) {
  if (!/^[a-zA-Z0-9]{6}$/.test(id)) throw Error("Invalid legacy backup id");
  const backup = path.join(fs.realpathSync(home), ".organon-legacy-" + id);
  if (!stat(backup)?.isDirectory()) throw Error("Missing legacy backup directory");
  const dirs = directories(home);
  const pending = [];
  for (const name of fs.readdirSync(backup)) {
    const host = hosts.find(h => name.startsWith(h + "-"));
    const skill = host && name.slice(host.length + 1);
    const parked = path.join(backup, name);
    const dir = [...dirs.keys()].find(d => dirs.get(d) === host);
    if (!dir || !names.has(skill) || !stat(parked)?.isSymbolicLink()) throw Error("Unexpected backup entry: " + name);
    const file = path.join(dir, skill);
    const raw = fs.readlinkSync(parked);
    const current = stat(file);
    if (current?.isSymbolicLink() && fs.readlinkSync(file) === raw) continue;
    if (current) throw Error("Will not overwrite " + file);
    console.log("Restore " + file + " -> " + raw);
    pending.push({ file, raw });
  }
  // Keep the backup; exclusive creation makes interrupted restores retryable.
  if (apply) for (const { file, raw } of pending) {
    if (!directories(home).has(path.dirname(file))) throw Error("Changed runtime directory");
    fs.symlinkSync(raw, file, process.platform === "win32" ? "junction" : "dir");
  }
}

module.exports = { findLinkedSkills, move, restore };
