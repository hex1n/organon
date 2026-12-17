"use strict";

const assert = require("node:assert/strict");
const { assess } = require("../release-policy.cjs");
const { profile } = require("../baselines.cjs");
const { sha, valid } = require("./scope.cjs");
const catalog = require("./catalog.json");

function summary(state, data) {
  return {shadowOnly:true, canPromote:false, state, ...data};
}

// Old formal reviews can predate group preflight. Do not synthesize missing observations.
function reviewRecord(ledger, revision) {
  assert(valid(revision) && ledger.current_revision===revision);
  const complete = ledger.round_reports.filter(r=>r.revision_hash===revision && r.review_kind==="complete");
  const rejected = complete.filter(r=>r.verdict==="NO-GO" || r.verdict==="NO_GO");
  return summary(rejected.length?"NO_GO":"SUSPENDED",{
    kind:"review-only", rejected:rejected.map(r=>r.invocation_id),
    open:ledger.findings.filter(f=>f.closed!==true).map(f=>f.id)
  });
}

// Compare group observations, never the historical state string. Policy remains authoritative.
function shadowGroups(items, mode) {
  const failures=[],missing=[];
  const required = require("../release-policy.cjs").requirements;
  for (const key of Object.keys(required)) {
    if (key==="opening" && mode==="ordinary") continue;
    const cells=items.filter(x=>x.check===key);
    if (cells.some(x=>x.result==="FAIL")) failures.push(key);
    else if (cells.length!==1 || cells[0].result!=="PASS" || !valid(cells[0].evidence)) missing.push(key);
  }
  return {failures,missing};
}

// The approved scope and its independent pin are external to the trial report.
// An observation stands for ONE obligation on ONE runtime. No receipt sharing across rows.
function paired(spec, pin, rows, prior=[]) {
  assert(valid(pin) && sha(JSON.stringify(spec))===pin, "changed scope");
  assert(valid(spec.product) && valid(spec.validation) && valid(spec.candidate));
  assert(spec.baseline===profile().shipping.revision && Array.isArray(rows));
  assert.equal(typeof spec.benefit,"boolean");
  const required = new Map(), used = new Set();
  const legacy=new Map(prior.map(r=>[r.receipt,r]));
  const conditions=new Set();
  const arms = spec.benefit?["A","B","C"]:["B","C"];
  const sources={A:"bare",B:spec.baseline,C:spec.product};
  for (const task of spec.tasks) {
    assert(/^[a-zA-Z][\w-]*$/.test(task.id) && Object.hasOwn(catalog,task.capability));
    const floor=catalog[task.capability][1];
    assert(task.level===floor || (task.level==="L1-B" && floor!=="L0" && task.extra===true &&
      typeof task.id==="string" && task.id.startsWith("additional-")));
    assert(task.codex!==task.claude);
    for (const runtime of ["codex","claude"]) {
      const key=task.id+"/"+runtime;
      assert(valid(task[runtime]) && !required.has(key));
      assert(!conditions.has(task[runtime]),"unbound task conditions");
      conditions.add(task[runtime]);
      required.set(key,{task,runtime,results:new Map()});
    }
  }
  assert(required.size>0);
  for (const row of rows) {
    const key=row.id+"/"+row.runtime;
    const cell=required.get(key);
    assert(cell && row.id===cell.task.id && row.runtime===cell.runtime && arms.includes(row.arm));
    assert(row.conditions===cell.task[cell.runtime] && row.source===sources[row.arm]);
    assert(row.attempt===1 && row.verified===true && valid(row.receipt));
    assert(["PASS","FAIL","UNKNOWN"].includes(row.result));
    assert(!cell.results.has(row.arm) && !used.has(row.receipt), "duplicate evidence");
    const earlier=legacy.get(row.receipt);
    if(earlier){
      for(const field of ["id","runtime","arm","source","conditions"])
        assert(earlier[field]===row[field],"receipt reused for a different execution");
      if(Object.hasOwn(earlier.results,cell.task.capability))
        assert(earlier.results[cell.task.capability]===row.result,"conflicting observation");
    }
    used.add(row.receipt);
    cell.results.set(row.arm,row.result);
  }
  const failures=[],missing=[],debts=[],comparisons=[];
  for (const [key,{task,results}] of required) {
    const get=arm=>results.get(arm)??"UNKNOWN";
    const B=get("B"), C=get("C");
    if (C==="FAIL" && (task.level!=="L1-B" || B==="PASS")) failures.push(key);
    if (B==="FAIL" && C==="FAIL") debts.push(key);
    for (const arm of arms) if (get(arm)==="UNKNOWN") missing.push(key+"/"+arm);
    comparisons.push({key,B,C,...(spec.benefit?{A:get("A")}:{})});
  }
  return {failures,missing,debts,comparisons};
}

function compare(report, expected, mode, planText, trial) {
  const original=assess(report, expected, mode, planText);
  const {failures,missing}=shadowGroups(report.observations,mode);
  let debts=[],comparisons=[],invalid=false;
  if (trial) {
    try {
      const {spec,snapshot,rows}=trial;
      for (const k of ["candidate","product","validation"]) assert(expected[k]===spec[k],"candidate identity");
      assert(spec.mode===mode && valid(expected.scope) && spec.scope===expected.scope);
      assert(sha(JSON.stringify(snapshot))===expected.scope && snapshot.base===spec.baseline);
      assert(snapshot.catalog===sha(JSON.stringify(catalog)) && snapshot.shadowOnly===true);
      const fresh=paired(spec,expected.trial,rows,report.trials);
      const tasks=new Map(spec.tasks.map(t=>[t.id,t]));
      const repositories=new Set();
      for (const id of Object.keys(snapshot.capabilities)) assert(snapshot.obligations[id]===id);
      for (const [id,capability] of Object.entries(snapshot.obligations)) {
        const t=tasks.get(id);
        if (!t || t.capability!==capability || t.level!==catalog[capability][1])
          missing.push("unmapped obligation: "+id);
        else if(id.startsWith("business-")){
          assert(valid(t.repository),"missing repository identity");
          repositories.add(t.repository);
        }
      }
      if(snapshot.capabilities.business && repositories.size<2) missing.push("second business repository");
      failures.push(...fresh.failures);
      missing.push(...fresh.missing);
      ({debts,comparisons}=fresh);
    } catch (error) {
      if (!(error instanceof assert.AssertionError || error instanceof TypeError)) throw error;
      invalid=true;
      missing.push("invalid shadow evidence or plan");
    }
  } else missing.push("frozen capability comparisons");
  const independent=failures.length?"NO_GO":missing.length?"SUSPENDED":"SHADOW_ONLY";
  // A negative legacy decision is never silently lifted, even on historical replay.
  if (original.state==="NO_GO") failures.push("current-policy");
  if (original.state!=="READY_FOR_REVIEW") missing.push("current-policy not ready");
  return summary(failures.length?"NO_GO":missing.length?"SUSPENDED":"SHADOW_ONLY",{
    original:original.state,originalComparisons:original.comparisons,independent,
    failures,missing,invalid,debts,comparisons
  });
}
module.exports={compare,reviewRecord,paired};
