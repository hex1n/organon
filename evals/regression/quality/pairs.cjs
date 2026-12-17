// Compare one frozen operation across implementations. No model or project execution here.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { parseReviewJSON } = require("../../../scripts/check-review-findings.cjs");

function fields(obj, keys) {
  assert(obj && Object.getPrototypeOf(obj) === Object.prototype);
  if (keys) assert.deepEqual(Object.keys(obj).sort(), [...keys].sort());
}
function digest(value) {
  assert(typeof value === "string" && /^[0-9a-f]{64}$/.test(value));
}
function comparePair(input) {
  fields(input, ["plan", "rows"]);
  const { plan, rows } = input;
  fields(plan, ["version", "source", "suite", "expected", "arms"]);
  assert.equal(plan.version, 1);
  digest(plan.source);
  digest(plan.suite);
  fields(plan.expected);
  const keys = Object.keys(plan.expected);
  assert(keys.length && keys.every(k => /^[a-z][a-z0-9_.-]*$/.test(k)));
  const valid = x => typeof x === "string" && x.trim().length > 0;
  assert(Object.values(plan.expected).every(valid));
  assert(Array.isArray(plan.arms) && Array.isArray(rows) && rows.length === plan.arms.length);
  const roles = plan.arms.map(a => a.role);
  assert.equal(roles.filter(x => x === "reference").length, 1);
  assert(roles.includes("complex") && roles.includes("fault"));
  const seen = new Set();
  const results = plan.arms.map(({ role, artifact, witness }, i) => {
    assert(["reference", "complex", "fault"].includes(role));
    const fault = role === "fault";
    fields(plan.arms[i], fault ? ["role", "artifact", "witness"] : ["role", "artifact"]);
    if (fault) assert(keys.includes(witness));
    digest(artifact);
    assert(!seen.has(artifact));
    seen.add(artifact);
    const row = rows[i];
    fields(row, ["artifact", "source", "suite", "observed"]);
    for (const k of ["source", "suite"]) assert.equal(row[k], plan[k]);
    assert.equal(row.artifact, artifact);
    fields(row.observed, keys);
    assert(Object.values(row.observed).every(valid));
    const differences = keys.filter(k => row.observed[k] !== plan.expected[k]);
    const matched = fault ? differences.includes(witness) : differences.length === 0;
    return { role, artifact, differences, matched };
  });
  return { matched: results.every(r => r.matched), results };
}

module.exports = { comparePair };
if (require.main === module) {
  try {
    assert.equal(process.argv.length, 2);
    const result = comparePair(parseReviewJSON(readFileSync(0, "utf8")));
    console.log(JSON.stringify(result));
    process.exitCode = result.matched ? 0 : 1;
  } catch {
    console.error("Invalid pair evidence. See evals/regression/quality/README.md.");
    process.exitCode = 2;
  }
}
