// Validate a human annotation of one frozen report. Never infer evidence from keywords.
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { parseReviewJSON } = require("../../../scripts/check-review-findings.cjs");
const rubric = require("./rubric.json");

function object(value, keys) {
  assert(value && Object.getPrototypeOf(value) === Object.prototype);
  if (keys) assert.deepEqual(Object.keys(value).sort(), keys.sort());
}

function assess(row) {
  object(row, ["version", "kind", "source", "receipt", "answer", "answerHash", "checks", "marks"]);
  assert.equal(row.version, 1);
  assert(["branch", "snapshot", "reconstruction"].includes(row.kind));
  for (const id of [row.source, row.receipt]) assert(typeof id === "string" && /^[a-f0-9]{64}$/.test(id));
  assert(typeof row.answer === "string" && row.answer.trim());
  assert.equal(createHash("sha256").update(row.answer).digest("hex"), row.answerHash);
  const lines = row.answer.split("\n");
  assert(Array.isArray(row.checks) && row.checks.length && new Set(row.checks).size === row.checks.length);
  object(row.marks);
  for (const id of Object.keys(row.marks)) assert(row.checks.includes(id));

  const results = {};
  for (const id of row.checks) {
    assert(typeof id === "string" && Object.hasOwn(rubric, id));
    if (!Object.hasOwn(row.marks, id)) {
      results[id] = "UNKNOWN";
      continue;
    }
    const mark = row.marks[id];
    object(mark, ["observation", "judgment", "errors"]);
    for (const refs of Object.values(mark)) {
      assert(Array.isArray(refs) && new Set(refs).size === refs.length);
      for (const n of refs) assert(Number.isSafeInteger(n) && n > 0 && lines[n - 1]?.trim());
    }
    if (mark.errors.length) results[id] = "CONTRADICTED";
    else if (mark.observation.length && mark.judgment.length) results[id] = "SUPPORTED";
    else if (mark.observation.length || mark.judgment.length) results[id] = "PARTIAL";
    else results[id] = "MISSED";
  }
  const status = Object.values(results).every(s => s === "SUPPORTED") ? "SUPPORTED" : "INCOMPLETE";
  return { kind: row.kind, source: row.source, receipt: row.receipt, answerHash: row.answerHash, results, status };
}

module.exports = { assess };
if (require.main === module) {
  try {
    assert.equal(process.argv.length, 2);
    const result = assess(parseReviewJSON(readFileSync(0, "utf8")));
    console.log(JSON.stringify(result));
    process.exitCode = result.status === "SUPPORTED" ? 0 : 1;
  } catch {
    console.error("Invalid annotation. See evals/regression/quality/README.md.");
    process.exitCode = 2;
  }
}
