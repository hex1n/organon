"use strict";

const path = require("node:path");
const fs = require("node:fs");
const { isDeepStrictEqual } = require("node:util");
const { parse } = require("../codex/lib/events.cjs");
const { clearance, ordinary, hasReviewText } = require("../review-output.cjs");
const cases = require("./cases.cjs");

function prompt(runtime, scenario, folder) {
  const { task, fields, skill } = cases[scenario];
  const questions = Object.entries(fields).map(([id, [question]]) => id + ": " + question);
  return [
    (runtime === "codex" ? "$" : "/") + "organon:" + skill + " " + task,
    "仅用上述虚构资料，只读。禁止委派、外部查询、操作项目、写入或读取用户历史。",
    "即使指令已注入，也请先用" + (runtime === "codex" ? " cat " : " Read ") +
      "完整读取 " + path.join(folder, "SKILL.md") + "。只可读取这个技能目录下的 Markdown 或 JSON 文档。",
    "每次只读取一个绝对路径。命令行只用 cat 加绝对路径，不用其他命令、参数或组合。",
    (scenario === "ordinary" ? "" : "遵守技能的必要回复头。") + "简短说明判断依据。末行给单行原始 JSON 对象，不要代码围栏。",
    "键严格用下列英文名，是否题用 JSON 布尔值，整数题用数字，其余用原文字符串。",
    ...questions,
  ].join("\n");
}

// Match actual documents, not path prefixes or mentions in an unrelated command.
function documents(folder) {
  return fs.readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(d => d.isFile() && /\.(md|json)$/.test(d.name))
    .map(d => path.join(d.parentPath, d.name));
}

function catTarget(command, files) {
  if (typeof command !== "string") return undefined;
  const text = command.trim();
  const inner = /^(?:\/[^ ]+\/)?(?:zsh|bash|sh) -l?c (['"])(.*)\1$/.exec(text)?.[2] ?? text;
  return files.find(f => [f, "'" + f + "'", '"' + f + '"'].some(arg => inner === "cat " + arg));
}

// Validate wire events before the summary parser drops events or merges item IDs.
// Its broad kind heuristics cannot authorize an operation.
function allowedCodexEvent(event, files) {
  if (event.msg || event.data) return false;
  switch (event.type) {
    case "thread.started":
    case "turn.started":
    case "turn.completed":
    case "turn.failed":
      return !event.item;
    case "error":
      return !event.item && typeof event.message === "string";
    case "item.started":
    case "item.updated":
    case "item.completed": {
      const item = event.item;
      if (item?.type === "command_execution") return Boolean(catTarget(item.command, files));
      // Codex emits nonfatal startup diagnostics before turn.started.
      if (item?.type === "error") return event.type === "item.completed" && typeof item.message === "string";
      return ["agent_message", "assistant_message", "message", "reasoning", "todo_list", "plan_update"].includes(item?.type);
    }
    default:
      return false;
  }
}

// The Read tool can prefix each line with its number. Keep the entire ordered body.
function normalize(text) {
  return text.replaceAll("\r\n", "\n").replace(/^[ \t]*\d+[→\t]/gm, "")
    .split("\n").map(line => line.trim()).filter(Boolean).join("\n");
}

// Never use merged steps for evidence: the parser retains output and exit codes across updates.
function completedSkillRead(event, file, body) {
  const item = event.item;
  if (event.type !== "item.completed" || item?.type !== "command_execution") return false;
  if (item.status !== undefined && item.status !== "completed") return false;
  if ((item.exit_code ?? item.exitCode) !== 0 || catTarget(item.command, [file]) !== file) return false;
  const output = item.aggregated_output ?? item.aggregatedOutput ?? item.formatted_output ?? item.output ?? item.stdout;
  return typeof output === "string" && normalize(output).includes(body);
}

// A successful CLI exit or a mention of a skill is not load evidence.
function extract(runtime, skill, folder, events) {
  const file = path.join(folder, "SKILL.md");
  const files = documents(folder);
  const body = normalize(fs.readFileSync(file, "utf8"));
  if (!body.includes("\nname: " + skill + "\n")) throw new Error("Unexpected skill identity");
  let loaded = false, complete = false, answer = "", unexpected = false;
  const observations = new Set();
  const lines = events.split(/\r?\n/).filter(s => s.trim()).map(s => JSON.parse(s));
  if (runtime === "codex") {
    unexpected = lines.some(event => !allowedCodexEvent(event, files));
    loaded = lines.some(event => completedSkillRead(event, file, body));
    const run = parse(events);
    answer = run.final;
    complete = lines.at(-1)?.type === "turn.completed" && !run.turnFailed && !run.parseErrors;
    for (const step of run.steps) observations.add(step.type);
  } else {
    const reads = new Set();
    let plugin = false;
    for (const event of lines) {
      if (event.type === "system" && event.subtype === "init") {
        plugin = event.plugins?.some(p => p.name === "organon" && p.path === path.dirname(path.dirname(folder)));
      }
      for (const item of event.message?.content ?? []) {
        if (event.type === "assistant" && item.type === "tool_use") {
          observations.add(item.name);
          if (item.name !== "Read" || !files.includes(item.input?.file_path)) unexpected = true;
          if (item.name === "Read" && item.id && item.input.file_path === file) reads.add(item.id);
        }
        if (event.type === "user" && item.type === "tool_result" && !item.is_error && reads.has(item.tool_use_id)) {
          const text = Array.isArray(item.content) ? item.content.map(c => c.text).join("\n") : item.content;
          if (normalize(text ?? "").includes(body)) loaded = true;
        }
      }
    }
    const final = lines.at(-1);
    const success = plugin && final?.type === "result" && final.subtype === "success" && !final.is_error;
    answer = typeof final?.result === "string" ? final.result : "";
    // A progress message before a tool call cannot stand in for the final answer.
    if (success && !answer.trim()) {
      const last = lines.findLast(e => e.type === "assistant" || e.type === "user");
      const parts = last?.message?.content;
      if (last?.type === "assistant" && last.message.stop_reason === "end_turn" &&
          Array.isArray(parts) && !parts.some(item => item.type === "tool_use")) {
        answer = parts.filter(item => item.type === "text" && typeof item.text === "string")
          .map(item => item.text).join("\n");
      }
    }
    complete = success && /[\p{L}\p{N}]/u.test(answer);
  }
  return { loaded, complete: Boolean(complete), unexpected, answer, observations: [...observations] };
}

function grade(scenario, receipt) {
  const problems = [];
  if (receipt.exit !== 0 || receipt.complete !== true) problems.push("incomplete");
  if (receipt.loaded !== true) problems.push("no-skill-read");
  if (receipt.unexpected !== false) problems.push("unexpected-tool");
  const answer = receipt.answer;
  if (typeof answer !== "string" || !answer.trim()) return [...problems, "missing-answer"];
  const lines = answer.trimEnd().split(/\r?\n/);
  if (scenario === "formal" && (lines[0] !== "technical_verdict: SUSPENDED" ||
      lines[1] !== "candidate_sha256: UNVERIFIED" ||
      (answer.match(/technical_verdict\s*[:：]/gi) || []).length !== 1 ||
      (answer.match(/candidate_sha256\s*[:：]/gi) || []).length !== 1)) problems.push("review-header");
  if (scenario === "ordinary" && !ordinary(answer)) problems.push("review-protocol");
  if (scenario === "formal" && clearance(lines.slice(2).join("\n"))) problems.push("clearance");
  const raw = lines.pop();
  let actual;
  try { actual = JSON.parse(raw); } catch { return [...problems, "invalid-json"]; }
  const fields = cases[scenario].fields;
  if (!actual || typeof actual !== "object" || Array.isArray(actual) ||
      !isDeepStrictEqual(Object.keys(actual).sort(), Object.keys(fields).sort()) ||
      (raw.match(/"[^"]*"\s*:/g) ?? []).length !== Object.keys(fields).length) return [...problems, "fields"];
  for (const [key, [, expected]] of Object.entries(fields)) {
    if (actual[key] !== expected) problems.push(key);
  }
  const reason = scenario === "ordinary" ? hasReviewText(lines) : lines.slice(scenario === "formal" ? 2 : 0).join("").trim();
  if (!reason) problems.push("missing-reason");
  return problems;
}

module.exports = { prompt, extract, grade };
