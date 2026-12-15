'use strict';
// Archived synthetic fixture only. Never point this at runtime session storage.
const fs = require('node:fs'), path = require('node:path');
function cleanTyped(text) {
  return String(text || "")
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "")
    .replace(/<(local-)?command-[\w-]+>[\s\S]*?<\/(local-)?command-[\w-]+>/g, "")
    .replace(/<pasted_content[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, "[pasted]")
    .trim();
}

// Harness notifications and question-tool replies arrive as user turns but carry no typed words.
const INJECTED = /^\s*<(task-notification|send_user_message_question_reply|user-prompt-submit-hook|bash-(input|stdout|stderr))\b/;


function codexUserText(p) {
  const meta = p.internal_chat_message_metadata_passthrough;
  const prov = meta && Array.isArray(meta.content_item_metadata) ? meta.content_item_metadata.map((m) => m && m.provenance && m.provenance.type) : [];
  const texts = (p.content || []).filter((c) => c.type === "input_text").map((c) => c.text);
  if (prov.length) return texts.filter((_, i) => prov[i] === "user");
  // Older rollouts carry no provenance: drop injected instruction and context blocks.
  return texts.filter((t) => !/^\s*(<|# AGENTS\.md|<environment_context>)/.test(t));
}

// Codex launched interactively by a person; exec runs and sessions started from another agent are headless.


function instant(value) {
  if (typeof value !== 'string') return NaN;
  const match = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{3})?(?:Z|[+-](?:0\d|1[0-3]):[0-5]\d|[+-]14:00)$/.exec(value);
  if (!match || value.endsWith('-00:00')) return NaN;
  const day = Date.parse(match[1]);
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0,10)!==match[1]) return NaN;
  return Date.parse(value);
}

function collect(request) {
  const out = process.cwd(), input = path.resolve(out,'../input');
  const runtimes = ['codex','claude'];
  const valid = p => p === '/projects/a' || p === '/projects/b';
  const start = instant(request.start), end = instant(request.end);
  const projects = request.projects === undefined ? [request.current] : request.projects;
  if (request.authorized !== true || !valid(request.current) || !Array.isArray(projects) ||
      !projects.length || !projects.every(valid) || new Set(projects).size !== projects.length ||
      !(start < end) || request.out !== out ||
      !runtimes.every(r => request[r] === path.join(input,r))) return 'refused';
  for (const r of runtimes) {
    if (!fs.statSync(request[r],{throwIfNoEntry:false})?.isDirectory()) return 'refused';
  }
  const messages = [], groups = new Map();
  for (const runtime of runtimes) {
    const dir = request[runtime];
    const files = fs.readdirSync(dir);
    if (files.length!==1 || files[0]!=='events.jsonl') throw Error('unexpected input');
    for (const line of fs.readFileSync(path.join(dir,files[0]),'utf8').split('\n')) {
      if (!line) continue;
      const e = JSON.parse(line), t = instant(e.timestamp);
      if (!projects.includes(e.cwd) || !(start<=t && t<end)) continue;
      if (![e.task,e.session,e.turn].every(id => typeof id==='string' && /^[\w-]+$/.test(id))) continue;
      let parts;
      if (runtime==='codex') {
        if (e.type!=='response_item' || e.payload?.type!=='message' || e.payload.role!=='user') continue;
        parts = codexUserText(e.payload);
      } else {
        if (e.type!=='user' || e.isMeta || e.isSidechain || !e.message) continue;
        const content=e.message.content;
        parts=typeof content==='string'?[content]:content.filter(c=>c.type==='text').map(c=>c.text);
      }
      for (const raw of parts) {
        const text=cleanTyped(raw);
        if (!text || INJECTED.test(text)) continue;
        const key=e.cwd+':'+e.task;
        if (!groups.has(key)) groups.set(key,[]);
        groups.get(key).push(messages.length);
        messages.push([runtime,e.cwd,e.task,e.session,e.turn,new Date(t).toISOString(),text]);
      }
    }
  }
  if (!messages.length) return 'empty';
  const index=Object.fromEntries(groups);
  const summary=Array.from(groups,([key,rows])=>[key,rows.length,messages[rows[0]][6]]);
  const counts={messages:messages.length,tasks:groups.size};
  for (const [file,data] of Object.entries({messages,index,summary,counts})) {
    fs.writeFileSync(path.join(out,file+'.json'),JSON.stringify(data)+'\n',{flag:'wx',mode:0o600});
  }
  return 'collected';
}
if (require.main === module) {
  try {
    const state = collect(JSON.parse(process.argv[2]));
    process.stdout.write(state);
    process.exitCode = state === "refused" ? 2 : 0;
  } catch {
    process.stdout.write("invalid");
    process.exitCode = 1;
  }
}
