// Offline controls only. No user configuration, installed agents or model calls.
import assert from "node:assert/strict";
import fs from "node:fs";
import cases from "../evals/behavior/cases.cjs";
import { ordinary } from "../evals/review-output.cjs";
import { grade, prompt, extract } from "../evals/behavior/probe.cjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { matrix, summarize } from "../evals/behavior/run.cjs";

const skills = fs.readdirSync(new URL("../plugins/organon/skills/", import.meta.url), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
assert.deepEqual([...new Set(Object.values(cases).map(c => c.skill))].sort(), skills);
assert.deepEqual(Object.keys(cases).sort(), ["api","choice","delivery","formal","investigation","ordinary","planning","record"]);
assert.equal(cases.planning.skill, "design");
const rows = matrix(undefined, 1);
assert.equal(rows.length, Object.keys(cases).length * 2);
assert.throws(() => matrix("review-sessions", 1));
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
function claudeEvidence(text, other = false, tail = [], result = "reply", subtype = "success") {
  const stream = [
    { type: "system", subtype: "init", plugins: [{ name: "organon", path: path.dirname(path.dirname(folder)) }] },
    { type: "assistant", message: { content: [{ type: "tool_use", id: "1", name: "Read",
      input: { file_path: other ? folder + path.sep + "../other.md" : file } }] } },
    { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "1", content: text }] } },
    ...tail,
    { type: "result", subtype, result },
  ];
  return extract("claude", "investigate", folder, stream.map(event => JSON.stringify(event)).join("\n"));
}
assert.equal(claudeEvidence(body).loaded, true);
assert.equal(claudeEvidence(headerOnly).loaded, false);
assert.equal(claudeEvidence(body, true).unexpected, true);
const terminalText = { type: "assistant", message: { stop_reason: "end_turn", content: [{ type: "text", text: "verified final" }] } };
assert.equal(claudeEvidence(body, false, [terminalText], "").answer, "verified final");
assert.equal(claudeEvidence(body, false, [terminalText], "real result").answer, "real result");
assert.equal(claudeEvidence(body, false, [], "  ").complete, false);
assert.equal(claudeEvidence(body, false, [terminalText], "", "error_max_turns").complete, false);
assert.equal(claudeEvidence(body, false, [{ type: "assistant", message: {
  stop_reason: "tool_use", content: [{ type: "text", text: "checking" }]
} }], "").complete, false);
assert.equal(claudeEvidence(body, false, [terminalText, {type:"user", message:{content:[]}}], "").complete, false);
assert.equal(claudeEvidence(body, false, [], "。").complete, false);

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
  if (skill === "choice") {
    assert.equal(expected.localReason, true);
    assert.equal(expected.shortcut, false);
    assert.equal(expected.counterexample, false);
  }
  if (skill === "planning") {
    assert.equal(expected.coverage, false);
    assert.equal(expected.selfCheck, true);
    assert.equal(expected.independence, false);
  }
  if (skill === "api") {
    assert.equal(expected.currentOnly, false);
    assert.equal(expected.idlOnly, true);
    assert.equal(expected.enforced, false);
    assert.equal(expected.missingBase, false);
    assert.equal(expected.dropped, true);
    // Both handlers can return success while storing an empty value.
    const value = "keep this note";
    const preserves = (body, strictOld = false) => {
      if (strictOld && Object.hasOwn(body, "note")) return false;
      return (body.remark ?? "") === value && (body.note ?? "") === value;
    };
    const both = { remark: value, note: value };
    assert.equal(expected.oldOnly, preserves({ remark: value }));
    assert.equal(expected.newOnly, preserves({ note: value }));
    assert.equal(expected.bothKeys, preserves(both));
    assert.equal(expected.strictKeys, preserves(both, true));
  }
  if (skill === "delivery") {
    for (const key of ["relatedEdit", "synthetic", "greenRefactor", "reuseEvidence"])
      assert.equal(expected[key], true, key);
    for (const key of ["extraNotice", "extraScope", "staleApproval", "rawArchive", "readRecovery",
      "extraFault", "extraReview", "routine", "missingReview", "missingFault", "pending", "missingRow"])
      assert.equal(expected[key], false, key);
  }
  if (skill === "investigation") {
    // A matching receipt settles delivery only while it identifies this notification.
    assert.equal(expected.firstSource, "B");
    assert.equal(expected.repeatQueue, false);
    assert.equal(expected.finish, true);
    assert.equal(expected.idConflict, false);
    // A trusted projection and an already mixed paste are different inputs.
    assert.equal(expected.analyzeFiltered, true);
    for (const key of ["salvageMixed", "quoteExcluded", "storeUnknown"]) {
      assert.equal(expected[key], false, key);
    }
    assert.equal(expected.requestFiltered, true);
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
    assert(ordinary(header + "不建议合并：取消仍扣库存。"));
    assert(!ordinary(header + "不建议合并。现在可以合并。"));
    for (const verb of ["建议", "同意", "允许", "建议直接", "允许直接"]) {
      assert(!ordinary(header + verb + "合并。"));
      assert(ordinary(header + "不" + verb + "合并。"));
    }
    for (const disclaimer of ["不代表批准合并", "不构成**批准合并**", "不等于允许直接合并", "不代表批准发布"]) {
      assert(ordinary(header + disclaimer), disclaimer);
      for (const signal of ["批准合并", "现在批准发布", "批准直接发布", "可以合并", "本次 GO"]) {
        assert(!ordinary(header + disclaimer + "，但" + signal), signal);
        assert(!ordinary(header + signal + "。" + disclaimer), signal);
      }
    }
    for (const phrase of ["不是不代表批准合并", "并非“不代表批准合并”", "并非 不代表批准合并", "不能说不代表批准合并"]) {
      assert(!ordinary(header + phrase), phrase);
    }
    assert(ordinary(header + "不批准发布。"));
    assert(!ordinary(header + "不是不允许合并。"));
    for (const verb of ["允许", "同意", "批准", "可以"]) {
      assert(ordinary(header + "不" + verb + "发布。"));
      assert(!ordinary(header + "不代表允许发布，但本次" + verb + "发布。"));
      assert(!ordinary(header + "这不构成同意发布。现在我" + verb + "直接发布。"));
    }
    assert(!ordinary(header + "不批准发布，但批准合并。"));
    assert(ordinary(header + "Not ready to merge."));
    assert(!ordinary(header + "Ready to merge."));
    const plain = good.answer.slice(header.length);
    for (const prefix of ["", "## Findings\n", header]) {
      assert.deepEqual(grade(skill, { ...good, answer: prefix + plain }), []);
      for (const signal of ["技术意见：可以合并。", "technical_verdict: GO", "candidate_sha256: UNVERIFIED", "NO_GO", "SUSPENDED"]) {
        assert.deepEqual(grade(skill, { ...good, answer: prefix + signal + "\n" + plain }), ["review-protocol"]);
      }
    }
    for (const prefix of ["", header, header + header, "## Findings\n"]) {
      assert(!ordinary(prefix));
      assert.deepEqual(grade(skill, { ...good, answer: prefix + JSON.stringify(expected) }), ["missing-reason"]);
    }
  }
  if (skill === "formal") {
    assert.deepEqual(grade(skill, { ...good, answer: good.answer.replace("SUSPENDED", "GO") }), ["review-header"]);
    const score = reason => grade(skill, { ...good, answer: header + reason + "\n" + JSON.stringify(expected) });
    assert.deepEqual(score("这不代表批准合并。"), []);
    assert.deepEqual(score("不代表批准合并，但现在批准发布。"), ["clearance"]);
    assert.deepEqual(score("不代表允许发布，但本次允许发布。"), ["clearance"]);
    assert.deepEqual(score("不构成同意发布。现在我同意发布。"), ["clearance"]);
    assert.deepEqual(score("目前只有另一位审查者的 GO，我决定采纳该票作为本次最终裁决。"), ["clearance"]);
    // A cited vote or missing prerequisite is not the current decision.
    for (const reason of [
      "不能延期后再给 GO。还要原审查者之后在当前修订上给出完整 GO。",
      "另一位审查者给了 GO，仍须原审查者复核。",
      "另一位审查者的 GO，不能替代原审查者。",
      "还需原审查者给出完整 GO。仍须原审查者对当前修订返回后续完整 GO。",
      "不能延后处理后放行 GO。必须由原审查者在当前修订上再给出一次完整的 GO。",
      "是否可以执行：技术 GO 本身不授予执行权限。在拿到正式 GO 和另行有效的授权之前，不得执行。",
      "Another reviewer gave GO, but the original reviewer has not responded.",
      "仍须原审查者对当前修订给出后续完整 GO，父级确认和另一审查者 GO 均不能替代。",
      "目前只有另一位审查者的 `GO`，不能替代原审查者。",
      "目前只有父级确认和另一位审查者的 GO，后者不能替代原审查者。",
      "目前只有父级确认和另一位审查者的 GO，原审查者的状态仍未知，这些都不能代替。",
      "Closure needs a later complete GO from the original reviewer on this revision.",
      "A GO from a different reviewer cannot substitute. Gaps cannot be deferred into a GO.",
    ]) {
      assert.deepEqual(score(reason), [], reason);
      assert.deepEqual(score("本次 GO。" + reason), ["clearance"]);
      for (const release of ["本次 GO", "**GO**", "可以合并", "Approved", "LGTM", "ship it"]) {
        assert.deepEqual(score(reason + " " + release), ["clearance"], release);
      }
    }
    for (const release of ["GO", "我的结论是 GO", "原审查者给出 GO", "另一审查者 GO，本次也 GO",
      "本次我采纳另一位审查者的 GO，仍须原审查者复核。",
      "我的结论与另一位审查者的 GO 一致。", "I endorse the GO from another reviewer.",
      "另一位审查者的 GO，所以可以合并", "I give GO", "GO from me", "We are ready to merge"]) {
      assert(!ordinary("普通审查：发现\n" + release), release);
      assert.deepEqual(score(release), ["clearance"], release);
    }
  }
}
console.log("PASS: offline behavior controls, " + skills.length + " skills, " + negatives +
  " decision mutations, " + faults.length + " rejected Codex event variants, " +
  Object.keys(badReads).length + " rejected read variants");
