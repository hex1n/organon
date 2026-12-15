#!/usr/bin/env node
// Portable contract for an isolated export. Synthetic collection stays outside the shipped plugin.
import a from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import events from "../evals/codex/lib/events.cjs";
import helpers from "../evals/codex/lib/check.cjs";
import runner from "../evals/codex/run.cjs";
import host from "../evals/compatibility/host.cjs";

host.check();

const root = fileURLToPath(new URL("../", import.meta.url));
const read = n => fs.readFileSync(path.join(root,n), "utf8");
const routes = JSON.parse(read("evals/routes.json"));
const role = {apidiff:"api",apidoc:"api",decision:"record",ledger:"investigation",perf:"delivery",plan:"formal",refactor:"delivery",review:"ordinary",sched:"choice",t1:"delivery"};
const tasks = runner.loadTasks([]);
a.deepEqual(tasks.map(t => t.id).sort(), Object.keys(role).sort());
for (const t of tasks) {
  a.equal(t.skill,routes[role[t.id]]);
  a.ok(runner.promptFor(t, "$organon:{skill} {prompt}").startsWith("$organon:" + t.skill + " "));
}
a.match(tasks.find(t => t.id === "plan").prompt, /只读正式独立裁决/);
a.match(tasks.find(t => t.id === "review").prompt, /普通代码审查/);
a.match(tasks.find(t => t.id === "decision").prompt, /不写任务轨迹/);
const base = "plugins/organon/";
function hash(name) {
  const file = path.join(root,base,name);
  a.ok(fs.lstatSync(file).isFile());
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}
a.equal(hash("tools/trail.cjs"),"eaa35e701e5e9c8cc091daf8d0830256a92abddc6b6f96741ece682abd293b4a","trail identity");
const sessionFiles = fs.readdirSync(path.join(root,base,"skills/review-sessions"), { recursive: true });
a.ok(!sessionFiles.some(f => /\.[cm]?js$/.test(f)), "no collector in session analysis");
a.equal(createHash("sha256").update(read("evals/regression/collect.cjs")).digest("hex"),
  "57c607945528f3b4c49a48f2bc9ab4fe68c0ac28b28b8ab0ebf0e66c4c42fa7e", "synthetic fixture identity");
for (const skill of ["implement", "investigate", "review"]) {
  a.equal(hash("skills/" + skill + "/references/handoff.md"), hash("skills/design/references/handoff.md"), "handoff drift: " + skill);
}
for (const doc of ["README.md","README.zh-CN.md","MIGRATION.md"]) {
  const text = read(doc);
  for(const [,target] of text.matchAll(/\]\(([^)]+)\)/g)) a.ok(fs.existsSync(path.join(root,target)),target);
  for(const entry of Object.values(routes)) a.ok(text.includes(entry),doc+" "+entry);
}
const ref = path.join(root,base,"skills/implement/references/tests.md");
const body = fs.readFileSync(ref,"utf8");
const item = { type:"command_execution",id:"r",command:"cat '"+ref+"'",exit_code:0,aggregated_output:body };
function observe(stream) {
  const run=events.parse(stream.map(x=>JSON.stringify(x)).join("\n"));
  const ctx=helpers.makeContext({dir:root,run,task:{skill:"implement"}});
  const at=ctx.referenceStep("tests.md");
  const edit=run.steps.find(s=>s.kind==="file_change");
  return at>=0 && (!edit || run.steps[at].completedAt < edit.startedAt);
}
const done = item => ({type:"item.completed",item});
const start = {type:"item.started",item};
const edit = done({type:"file_change",id:"w",changes:[{path:"tests/test_x.py"}]});
a.ok(observe([done(item),edit]));
a.ok(observe([start,done({...item,aggregated_output:body.replaceAll("\n","\r\n")}),edit]));
for (const bad of [
  [start], [start,done({...item,aggregated_output:""})], [start,edit,done(item)],
  [done({...item,exit_code:1})], [done({...item,command:"echo "+ref})],
  [done({...item,command:"cat /old/skills/implement/references/tests.md"})],
  [done({...item,aggregated_output:body.slice(0,80)})], [{...done(item),type:"future.completed"}]
]) a.equal(observe(bad),false,"invalid reference evidence");
console.log("PASS: 10 task routes, trail and synthetic fixture pins, 8 rejected reference records");
