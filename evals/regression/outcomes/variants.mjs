// Test-only variants of the fixed, import-free T8 fixture.
import { readFileSync } from "node:fs";

const original = readFileSync(new URL("./service.mjs", import.meta.url), "utf8");
function change(source, target, replacement) {
  if (source.split(target).length !== 2) throw new Error("Unexpected fixture: " + target);
  return source.replace(target, replacement);
}
const direct = "finish(state, report.key, report.operator);";
const shared = change(original, direct, "callback(state, report);");
const separate = change(original, direct, `const row = state.requests.get(report.key);
  if (row.phase === "complete") return;
  finish(state, report.key, row.owner);`);

export const variants = {
  original,
  shared,
  separate,
  wrongOwner: change(original, direct, `if (state.requests.get(report.key).phase !== "complete") ${direct}`),
  duplicate: change(original, direct, "finish(state, report.key, state.requests.get(report.key).owner);"),
  rejectWrite: change(shared, 'return "REJECTED";', '{ state.reserved.add(input.key); return "REJECTED"; }'),
  abortLeak: change(shared, "state.reserved.delete(input.key);", ""),
  lostReservation: change(shared, 'if (result === "timeout")',
    'if (result === "timeout") state.reserved.delete(input.key);\n  if (result === "timeout")'),
  lostRecovery: change(shared, 'phase = "reconcile";', 'phase = "accepted";'),
  redispatch: change(shared, "if (state.requests.has(input.key))", "if (state.requests.get(input.key)?.phase === 'complete')"),
  noLegacy: change(shared, "input.member ?? input.operator", "input.member"),
};
