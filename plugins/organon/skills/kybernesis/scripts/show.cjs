#!/usr/bin/env node
// Print a readable window of a Claude Code or Codex session around a line pointer:
// one row per record with its line, time, role and a shortened text, tool call or
// tool result. Read-only; Node standard library only.

const fs = require("fs");
const readline = require("readline");

function parseArgs(argv) {
  const args = { file: null, line: null, before: 20, after: 20, width: 300 };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = () => argv[++i];
    if (a === "--before") args.before = Number(v());
    else if (a === "--after") args.after = Number(v());
    else if (a === "--width") args.width = Number(v());
    else rest.push(a);
  }
  // Accept "file:line" or "file line"; a Windows drive letter keeps its colon.
  const m = rest[0] && rest[0].match(/^(.*\.jsonl):(\d+)$/);
  if (m) { args.file = m[1]; args.line = Number(m[2]); } else { args.file = rest[0]; args.line = Number(rest[1]); }
  if (!args.file || !(args.line > 0)) throw new Error("usage: show.cjs <session.jsonl>:<line> [--before 20] [--after 20] [--width 300]");
  return args;
}

const short = (s, n) => { const t = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n) + "…" : t; };
const json = (v) => (typeof v === "string" ? v : JSON.stringify(v));

// One record as [role, text]; null for records that carry nothing to read.
function describe(o, width) {
  const p = o.payload;
  if (p) {
    if (o.type === "session_meta") return ["meta", `cwd=${p.cwd} originator=${p.originator}`];
    if (o.type === "compacted") return ["compacted", ""];
    if (o.type === "event_msg") return p.type === "turn_aborted" ? ["interrupt", "turn aborted"] : null;
    if (o.type !== "response_item") return null;
    if (p.type === "message") return [p.role, short((p.content || []).map((c) => c.text || "").join(" "), width)];
    if (/_call$/.test(p.type)) return ["tool", short(`${p.name || p.type} ${json(p.input || p.arguments || p.action || "")}`, width)];
    if (/_output$/.test(p.type)) return ["result", short(json(p.output), width)];
    if (p.type === "reasoning") return null;
    return [p.type, ""];
  }
  if (o.type === "summary" || o.isCompactSummary) return ["compacted", short(o.summary || "", width)];
  const m = o.message;
  if (!m) return null;
  if (typeof m.content === "string") return [o.isMeta ? "meta" : m.role, short(m.content, width)];
  const parts = [];
  for (const c of m.content || []) {
    if (c.type === "text") parts.push(c.text);
    else if (c.type === "tool_use") parts.push(`[${c.name}] ${json(c.input)}`);
    else if (c.type === "tool_result") parts.push(`[result${c.is_error ? " ERROR" : ""}] ${json(c.content)}`);
  }
  return parts.length ? [o.isMeta ? "meta" : m.role, short(parts.join(" | "), width)] : null;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const from = Math.max(1, args.line - args.before), to = args.line + args.after;
  const rl = readline.createInterface({ input: fs.createReadStream(args.file, { encoding: "utf8" }), crlfDelay: Infinity });
  let n = 0;
  for await (const raw of rl) {
    n++;
    if (n < from) continue;
    if (n > to) break;
    let o;
    try { o = JSON.parse(raw); } catch { continue; }
    const d = describe(o, args.width);
    if (!d) continue;
    const ts = o.timestamp ? new Date(o.timestamp).toTimeString().slice(0, 8) : "";
    process.stdout.write(`${n === args.line ? ">" : " "}${n} ${ts} ${d[0]}: ${d[1]}\n`);
  }
}

if (require.main === module) {
  main().catch((e) => { process.stderr.write(String((e && e.message) || e) + "\n"); process.exit(1); });
}
