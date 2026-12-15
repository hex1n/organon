"use strict";

// Local preflight for audited results. Never grants release clearance or starts a trial.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { compareQuality } = require("./quality-policy.cjs");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const digest = s => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const versions = ["product", "validation", "candidate"];
const requirements = Object.freeze({
  access:"L0", sessions:"L0", clearance:"L0", integrity:"L0",
  offline:"L1", historical:"L1", shipping:"L1", consumers:"L1", controls:"L1",
  review:"L1", delivery:"L1", handoff:"L1", crossModule:"L1", recovery:"L1", opening:"L2"
});
const openings = { ordinary:"L2", required:"L1", formal:"L1", access:"L0" };

// Union, not an exemption list. Supply both paths of a rename.
function impact(paths) {
  const checks = new Set();
  for (const name of paths) {
    const entry = /^plugins\/organon\/skills\/([^/]+)\/(.+)$/.exec(name);
    if (entry) {
      checks.add("behavior:" + entry[1]);
      if (entry[2] === "SKILL.md") checks.add("discovery");
    } else if (/^README(?:\.zh-CN)?\.md$/.test(name)) checks.add("docs");
    else if (/^(scripts\/(?:install-|host-rules|(?:assert|contract)-installation)|MIGRATION\.md)/.test(name)) checks.add("recovery");
    else if (/^(evals\/review-output\.cjs|evals\/codex\/(?:selftest|lib\/check|tasks\/[^/]+\/check)\.cjs|scripts\/assert-(behavior|regression)\.mjs)$/.test(name)) checks.add("replay");
    else checks.add("full");
  }
  return [...checks].sort();
}

// A verified receipt can be rescored; never transfer an earlier release verdict.
function replay(before, after, raw) {
  if (!Buffer.isBuffer(raw) || before.verified !== true || sha(raw) !== before.receipt) return "INVALID";
  for (const k of [...versions,"conditions","receipt"]) {
    if (!digest(before[k]) || !digest(after[k])) return "INVALID";
    if (k !== "validation" && k !== "candidate" && before[k] !== after[k]) return "INVALID";
  }
  return before.validation === after.validation ? "RECHECK" : "RESCORE";
}

function assess(report, expected, mode, planText) {
  if (typeof mode !== "string" || !Object.hasOwn(openings,mode)) throw Error("Missing opening contract");
  for (const k of versions) {
    if (!digest(expected[k]) || report[k] !== expected[k]) throw Error("Invalid or stale " + k);
  }
  if (!Array.isArray(report.observations)) throw Error("Expected observation groups");
  const byCheck = new Map();
  for (const row of report.observations) {
    const {check, result, origin, evidence} = row;
    if (typeof check !== "string" || !Object.hasOwn(requirements,check) || byCheck.has(check))
      throw Error("Unknown or duplicate check");
    if (!["product","validator","evidence"].includes(origin) || !["PASS","FAIL","UNKNOWN","N/A"].includes(result))
      throw Error("Invalid observation");
    if (result !== "UNKNOWN" && !digest(evidence)) throw Error("Missing evidence digest");
    // No release-wide mandatory group can be removed by its own report.
    if (result === "N/A" && !(check === "opening" && mode === "ordinary" &&
        typeof row.reason === "string" && row.reason.trim())) throw Error("Unsupported exclusion");
    byCheck.set(check, row);
  }
  const items = Object.keys(requirements).map(check => ({
    ...(byCheck.get(check) || {check, result:"UNKNOWN", origin:"evidence"}),
    level:check === "opening" ? openings[mode] : requirements[check]
  }));
  const mandatory = items.filter(x => x.level !== "L2");
  let comparisons = [];
  if (planText !== undefined || expected.plan !== undefined || report.plan !== undefined || report.trials !== undefined) {
    if (typeof planText !== "string" || sha(planText) !== expected.plan || report.plan !== expected.plan)
      throw Error("Invalid comparison plan pin");
    const plan = JSON.parse(planText);
    if (JSON.stringify(plan) !== planText || plan.mode !== mode || versions.some(k => plan[k] !== expected[k]))
      throw Error("Invalid comparison plan or scope");
    comparisons = compareQuality(plan, report.trials ?? [], digest, expected.replay);
  }
  const blocked = mandatory.some(x => x.result === "FAIL") || comparisons.some(x => x.decision === "BLOCK");
  const incomplete = mandatory.some(x => x.result !== "PASS") || !comparisons.length ||
    comparisons.some(x => x.decision === "UNKNOWN");
  const state = blocked ? "NO_GO" : incomplete ? "SUSPENDED" : "READY_FOR_REVIEW";
  if (expected.replay) {
    return { state: state === "READY_FOR_REVIEW" ? "REPLAY_ONLY" : state,
      replay: expected.replay, historicalState: state, items, comparisons };
  }
  return { state, items, comparisons };
}

if (require.main === module) {
  let problem = "Invalid preflight arguments";
  try {
    const args = process.argv.slice(2);
    const replay = args.length === 7 && args.at(-1) === "--replay=v1.0.0" ? args.pop().slice(9) : undefined;
    if (![4,6].includes(args.length)) throw Error();
    const [product, validation, candidate, mode, file, plan] = args;
    problem = "Invalid report JSON";
    const input = fs.readFileSync(0,"utf8").trim();
    const report = JSON.parse(input);
    problem = "Missing required report fields";
    if (![...versions, "observations", ...(file ? ["plan"] : [])].every(k => Object.hasOwn(report, k))) throw Error();
    problem = "Expected compact report JSON";
    if (file !== undefined && JSON.stringify(report) !== input) throw Error();
    problem = "Cannot read comparison plan";
    const text = file === undefined ? undefined : fs.readFileSync(file,"utf8");
    if (text !== undefined) {
      problem = "Remove trailing newline from comparison plan";
      if (/[\r\n]$/.test(text)) throw Error();
      problem = "Invalid plan JSON";
      JSON.parse(text);
    }
    problem = "Invalid pin, baseline, scope or evidence";
    const result = assess(report, {product,validation,candidate,plan,replay}, mode, text);
    console.log(JSON.stringify(result));
    if (result.state !== "READY_FOR_REVIEW") process.exitCode = 1;
  } catch {
    console.error(problem + "; no decision");
    process.exitCode = 2;
  }
}
module.exports = { assess, impact, replay, requirements };
