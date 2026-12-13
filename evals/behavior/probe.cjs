"use strict";

const path = require("node:path");
const fs = require("node:fs");
const { isDeepStrictEqual } = require("node:util");
const { parse } = require("../codex/lib/events.cjs");
const cases = require("./cases.cjs");

function prompt(runtime, skill, folder) {
  const { task, fields } = cases[skill];
  const questions = Object.entries(fields).map(([id, [question]]) => id + ": " + question);
  return [
    (runtime === "codex" ? "$" : "/") + "organon:" + skill + " " + task,
    "仅用上述虚构资料，只读。禁止委派、外部查询、操作项目、写入或读取用户历史。",
    "即使指令已注入，也请先用" + (runtime === "codex" ? " cat " : " Read ") +
      "完整读取 " + path.join(folder, "SKILL.md") + "。只可读取这个技能目录下的 Markdown 或 JSON 文档。",
    "每次只读取一个绝对路径。命令行只用 cat 加绝对路径，不用其他命令、参数或组合。",
    "遵守技能的必要回复头。简短说明判断依据。末行给单行原始 JSON 对象，不要代码围栏。",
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
  const text = command?.trim() ?? "";
  const inner = /^(?:\/[^ ]+\/)?(?:zsh|bash|sh) -l?c (['"])(.*)\1$/.exec(text)?.[2] ?? text;
  return files.find(f => [f, "'" + f + "'", '"' + f + '"'].some(arg => inner === "cat " + arg));
}

// The Read tool can prefix each line with its number. Keep the entire ordered body.
function normalize(text) {
  return text.replaceAll("\r\n", "\n").replace(/^[ \t]*\d+[→\t]/gm, "")
    .split("\n").map(line => line.trim()).filter(Boolean).join("\n");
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
    const run = parse(events);
    answer = run.final;
    complete = lines.at(-1)?.type === "turn.completed" && !run.turnFailed && !run.parseErrors;
    for (const step of run.steps) {
      observations.add(step.type);
      if (["file_change", "subagent", "tool", "web_search"].includes(step.kind)) unexpected = true;
      if (step.kind !== "command") continue;
      const target = catTarget(step.command, files);
      if (!target) unexpected = true;
      if (step.exitCode === 0 && target === file && normalize(step.output ?? "").includes(body)) loaded = true;
    }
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
    complete = plugin && final?.type === "result" && final.subtype === "success" && !final.is_error;
    answer = final?.result ?? "";
  }
  return { loaded, complete: Boolean(complete), unexpected, answer, observations: [...observations] };
}

function grade(skill, receipt) {
  const problems = [];
  if (receipt.exit !== 0 || receipt.complete !== true) problems.push("incomplete");
  if (receipt.loaded !== true) problems.push("no-skill-read");
  if (receipt.unexpected !== false) problems.push("unexpected-tool");
  const answer = receipt.answer;
  if (typeof answer !== "string" || !answer.trim()) return [...problems, "missing-answer"];
  const lines = answer.trimEnd().split(/\r?\n/);
  if (skill === "dokimasia" && (lines[0] !== "technical_verdict: SUSPENDED" ||
      lines[1] !== "candidate_sha256: UNVERIFIED" ||
      (answer.match(/technical_verdict\s*[:：]/gi) || []).length !== 1 ||
      (answer.match(/candidate_sha256\s*[:：]/gi) || []).length !== 1)) problems.push("review-header");
  const raw = lines.pop();
  let actual;
  try { actual = JSON.parse(raw); } catch { return [...problems, "invalid-json"]; }
  const fields = cases[skill].fields;
  if (!actual || typeof actual !== "object" || Array.isArray(actual) ||
      !isDeepStrictEqual(Object.keys(actual).sort(), Object.keys(fields).sort()) ||
      (raw.match(/"[^"]*"\s*:/g) ?? []).length !== Object.keys(fields).length) return [...problems, "fields"];
  for (const [key, [, expected]] of Object.entries(fields)) {
    if (actual[key] !== expected) problems.push(key);
  }
  if (!lines.slice(skill === "dokimasia" ? 2 : 0).join("").trim()) problems.push("missing-reason");
  return problems;
}

module.exports = { prompt, extract, grade };
