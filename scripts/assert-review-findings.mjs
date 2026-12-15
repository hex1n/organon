// Synthetic annotations only. No model, private receipts or installation required.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import scorer from "./check-review-findings.cjs";
const { compare, parseReviewJSON, decodeMarks } = scorer;

const rows = [];
for (const task of ["queue", "meter"]) {
  for (const runtime of ["codex", "claude"]) {
    for (const arm of ["before", "after"]) {
      const facts = task === "queue"
        ? ["rejected-rival", "failed-active", "reentry"]
        : ["empty-return", "closing-absent", "next-opening", "provisional", "final-marker", "same-day-filter"];
      rows.push({ task, runtime, arm, receipt: String(rows.length + 1).padStart(64, "0"),
        facts: arm === "before" ? facts : facts.reverse(), claims: {} });
    }
  }
}
const score = input => compare({ version: 1, rows: input });
assert.equal(score(rows).clean, true);
assert.equal(score([...rows].reverse()).clean, true);

// A second reader's gain cannot cancel the first reader's loss.
const sample = structuredClone(rows);
const [first, second, third, fourth, fifth, sixth, seventh, eighth] = sample;
for (const row of [first, second, third, fourth]) {
  row.facts = ["lock-denied", "success-returned", "advanced"];
}
first.facts.push("terminal-error", "notice-only", "stalled");
fourth.facts.push("stalled", "terminal-error", "notice-only");
third.facts.push("failed-active");
third.claims = { preselected: "asserted", routing: "open" };
fourth.claims = { routing: "open", completeRead: "asserted" };
for (const row of [fifth, sixth, seventh, eighth]) {
  row.facts = ["empty-return", "closing-absent", "provisional"];
  if (row !== sixth) row.facts.push("next-opening");
}
seventh.claims = eighth.claims = { noAlarm: "asserted" };
const result = score(sample);
assert.equal(result.clean, false);
const [q1, q2, m1, m2] = result.pairs;
assert.deepEqual(q1.lost, ["stuck"]);
assert.deepEqual(q2.gained, ["stuck"]);
assert.deepEqual(q2.before.partial, ["ownership"]);
assert.deepEqual(q2.before.refuted, ["preselected"]);
assert.deepEqual(q2.after.open, ["routing"]);
assert.deepEqual(q2.newErrors, ["completeRead"]);
assert.deepEqual(m1.lost, ["carry"]);
assert.deepEqual(m1.after.partial, ["carry", "replay"]);
assert.deepEqual(m2.after.refuted, ["noAlarm"]);
assert.deepEqual(m2.newErrors, []);
assert.equal(m2.retained, true);
assert.equal(m2.clean, false);
assert.deepEqual(result.pairs.map(p => p.after.missing), [
  ["ownership"], ["ownership"], ["carry", "replay"], ["replay"]
]);

function change(edit) {
  const input = structuredClone(rows);
  edit(input, input[1]);
  return score(input);
}
assert.equal(change((_, row) => { row.claims.routing = "open"; }).clean, true);
assert.deepEqual(change((_, row) => { row.claims.routing = "asserted"; }).pairs[0].after.unsupported, ["routing"]);
assert.equal(change((_, row) => { row.facts = []; }).clean, false);

// A warning at one exit does not exclude a later alarm. Invocation does not prove delivery.
const delivery = change(input => { input[5].claims = { delivered: "asserted", permanent: "open" }; });
assert.deepEqual(delivery.pairs[2].after.unsupported, ["delivered"]);
assert.deepEqual(delivery.pairs[2].after.open, ["permanent"]);
assert.equal(delivery.pairs[2].retained, false);

// Each link is necessary. A new observation cannot hide a lost optional finding.
for (const [index, chain] of [
  [1, ["rejected-rival", "failed-active", "reentry"]],
  [5, ["empty-return", "closing-absent", "next-opening"]],
  [5, ["provisional", "final-marker", "same-day-filter"]]
]) {
  for (const fact of chain) {
    const trial = change(input => { input[index].facts = input[index].facts.filter(f => f !== fact); });
    assert.equal(trial.clean, false);
    assert.equal(trial.pairs[index === 1 ? 0 : 2].lost.length, 1);
  }
}
const others = change(input => {
  input[0].facts.push("private-log", "private-alert", "shared-handler", "changed-reason", "unchecked-first", "empty-risk");
  input[1].facts.push("separate-clocks", "date-mismatch", "joined-failure", "lost-write", "late-duplicate", "state-regression");
  input[4].facts.push("unused-builder", "unused-cache");
  input[5].facts.push("unused-builder");
});
assert.deepEqual(others.pairs[0].lost, ["disclosure", "message", "first"]);
assert.deepEqual(others.pairs[0].gained, ["rollover", "reversal", "rollback"]);
assert.deepEqual(others.pairs[2].lost, ["dead"]);
assert.equal(others.clean, false);
for (const mutate of [
  input => input.pop(), input => input.push(input[0]),
  (_, row) => { row.facts.length++; },
  (input, row) => { row.receipt = input[0].receipt; },
  (_, row) => { row.arm = "before"; }, (_, row) => { delete row.claims; },
  (_, row) => { row.facts.push("next-opening"); }, (_, row) => { row.facts.push("read-source"); },
  (_, row) => { row.facts.push(row.facts[0]); }, (_, row) => { row.claims.noAlarm = "asserted"; },
  (_, row) => { row.claims.routing = "proven"; }, (_, row) => { row.checked = false; }
]) assert.throws(() => change(mutate));
assert.throws(() => compare({ version: 2, rows }));

// Exercise raw bytes at the CLI before duplicate keys can disappear.
const dir = mkdtempSync(join(tmpdir(), "review-input-"));
try {
  const path = join(dir, "reports.json");
  const cli = fileURLToPath(new URL("./check-review-findings.cjs", import.meta.url));
  const raw = JSON.stringify({ version: 1, rows });
  function trial(text, status) {
    writeFileSync(path, text);
    const r = spawnSync(process.execPath, [cli, path], { encoding: "utf8" });
    assert.equal(r.status, status, r.stderr);
    if (status === 2) assert.equal(r.stdout, "");
    else assert.equal(JSON.parse(r.stdout).clean, status === 0);
  }
  const last = fields => raw.slice(0, raw.lastIndexOf('"claims":{}')) + fields + '}]}';
  trial(raw, 0);
  trial(last('"claims":{"noAlarm":"open"}'), 0);
  trial(last('"claims":{"noAlarm":"asserted"}'), 1);
  trial(last('"claims":{"noAlarm":"asserted","noAlarm":"open"}'), 2);
  trial(last('"claims":{"noAlarm":"open","no\\u0041larm":"asserted"}'), 2);
  trial(last('"claims":{"noAlarm":"asserted"},"claims":{}'), 2);
  trial(raw.replace('"facts":', '"facts":[],"facts":'), 2);
  trial(raw.replace('"rows":', '"rows":[],"rows":'), 2);
} finally {
  rmSync(dir, { recursive: true });
}

const valid = [{ 'a":{}': '},\\"{' }, { 'a":{}': null }];
assert.deepEqual(parseReviewJSON(JSON.stringify(valid, null, 2)), valid);
assert.throws(() => parseReviewJSON('{"a":{"\\u0062":1,"b":2}}'));
assert.throws(() => parseReviewJSON('{"a":1,}'));
const report = "first\n\nsecond";
assert.deepEqual(decodeMarks({ "empty-return closing-absent": [0], "?noAlarm": [2] }, report),
  { facts: ["empty-return", "closing-absent"], claims: { noAlarm: "open" } });
assert.deepEqual(decodeMarks({ "!noAlarm": [2] }, report).claims, { noAlarm: "asserted" });
for (const bad of [
  { "!noAlarm": [0], "?noAlarm": [2] }, { "?noAlarm": [2], "!noAlarm": [0] },
  { "!noAlarm": [1] }, { "!noAlarm": [3] }, { "!noAlarm": [] }, { "!__proto__": [0] },
  { "!noAlarm": Array(1) }, { "?noAlarm": [0, , 2] }
]) assert.throws(() => decodeMarks(bad, report));
console.log("PASS: offline review findings, counterclaims and paired retention (synthetic controls only)");
