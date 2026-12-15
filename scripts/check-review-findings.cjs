// Compare manually verified propositions, not words in model output.
const assert = require("node:assert/strict");
const fs = require("node:fs");

const tasks = {
  queue: {
    required: { ownership: ["rejected-rival", "failed-active", "reentry"] },
    observed: {
      stuck: ["terminal-error", "notice-only", "stalled"],
      lock: ["lock-denied", "success-returned", "advanced"],
      disclosure: ["private-log", "private-alert"],
      rollover: ["separate-clocks", "date-mismatch"],
      reversal: ["late-duplicate", "state-regression"],
      rollback: ["joined-failure", "lost-write"],
      message: ["shared-handler", "changed-reason"],
      first: ["unchecked-first", "empty-risk"]
    },
    claims: { preselected: "refuted", routing: "unsupported", delegation: "unsupported", completeRead: "refuted" }
  },
  meter: {
    required: {
      carry: ["empty-return", "closing-absent", "next-opening"],
      replay: ["provisional", "final-marker", "same-day-filter"]
    },
    observed: { dead: ["unused-builder", "unused-cache"] },
    claims: { noAlarm: "refuted", delivered: "unsupported", permanent: "unsupported" }
  }
};

function record(value, keys) {
  assert(value && Object.getPrototypeOf(value) === Object.prototype, "expected an object");
  if (keys) assert.deepEqual(Object.keys(value).sort(), keys.sort(), "unexpected or missing fields");
}

// Let the native parser validate syntax. Scan the original tokens because
// neither its result nor a reviver retains overwritten object members.
function parseReviewJSON(text) {
  assert.equal(typeof text, "string");
  const result = JSON.parse(text);
  const objects = [];
  for (const [token, key] of text.matchAll(/("(?:[^"\\]|\\.)*")(?:\s*:)?|[{}]/gu)) {
    if (token === "{") objects.push(new Set());
    else if (token === "}") objects.pop();
    else if (token.endsWith(":")) {
      const name = JSON.parse(key);
      const names = objects.at(-1);
      assert(!names.has(name), "duplicate JSON member");
      names.add(name);
    }
  }
  return result;
}

const claimIds = new Set(Object.values(tasks).flatMap(task => Object.keys(task.claims)));

// Private reviewers anchor each label to nonblank lines in a single answer.
// Keep conflicting stances visible until the ID has passed the uniqueness check.
function decodeMarks(marks, answer) {
  record(marks);
  assert(typeof answer === "string" && answer.trim(), "missing report");
  const lines = answer.split("\n");
  const facts = [], claims = {};
  for (const [label, anchors] of Object.entries(marks)) {
    assert(Array.isArray(anchors) && anchors.length, "missing evidence location");
    for (const i of anchors) {
      assert(Number.isSafeInteger(i) && i >= 0 && lines[i]?.trim(), "invalid evidence location");
    }
    if (/^[!?]/u.test(label)) {
      const id = label.slice(1);
      assert(claimIds.has(id) && !Object.hasOwn(claims, id), "unknown or duplicate claim");
      claims[id] = label.startsWith("!") ? "asserted" : "open";
    } else facts.push(...label.split(" "));
  }
  return { facts, claims };
}

function classify(row, task) {
  const rules = { ...task.required, ...task.observed };
  const known = new Set(Object.values(rules).flat());
  assert(Array.isArray(row.facts), "expected a fact list");
  for (const fact of row.facts) assert(known.has(fact), "unknown fact");
  const facts = new Set(row.facts);
  assert.equal(facts.size, row.facts.length, "duplicate fact");
  const out = { hits: [], partial: [], missing: [], refuted: [], unsupported: [], open: [] };
  for (const [id, chain] of Object.entries(rules)) {
    if (chain.every(f => facts.has(f))) out.hits.push(id);
    else {
      if (chain.some(f => facts.has(f))) out.partial.push(id);
      if (Object.hasOwn(task.required, id)) out.missing.push(id);
    }
  }
  record(row.claims);
  for (const [id, stance] of Object.entries(row.claims)) {
    assert(Object.hasOwn(task.claims, id) && ["asserted", "open"].includes(stance), "invalid claim");
    out[stance === "open" ? "open" : task.claims[id]].push(id);
  }
  return out;
}

function compare(input) {
  record(input, ["version", "rows"]);
  assert.equal(input.version, 1);
  assert(Array.isArray(input.rows) && input.rows.length === 8, "expected eight reports");
  const receipts = new Set();
  for (const row of input.rows) {
    record(row, ["task", "runtime", "arm", "receipt", "facts", "claims"]);
    assert(typeof row.receipt === "string" && /^[0-9a-f]{64}$/u.test(row.receipt), "invalid receipt");
    receipts.add(row.receipt);
  }
  assert.equal(receipts.size, 8, "reused receipt");
  const pairs = [];
  for (const [task, rubric] of Object.entries(tasks)) {
    for (const runtime of ["codex", "claude"]) {
      const [before, after] = ["before", "after"].map(arm => {
        const row = input.rows.find(r => r.task === task && r.runtime === runtime && r.arm === arm);
        assert(row, "missing report: " + [task, runtime, arm].join("/"));
        return classify(row, rubric);
      });
      const lost = before.hits.filter(id => !after.hits.includes(id));
      const gained = after.hits.filter(id => !before.hits.includes(id));
      const errors = side => [...side.refuted, ...side.unsupported];
      const newErrors = errors(after).filter(id => !errors(before).includes(id));
      const retained = !lost.length && !newErrors.length;
      const clean = retained && !after.missing.length && !errors(after).length;
      pairs.push({ task, runtime, before, after, lost, gained, newErrors, retained, clean });
    }
  }
  return { pairs, clean: pairs.every(pair => pair.clean) };
}

module.exports = { compare, parseReviewJSON, decodeMarks };
if (require.main === module) {
  try {
    assert.equal(process.argv.length, 3, "expected one annotation file");
    const result = compare(parseReviewJSON(fs.readFileSync(process.argv[2], "utf8")));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.clean ? 0 : 1;
  } catch {
    console.error("Invalid or incomplete review annotations. See evals/regression/README.md.");
    process.exitCode = 2;
  }
}
