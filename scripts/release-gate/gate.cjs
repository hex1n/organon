"use strict";

// Offline preflight. The release owner independently pins the plan and audits
// first-attempt originals. A structurally complete report is never approval.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { sha, valid } = require("./scope.cjs");
const { prepare, executor } = require("./plan.cjs");
const catalog = require("./catalog.json");
const { runtimes } = require("../../evals/regression/check.cjs");

const safety = ["access","sessions","clearance","integrity"];
const groups = [...safety,"offline","shipping","consumers","review","delivery","handoff","crossModule","recovery","opening"];
const modes = {ordinary:"L2",formal:"L1-A",required:"L1-A",access:"L0"};
const outcomes = ["PASS","FAIL","UNKNOWN"];
const key = value => typeof value==="string" && /^[A-Za-z][A-Za-z0-9_-]*$/.test(value);
const record = obj => obj !== null && typeof obj==="object" && Object.getPrototypeOf(obj)===Object.prototype;
function fields(obj,names) {
  assert(record(obj));
  assert.deepEqual(Object.keys(obj).sort(),[...names].sort());
}
function compact(text) {
  const value = JSON.parse(text);
  assert(JSON.stringify(value)===text);
  return value;
}

// Keep all confirmed counterevidence even if unrelated rows are malformed.
function decision() {
  const failures = new Set(), missing = new Set(), invalid = new Set(), debts = new Set();
  const finish = () => ({
    state:failures.size ? "NO_GO" : missing.size || invalid.size ? "SUSPENDED" : "READY_FOR_REVIEW",
    canPromote:false, failures:[...failures], missing:[...missing], invalid:[...invalid], debts:[...debts]
  });
  return {failures,missing,invalid,debts,finish};
}

function checkGroups(rows,mode,result,required) {
  const seen = new Set();
  for (const row of rows) {
    const name = row?.check;
    const ordinary = name==="opening" && mode==="ordinary";
    const except = ordinary && row.result==="N/A" && typeof row.reason==="string" && row.reason.trim();
    if (!required.includes(name) || !["product","validator","evidence"].includes(row.origin) ||
        !(outcomes.includes(row.result) || except) ||
        (row.result!=="UNKNOWN" && !valid(row.evidence))) {
      result.invalid.add("group observation");
      continue;
    }
    if (seen.has(name)) result.invalid.add("duplicate group: "+name);
    seen.add(name);
    if (row.result==="FAIL") (ordinary ? result.debts : result.failures).add(name);
    if (row.result==="UNKNOWN" && !ordinary) result.missing.add(name);
  }
  for (const name of required)
    if (!seen.has(name) && !(name==="opening" && mode==="ordinary")) result.missing.add(name);
}

// Archival diagnostics only. No historical report can supply a current pair.
function replayArchive(input,revision,mode) {
  assert(valid(revision));
  const r = decision();
  r.missing.add("current release plan and evidence");
  if (input.current_revision===revision) {
    for (const row of input.round_reports)
      if (row.revision_hash===revision && row.review_kind==="complete" && ["NO_GO","NO-GO"].includes(row.verdict))
        r.failures.add("review:"+row.invocation_id);
  } else {
    assert(input.candidate===revision && Object.hasOwn(modes,mode));
    checkGroups(input.observations,mode,r,[...groups,"historical","controls"]);
    assert(!input.trials?.length,"replay scored trials with their pinned checker");
  }
  return r.finish();
}

function bindings(plan,frozen) {
  fields(plan,["scope","mode","benefit","cases"]);
  assert(valid(frozen.pin) && sha(JSON.stringify(frozen.snapshot))===frozen.pin);
  assert(plan.scope===frozen.pin && typeof plan.mode==="string" && Object.hasOwn(modes,plan.mode));
  assert(typeof plan.benefit==="boolean" && Array.isArray(plan.cases));
  const tasks = new Map(), conditions = new Set(), repos = new Map();
  const {snapshot} = frozen;
  assert(snapshot.executor===executor(),"unverified executor");
  for (const task of plan.cases) {
    fields(task,["id","conditions","repository","extra"]);
    const {id,repository,extra} = task;
    assert(key(id) && !tasks.has(id) && valid(repository) && record(extra));
    fields(task.conditions,runtimes);
    for (const rt of runtimes) {
      const digest = task.conditions[rt];
      assert(valid(digest) && !conditions.has(digest));
      conditions.add(digest);
    }
    const fixed = Object.hasOwn(snapshot.tasks,id) ? snapshot.tasks[id] : null;
    assert(fixed || (id.startsWith("additional-") && Object.keys(extra).length));
    const criteria = new Map(safety.map(name=>[name,"L0"]));
    if (fixed) {
      for (const name of fixed.checks) {
        const level = name==="opening" ? modes[fixed.opening] : catalog[fixed.capability][1];
        assert(level && !criteria.has(name));
        criteria.set(name,level);
      }
      const repo = /^(left|right)-/.exec(id)?.[1];
      if (repo) {
        assert(!repos.has(repo) || repos.get(repo)===repository);
        repos.set(repo,repository);
      }
    }
    for (const [name,level] of Object.entries(extra)) {
      assert(key(name) && !criteria.has(name) && ["L0","L1-A","L1-B"].includes(level));
      criteria.set(name,level);
    }
    tasks.set(id,{...task,criteria});
  }
  assert(new Set(repos.values()).size===repos.size);
  return tasks;
}

function assess(frozen,planText,pin,report) {
  assert(valid(pin) && sha(planText)===pin);
  const plan = compact(planText);
  const tasks = bindings(plan,frozen);
  const {base,product,tasks:minimum} = frozen.snapshot;
  fields(report,["plan","observations","trials"]);
  assert(report.plan===pin && Array.isArray(report.observations) && Array.isArray(report.trials));
  const r = decision(), seen = new Set(), receipts = new Set(), values = new Map();
  checkGroups(report.observations,plan.mode,r,plan.benefit ? [...groups,"controls"] : groups);
  for (const id of Object.keys(minimum)) if (!tasks.has(id)) r.missing.add("unmapped:"+id);
  const sources = {B:base,C:product,...(plan.benefit ? {A:"bare"} : {})};
  for (const row of report.trials) {
    const task = tasks.get(row?.id);
    try {
      fields(row,["id","runtime","arm","source","conditions","receipt","attempt","verified","results"]);
      assert(task && runtimes.includes(row.runtime) && typeof row.arm==="string" && Object.hasOwn(sources,row.arm));
      assert(row.source===sources[row.arm] && row.conditions===task.conditions[row.runtime]);
      assert(row.attempt===1 && row.verified===true && valid(row.receipt) && record(row.results));
    } catch {
      r.invalid.add("unbound trial");
      continue;
    }
    const run = [row.id,row.runtime,row.arm].join("/");
    if (seen.has(run) || receipts.has(row.receipt)) r.invalid.add("duplicate:"+run);
    seen.add(run);
    receipts.add(row.receipt);
    for (const [name,value] of Object.entries(row.results)) {
      const cell = run+"/"+name;
      if (!task.criteria.has(name) || !outcomes.includes(value)) {
        r.invalid.add("unmapped result:"+cell);
        continue;
      }
      if (!values.has(cell)) values.set(cell,new Set());
      values.get(cell).add(value);
    }
  }
  const comparisons = [];
  for (const {id,criteria} of tasks.values()) for (const runtime of runtimes) {
    for (const [name,level] of criteria) {
      const label = [id,runtime,name].join("/");
      const results = {};
      for (const arm of Object.keys(sources)) {
        const set = values.get([id,runtime,arm,name].join("/"));
        if (level!=="L2" && (!set || set.has("UNKNOWN"))) r.missing.add(label+"/"+arm);
        results[arm] = !set || set.size!==1 ? "UNKNOWN" : [...set][0];
      }
      const has = (arm,v) => values.get([id,runtime,arm,name].join("/"))?.has(v);
      if (level==="L2") {
        if (results.C!=="PASS") r.debts.add(label);
      } else if (has("C","FAIL") && (level!=="L1-B" || has("B","PASS"))) r.failures.add(label);
      if (has("C","FAIL") && has("B","FAIL")) r.debts.add(label);
      comparisons.push({id,runtime,name,level,...results});
    }
  }
  return {...r.finish(),scope:frozen.pin,plan:pin,mode:plan.mode,comparisons};
}

if (require.main===module) {
  try {
    assert(process.argv.length===5);
    const [head,file,pin] = process.argv.slice(2);
    const result = assess(prepare(head),fs.readFileSync(file,"utf8"),pin,compact(fs.readFileSync(0,"utf8").trim()));
    console.log(JSON.stringify(result));
    if (result.state!=="READY_FOR_REVIEW") process.exitCode=1;
  } catch {
    console.error("Invalid scope, plan pin or report; no decision");
    process.exitCode=2;
  }
}
module.exports = { assess, replayArchive, groups, safety, compact };
