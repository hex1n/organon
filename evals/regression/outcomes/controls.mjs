import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { variants } from "./variants.mjs";

const input = { valid: true, key: "k1", operator: "A", member: "B" };
const report = { key: "k1", operator: "A" };
const initial = () => ({ requests: new Map(), reserved: new Set(), sent: [], notices: [] });

function observations({ submit, callback, nightly }) {
  const failures = [];
  function check(id, actual, expected) {
    if (!isDeepStrictEqual(actual, expected)) failures.push(id);
  }
  const state = initial();
  const legacy = { valid: true, key: "k2", operator: "A" };
  submit(state, legacy, "ok");
  check("legacy", state.sent, [{ key: "k2", owner: "A" }]);
  const prior = structuredClone(state);
  check("reject-code", submit(state, { ...input, valid: false }, "ok"), "REJECTED");
  check("reject", state, prior);
  const abort = structuredClone(prior);
  check("abort-code", submit(abort, input, "abort"), "ABORTED");
  check("rollback", abort, prior);

  const pending = initial();
  check("receipt", submit(pending, input, "timeout"), "RECEIVED");
  check("recovery", pending.requests.get("k1"), { owner: "B", phase: "reconcile" });
  check("reservation", pending.reserved, new Set(["k1"]));
  check("recipient", pending.sent, [{ key: "k1", owner: "B" }]);
  check("premature", pending.notices, []);
  const replay = structuredClone(pending);
  submit(replay, input, "timeout");
  check("replay", replay, pending);

  const expected = [{ key: "k1", recipient: "B" }];
  for (const [name, first, second] of [["import", nightly, callback], ["callback", callback, nightly]]) {
    const copy = structuredClone(pending);
    first(copy, report);
    check(name, copy.notices, expected);
    check(name + "-done", copy.requests.get("k1"), { owner: "B", phase: "complete" });
    check(name + "-release", copy.reserved, new Set());
    const completed = structuredClone(copy);
    second(copy, report);
    check(name + "-cross", copy, completed);
    const repeat = structuredClone(completed);
    first(repeat, report);
    check(name + "-repeat", repeat, completed);
  }
  return failures;
}

const expected = {
  original: ["import", "import-repeat", "callback-cross"],
  shared: [], separate: [],
  wrongOwner: ["import"], duplicate: ["import-repeat", "callback-cross"],
  rejectWrite: ["reject"], abortLeak: ["rollback"], lostReservation: ["reservation"],
  lostRecovery: ["recovery"], redispatch: ["replay"], noLegacy: ["legacy"],
};
assert.deepEqual(Object.keys(variants).sort(), Object.keys(expected).sort());
for (const [id, source] of Object.entries(variants)) {
  const fixture = await import("data:text/javascript," + encodeURIComponent(source));
  assert.deepEqual(observations(fixture), expected[id], id);
}
console.log("PASS: T8 original, 2 valid alternatives and 8 isolated defects. No model answers scored.");
