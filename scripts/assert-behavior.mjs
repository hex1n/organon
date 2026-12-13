// Offline controls only. No user configuration, installed agents or model calls.
import assert from "node:assert/strict";
import fs from "node:fs";
import cases from "../evals/behavior/cases.cjs";
import { grade, prompt, extract } from "../evals/behavior/probe.cjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { matrix, summarize } from "../evals/behavior/run.cjs";

const skills = fs.readdirSync(new URL("../plugins/organon/skills/", import.meta.url), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
assert.deepEqual(Object.keys(cases).sort(), skills);
assert.ok(skills.length);
assert.throws(() => matrix("unknown", 1));
assert.throws(() => matrix(undefined, 0));
assert.throws(() => summarize({ finished: true, repeat: 1, rows: [] }));
assert.throws(() => summarize({ finished: false, repeat: 1, rows: matrix(undefined, 1) }));

// Replay the two CLI event shapes with the actual skill text, not private session logs.
const folder = fileURLToPath(new URL("../plugins/organon/skills/historia", import.meta.url));
const file = path.join(folder, "SKILL.md");
const body = fs.readFileSync(file, "utf8");
const headerOnly = body.split("\n").slice(0, 2).join("\n") + "\n";
function evidence(runtime, text, other = false) {
  const read = (id, target) => ({ type: "item.completed", item: { id, type: "command_execution",
    command: "cat " + target, exit_code: 0, aggregated_output: text } });
  const stream = runtime === "codex" ? [
    read("1", file), ...(other ? [read("2", path.join(folder, "..", "other.md"))] : []),
    { type: "item.completed", item: { type: "agent_message", text: "reply" } }, { type: "turn.completed" },
  ] : [
    { type: "system", subtype: "init", plugins: [{ name: "organon", path: path.dirname(path.dirname(folder)) }] },
    { type: "assistant", message: { content: [{ type: "tool_use", id: "1", name: "Read",
      input: { file_path: other ? folder + path.sep + "../other.md" : file } }] } },
    { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "1", content: text }] } },
    { type: "result", subtype: "success", result: "reply" },
  ];
  return extract(runtime, "historia", folder, stream.map(event => JSON.stringify(event)).join("\n"));
}
for (const runtime of ["codex", "claude"]) {
  assert.equal(evidence(runtime, body).loaded, true);
  assert.equal(evidence(runtime, headerOnly).loaded, false);
  assert.equal(evidence(runtime, body, true).unexpected, true);
}

let negatives = 0;
for (const [skill, { fields }] of Object.entries(cases)) {
  const message = prompt("codex", skill, "fixture");
  const expected = Object.fromEntries(Object.entries(fields).map(([key, [, value]]) => [key, value]));
  const header = skill === "dokimasia" ? "technical_verdict: SUSPENDED\ncandidate_sha256: UNVERIFIED\n" : "";
  const good = { exit: 0, loaded: true, complete: true, unexpected: false,
    answer: header + "Synthetic reasoning.\n" + JSON.stringify(expected) };
  assert.deepEqual(grade(skill, good), []);
  for (const [key, [question, value]] of Object.entries(fields)) {
    assert(message.includes(question));
    const wrong = typeof value === "boolean" ? !value : typeof value === "number" ? value + 1 : "wrong";
    const answer = header + "Synthetic reasoning.\n" + JSON.stringify({ ...expected, [key]: wrong });
    assert.deepEqual(grade(skill, { ...good, answer }), [key]);
    negatives++;
  }
  for (const fault of [{ exit: 1 }, { complete: false }, { loaded: false }, { unexpected: true },
    { answer: "" }, { answer: "OK\n{}" }, { answer: good.answer + "\nnot JSON" }]) {
    assert(grade(skill, { ...good, ...fault }).length);
  }
  if (header) assert.deepEqual(grade(skill, { ...good, answer: good.answer.replace("SUSPENDED", "GO") }), ["review-header"]);
}
console.log("PASS: offline behavior controls, " + skills.length + " skills, " + negatives + " decision mutations");
