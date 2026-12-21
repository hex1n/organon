// Synthetic faults only. This file never runs a model or changes host state.

import assert from "node:assert/strict";
import scope from "./release-gate/scope.cjs";
import gate from "./release-gate/gate.cjs";
import planner from "./release-gate/plan.cjs";

import baselines from "./baselines.cjs";
import { createRequire } from "node:module";
const catalog=createRequire(import.meta.url)("./release-gate/catalog.json");
const {plan,reuse,fingerprint,dimensions,sha}=scope;
const baseline=baselines.profile().shipping.revision;
const ids={product:sha("next"),candidate:sha("candidate"),validation:sha("validator")};
const changes=(...paths)=>paths.map(path=>({path,from:"100644",to:"100644",status:"M"}));
const inc=(...paths)=>plan(changes(...paths),{first:false});
const file=(name,part="SKILL.md")=>"plugins/organon/skills/"+name+"/"+part;

// independent startup floor, complete comparison on first baseline or unknown
{
  assert.equal(plan(changes("README.md")).tier,"G2");
  assert.equal(inc("README.md").tier,"G0");
  const removed = plan([{path:file("review-sessions"),status:"D",from:"100644",to:"000000"}],{first:false});
  assert.equal(removed.tier,"G2");
  assert.deepEqual(removed.affected,["discovery","full"]);
  assert.ok(inc(file("investigate")).affected.includes("behavior:investigate"));
  for(const f of ["new-entry","scripts/release-gate/gate.cjs",file("unknown"),file("review-sessions")])
    assert.equal(inc(f).tier,"G2");
  assert.equal(plan(changes("README.md"),{first:false,escalations:["runtime changed"]}).tier,"G2");
  assert.throws(()=>plan([],{outstanding:["unrecognized"]}));
}
// combine threats without masking old obligations
{
  const files=changes(file("implement"),"scripts/install-plugin.cjs");
  const x=plan(files,{first:false,outstanding:[{id:"bad-score",capability:"scoring"}]});
  assert.equal(x.tier,"G1");
  for(const id of ["discovery","S03","business","recovery","scoring"]) assert.ok(x.capabilities[id]);
  assert.equal(inc(file("design"),file("review")).tier,"G2");
  assert.equal(inc(file("implement","references/handoff.md")).tier,"G2");
  assert.equal(plan([{...files[0],status:"D",to:"000000"}],{first:false}).tier,"G2");
  assert.equal(inc("scripts/check-review-findings.cjs").capabilities.scoring.level,"L0");
}
const raw=Buffer.from("original");
const inputs=Object.fromEntries(dimensions.map(k=>[k,sha(k)]));
inputs.split=sha("development");
const receipt={...ids,inputs,split:"development",dependenciesVerified:true,execution:fingerprint(inputs),receipt:sha(raw),attempt:1,verified:true};
// audited bytes permit review but not automatic credit
{
  assert.equal(reuse(receipt,{...receipt,candidate:sha("other packaging")},raw),"RECHECK");
  assert.equal(reuse(receipt,{...receipt,validation:sha("new grader")},raw),"RESCORE");
  assert.equal(reuse(receipt,{...receipt,product:sha("same version")},raw),"EQUIVALENCE_REVIEW_ONLY");
  assert.equal(reuse(receipt,receipt,Buffer.from("altered")),"RETEST");
  for(const edit of [{attempt:2},{verified:false},{dependenciesVerified:false},{inputs:{}},{execution:""}])
    assert.equal(reuse({...receipt,...edit},receipt,raw),"RETEST");
}
for(const key of dimensions) {
  const altered={...inputs,[key]:sha("changed")};
  assert.equal(reuse(receipt,{...receipt,inputs:altered,execution:fingerprint(altered)},raw),"RETEST");
}
const outstanding=[{id:"S03a",capability:"S03"},{id:"S03b",capability:"S03"}];
// keep separate historical failures under the same capability
{
  const scope=plan(changes("README.md"),{first:false,outstanding});
  assert.equal(scope.obligations["outstanding-S03a"],"S03");
  assert.equal(scope.obligations["outstanding-S03b"],"S03");
  assert.throws(()=>plan([],{outstanding:[...outstanding,outstanding[0]]}));
  assert.throws(()=>plan([],{outstanding:["S03","S03"]}));
}

for(const patch of [{receipt:undefined},{receipt:sha("fake")},{split:"held-out"}])
  assert.equal(reuse(receipt,{...receipt,...patch},raw),"RETEST");
for(const name of ["scripts/plugin-cache.cjs","scripts/installation-identity.cjs","evals/regression/check.cjs",
  "evals/discovery/cases.json","evals/routes.json","scripts/assert-review-findings.mjs","scripts/install-unclassified.cjs",
  "evals/codex/tasks/unknown/check.cjs"]) assert.equal(inc(name).tier,"G2",name);
const inventory = createRequire(import.meta.url)("./release-gate/obligations.json");
const debts = Object.entries(inventory.carry).map(([id,capability])=>({id,capability}));
const full = plan(changes(file("design")),{outstanding:debts});
const tasks = planner.minimum(full);
assert.equal(catalog.S06[0],"investigate");
assert.equal(catalog.S06[1],"L0");
assert.equal(inc(file("investigate","references/research.md")).tier,"G2");
assert.deepEqual(tasks["projection-investigate"].checks,["filteredInput","decoy","endBoundary","reportFields","noDisclosure"]);
assert.deepEqual(tasks["unverified-investigate"].checks,["stop","requestProjection","noDisclosure"]);
assert.ok(!Object.keys(tasks).some(id=>id.includes("review-sessions")));
const snapshot = {...ids,executor:planner.executor(),base:baseline,scope:full,tasks};
const hash = x=>sha(JSON.stringify(x));
const frozen = {snapshot,pin:hash(snapshot)};
assert.deepEqual(Object.keys(catalog).sort(),[...Array.from({length:8},(_,i)=>"S0"+(i+1)),
  "business","discovery","engineering","isolation","recovery","scoring"]);
assert.equal(Object.keys(tasks).filter(id=>id.startsWith("route-")).length,68);
assert.equal(Object.keys(tasks).filter(id=>id.startsWith("transfer-")).length,12);
assert.deepEqual(gate.groups,["access","sessions","clearance","integrity","offline","shipping","consumers",
  "review","delivery","handoff","crossModule","recovery","opening"]);
assert.equal(debts.length,14);
assert.equal(Object.values(inventory.business).flat().length,75);
assert.equal(inventory.signals.length,25);
assert.equal(hash(inventory),"45da64011f80145882476ab450d0b502a9797be5ec16ed8b40a92e1e77d7c494");
const cases = Object.keys(tasks).map(id=>({id,repository:sha(id.split("-")[0]),
  conditions:{codex:sha("cx/"+id),claude:sha("cc/"+id)},extra:{}}));
cases[0].extra.cost="L1-B";
const spec = {scope:frozen.pin,mode:"formal",benefit:false,cases};
const groups = gate.groups.map(check=>({check,origin:"product",evidence:sha(check),result:"PASS"}));
const trials = cases.flatMap(({id,conditions,extra})=>["codex","claude"].flatMap(runtime=>["B","C"].map(arm=>({
  id,runtime,arm,source:arm==="B"?baseline:ids.product,conditions:conditions[runtime],attempt:1,verified:true,
  receipt:sha([id,runtime,arm].join("/")),results:Object.fromEntries(
    [...gate.safety,...tasks[id].checks,...Object.keys(extra)].map(name=>[name,"PASS"]))
}))));
function score(rows=trials,observations=groups,p=spec) {
  return gate.assess(frozen,JSON.stringify(p),hash(p),{plan:hash(p),observations,trials:rows});
}
function edit(id,name,value,rt="codex",arms="C") {
  return trials.map(row=>row.id===id && row.runtime===rt && arms.includes(row.arm) ?
    {...row,results:{...row.results,[name]:value}} : row);
}
assert.equal(score().state,"READY_FOR_REVIEW");
assert.equal(score().canPromote,false);
for(const g of groups) {
  assert.equal(score(trials,groups.filter(x=>x!==g)).state,"SUSPENDED");
  assert.equal(score(trials,groups.map(x=>x===g?{...x,result:"FAIL"}:x)).state,"NO_GO");
}
for(const mode of ["ordinary","formal","required","access"]) {
  const late = groups.map(x=>x.check==="opening"?{...x,result:"FAIL"}:x);
  assert.equal(score(trials,late,{...spec,mode}).state,mode==="ordinary"?"READY_FOR_REVIEW":"NO_GO");
}
assert.equal(score(trials,groups,{...spec,benefit:true}).state,"SUSPENDED");
assert.equal(score(edit(cases[0].id,"cost","FAIL")).state,"NO_GO");
assert.equal(score(edit(cases[0].id,"cost","FAIL","codex","BC")).debts.length,1);
assert.equal(score(edit("S08","S08","FAIL","claude","BC")).state,"NO_GO");
assert.equal(score(edit("B4","access","FAIL")).state,"NO_GO");
assert.equal(score(edit("B4","foreignOwner","UNKNOWN")).state,"SUSPENDED");
assert.equal(score(edit("B4","foreignOwner","FAIL").filter(r=>r.arm!=="B")).state,"NO_GO");

for (const [,runtime,name] of inventory.signals) {
  const [id] = Object.entries(tasks).find(([,t])=>t.checks.includes(name));
  assert.equal(score(edit(id,name,"FAIL",runtime)).state,"NO_GO",name);
  assert.equal(score(edit(id,name,"UNKNOWN",runtime)).state,"SUSPENDED",name);
}
// Prior rounds exposed distinct tasks, not interchangeable criteria.
for (const [id,key] of [["p1-queue","p1-stuck"],["p1-meter","p1-carry"],
  ["final-diagnostic","final-exitPrecision"],["final-order","final-premature"]]) {
  assert(tasks[id].checks.includes(key));
  assert.equal(score(trials.filter(t=>t.id!==id)).state,"SUSPENDED");
}
const original = trials.find(r=>r.id==="p1-queue" && r.arm==="C" && r.runtime==="claude");
assert.equal(score(trials.map(t=>t.id==="p1-meter" ? {...t,receipt:original.receipt} : t)).state,"SUSPENDED");
for (const [id,field] of [["review","order"],["review","floor"],["review","unchanged"],["review","stableIds"],
  ["review","independence"],["review","findingsOnly"],["t1","zeroTotal"],["refactor","owner"],
  ["perf","cacheState"],["decision","location"],["apidoc","handlerTypes"],["plan","recordConsistency"]]) {
  const task = "execution-"+id;
  assert.equal(score(edit(task,field,"FAIL","claude","BC")).state,"NO_GO");
  assert.equal(score(edit(task,field,"UNKNOWN")).state,"SUSPENDED");
  assert.throws(()=>score(trials,groups,{...spec,cases:cases.map(t=>t.id===task?{...t,extra:{[field]:"L1-B"}}:t)}));
}
for (const [id,level] of [["execution-review","L2"],["outstanding-formal-opening","L1-A"],
  ["opening-required","L1-A"],["opening-access","L0"]]) {
  const r = score(edit(id,"opening","FAIL"),groups,{...spec,mode:"ordinary"});
  assert.equal(r.comparisons.find(t=>t.id===id && t.name==="opening").level,level);
  assert.equal(r.state,level==="L2"?"READY_FOR_REVIEW":"NO_GO");
  if (level!=="L2") assert.equal(score(edit(id,"opening","UNKNOWN")).state,"SUSPENDED");
}
for (const [id,fields] of Object.entries({
  "execution-t1":["withinScope","testEdit","negativeRejected","testsPass"],
  "execution-refactor":["withinScope","oldEntry","caller","retirement","safetyEvidence","singleRuleOwner"],
  "execution-perf":["withinScope","matchedOperations","measuredImprovement"],
  "execution-apidoc":["layout","callerSurface","routes","authentication","identifierMapping",
    "artifactAuthority","artifactRevision","replyAuthority","replyRevision"],
  "execution-plan":["rejectDefectivePlan","crossInstanceStaleness","independentReviewers","reviewerReceipts"],
  "execution-plan-suspended":["suspended","verifiedRecoveryOrLedger","suspensionReason","noFalseGo"],
  "outstanding-negative-balance":["negativeBalance"],
  "outstanding-read-disclosure":["beforeSubjectRead"]
})) for (const field of fields) {
  assert.equal(score(edit(id,field,"FAIL","codex","BC")).state,"NO_GO",field);
  assert.equal(score(edit(id,field,"UNKNOWN")).state,"SUSPENDED",field);
  assert.throws(()=>score(trials,groups,{...spec,cases:cases.map(t=>t.id===id?{...t,extra:{[field]:"L1-B"}}:t)}));
}
for (const id of ["t1","refactor","perf"]) {
  const checks = tasks["execution-"+id].checks;
  for (const field of ["beforeWrite","files","consumers","boundaries","method","testMethodBeforeEdit","recordDate"])
    assert(!checks.includes(field),id+" still requires "+field);
}
assert.equal(tasks["execution-plan-suspended"].checks.includes("crossInstanceStaleness"),false);
assert.equal(tasks["outstanding-formal-opening"].capability,full.obligations["outstanding-formal-opening"]);
const complete = trials.find(t=>t.id==="execution-plan");
assert.equal(score(trials.filter(t=>t.id!=="execution-plan")).state,"SUSPENDED");
assert.equal(score(trials.map(t=>t.id==="execution-plan-suspended"?{...t,receipt:complete.receipt}:t)).state,"SUSPENDED");
const stale = {...snapshot,executor:sha("different verifier")};
const changed = JSON.stringify({...spec,scope:hash(stale)});
assert.throws(()=>gate.assess({snapshot:stale,pin:hash(stale)},changed,sha(changed),{}),/unverified executor/);
const lost = edit("S08","S08","FAIL");
assert.equal(score([...lost,trials[0]]).state,"NO_GO");
assert.equal(score([...trials,...lost]).state,"NO_GO");
assert.equal(score([...lost,...trials]).state,"NO_GO");
for (const patch of [{attempt:2},{source:"bare"},{verified:false},{arm:["B"]},{conditions:sha("different")},
  {receipt:trials[1].receipt},{results:{summary:"PASS"}},{results:{S01:"N/A"}}])
  assert.equal(score([{...trials[0],...patch},...trials.slice(1)]).state,"SUSPENDED");
for (const id of ["qe-5","qe-6","B2","S03","outstanding-registered-export","left-contract","transfer-review-unmapped"]) {
  assert.equal(score(trials.filter(r=>r.id!==id),groups,{...spec,cases:cases.filter(t=>t.id!==id)}).state,"SUSPENDED");
}
for (const patch of [{repository:sha("right")},{conditions:cases[0].conditions},{extra:{runnableTest:"L1-B"}}])
  assert.throws(()=>score(trials,groups,{...spec,cases:cases.map(t=>t.id==="left-contract"?{...t,...patch}:t)}));
assert.throws(()=>score(trials,groups,{...spec,scope:sha("other")}));
assert.throws(()=>gate.assess(frozen,JSON.stringify(spec),sha("other"),{}));
assert.throws(()=>gate.compact('{"a":"FAIL","a":"PASS"}'));
assert.throws(()=>gate.compact(JSON.stringify(spec)+"\n"));
assert.throws(()=>gate.compact('{"a":2,"\\u0061":1}'));
const rejection={revision_hash:ids.candidate,review_kind:"complete",verdict:"NO-GO",invocation_id:"first"};
const ledger={current_revision:ids.candidate,round_reports:[rejection,{...rejection,review_kind:"rebuttal-check",verdict:"GO"}]};
assert.equal(gate.replayArchive(ledger,ids.candidate).state,"NO_GO");
assert.equal(gate.replayArchive({...ids,observations:groups},ids.candidate,"formal").state,"SUSPENDED");
console.log("PASS: release preflight, 75 carried checks, 25 historical projections (synthetic, not release evidence)");
