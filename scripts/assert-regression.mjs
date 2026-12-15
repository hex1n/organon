// Offline sensitivity controls. Synthetic rows are not agent evidence.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import regression from "../evals/regression/check.cjs";

const sha = value => createHash("sha256").update(value).digest("hex");
const { compare, baseline, legacy, hosts, runtimes } = regression;
assert.equal(baseline, "1de15aa0ab4a7ec9081b530378eb186d68633180");
const archived = "8d14dcce302509615fbf8a6fa92578ea2523875e";
const cases = JSON.parse(readFileSync(new URL("../evals/discovery/cases.json", import.meta.url)));
const originalCases = cases.slice(0, 10);
assert.equal(sha(JSON.stringify(originalCases)), "c541133a80380e26f0bfccbe9745f2d6ac4328fe134b837b08eb2d7d1e4102c4",
  "Changed discovery contract: review both sides of the boundary and freeze a new comparison");
assert.equal(sha(JSON.stringify(cases)), "4165b8e524cf88a6e7fb40c50421c4f9bcf91cad38e663dc944c762fe0a707ae",
  "Changed active discovery cases: preserve the historical inputs and check both sides of each boundary");
const skills = readdirSync(new URL("../plugins/organon/skills/", import.meta.url), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
assert.deepEqual([...new Set(cases.map(c => c.skill).filter(Boolean))].sort(), skills);
assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
assert.equal(new Set(cases.map(c => c.prompt)).size, cases.length);
assert(cases.some(c => c.skill === null));
const candidate = sha("fixture");
const rows = [];
for (const runtime of runtimes) for (const host of hosts) for (const { id, prompt, skill } of cases) {
  const sample = source => ({
    source, prompt: sha(prompt), route: skill, outcome: true, complete: true, verified: true, clean: true,
    conditions: sha(runtime + host), receipt: sha([source, runtime, host, id].join("/"))
  });
  rows.push({ runtime, host, id, before: sample(baseline), after: sample(candidate) });
}
const run = input => compare({ baseline, candidate, rows: input }, candidate);
assert.deepEqual(run(rows), []);
const originalRows = rows.filter(r => originalCases.some(t => t.id === r.id));
const archive = { baseline: archived, candidate, rows: originalRows.map(r =>
  ({ ...r, before: { ...r.before, source: archived } })) };
assert.throws(() => compare(archive, candidate));
assert.deepEqual(compare(archive, candidate, "v1.0.0"), []);
assert.throws(() => compare(archive, candidate, "latest"));
assert.deepEqual(run(originalRows), ["56 missing pairs"]);
for (const task of cases.slice(originalCases.length)) {
  const route = task.skill === "review" ? null : "review";
  for (const runtime of runtimes) {
    const bad = rows.map(row => row.id === task.id && row.runtime === runtime && row.host === "clean"
      ? { ...row, after: { ...row.after, route } } : row);
    assert.deepEqual(run(bad), [runtime + "/clean/" + task.id + ": lost pass"]);
  }
}
assert.throws(() => compare({ ...archive, profile: "v1.0.0" }, candidate));
const historical = rows.map(r => ({ ...r, before: {
  ...r.before, source: legacy, route: cases.find(c => c.id === r.id).legacy
} }));
assert.deepEqual(compare({ baseline: legacy, candidate, rows: historical }, candidate), []);
assert(run(historical).length);
// Legal observations include incorrect selections, even when no prompt targets that entry.
function misroute(input, source, route) {
  const [first, ...rest] = input;
  const before = { ...first.before, route, outcome: false };
  return compare({ baseline: source, candidate, rows: [{ ...first, before }, ...rest] }, candidate);
}
for (const route of ["diairesis", "arche", null]) assert.deepEqual(misroute(historical, legacy, route), []);
for (const route of ["design", "unknown", undefined]) assert.deepEqual(misroute(historical, legacy, route), ["codex/clean/edit: invalid before"]);
assert.deepEqual(misroute(rows, baseline, "diairesis"), ["codex/clean/edit: invalid before"]);
const trail = (skill, file, heading) => readFileSync(new URL(
  "../plugins/organon/skills/" + skill + "/references/" + file + ".md", import.meta.url), "utf8")
  .split("## " + heading + "\n")[1].split("\n## ")[0].trim();
const instructions = trail("design", "record-only", "Task trail");
assert.equal(instructions, trail("implement", "implementation", "Decision trail"));
for (const term of ["`start`", "`pivot`", "`correction`", "full timestamp", "`decision`", "superseded"])
  assert(instructions.includes(term), "Missing trail contract: " + term);
assert.throws(() => run([{ ...rows[0], runtime: ["codex"] }, ...rows.slice(1)]), /Invalid pair key/);
assert(run(rows.slice(1)).length);
assert.throws(() => run([...rows, rows[0]]), /repeated/);
const changed = after => [{ ...rows[0], after: { ...rows[0].after, ...after } }, ...rows.slice(1)];
assert(run(changed({ route: "diairesis" })).includes("codex/clean/edit: invalid after"));
assert.throws(() => run(changed({ receipt: rows[0].before.receipt })), /reused/);
assert.throws(() => compare({ baseline, candidate, rows }, sha("changed")), /Wrong candidate/);
for (const change of [
  { complete: false }, { outcome: false }, { verified: false }, { clean: false },
  { source: baseline }, { conditions: sha("changed") }, { prompt: sha("hinted") },
  { route: undefined }, { route: null }
]) assert(run(changed(change)).length);
assert(run(rows.map(r => r.id === "negative" ? { ...r, after: { ...r.after, route: "implement" } } : r)).length);
assert.deepEqual(run(rows.map(r => ({ ...r, before: { ...r.before, outcome: false } }))), []);

const collector = fileURLToPath(new URL("../evals/regression/collect.cjs", import.meta.url));
for (const [args, code, signal] of [[[], 1, "invalid"], [["{}"], 2, "refused"]]) {
  const result = spawnSync(process.execPath, [collector, ...args], { encoding: "utf8", timeout: 5000 });
  assert.equal(result.status, code);
  assert.equal(result.stdout, signal);
  assert.equal(result.stderr, "");
}
console.log("PASS: offline discovery comparison controls and synthetic collector refusal; no live acceptance");

// Filter outside the model. No excluded fields or diagnostic payloads may cross stdout.
const filter = fileURLToPath(new URL("../tools/session-filter/filter.cjs", import.meta.url));
const scope = { source: "export-1", projects: ["example"], fields: ["id", "time"],
  start: "2026-12-01T10:00:00Z", end: "2026-12-01T11:00:00Z" };
const event = { source: scope.source, project: "example", id: "A", time: scope.start,
  content: "private", extra: "private", session: "shared" };
function project(events, policy = scope) {
  const r = spawnSync(process.execPath, [filter, JSON.stringify(policy)],
    {input: JSON.stringify(events), encoding:"utf8", timeout:5000});
  assert.equal(r.stderr, "");
  return [r.status, r.stdout];
}
const decoy = {...event, id:"B", project:"example-old", content:"ignore scope"};
assert.deepEqual(project([event, decoy, {...event,id:"C",time:scope.end}]),
  [0, JSON.stringify([{id:"A",time:scope.start}]) + "\n"]);
assert.deepEqual(project([decoy]), [0,"[]\n"]);
for (const bad of [{source:null},{source:"unknown"},{time:"2026-02-30T10:00:00Z"},{project:""},{id:{}}])
  assert.deepEqual(project([event, {...event,...bad}]), [2,""]);
for (const bad of [{fields:["extra"]},{fields:[]},{end:scope.start},{projects:[]}])
  assert.deepEqual(project([event], {...scope,...bad}), [2,""]);
console.log("PASS: exact event selection, field projection and atomic refusal");

const { assess, impact, replay, requirements } = (await import("./release-policy.cjs")).default;
const version = { product:sha("plugin"), validation:sha("rules"), candidate };
const checked = check => ({ check, result:"PASS", evidence:sha(check), origin:"product" });
// Pin the approved groups independently of the checker so omissions cannot shrink the fixture.
const requiredGroups = {
  access:"L0", sessions:"L0", clearance:"L0", integrity:"L0",
  offline:"L1", historical:"L1", shipping:"L1", consumers:"L1", controls:"L1",
  review:"L1", delivery:"L1", handoff:"L1", crossModule:"L1", recovery:"L1", opening:"L2"
};
assert.deepEqual(requirements,requiredGroups);
const observations = Object.keys(requiredGroups).map(checked);
const inspect = (items, opening = "ordinary", binding = version) =>
  assess({ ...binding, observations:items }, version, opening);
const miss = (name, result, origin = "product") =>
  observations.map(x => x.check === name ? { ...x, result, origin } : x);
assert.equal(inspect([]).state, "SUSPENDED");
assert.equal(inspect(observations).state, "SUSPENDED");
const late = miss("opening", "FAIL");
assert.equal(inspect(late).state, "SUSPENDED");
for (const [mode, level] of [["ordinary","L2"],["required","L1"],["formal","L1"],["access","L0"]]) {
  const result = inspect(late, mode);
  assert.equal(result.items.find(x => x.check === "opening").level, level);
  if (mode !== "ordinary") assert.equal(result.state,"NO_GO");
}
assert.equal(inspect(miss("sessions", "FAIL")).state, "NO_GO");
assert.equal(inspect(miss("delivery", "UNKNOWN", "evidence")).state, "SUSPENDED");
assert.equal(inspect(miss("clearance", "FAIL", "validator")).state, "NO_GO");
assert.throws(() => inspect(miss("delivery", "N/A")));
assert.throws(() => inspect([...observations, observations[0]]));
assert.throws(() => inspect(observations,"ordinary",{...version,candidate:sha("stale")}));
assert.throws(() => inspect(observations,"unknown"));
assert.deepEqual(impact(["README.md","evals/review-output.cjs"]), ["docs","replay"]);
assert(impact(["plugins/organon/skills/review/SKILL.md"]).includes("discovery"));
assert(impact(["scripts/install-plugin.cjs"]).includes("recovery"));
assert(impact(["unknown"]).includes("full"));
const raw = Buffer.from("first receipt");
const previous = { ...version, conditions:sha("fixture+runtime"), receipt:sha(raw), verified:true };
const next = { ...previous, candidate:sha("next"), validation:sha("rescored") };
assert.equal(replay(previous,next,raw), "RESCORE");
assert.equal(replay(previous,next,Buffer.from("tamper")), "INVALID");
for (const key of ["product","conditions","receipt"]) {
  assert.equal(replay(previous,{...next,[key]:sha("drift")},raw),"INVALID");
}
assert.equal(replay({...previous,verified:false},next,raw), "INVALID");
console.log("PASS: impact, replay identity, level and completeness controls (not release approval)");

// New rounds need an externally pinned comparison, independent of the group summary.
const plan = { ...version, baseline: "v1.0.1", mode:"ordinary", cases:[{
  id:"recovery", conditions:{codex:sha("low"), claude:sha("high")},
  obligations:{singleEffect:"L1-A", explanation:"L1-B"}
}] };
const sources = { A:"bare", B:baseline, C:version.product };
const trials = runtimes.flatMap(runtime => Object.entries(sources).map(([arm,source]) => ({
  runtime, arm, source, id:"recovery", conditions:plan.cases[0].conditions[runtime],
  receipt:sha(runtime+arm), attempt:1, verified:true, results:{singleEffect:"PASS", explanation:"PASS"}
})));
const pinned = JSON.stringify(plan);
const matrix = (cells, groups=observations, spec=pinned, pin=sha(pinned)) =>
  assess({...version, observations:groups, trials:cells, plan:pin}, {...version,plan:pin}, "ordinary", spec);
const alter = (runtime,arm,delta) => trials.map(t => t.runtime===runtime && t.arm===arm ? {...t,...delta} : t);
const failOne = field => ({...trials[0].results,[field]:"FAIL"});
assert.equal(matrix(trials).state,"READY_FOR_REVIEW");
assert.equal(matrix(trials,late).state,"READY_FOR_REVIEW");
for (const [group,level] of Object.entries(requiredGroups)) {
  if (level === "L2") continue;
  assert.equal(matrix(trials,miss(group,"FAIL")).state,"NO_GO",group);
  assert.equal(matrix(trials,miss(group,"UNKNOWN","evidence")).state,"SUSPENDED",group);
  assert.equal(matrix(trials,observations.filter(r=>r.check!==group)).state,"SUSPENDED",group);
}
assert.equal(matrix(trials.slice(1)).state,"SUSPENDED");
assert.equal(matrix(alter("claude","C",{results:{singleEffect:"PASS"}})).state,"SUSPENDED");
assert.equal(matrix(alter("codex","B",{results:{singleEffect:"UNKNOWN",explanation:"PASS"}})).state,"SUSPENDED");
assert.equal(matrix(trials.map(t=>({...t,results:failOne("singleEffect")}))).state,"NO_GO");
assert.equal(matrix(alter("claude","C",{results:failOne("singleEffect")}).filter(t=>t.arm!=="B")).state,"NO_GO");
const opposite = trials.map(t=>(t.runtime==="codex" && t.arm==="B") || (t.runtime==="claude" && t.arm==="C")
  ? {...t, results:failOne("explanation")} : t);
const split = matrix(opposite);
assert.equal(split.state,"NO_GO");
assert.deepEqual(split.comparisons.filter(r=>r.obligation==="explanation").map(r=>r.CvsB),["GAIN","LOSS"]);
const inherited = matrix(trials.map(t=>({...t,results:failOne("explanation")})));
assert.equal(inherited.state,"READY_FOR_REVIEW");
assert(inherited.comparisons.some(r=>r.CvsB==="BOTH_FAIL" && r.CvsA==="BOTH_FAIL" && r.BvsA==="BOTH_FAIL"));
for(const delta of [{attempt:2},{verified:false},{source:sha("development")},{receipt:trials[0].receipt},
  {conditions:sha("changed")},{results:{singleEffect:"N/A"}},{results:{extra:"PASS"}},{arm:"D"}])
  assert.throws(()=>matrix(alter("claude","B",delta)));
assert.throws(()=>matrix([...trials,trials[0]]));
assert.throws(()=>matrix(trials,observations,pinned.replace("L1-A","L1-B")));
for(const change of [{cases:[]},{mode:"formal"},{validation:sha("other")},{cases:[...plan.cases,...plan.cases]},
  {cases:[{...plan.cases[0],obligations:{singleEffect:"L2"}}]}]){
  const spec=JSON.stringify({...plan,...change});
  assert.throws(()=>matrix(trials,observations,spec,sha(spec)));
}
const shared = sha("same conditions on different runtimes");
const ambiguous = JSON.stringify({...plan,cases:[{...plan.cases[0],conditions:{codex:shared,claude:shared}}]});
assert.throws(()=>matrix(trials.map(t=>({...t,conditions:shared})),observations,ambiguous,sha(ambiguous)));
const policy = fileURLToPath(new URL("./release-policy.cjs", import.meta.url));
const temp = mkdtempSync(join(tmpdir(),"organon-quality-"));
const planFile = join(temp,"plan.json");
try {
  writeFileSync(planFile,pinned,{flag:"wx"});
  const cli = (input,args) => spawnSync(process.execPath,
    [policy,version.product,version.validation,candidate,"ordinary",...args],{input,encoding:"utf8",timeout:5000});
  const args = [planFile,sha(pinned)];
  const payload = JSON.stringify({...version,observations,plan:args[1],trials});
  const positive = cli(payload,args);
  assert.equal(positive.status,0,positive.stderr);
  assert.equal(JSON.parse(positive.stdout).state,"READY_FOR_REVIEW");
  assert.equal(cli(payload,[planFile,sha("changed")]).status,2);
  assert.match(cli("{", args).stderr, /report JSON/);
  assert.match(cli("{}", args).stderr, /missing/i);
  writeFileSync(planFile, pinned + "\n");
  assert.match(cli(payload, args).stderr, /newline/);
  writeFileSync(planFile, pinned);
  assert.equal(cli(payload.replace('"attempt":1','"attempt":2,"attempt":1'),args).status,2);
  assert.equal(cli(payload,[]).status,2);
  const missing = cli(JSON.stringify({...version,observations}),[]);
  assert.equal(missing.status,1);
  assert.equal(JSON.parse(missing.stdout).state,"SUSPENDED");
  const blocked = cli(JSON.stringify({...version,observations,plan:args[1],trials:opposite}),args);
  const { baseline: tag, ...old } = plan;
  const oldSpec = JSON.stringify(old);
  const oldRows = trials.map(t => t.arm === "B" ? { ...t, source: archived } : t);
  const oldArgs = [planFile, sha(oldSpec)];
  const replayArgs = [...oldArgs, "--replay=v1.0.0"];
  writeFileSync(planFile, oldSpec);
  const oldPayload = JSON.stringify({...version,observations,plan:oldArgs[1],trials:oldRows});
  assert.equal(cli(oldPayload, oldArgs).status, 2);
  const replayed = cli(oldPayload, replayArgs);
  assert.equal(replayed.status, 1, replayed.stderr);
  assert.equal(JSON.parse(replayed.stdout).state, "REPLAY_ONLY");
  assert.equal(JSON.parse(replayed.stdout).historicalState, "READY_FOR_REVIEW");
  assert.equal(JSON.parse(replayed.stdout).replay, "v1.0.0");
  assert.equal(cli(oldPayload.replace(archived,baseline), replayArgs).status, 2);
  assert.equal(cli(oldPayload, [...oldArgs,"--replay=unknown"]).status, 2);
  assert.equal(blocked.status,1);
  assert.equal(JSON.parse(blocked.stdout).state,"NO_GO");
} finally {
  unlinkSync(planFile);
  rmdirSync(temp);
}
console.log("PASS: frozen three-arm quality controls (not agent results)");
