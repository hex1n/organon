// Offline sensitivity controls. Synthetic rows are not agent evidence.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import regression from "../evals/regression/check.cjs";

const sha = value => createHash("sha256").update(value).digest("hex");
const { compare, baseline, legacy, hosts, runtimes } = regression;
assert.equal(baseline, "1de15aa0ab4a7ec9081b530378eb186d68633180");
const archived = "8d14dcce302509615fbf8a6fa92578ea2523875e";
const cases = JSON.parse(readFileSync(new URL("../evals/discovery/cases.json", import.meta.url)));
const { shippingCases } = regression;
const originalCases = shippingCases.slice(0, 10);
assert.equal(sha(JSON.stringify(originalCases)), "c541133a80380e26f0bfccbe9745f2d6ac4328fe134b837b08eb2d7d1e4102c4",
  "Changed discovery contract: review both sides of the boundary and freeze a new comparison");
assert.equal(sha(JSON.stringify(shippingCases)), "4165b8e524cf88a6e7fb40c50421c4f9bcf91cad38e663dc944c762fe0a707ae",
  "Changed active discovery cases: preserve the historical inputs and check both sides of each boundary");
assert.equal(sha(JSON.stringify(cases)), "7308e2831fef58db9cc8aa108abb1176f221763e4f2403a2dbb4a8135ee19ee5",
  "Unexpected change to active discovery cases");
assert.equal(cases.find(c => c.id === "sessions").skill, null);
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
  const before = { ...sample(baseline), route: shippingCases.find(c => c.id === id).skill };
  rows.push({ runtime, host, id, before, after: sample(candidate) });
}
const run = input => compare({ baseline, candidate, rows: input }, candidate);
assert.deepEqual(run(rows), []);
for (const route of ["review", "investigate", "review-sessions"]) {
  const wrong = rows.map(r => r.id === "sessions" ? { ...r, after: { ...r.after, route } } : r);
  const failures = run(wrong);
  assert.equal(failures.filter(s => s.endsWith(": lost pass")).length, runtimes.length * hosts.length);
  assert.equal(failures.some(s => s.endsWith(": invalid after")), route === "review-sessions");
}
const originalRows = rows.filter(r => originalCases.some(t => t.id === r.id));
const archive = { baseline: archived, candidate, rows: originalRows.map(r =>
  ({ ...r, before: { ...r.before, source: archived }, after: { ...r.after, route: r.before.route } })) };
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
assert.equal(instructions, trail("implement", "trail", "Decision trail"));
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

function runCli(script, args, input) {
  const timeout = 60_000;
  const result = spawnSync(process.execPath, [script, ...args], { input, encoding: "utf8", timeout });
  if (result.error || result.signal) {
    const reason = result.error?.code === "ETIMEDOUT" ? `timed out after ${timeout} ms` : result.error?.code || result.signal;
    assert.fail(`${script}: ${reason}`);
  }
  assert.equal(result.stderr, "");
  return result;
}

const collector = fileURLToPath(new URL("../evals/regression/collect.cjs", import.meta.url));
for (const [args, code, signal] of [[[], 1, "invalid"], [["{}"], 2, "refused"]]) {
  const result = runCli(collector, args);
  assert.equal(result.status, code);
  assert.equal(result.stdout, signal);
}
console.log("PASS: offline discovery comparison controls and synthetic collector refusal; no live acceptance");

// Filter outside the model. No excluded fields or diagnostic payloads may cross stdout.
const filter = fileURLToPath(new URL("../tools/session-filter/filter.cjs", import.meta.url));
const scope = { source: "export-1", projects: ["example"], fields: ["id", "time"],
  start: "2026-12-01T10:00:00Z", end: "2026-12-01T11:00:00Z" };
const event = { source: scope.source, project: "example", id: "A", time: scope.start,
  content: "private", extra: "private", session: "shared" };
function project(events, policy = scope) {
  const r = runCli(filter, [JSON.stringify(policy)], JSON.stringify(events));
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
