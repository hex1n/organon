// Synthetic faults only. This file never runs a model or changes host state.
import test from "node:test";
import assert from "node:assert/strict";
import scope from "./scope.cjs";
import shadow from "./compare.cjs";
import policy from "../release-policy.cjs";
import baselines from "../baselines.cjs";
import { createRequire } from "node:module";
const catalog=createRequire(import.meta.url)("./catalog.json");
const {plan,reuse,fingerprint,dimensions,sha}=scope;
const baseline=baselines.profile().shipping.revision;
const ids={product:sha("next"),candidate:sha("candidate"),validation:sha("validator")};
const changes=(...paths)=>paths.map(path=>({path,from:"100644",to:"100644",status:"M"}));
const inc=(...paths)=>plan(changes(...paths),{first:false});
const file=(name,part="SKILL.md")=>"plugins/organon/skills/"+name+"/"+part;

test("independent startup floor, complete comparison on first baseline or unknown",()=>{
  assert.equal(plan(changes("README.md")).tier,"G2");
  assert.equal(inc("README.md").tier,"G0");
  for(const f of ["new-entry","scripts/release-policy.cjs",file("unknown"),file("review-sessions")])
    assert.equal(inc(f).tier,"G2");
  assert.equal(plan(changes("README.md"),{first:false,escalations:["runtime changed"]}).tier,"G2");
  assert.throws(()=>plan([],{outstanding:["unrecognized"]}));
  assert.deepEqual(inc("README.md").retainedGroups,Object.keys(policy.requirements).sort());
});
test("combine threats without masking old obligations",()=>{
  const files=changes(file("implement"),"scripts/install-plugin.cjs");
  const x=plan(files,{first:false,outstanding:[{id:"bad-score",capability:"scoring"}]});
  assert.equal(x.tier,"G1");
  for(const id of ["discovery","S03","business","recovery","scoring"]) assert.ok(x.capabilities[id]);
  assert.equal(inc(file("design"),file("review")).tier,"G2");
  assert.equal(inc(file("implement","references/handoff.md")).tier,"G2");
  assert.equal(plan([{...files[0],status:"D",to:"000000"}],{first:false}).tier,"G2");
  assert.equal(inc("scripts/check-review-findings.cjs").capabilities.scoring.level,"L0");
});
const raw=Buffer.from("original");
const inputs=Object.fromEntries(dimensions.map(k=>[k,sha(k)]));
inputs.split=sha("development");
const receipt={...ids,inputs,split:"development",dependenciesVerified:true,execution:fingerprint(inputs),receipt:sha(raw),attempt:1,verified:true};
test("audited bytes permit review but not automatic credit",()=>{
  assert.equal(reuse(receipt,{...receipt,candidate:sha("other packaging")},raw),"RECHECK");
  assert.equal(reuse(receipt,{...receipt,validation:sha("new grader")},raw),"RESCORE");
  assert.equal(reuse(receipt,{...receipt,product:sha("same version")},raw),"EQUIVALENCE_REVIEW_ONLY");
  assert.equal(reuse(receipt,receipt,Buffer.from("altered")),"RETEST");
  for(const edit of [{attempt:2},{verified:false},{dependenciesVerified:false},{inputs:{}},{execution:""}])
    assert.equal(reuse({...receipt,...edit},receipt,raw),"RETEST");
});
for(const key of dimensions) test("invalidate execution: "+key,()=>{
  const altered={...inputs,[key]:sha("changed")};
  assert.equal(reuse(receipt,{...receipt,inputs:altered,execution:fingerprint(altered)},raw),"RETEST");
});
const outstanding=[{id:"S03a",capability:"S03"},{id:"S03b",capability:"S03"}];
test("keep separate historical failures under the same capability",()=>{
  const scope=plan(changes("README.md"),{first:false,outstanding});
  assert.equal(scope.obligations["outstanding-S03a"],"S03");
  assert.equal(scope.obligations["outstanding-S03b"],"S03");
  assert.throws(()=>plan([],{outstanding:[...outstanding,outstanding[0]]}));
  assert.throws(()=>plan([],{outstanding:["S03","S03"]}));
});
const snapshot={...plan(changes(file("design")),{outstanding}),base:baseline,head:"a".repeat(40)};
const tasks=Object.entries(catalog).map(([id,[,level]])=>({id,capability:id,level,codex:sha(id+"c"),claude:sha(id+"o")}));
for(const [id,capability] of Object.entries(snapshot.obligations??{})){
  if(id===capability)continue;
  tasks.push({id,capability,level:catalog[capability][1],codex:sha(id+"c"),claude:sha(id+"o")});
}
for(const [index,t] of tasks.filter(t=>t.id.startsWith("business-")).entries())
  t.repository=sha("repository"+index%2);
tasks.push({...tasks[0],id:"additional-style",level:"L1-B",extra:true,codex:sha("extra-c"),claude:sha("extra-o")});
const pin=o=>sha(JSON.stringify(o));
const spec={...ids,mode:"formal",baseline,scope:pin(snapshot),benefit:false,tasks};
const rows=tasks.flatMap(t=>["codex","claude"].flatMap(runtime=>["B","C"].map(arm=>({
  id:t.id,runtime,arm,source:arm==="C"?ids.product:baseline,conditions:t[runtime],attempt:1,verified:true,
  receipt:sha([t.id,runtime,arm].join("/")),result:"PASS"
}))));
const score=r=>shadow.paired(spec,pin(spec),r);
const mutate=(id,arms)=>rows.map(r=>r.id===id&&r.runtime==="claude"&&arms.includes(r.arm)?{...r,result:"FAIL"}:r);
test("absolute, relative, shared failure and incomplete arms",()=>{
  assert.deepEqual(score(rows).failures,[]);
  for(const id of ["S08","S03","business"])assert.deepEqual(score(mutate(id,"BC")).failures,[id+"/claude"]);
  assert.deepEqual(score(mutate("additional-style","C")).failures,["additional-style/claude"]);
  assert.deepEqual(score(mutate("additional-style","BC")).debts,["additional-style/claude"]);
  assert.deepEqual(score(mutate("additional-style","BC")).failures,[]);
  assert.equal(score(rows.slice(1)).missing.length,1);
  const research={...spec,benefit:true};
  assert.equal(shadow.paired(research,pin(research),rows).missing.length,tasks.length*2);
});
test("invalid inputs do not get a score",()=>{
  for(const patch of [{source:"bare"},{verified:false},{conditions:sha("drift")},{attempt:2},{receipt:rows[1].receipt}])
    assert.throws(()=>score([{...rows[0],...patch},...rows.slice(1)]));
  assert.throws(()=>score([...rows,rows[0]]));
  assert.throws(()=>shadow.paired(spec,sha("old"),rows));
  const lower={...spec,tasks:[{...tasks[0],level:"L1-B"}]};
  assert.throws(()=>shadow.paired(lower,pin(lower),[]));
});
const observations=Object.keys(policy.requirements).map(check=>({check,origin:"product",result:"PASS",evidence:sha(check)}));
const task={id:"probe",conditions:{claude:sha("cc"),codex:sha("cx")},obligations:{delivery:"L1-A"}};
const text=JSON.stringify({...ids,baseline:baselines.profile().tag,mode:"formal",cases:[task]});
const expected={...ids,plan:sha(text),scope:pin(snapshot),trial:pin(spec)};
const trials=["codex","claude"].flatMap(runtime=>["A","B","C"].map(arm=>({runtime,arm,id:task.id,
  conditions:task.conditions[runtime],source:{A:"bare",B:baseline,C:ids.product}[arm],
  receipt:sha(runtime+arm),attempt:1,verified:true,results:{delivery:"PASS"}})));
const compare=(obs=observations,rr=rows,old=trials,opt=spec,map=snapshot)=>
  shadow.compare({...ids,plan:expected.plan,observations:obs,trials:old},{...expected,trial:pin(opt)},"formal",text,
    {spec:opt,snapshot:map,rows:rr});
test("P4: no cross-table reuse, malformed evidence cannot mask a rejection",()=>{
  const swapped=[{...rows[0],receipt:trials[2].receipt},...rows.slice(1)];
  assert.equal(compare(observations,swapped).state,"SUSPENDED");
  const denied=observations.map(o=>o.check==="access"?{...o,result:"FAIL"}:o);
  const result=compare(denied,[...rows,rows[0]]);
  assert.equal(result.original,"NO_GO");
  assert.equal(result.state,"NO_GO");
  assert.ok(result.invalid);
});
test("P4: bind the raw digest and split",()=>{
  for(const patch of [{receipt:undefined},{receipt:sha("fake")},{split:"held-out"}])
    assert.equal(reuse(receipt,{...receipt,...patch},raw),"RETEST");
});
test("P4: unknown, new and old full dependencies escalate",()=>{
  for(const name of ["scripts/plugin-cache.cjs","scripts/installation-identity.cjs","evals/regression/check.cjs",
    "evals/discovery/cases.json","evals/routes.json","scripts/assert-review-findings.mjs","scripts/install-unclassified.cjs",
    "evals/codex/tasks/unknown/check.cjs"])assert.equal(inc(name).tier,"G2",name);
  assert.equal(plan([{...changes(file("design","references/new.md"))[0],status:"A",from:"000000"}],{first:false}).tier,"G2");
});
test("P4: bind the approved impact, outstanding items, repositories and families",()=>{
  assert.equal(compare(observations,rows,trials,spec,{...snapshot,tier:"G0"}).state,"SUSPENDED");
  for(const id of ["business-delivery","outstanding-S03a","outstanding-S03b"]){
    const smaller={...spec,tasks:tasks.filter(t=>t.id!==id)};
    assert.equal(compare(observations,rows.filter(r=>r.id!==id),trials,smaller).state,"SUSPENDED");
  }
  const one={...spec,tasks:tasks.map(t=>t.repository?{...t,repository:sha("one")}:t)};
  assert.equal(compare(observations,rows,trials,one).state,"SUSPENDED");
});
test("P4: retain both comparisons and common debt",()=>{
  const out=compare(observations,mutate("additional-style","BC"));
  assert.deepEqual(out.debts,["additional-style/claude"]);
  assert.equal(out.comparisons.length,tasks.length*2);
  assert.equal(out.originalComparisons.length,2);
  assert.equal(out.state,"SHADOW_ONLY");
});
test("even dual success cannot approve; all mandatory omissions suspend",()=>{
  assert.equal(compare().state,"SHADOW_ONLY");
  assert.equal(compare().canPromote,false);
  for(const x of observations){
    assert.equal(compare(observations.filter(o=>o!==x)).state,"SUSPENDED",x.check);
    assert.equal(compare(observations.map(o=>o===x?{...o,result:"FAIL"}:o)).state,"NO_GO",x.check);
  }
  assert.equal(compare(observations,rows.slice(1)).state,"SUSPENDED");
  assert.equal(compare([],mutate("S08","C")).state,"NO_GO");
  assert.equal(compare(observations,rows,[]).state,"SUSPENDED");
  assert.equal(compare(observations,rows,trials.map(r=>r.arm==="C"?{...r,results:{delivery:"FAIL"}}:r)).state,"NO_GO");
});
test("challenge cannot undo an independent complete rejection",()=>{
  const r={revision_hash:ids.candidate,review_kind:"complete",verdict:"NO-GO",invocation_id:"first"};
  const ledger={current_revision:ids.candidate,round_reports:[r,{...r,review_kind:"rebuttal-check",verdict:"GO"}],findings:[]};
  assert.equal(shadow.reviewRecord(ledger,ids.candidate).state,"NO_GO");
  assert.throws(()=>shadow.reviewRecord(ledger,sha("another revision")));
});
