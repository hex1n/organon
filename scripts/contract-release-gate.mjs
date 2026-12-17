// Requires local shipping and target Git history. Never executes target code.
import fs from "node:fs";
import cp from "node:child_process";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import scope from "./release-gate/scope.cjs";
import gate from "./release-gate/gate.cjs";
const { sha } = scope;
const { groups, safety } = gate;
const root = fileURLToPath(new URL("../",import.meta.url));
const githead = process.argv[2] ?? cp.execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
const exec=(argv,input)=>cp.spawnSync(process.execPath,argv,{input,cwd:root,encoding:"utf8",maxBuffer:16e6});
const result = exec(["scripts/release-gate/plan.cjs",githead]);
assert.equal(result.status,0,result.stderr);
const {snapshot:s,pin}=JSON.parse(result.stdout);
const cases=Object.keys(s.tasks).map(id=>({id,conditions:{codex:sha("c"+id),claude:sha("o"+id)},repository:sha(id.split("-")[0]),extra:{}}));
const text=JSON.stringify({scope:pin,mode:"formal",benefit:false,cases});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"organon-cli-")),plan=path.join(tmp,"plan.json");
const observations=groups.map(check=>({check,result:"PASS",origin:"validator",evidence:sha(check)}));
const trials=cases.flatMap(t=>["codex","claude"].flatMap(runtime=>["B","C"].map(arm=>({id:t.id,runtime,arm,source:arm==="B"?s.base:s.product,conditions:t.conditions[runtime],attempt:1,receipt:sha([t.id,runtime,arm].join("/")),verified:true,results:Object.fromEntries([...safety,...s.tasks[t.id].checks].map(c=>[c,"PASS"]))}))));
const outputs={};
function test(name,status,rows,expected,hash=sha(text)){
 const r=exec(["scripts/release-gate/gate.cjs",githead,plan,hash],JSON.stringify({plan:sha(text),observations,trials:rows}));
 assert.equal(r.status,status,r.stderr);
 const out=r.stdout?JSON.parse(r.stdout):{};
 assert.equal(out.state,expected);
 outputs[name]=[r.status,out.state,out.failures?.slice(0,2)];
}
try{
 fs.writeFileSync(plan,text,{flag:"wx"});
 test("all synthetic",0,trials,"READY_FOR_REVIEW");
 test("wrong pin",2,trials,undefined,sha("tamper"));
 test("none",1,[],"SUSPENDED");
 fs.writeFileSync(plan,text+"\n");
 test("trailing newline",2,trials,undefined,sha(text+"\n"));
 fs.writeFileSync(plan,text);
 const target=trials.find(t=>t.id==="B4"&&t.runtime==="claude"&&t.arm==="C");
 delete target.results.foreignOwner;
 test("missing detail",1,trials,"SUSPENDED");
 target.results.foreignOwner="FAIL";
 test("failed detail",1,trials,"NO_GO");
 test("plus duplicate",1,[...trials,trials[0]],"NO_GO");
 console.log(JSON.stringify(outputs));
}finally{fs.unlinkSync(plan);fs.rmdirSync(tmp)}
