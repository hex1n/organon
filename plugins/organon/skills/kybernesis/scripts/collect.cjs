#!/usr/bin/env node
// Collect a review window of local Claude Code and Codex sessions: what the user
// typed, structural friction (interruptions, tool errors, file churn, long agent
// turns, compactions), skill loads, and keyword hints, with file:line pointers
// back into each session. Read-only; Node standard library only.

const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");

// Keyword classes are weak, language-bound hints; structural signals carry the review.
const HINTS = [
  ["scope", /(不要改|别改|不用改|不要动|别动|不能动|保持原样|没让你改|谁让你|don't (change|touch|edit)|leave .* as is)/i],
  ["revert", /(回退|撤回|还原|改回|回滚|\brevert\b|undo (that|this|it))/i],
  ["misread", /(我说的是|我问的是|我的意思是|不是这个意思|你理解错|理解错了|答非所问|that's not what i (asked|meant)|i meant)/i],
  ["challenge", /(为什么要|为什么会|为什么又|怎么又|咋又|怎么还|为啥要|why (did|would) you)/i],
  ["wrong", /(不对|错了|搞错|不是这样|that's wrong|incorrect)/i],
  ["excess", /(多余|没必要|过度|太复杂|不需要这个|overkill|unnecessary)/i],
  ["slow", /(太慢|好慢|还没好|怎么这么久|卡住|taking (so|too) long|still running)/i],
];
const LONG_TURN_MS = 15 * 60e3;
const CHURN_EDITS = 4;

function parseArgs(argv) {
  const home = os.homedir();
  const args = {
    days: 30, out: null, project: null, includeHeadless: false,
    claudeHome: process.env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"),
    codexHome: process.env.CODEX_HOME || path.join(home, ".codex"),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = () => argv[++i];
    if (a === "--days") args.days = Number(v());
    else if (a === "--out") args.out = v();
    else if (a === "--claude-home") args.claudeHome = v();
    else if (a === "--codex-home") args.codexHome = v();
    else if (a === "--project") args.project = v();
    else if (a === "--include-headless") args.includeHeadless = true;
    else if (a === "-h" || a === "--help") args.help = true;
    else throw new Error("unknown argument: " + a);
  }
  if (!args.help && !args.out) throw new Error("--out <dir> is required");
  if (!(args.days > 0)) throw new Error("--days must be a positive number");
  return args;
}

function classify(text) {
  const t = text.length > 600 ? text.slice(0, 600) : text;
  return HINTS.filter(([, re]) => re.test(t)).map(([k]) => k);
}

function oneLine(s, n) {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return n && t.length > n ? t.slice(0, n) + "…" : t;
}

// Text a person typed, with harness-injected blocks removed and pasted material marked.
function cleanTyped(text) {
  return String(text || "")
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "")
    .replace(/<(local-)?command-[\w-]+>[\s\S]*?<\/(local-)?command-[\w-]+>/g, "")
    .replace(/<pasted_content[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, "[pasted]")
    .trim();
}

// Harness notifications and question-tool replies arrive as user turns but carry no typed words.
const INJECTED = /^\s*<(task-notification|send_user_message_question_reply|user-prompt-submit-hook|bash-(input|stdout|stderr))\b/;

async function eachLine(file, fn) {
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity });
  let n = 0;
  for await (const line of rl) {
    n++;
    if (!line) continue;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    fn(o, n, line);
  }
}

function newSession(runtime, file) {
  return {
    runtime, file, cwd: null, first: null, last: null, origin: null, subagent: false, headless: false,
    typed: [], interruptions: 0, compactions: 0, skills: {}, toolCalls: 0, toolErrors: [], edits: {},
    skillSeq: [], skillsSinceTyped: 0, refs: new Set(), taskFolders: new Set(), turns: [],
    lastAssistant: "", interrupted: false, times: [],
  };
}

// A session id quoted in a typed message links this session to that one ("<id> 继续这个任务").
const SESSION_ID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
// A task folder a session writes into links every session that works in it.
const TASK_FOLDER = /\.scratch[\\/]+(\d{8}-[A-Za-z0-9._-]+)/g;

// Skills are compared across runtimes by their bare name ("organon:tekton" and "tekton" match).
// The first skill loaded after a typed message answers that message and marks a stage;
// skills loaded later in the same turn support it.
function loadSkill(s, name, line, ts) {
  const bare = name.replace(/^.*:/, "");
  s.skills[name] = (s.skills[name] || 0) + 1;
  s.skillSeq.push({ name: bare, line, ts: Date.parse(ts) || null, opening: s.typed.length > 0 && s.skillsSinceTyped === 0 });
  const turn = turnOf(s);
  if (turn && !turn.skills.includes(bare)) turn.skills.push(bare);
  s.skillsSinceTyped++;
}

// A turn runs from one typed message to the next. What the agent did in it (skills,
// documents written, code edited, commands) shows the stage whether or not a skill ran.
const COMMANDS = [
  ["test", /(\bnode --test\b|\bpytest\b|\bjest\b|\bvitest\b|\bmvn\b[^"\n]{0,80}\b(test|verify)\b|\bgradle\b[^"\n]{0,40}\btest\b|run-test|\bnpm (run )?test\b)/i],
  ["build", /(\bmvn\b|\bgradle\b|\bnpm run build\b|\btsc\b|\bcompile)/i],
  ["git", /\bgit (commit|push|merge|rebase|cherry-pick)\b/i],
  ["deploy", /(\bdeploy|\bkubectl\b|\bhelm\b)/i],
  ["call", /(sofarpc|\bcurl\b|Invoke-RestMethod|dispatch|execute_sql|gateway)/i],
];
const turnOf = (s) => s.turns[s.turns.length - 1];
function noteCommand(s, text) {
  const turn = turnOf(s);
  if (!turn) return;
  for (const [tag, re] of COMMANDS) if (re.test(text) && !turn.cmds.includes(tag)) turn.cmds.push(tag);
}

function noteFolders(s, text) {
  for (const m of String(text).matchAll(TASK_FOLDER)) s.taskFolders.add(m[1]);
}

function touch(s, ts) {
  const t = Date.parse(ts);
  if (Number.isNaN(t)) return;
  if (s.first === null || t < s.first) s.first = t;
  if (s.last === null || t > s.last) s.last = t;
  s.times.push(t);
}

function addTyped(s, line, ts, text, cwd) {
  if (INJECTED.test(text)) return;
  const t = cleanTyped(text);
  if (!t) return;
  // The first message after an interruption is a redirect candidate whatever its wording.
  const hints = classify(t.replace(/\[pasted\]/g, ""));
  if (s.interrupted) { hints.push("after-interrupt"); s.interrupted = false; }
  for (const id of t.matchAll(SESSION_ID)) s.refs.add(id[0].toLowerCase());
  s.skillsSinceTyped = 0;
  s.typed.push({ line, ts: Date.parse(ts) || null, cwd: cwd || s.cwd, text: t, hints, before: s.lastAssistant });
  s.turns.push({ line, ts: Date.parse(ts) || null, text: oneLine(t, 100), skills: [], docs: [], code: 0, cmds: [] });
}

function addEdit(s, file, line) {
  if (!file) return;
  noteFolders(s, file);
  const k = file.replace(/\\/g, "/");
  (s.edits[k] = s.edits[k] || []).push(line);
  const turn = turnOf(s);
  if (!turn) return;
  if (/\.(md|markdown|txt|adoc|rst)$/i.test(k)) {
    const short = k.split("/").slice(-2).join("/");
    if (!turn.docs.includes(short)) turn.docs.push(short);
  } else turn.code++;
}

async function readClaude(file) {
  const s = newSession("claude", file);
  await eachLine(file, (o, n) => {
    if (o.timestamp) touch(s, o.timestamp);
    if (o.cwd && !s.cwd) s.cwd = o.cwd;
    if (o.entrypoint && !s.origin) { s.origin = o.entrypoint; s.headless = o.entrypoint !== "cli"; }
    if (o.isSidechain) s.subagent = true;
    if (o.type === "summary" || o.isCompactSummary) { s.compactions++; return; }
    const msg = o.message;
    const content = msg && Array.isArray(msg.content) ? msg.content : [];
    if (o.type === "assistant") {
      for (const c of content) {
        if (c.type === "text" && c.text) s.lastAssistant = oneLine(c.text, 240);
        if (c.type !== "tool_use") continue;
        s.toolCalls++;
        if (c.name === "Skill" && c.input && c.input.skill) loadSkill(s, c.input.skill, n, o.timestamp);
        if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(c.name) && c.input) addEdit(s, c.input.file_path || c.input.notebook_path, n);
        else noteCommand(s, `${c.name} ${(c.input && c.input.command) || ""}`);
      }
      return;
    }
    if (o.type !== "user" || !msg || o.isMeta) return;
    for (const c of content) {
      if (c.type === "tool_result" && c.is_error) s.toolErrors.push({ line: n, text: oneLine(typeof c.content === "string" ? c.content : JSON.stringify(c.content), 160) });
    }
    const parts = typeof msg.content === "string" ? [msg.content] : content.filter((c) => c.type === "text").map((c) => c.text);
    for (const p of parts) {
      if (/^\[Request interrupted by user/.test(p)) { s.interruptions++; s.interrupted = true; continue; }
      if (/^(Caveat:|This session is being continued)/.test(p)) continue;
      // A Claude session can change directory; keep the cwd each message was typed in.
      addTyped(s, n, o.timestamp, p, o.cwd);
    }
  });
  return s;
}

function codexUserText(p) {
  const meta = p.internal_chat_message_metadata_passthrough;
  const prov = meta && Array.isArray(meta.content_item_metadata) ? meta.content_item_metadata.map((m) => m && m.provenance && m.provenance.type) : [];
  const texts = (p.content || []).filter((c) => c.type === "input_text").map((c) => c.text);
  if (prov.length) return texts.filter((_, i) => prov[i] === "user");
  // Older rollouts carry no provenance: drop injected instruction and context blocks.
  return texts.filter((t) => !/^\s*(<|# AGENTS\.md|<environment_context>)/.test(t));
}

// Codex launched interactively by a person; exec runs and sessions started from another agent are headless.
const CODEX_INTERACTIVE = /^(codex-tui|codex_cli_rs|Codex Desktop|codex_vscode)$/i;

async function readCodex(file) {
  const s = newSession("codex", file);
  const seen = new Set();
  await eachLine(file, (o, n, raw) => {
    if (o.timestamp) touch(s, o.timestamp);
    const p = o.payload || {};
    if (o.type === "session_meta") {
      s.cwd = p.cwd || s.cwd;
      s.origin = p.originator || null;
      s.headless = Boolean(p.originator) && !CODEX_INTERACTIVE.test(p.originator);
      if (p.thread_source === "subagent" || (p.source && p.source.subagent)) s.subagent = true;
      return;
    }
    if (o.type === "compacted") { s.compactions++; return; }
    if (o.type === "event_msg" && p.type === "turn_aborted") { s.interruptions++; s.interrupted = true; return; }
    if (o.type !== "response_item") return;
    if (p.type === "message" && p.role === "assistant") {
      const t = (p.content || []).filter((c) => c.type === "output_text").map((c) => c.text).join(" ");
      if (t) s.lastAssistant = oneLine(t, 240);
      return;
    }
    if (p.type === "message" && p.role === "user") {
      // Compaction replays history; keep each message id once.
      if (p.id && seen.has(p.id)) return;
      if (p.id) seen.add(p.id);
      for (const t of codexUserText(p)) addTyped(s, n, o.timestamp, t);
      return;
    }
    if (/^(custom_tool_call|function_call|local_shell_call)$/.test(p.type)) {
      s.toolCalls++;
      // Count a skill when a tool call reads its SKILL.md, not when an injected listing names it.
      const m = raw.match(/skills[\\/]+([a-z0-9][a-z0-9-]*)[\\/]+SKILL\.md/i);
      if (m) loadSkill(s, m[1], n, o.timestamp);
      // Patch headers inside the call input name the files it edits (heuristic for wrapped tools).
      for (const f of raw.matchAll(/\*\*\* (?:Update|Add) File: ([^\\"\n]+?)(?:\\n|\\r|")/g)) addEdit(s, f[1].trim(), n);
      noteCommand(s, raw);
      return;
    }
    if (/_output$/.test(p.type)) {
      const text = typeof p.output === "string" ? p.output : JSON.stringify(p.output || "");
      if (/(?:exit code|Exit code|exit_code)\D{0,3}[1-9]\d*/.test(text)) s.toolErrors.push({ line: n, text: oneLine(text, 160) });
    }
  });
  return s;
}

function listClaude(home, since) {
  const root = path.join(home, "projects");
  if (!fs.existsSync(root)) return [];
  const out = [];
  for (const d of fs.readdirSync(root)) {
    const dir = path.join(root, d);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".jsonl")) continue;
      const p = path.join(dir, f);
      if (fs.statSync(p).mtimeMs >= since) out.push(p);
    }
  }
  return out;
}

// Codex files are dated by directory; their mtime can lag the last record.
function listCodex(home, since) {
  const out = [];
  for (const sub of ["sessions", "archived_sessions"]) {
    const root = path.join(home, sub);
    if (!fs.existsSync(root)) continue;
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith(".jsonl")) {
          const m = e.name.match(/(\d{4}-\d{2}-\d{2})T/);
          const day = m ? Date.parse(m[1]) : fs.statSync(p).mtimeMs;
          if (day >= since - 86400e3 || fs.statSync(p).mtimeMs >= since) out.push(p);
        }
      }
    };
    walk(root);
  }
  return out;
}

// Agent turn spans: from each typed message to the last record before the next one.
function longTurns(s) {
  const times = [...s.times].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < s.typed.length; i++) {
    const start = s.typed[i].ts;
    if (!start) continue;
    const next = i + 1 < s.typed.length ? s.typed[i + 1].ts : null;
    let end = null;
    for (const t of times) { if (t < start) continue; if (next !== null && t >= next) break; end = t; }
    if (end && end - start >= LONG_TURN_MS) out.push({ line: s.typed[i].line, minutes: Math.round((end - start) / 60e3), text: oneLine(s.typed[i].text, 80) });
  }
  return out;
}

function summarize(s) {
  const churn = Object.entries(s.edits).filter(([, ls]) => ls.length >= CHURN_EDITS).map(([f, ls]) => ({ file: f, edits: ls.length, first: ls[0] }));
  const turns = longTurns(s);
  const hinted = s.typed.filter((t) => t.hints.length).length;
  // Friction orders sessions for episode selection; it is not a grade.
  const friction = s.interruptions * 3 + hinted * 2 + Math.min(s.toolErrors.length, 20) * 0.5 + churn.length * 2 + turns.length * 2 + s.compactions;
  return { churn, longTurns: turns, hinted, friction };
}

const sessionId = (file) => { const m = path.basename(file).match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/i); return m ? m[1].toLowerCase() : null; };

// A task is the sessions joined by a quoted session id or a task folder they write into;
// its stage sequence is every session's turn-opening skills in time order, repeats collapsed.
function buildTasks(sessions) {
  const parent = sessions.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const join = (a, b) => { parent[find(a)] = find(b); };
  const byId = new Map(), byFolder = new Map();
  sessions.forEach((s, i) => { const id = sessionId(s.file); if (id) byId.set(id, i); });
  sessions.forEach((s, i) => {
    for (const ref of s.refs) if (byId.has(ref) && byId.get(ref) !== i) join(i, byId.get(ref));
    for (const f of s.taskFolders) { if (byFolder.has(f)) join(i, byFolder.get(f)); else byFolder.set(f, i); }
  });
  const groups = new Map();
  sessions.forEach((s, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(s); });
  const tasks = [];
  for (const members of groups.values()) {
    members.sort((a, b) => (a.first || 0) - (b.first || 0));
    const loads = members.flatMap((s) => s.skillSeq.filter((l) => l.opening)).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const seq = [];
    for (const l of loads) if (seq[seq.length - 1] !== l.name) seq.push(l.name);
    // A return is a skill that comes back after another one ran: rework or deliberate iteration.
    const seen = new Set(); let returns = 0;
    seq.forEach((name, i) => { if (i > 0 && seen.has(name)) returns++; seen.add(name); });
    tasks.push({
      sessions: members.map((s) => s.file), runtimes: [...new Set(members.map((s) => s.runtime))],
      first: members[0].first, last: Math.max(...members.map((s) => s.last || 0)) || null,
      folders: [...new Set(members.flatMap((s) => [...s.taskFolders]))], typed: members.reduce((a, s) => a + s.typed.length, 0),
      seq, returns,
      turns: members.flatMap((s) => s.turns.map((t) => ({ ...t, runtime: s.runtime, file: s.file }))).sort((a, b) => (a.ts || 0) - (b.ts || 0)),
    });
  }
  tasks.sort((a, b) => (a.first || 0) - (b.first || 0));
  return tasks;
}

// Skill sequences shared by several tasks are the working loop's recurring stages.
function commonSequences(tasks) {
  const counts = {};
  for (const t of tasks) {
    const seen = new Set();
    for (let n = 2; n <= 4; n++) for (let i = 0; i + n <= t.seq.length; i++) {
      const g = t.seq.slice(i, i + n).join(" → ");
      if (!seen.has(g)) { seen.add(g); counts[g] = (counts[g] || 0) + 1; }
    }
  }
  return Object.entries(counts).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length);
}

const pad = (n) => String(n).padStart(2, "0");
const local = (ms) => {
  if (!ms) return "";
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function renderLoop(tasks) {
  const lines = [``, `## Working loop`, ``];
  const multi = tasks.filter((t) => t.seq.length >= 2);
  lines.push(`${tasks.length} tasks (sessions joined by a quoted session id or a task folder they write into); ${tasks.filter((t) => t.sessions.length > 1).length} span several sessions; ${tasks.filter((t) => t.runtimes.length > 1).length} span both runtimes. Stages are read from \`turns.md\`: each turn's prompt, skills, documents written, code files edited and commands run. Skill sequences below are one signal; a stage can run without a skill.`, ``);
  lines.push(`### Recurring skill sequences (first skill after each typed message)`, ``, `| tasks | sequence |`, `|---:|---|`);
  for (const [g, c] of commonSequences(tasks).slice(0, 15)) lines.push(`| ${c} | ${g} |`);
  lines.push(``, `### Tasks with several skills`, ``, `| start | sessions | runtimes | typed | returns | skill sequence | task folders |`, `|---|---:|---|---:|---:|---|---|`);
  for (const t of multi) {
    const seq = t.seq.length > 14 ? t.seq.slice(0, 14).join(" → ") + " → …" : t.seq.join(" → ");
    lines.push(`| ${local(t.first)} | ${t.sessions.length} | ${t.runtimes.join("+")} | ${t.typed} | ${t.returns} | ${seq} | ${t.folders.slice(0, 3).join(", ")} |`);
  }
  return lines;
}

// One timeline per task with three or more turns: the evidence for naming stages.
function renderTurns(tasks) {
  const lines = [`# Task turns`, ``, `One row per typed message: what the user asked and what the agent did before the next message. docs = documents written; code = code files edited; commands = test, build, git, deploy, call.`, ``];
  for (const t of tasks.filter((x) => x.turns.length >= 3)) {
    lines.push(`## ${local(t.first)} — ${t.sessions.length} session(s), ${t.runtimes.join("+")}${t.folders.length ? `, folders ${t.folders.slice(0, 4).join(", ")}` : ""}`, ``);
    lines.push(`| time | runtime | prompt | skills | docs | code | commands | at |`, `|---|---|---|---|---|---:|---|---|`);
    for (const r of t.turns) {
      const cell = (v) => String(v).replace(/\|/g, "\\|");
      lines.push(`| ${local(r.ts)} | ${r.runtime} | ${cell(r.text)} | ${r.skills.join(", ")} | ${cell(r.docs.slice(0, 4).join(", "))}${r.docs.length > 4 ? ` +${r.docs.length - 4}` : ""} | ${r.code || ""} | ${r.cmds.join(", ")} | \`${path.basename(r.file)}:${r.line}\` |`);
    }
    lines.push(``);
  }
  return lines.join("\n");
}

function render(sessions, args, since, excluded, tasks = []) {
  const lines = [];
  const by = (rt) => sessions.filter((s) => s.runtime === rt);
  lines.push(`# Session signals`, ``, `Window: ${local(since)} → ${local(Date.now())} (local time), ${args.days} days. Excluded: ${excluded.subagent} subagent, ${excluded.headless} headless (agent- or script-launched) sessions.`, ``);
  lines.push(`| runtime | sessions | typed | hinted | interruptions | tool errors | churned files | long turns | compactions |`, `|---|---:|---:|---:|---:|---:|---:|---:|---:|`);
  for (const rt of ["claude", "codex"]) {
    const ss = by(rt), sum = (f) => ss.reduce((a, s) => a + f(s), 0);
    lines.push(`| ${rt} | ${ss.length} | ${sum((s) => s.typed.length)} | ${sum((s) => s.m.hinted)} | ${sum((s) => s.interruptions)} | ${sum((s) => s.toolErrors.length)} | ${sum((s) => s.m.churn.length)} | ${sum((s) => s.m.longTurns.length)} | ${sum((s) => s.compactions)} |`);
  }
  lines.push(``, `Codex tool errors and edits are parsed from wrapped tool calls and are approximate.`);
  lines.push(...renderLoop(tasks));
  lines.push(``, `## Sessions by friction`, ``, `Friction orders sessions for episode selection. Low-friction sessions with many typed messages are candidates for what went well.`, ``);
  lines.push(`| friction | runtime | start | cwd | typed | interrupts | hinted | tool errors | churn | long turns | file |`, `|---:|---|---|---|---:|---:|---:|---:|---:|---:|---|`);
  for (const s of [...sessions].sort((a, b) => b.m.friction - a.m.friction)) {
    lines.push(`| ${s.m.friction} | ${s.runtime} | ${local(s.first)} | ${s.cwd || "?"} | ${s.typed.length} | ${s.interruptions} | ${s.m.hinted} | ${s.toolErrors.length} | ${s.m.churn.length} | ${s.m.longTurns.length} | \`${s.file}\` |`);
  }
  const skills = {};
  for (const s of sessions) for (const k of Object.keys(s.skills)) { skills[k] = skills[k] || { claude: 0, codex: 0 }; skills[k][s.runtime]++; }
  lines.push(``, `## Skill loads (sessions)`, ``, `| skill | claude | codex |`, `|---|---:|---:|`);
  for (const [k, v] of Object.entries(skills).sort((a, b) => b[1].claude + b[1].codex - a[1].claude - a[1].codex)) lines.push(`| ${k} | ${v.claude} | ${v.codex} |`);
  lines.push(``, `## Churned files and long turns`, ``);
  for (const s of sessions) {
    for (const c of s.m.churn) lines.push(`- churn ${c.edits}× \`${c.file}\` — \`${s.file}:${c.first}\``);
    for (const t of s.m.longTurns) lines.push(`- long turn ${t.minutes} min after "${t.text}" — \`${s.file}:${t.line}\``);
  }
  lines.push(``, `## Hinted messages`, ``, `Keyword and post-interruption hints are candidates, not findings. \`before\` is the agent's last text before the message.`, ``);
  const rows = [];
  for (const s of sessions) for (const t of s.typed) if (t.hints.length) rows.push({ s, t });
  rows.sort((a, b) => (a.t.ts || 0) - (b.t.ts || 0));
  for (const { s, t } of rows) {
    lines.push(`- ${local(t.ts)} **${s.runtime}** [${t.hints.join(",")}] ${oneLine(t.text, 160)}`);
    lines.push(`  - at \`${s.file}:${t.line}\` (cwd ${t.cwd || s.cwd || "?"}${t.cwd && s.cwd && t.cwd !== s.cwd ? `; session started in ${s.cwd}` : ""})`);
    if (t.before) lines.push(`  - before: ${t.before}`);
  }
  return lines.join("\n") + "\n";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("usage: collect.cjs --out <dir> [--days 30] [--project <cwd substring>] [--include-headless] [--claude-home DIR] [--codex-home DIR]\n" +
      "Homes default to $CLAUDE_CONFIG_DIR or ~/.claude, and $CODEX_HOME or ~/.codex.\n");
    return;
  }
  const since = Date.now() - args.days * 86400e3;
  const files = [...listClaude(args.claudeHome, since).map((f) => ["claude", f]), ...listCodex(args.codexHome, since).map((f) => ["codex", f])];
  const sessions = [];
  const excluded = { subagent: 0, headless: 0 };
  for (const [rt, f] of files) {
    const s = rt === "claude" ? await readClaude(f) : await readCodex(f);
    if (s.subagent) { excluded.subagent++; continue; }
    if (s.headless && !args.includeHeadless) { excluded.headless++; continue; }
    if (s.last !== null && s.last < since) continue;
    if (args.project) {
      const want = args.project.toLowerCase();
      const inProject = (c) => (c || "").toLowerCase().includes(want);
      if (!inProject(s.cwd)) s.typed = s.typed.filter((t) => inProject(t.cwd));
      if (!s.typed.length && !inProject(s.cwd)) continue;
    }
    s.typed = s.typed.filter((t) => !t.ts || t.ts >= since);
    if (!s.typed.length && !s.interruptions) continue;
    s.m = summarize(s);
    sessions.push(s);
  }
  const tasks = buildTasks(sessions);
  fs.mkdirSync(args.out, { recursive: true });
  const slim = sessions.map(({ lastAssistant, interrupted, times, refs, taskFolders, ...s }) => ({ ...s, refs: [...refs], taskFolders: [...taskFolders] }));
  fs.writeFileSync(path.join(args.out, "sessions.json"), JSON.stringify({ generated: new Date().toISOString(), days: args.days, since, excluded, sessions: slim, tasks }, null, 1));
  fs.writeFileSync(path.join(args.out, "signals.md"), render(sessions, args, since, excluded, tasks));
  fs.writeFileSync(path.join(args.out, "turns.md"), renderTurns(tasks));
  const hinted = sessions.reduce((a, s) => a + s.m.hinted, 0);
  process.stdout.write(`sessions=${sessions.length} hinted=${hinted} excluded=${JSON.stringify(excluded)} -> ${path.join(args.out, "signals.md")}\n`);
}

if (require.main === module) {
  main().catch((e) => { process.stderr.write(String((e && e.message) || e) + "\n"); process.exit(1); });
}

module.exports = { classify, cleanTyped, codexUserText };
