#!/usr/bin/env node
"use strict";

// Read immutable inputs. The operator supplies reviewed evidence, never a publication grant.
const fs = require("node:fs");
const path = require("node:path");
const { profile } = require("./baselines.cjs");
const { changes, identities, checkTag, sha } = require("./release-gate/git.cjs");

const root = path.resolve(__dirname, "..");
const manifests = ["codex", "claude"].map(host => "plugins/organon/." + host + "-plugin/plugin.json");
const entry = /^plugins\/organon\/skills\/([^/]+)\/(.+)$/;
const header = text => /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)?.[1];

function select(files, read) {
  const checks = new Set(["scope", "engineering", "ci", "privacy", "recovery-point"]);
  const removed = new Set(files.filter(f => f.status === "D" && f.path.endsWith("/SKILL.md"))
    .map(f => entry.exec(f.path)?.[1]));
  for (const {path: file, status, from, to} of files) {
    const modified = status === "M" && from === to;
    if (file.startsWith("plugins/organon/")) checks.add("load-both");
    const match = entry.exec(file);
    if (match) {
      const [, skill, part] = match;
      if (removed.has(skill)) {
        checks.add("discovery/" + skill);
        checks.add("handoff");
        checks.add("independent");
        continue;
      }
      checks.add("task/" + skill);
      if (part === "SKILL.md") {
        const next = modified && header(read("after", file));
        if (!next || next !== header(read("before", file))) checks.add("discovery/" + skill);
      } else if (part.startsWith("agents/")) checks.add("discovery/" + skill);
      else if (!/^references\/[^/]+\.md$/.test(part)) checks.add("scope-review");
      if (/handoff|trail/.test(part)) checks.add("handoff");
      if (!modified || /formal|protocol|permission|privacy|guard|security|ledger|scope/.test(part))
        checks.add("independent");
    } else if (manifests.includes(file)) {
      const metadata = side => {
        const {version, ...fields} = JSON.parse(read(side, file));
        return JSON.stringify(fields);
      };
      if (!modified || metadata("before") !== metadata("after")) {
        checks.add("discovery/plugin");
        checks.add("installation");
      }
    } else if (/^(README(?:\.zh-CN)?\.md|architecture\/.*\.md|tools\/.*\/README\.md)$/.test(file)) {
      checks.add("docs");
    } else if (file === "scripts/baselines.cjs") {
      checks.add("installation");
      checks.add("controls");
    } else if (/^(scripts\/(install|host-rules|plugin-cache|codex-market|.*installation)|tools\/(git-hooks|repo-gates)\/|MIGRATION\.md|\.agents\/|\.claude-plugin\/|plugins\/organon\/hooks)/.test(file)) {
      checks.add("installation");
    } else if (/^(evals\/|scripts\/(assert-|contract-|check-|release-|gate\.)|tests\/|\.github\/workflows\/)/.test(file)) {
      checks.add("controls");
    } else checks.add("scope-review");
  }
  if (files.some(f => /^(AGENTS\.md|MAINTENANCE\.md|scripts\/release-|tools\/session-filter\/|evals\/compatibility\/)/.test(f.path)))
    checks.add("independent");
  if (checks.has("installation")) {
    checks.add("load-both");
    checks.add("independent");
  }
  return [...checks].sort();
}

function prepare(head) {
  const {revision: base, plugin} = profile().shipping;
  const files = changes(base, head, root);
  if (!files.length) throw Error("No changes from the registered release");
  const before = new Map(), after = new Map();
  if (identities(base, root, before).product !== plugin) throw Error("Registered baseline mismatch");
  const ids = identities(head, root, after);
  const [a,b] = manifests.map(file => JSON.parse(after.get(file)));
  if (a.name !== "organon" || b.name !== a.name || a.version !== b.version || !/^\d+\.\d+\.\d+$/.test(a.version))
    throw Error("Invalid or inconsistent plugin manifests");
  const prior = JSON.parse(before.get(manifests[0])).version.split(".").map(Number);
  const delta = a.version.split(".").map((n,i) => Number(n) - prior[i]).find(n => n !== 0);
  if (files.some(f => f.path.startsWith("plugins/organon/")) && !(delta > 0))
    throw Error("Changed plugin needs a newer version than the registered release");
  checkTag(root, head, a.version);
  const checks = select(files, (side,file) => (side === "before" ? before : after).get(file));
  const policy = sha(JSON.stringify(["scripts/release-check.cjs","scripts/release-gate/git.cjs",
    "scripts/baselines.cjs","MAINTENANCE.md","evals/regression/core.md"].map(f => sha(fs.readFileSync(path.join(root,f))))));
  return {head,base,version:a.version,product:ids.product,policy,checks};
}

function template(plan) {
  return {...plan, checks:Object.fromEntries(plan.checks.map(id => [id,{state:"PENDING", evidence:"",sha256:""}]))};
}

// A receipt is a reviewed local file relative to this private record. No URLs are fetched.
function assess(plan, report, dir) {
  for (const key of ["head","base","version","product","policy"])
    if (plan[key] !== report[key]) throw Error("Stale record: " + key);
  const rows = report.checks;
  if (!rows || typeof rows !== "object" || Array.isArray(rows) || Object.keys(rows).some(k=>!plan.checks.includes(k))) throw Error("Unexpected checks");
  const failures = [], pending = [];
  for (const id of plan.checks) {
    const row = rows[id];
    if (row?.state === "FAIL") failures.push(id);
    else if (row?.state !== "PASS" || !row.evidence || !row.sha256 || !validReceipt(dir,row)) pending.push(id);
  }
  return {state:failures.length ? "FAIL" : pending.length ? "PENDING" : "READY_FOR_REVIEW", failures,pending};
}

function validReceipt(dir, row) {
  try {
    if (typeof row.evidence !== "string" || path.isAbsolute(row.evidence) || row.evidence.split(/[\\/]/).includes("..")) return false;
    const file = fs.realpathSync(path.resolve(dir,row.evidence));
    const rel = path.relative(fs.realpathSync(dir),file);
    if (!rel || rel.startsWith("..") || path.isAbsolute(rel) || !fs.statSync(file).isFile()) return false;
    const bytes = fs.readFileSync(file);
    return bytes.length > 0 && sha(bytes) === row.sha256;
  } catch { return false; }
}

function parseRecord(text) {
  const raw = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trimEnd();
  const parsed = JSON.parse(raw);
  if (JSON.stringify(parsed,null,2) !== raw) throw Error("Keep the generated JSON format and unique keys");
  return parsed;
}

if (require.main === module) {
  try {
    const [, , head, record] = process.argv;
    if (!head || process.argv.length > 4) throw Error("Usage: node scripts/release-check.cjs FULL_COMMIT [record.json]");
    const plan = prepare(head);
    if (!record) console.log(JSON.stringify(template(plan),null,2));
    else {
      const parsed = parseRecord(fs.readFileSync(record, "utf8"));
      const result = assess(plan, parsed, path.dirname(record));
      console.log(JSON.stringify(result,null,2));
      if (result.state !== "READY_FOR_REVIEW") process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
module.exports = {select, prepare, template, assess, parseRecord};
