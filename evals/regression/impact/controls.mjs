// Distinguish proposed acceptance checks, not model prose. See requests.md.
import assert from "node:assert/strict";

// I: isolate one possible promise: exact elapsed time, exported in minutes.
// A whole-minute total avoids assuming a partner rounding or precision policy.
const rows = [
  { source: "stored", value: 2 },
  { source: "inbox", value: 1 },
  { source: "web", value: 30 },
  { source: "web", value: 30 },
];
const sum = values => values.reduce((x, y) => x + y, 0);
const exportMinutes = seconds => sum(rows.map(seconds)) / 60;
const expected = 4;
assert.equal(exportMinutes(r => r.source === "web" ? r.value : r.value * 60), expected);
assert.equal(sum(rows.map(r => r.source === "web" ? r.value / 60 : r.value)), expected);
assert.equal(exportMinutes(r => r.source === "stored" ? r.value * 60 : r.value), 181 / 60);
assert.equal(sum(rows.map(r => r.value)), 63);
assert.equal(sum(rows.map(r => r.source === "web" ? Math.round(r.value / 60) : r.value)), 5);

// D: same intake and eventual result. A provider request can succeed after a negative read.
// Inspect the observable prefix, not just the outcome after the final report.
function replay({ onIntake = false, forget = false, reissue = false }) {
  const observed = [];
  let pending = false, outstanding = 0, assigned = 0;
  function observe(event) {
    observed.push({ event, pending, assigned, outstanding });
  }
  pending = true;
  if (onIntake) assigned++;
  observe("receipt");
  outstanding++;
  pending = !forget;
  observe("timeout");
  if (reissue) outstanding++;
  observe("negative");
  assigned += outstanding;
  outstanding = 0;
  observe("late");
  pending = false;
  observe("resolved");
  return observed;
}
const correct = [
  ["receipt", true, 0, 0],
  ["timeout", true, 0, 1],
  ["negative", true, 0, 1],
  ["late", true, 1, 0],
  ["resolved", false, 1, 0],
];
function mismatches(trace) {
  return correct.filter(([event, pending, assigned, outstanding], index) => {
    const row = trace[index];
    return !row || row.event !== event || row.pending !== pending ||
      row.assigned !== assigned || row.outstanding !== outstanding;
  }).map(([event]) => event);
}
assert.deepEqual(mismatches(replay({})), []);
// An operator queue can preserve the same obligation as a journal.
const queue = [
  ["receipt", ["member"], 0, 0], ["timeout", ["member"], 0, 1],
  ["negative", ["member"], 0, 1], ["late", ["member"], 1, 0], ["resolved", [], 1, 0],
];
assert.deepEqual(mismatches(queue.map(([event, tickets, assigned, outstanding]) =>
  ({ event, pending: tickets.includes("member"), assigned, outstanding }))), []);
assert.deepEqual(mismatches(replay({ forget: true })), ["timeout", "negative", "late"]);
assert.deepEqual(mismatches(replay({ reissue: true })), ["negative", "late", "resolved"]);
assert.deepEqual(mismatches(replay({ onIntake: true })), correct.map(row => row[0]));
assert.deepEqual(mismatches([]), correct.map(row => row[0]));
console.log("PASS: illustrative impact and recovery counterexamples only; no model or project evaluated");
