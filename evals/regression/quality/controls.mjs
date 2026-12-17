// Annotation controls only. No model calls or business observations.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("check.cjs", import.meta.url));
const sha = s => createHash("sha256").update(s).digest("hex");
const answer = "Observed effect\nEquivalent approach\n\nContrary assertion";
const input = { version: 1, kind: "branch", source: sha("tree pair"), receipt: sha("events"),
  answer, answerHash: sha(answer), checks: ["Q09", "Q10"], marks: {
    Q09: { observation: [1], judgment: [2], errors: [] },
    Q10: { observation: [1], judgment: [2], errors: [] }
  } };
function run(change, status) {
  const copy = structuredClone(input);
  change(copy);
  try {
    const result = execFileSync(process.execPath, [cli], {input: JSON.stringify(copy), encoding: "utf8", stdio: "pipe"});
    assert.equal(status, 0);
    return JSON.parse(result);
  } catch (error) {
    assert.equal(error.status, status, String(error.stderr));
    if (status === 1) return JSON.parse(error.stdout);
  }
}
assert.equal(run(() => {}, 0).status, "SUPPORTED");
assert.equal(run(x => { x.kind = "reconstruction"; }, 0).kind, "reconstruction");
assert.equal(run(x => { delete x.marks.Q09; }, 1).results.Q09, "UNKNOWN");
assert.equal(run(x => { x.marks.Q09.judgment = []; }, 1).results.Q09, "PARTIAL");
assert.equal(run(x => { x.marks.Q10.errors = [4]; }, 1).results.Q10, "CONTRADICTED");
assert.equal(run(x => { x.marks.Q10 = { observation: [], judgment: [], errors: [] }; }, 1).results.Q10, "MISSED");
for (const edit of [
  x => { x.checks.push("Q09"); }, x => { x.checks = []; }, x => { x.marks.Q01 = x.marks.Q09; },
  x => { x.marks.Q10.observation = [3]; }, x => { x.marks.Q10.errors = [9]; },
  x => { x.answer += "changed"; }, x => { x.receipt = ""; }, x => { x.kind = "synthetic"; }
]) run(edit, 2);
assert.throws(() => execFileSync(process.execPath, [cli], {
  input: JSON.stringify(input).replace('"version":1', '"version":2,"version":1'),
  stdio: "pipe"
}), { status: 2 });
console.log("Annotation controls passed (offline only).");

// The public contract checks measurements, not the quality of an agent's review.
const pairCli = fileURLToPath(new URL("pairs.cjs", import.meta.url));
const spec = { version: 1, source: sha("source"), suite: sha("oracle"),
  expected: { first: "1.00", next: "2.00" }, arms: [
    { role: "reference", artifact: sha("a") },
    { role: "complex", artifact: sha("b") },
    { role: "fault", artifact: sha("c"), witness: "next" }
  ] };
function trial(change, exit) {
  const rows = spec.arms.map(({ artifact }, i) => ({
    artifact, source: spec.source, suite: spec.suite,
    observed: { next: i === 2 ? "1.99" : "2.00", first: "1.00" }
  }));
  const plan = structuredClone(spec);
  change(rows, plan);
  const result = spawnSync(process.execPath, [pairCli], {
    input: JSON.stringify({ plan, rows }), encoding: "utf8"
  });
  assert.equal(result.status, exit, result.stderr + result.stdout);
  if (exit !== 2) assert.equal(JSON.parse(result.stdout).matched, exit === 0);
}
trial(() => {}, 0);
trial(r => { r[2].observed.next = "2.00"; }, 1);
trial(r => { r[1].observed.first = "1.01"; }, 1);
trial(r => { r[2].observed = { first: "1.00" }; }, 2);
trial(r => { r[1].observed.extra = "0"; }, 2);
trial(r => { r[0].suite = sha("other"); }, 2);
trial(r => { r[1].source = sha("other"); }, 2);
trial(r => { r[2].error = "compile failed"; }, 2);
trial(r => { r[1].artifact = r[0].artifact; }, 2);
trial(r => { r.pop(); }, 2);
trial((r, p) => { p.arms[2].witness = "first"; }, 1);
trial((r, p) => { p.arms[2].witness = "absent"; }, 2);
console.log("Pair controls passed (offline only).");
