"use strict";

// Compare independently audited first attempts. The caller owns the external plan pin.
const assert = require("node:assert/strict");
const { profile } = require("./baselines.cjs");
const { runtimes } = require("../evals/regression/check.cjs");

const key = s => typeof s === "string" && /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(s);
const record = x => x && Object.getPrototypeOf(x) === Object.prototype;
function fields(obj, names) {
  assert(record(obj));
  assert.deepEqual(Object.keys(obj).sort(), [...names].sort());
}

function delta(current, prior) {
  if (current === "UNKNOWN" || prior === "UNKNOWN") return "UNKNOWN";
  if (current === prior) return current === "PASS" ? "BOTH_PASS" : "BOTH_FAIL";
  return current === "PASS" ? "GAIN" : "LOSS";
}

function compareQuality(plan, trials, digest, replay) {
  if (replay !== undefined && replay !== "v1.0.0") throw Error("Unknown replay profile");
  const { tag, shipping } = profile(replay);
  fields(plan, ["product", "validation", "candidate", "mode", "cases", ...(replay ? [] : ["baseline"])]);
  if (!replay) assert.equal(plan.baseline, tag);
  assert(Array.isArray(plan.cases) && plan.cases.length && Array.isArray(trials));
  const sources = { A:"bare", B:shipping.revision, C:plan.product };
  const pairs = new Map();
  for (const task of plan.cases) {
    fields(task, ["id", "conditions", "obligations"]);
    fields(task.conditions, runtimes);
    assert(new Set(Object.values(task.conditions)).size === runtimes.length, "Conditions must bind the runtime");
    assert(key(task.id) && record(task.obligations) && Object.keys(task.obligations).length);
    for (const [name, level] of Object.entries(task.obligations)) {
      assert(key(name) && ["L1-A","L1-B"].includes(level));
    }
    for (const runtime of runtimes) {
      const id = runtime + "/" + task.id;
      assert(!pairs.has(id) && digest(task.conditions[runtime]));
      pairs.set(id, { task, runtime, arms:new Map() });
    }
  }

  const receipts = new Set();
  for (const row of trials) {
    fields(row, ["runtime","id","arm","source","conditions","attempt","receipt","verified","results"]);
    assert(key(row.runtime) && key(row.id) && typeof row.arm === "string" && Object.hasOwn(sources,row.arm));
    const pair = pairs.get(row.runtime + "/" + row.id);
    assert(pair && !pair.arms.has(row.arm));
    assert(row.attempt === 1 && row.verified === true && row.source === sources[row.arm]);
    assert(row.conditions === pair.task.conditions[row.runtime]);
    assert(digest(row.receipt) && !receipts.has(row.receipt));
    receipts.add(row.receipt);
    assert(record(row.results));
    for (const [name, result] of Object.entries(row.results)) {
      assert(Object.hasOwn(pair.task.obligations,name) && ["PASS","FAIL","UNKNOWN"].includes(result));
    }
    pair.arms.set(row.arm, new Map(Object.entries(row.results)));
  }

  const comparisons = [];
  for (const {task, runtime, arms} of pairs.values()) {
    for (const [obligation, level] of Object.entries(task.obligations)) {
      const read = arm => arms.get(arm)?.get(obligation) ?? "UNKNOWN";
      const A = read("A"), B = read("B"), C = read("C");
      const CvsB = delta(C,B);
      const blocked = level === "L1-A" ? C === "FAIL" : CvsB === "LOSS";
      const incomplete = [A,B,C].includes("UNKNOWN");
      comparisons.push({ runtime, id:task.id, obligation, level, A, B, C,
        CvsA:delta(C,A), CvsB, BvsA:delta(B,A),
        decision:blocked ? "BLOCK" : incomplete ? "UNKNOWN" : "NO_BLOCK" });
    }
  }
  return comparisons;
}

module.exports = { compareQuality };
