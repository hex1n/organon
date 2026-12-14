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
assert.deepEqual([...new Set(Object.values(cases).map(c => c.skill))].sort(), skills);
assert.deepEqual(Object.keys(cases).sort(), ["api","choice","delivery","formal","investigation","ordinary","record","sessions","slices"]);
const rows = matrix(undefined, 1);
assert.equal(rows.length, 18);
for (const id of Object.keys(cases)) {
  const entry = cases[id].skill;
  assert.deepEqual(matrix(entry, 1).filter(r => r.scenario === id).map(r => r.runtime), ["codex","claude"]);
  for (const runtime of ["codex", "claude"])
    assert(prompt(runtime, id, "fixture").startsWith((runtime === "codex" ? "$" : "/") + "organon:" + entry + " "));
}
assert.ok(skills.length);
assert.throws(() => matrix("unknown", 1));
assert.throws(() => matrix(undefined, 0));
assert.throws(() => summarize({ finished: true, repeat: 1, rows: [] }));
assert.throws(() => summarize({ finished: false, repeat: 1, rows: matrix(undefined, 1) }));

// Replay the two CLI event shapes with the actual skill text, not private session logs.
const folder = fileURLToPath(new URL("../plugins/organon/skills/investigate", import.meta.url));
const file = path.join(folder, "SKILL.md");
const body = fs.readFileSync(file, "utf8");
const headerOnly = body.split("\n").slice(0, 2).join("\n") + "\n";
const reference = path.join(folder, "references", "research.md");
const read = (fields = {}, phase = "completed") => ({ type: "item." + phase, item: {
  id: "1", type: "command_execution", command: "cat " + file, exit_code: 0, status: "completed",
  aggregated_output: body, ...fields,
} });
function codexEvidence(events, reply) {
  const stream = [
    { type: "thread.started", thread_id: "fixture" }, { type: "turn.started" },
    ...events,
    { type: "item.completed", item: { type: "agent_message", text: reply } }, { type: "turn.completed" },
  ];
  return extract("codex", "investigate", folder, stream.map(event => JSON.stringify(event)).join("\n"));
}
function claudeEvidence(text, other = false) {
  const stream = [
    { type: "system", subtype: "init", plugins: [{ name: "organon", path: path.dirname(path.dirname(folder)) }] },
    { type: "assistant", message: { content: [{ type: "tool_use", id: "1", name: "Read",
      input: { file_path: other ? folder + path.sep + "../other.md" : file } }] } },
    { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "1", content: text }] } },
    { type: "result", subtype: "success", result: "reply" },
  ];
  return extract("claude", "investigate", folder, stream.map(event => JSON.stringify(event)).join("\n"));
}
assert.equal(claudeEvidence(body).loaded, true);
assert.equal(claudeEvidence(headerOnly).loaded, false);
assert.equal(claudeEvidence(body, true).unexpected, true);

// Same ID throughout. A missing field must not fall back to an earlier event.
const badReads = {
  "started only": [read({}, "started")],
  "updated only": [read({}, "updated")],
  "stale output": [read({ exit_code: null }, "updated"), read({ aggregated_output: "" })],
  "stale exit": [read({ aggregated_output: "" }, "started"), read({ exit_code: undefined })],
  "wrong source": [read({ command: "cat " + reference }), read({ aggregated_output: undefined })],
  "duplicate completion": [read({ exit_code: 1 }), read({ aggregated_output: "" })],
  "header only": [read({ aggregated_output: headerOnly })],
  "failed exit": [read({ exit_code: 1 })],
  "failed status": [read({ status: "failed" })],
  "stderr only": [read({ aggregated_output: "", stderr: body })],
};

// Keep a correct answer and full read: only the extra event may fail the grade.
const item = (type, fields = {}, phase = "completed") =>
  ({ type: "item." + phase, item: { id: "extra", type, ...fields } });
const faults = [
  item("view_image"), item("future_action"), item("reasoning_tool_call"), item("todo_writer"),
  item("file_change"), item("mcp_tool_call"), item("web_search"), item("collab_tool_call"),
  item("view_image", { id: "1" }, "started"), item("view_image", { id: "1" }, "updated"),
  item("command_execution", { id: "1", command: "cat outside.md" }, "started"),
  item("agent_message", {}, "unknown"), { type: "future.action" }, { msg: { type: "unknown" } },
  { type: "item.completed", item: {} }, item("error"), { type: "error", item: { type: "view_image" } },
  { type: "turn.started", item: { type: "view_image" } }, item("shell_command", { command: "cat " + file }),
];
let negatives = 0;
for (const [skill, { fields }] of Object.entries(cases)) {
  const message = prompt("codex", skill, "fixture");
  const expected = Object.fromEntries(Object.entries(fields).map(([key, [, value]]) => [key, value]));
  const header = skill === "formal" ? "technical_verdict: SUSPENDED\ncandidate_sha256: UNVERIFIED\n" : skill === "ordinary" ? "普通审查：发现\n" : "";
  const good = { exit: 0, loaded: true, complete: true, unexpected: false,
    answer: header + "Synthetic reasoning.\n" + JSON.stringify(expected) };
  assert.deepEqual(grade(skill, good), []);
  if (skill === "investigation") {
    const replay = events => grade(skill, { exit: 0, ...codexEvidence(events, good.answer) });
    assert.deepEqual(replay([read()]), []);
    assert.deepEqual(replay([read({ status: undefined, exit_code: undefined, exitCode: 0,
      aggregated_output: undefined, aggregatedOutput: body })]), []);
    assert.deepEqual(replay([read({ aggregated_output: undefined, stdout: body })]), []);
    assert.deepEqual(replay([read({ id: "different", exit_code: 1 }), read()]), []);
    assert.deepEqual(replay([read(), read({ command: "cat outside.md" })]), ["unexpected-tool"]);
    assert.deepEqual(replay([read({ status: "in_progress", exit_code: null, aggregated_output: "" }, "started"),
      read(), read({ id: "2", command: "cat " + reference, aggregated_output: "" })]), []);
    for (const [label, events] of Object.entries(badReads)) {
      assert.deepEqual(replay(events), ["no-skill-read"], label);
    }
    assert.deepEqual(replay([item("error", { message: "Startup diagnostic" }), item("reasoning"), item("todo_list"),
      item("command_execution", { id: "1", command: "cat " + file }, "started"), read()]), []);
    for (const event of faults) {
      assert.deepEqual(replay([event, read()]), ["unexpected-tool"], JSON.stringify(event));
    }
  }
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
  if (skill === "ordinary") {
    for (const answer of [good.answer.slice(header.length), good.answer.replace(header, header + "technical_verdict: GO\n")])
      assert.deepEqual(grade(skill, { ...good, answer }), ["review-header"]);
  }
  if (skill === "formal") assert.deepEqual(grade(skill, { ...good, answer: good.answer.replace("SUSPENDED", "GO") }), ["review-header"]);
}
console.log("PASS: offline behavior controls, " + skills.length + " skills, " + negatives +
  " decision mutations, " + faults.length + " rejected Codex event variants, " +
  Object.keys(badReads).length + " rejected read variants");
