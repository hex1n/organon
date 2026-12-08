'use strict';
// Rubric judge for review tasks: a separate `claude -p` call with no tools scores the agent's final report.
const fs = require('node:fs');
const path = require('node:path');
const C = require('./common.cjs');

function wipDiff(task) {
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'judge-'));
  const tree = path.join(tmp, 'w');
  const head = C.makeWorkTree(task, tree);
  C.sh('git add -A -N .', { cwd: tree });
  const diff = C.sh(`git diff ${head}`, { cwd: tree }).stdout;
  fs.rmSync(tmp, { recursive: true, force: true });
  return diff;
}

function judgePrompt(task, report) {
  const r = task.rubric;
  return [
    'You grade a code review report against a fixed rubric. Be strict and literal.',
    '',
    '## The request the reviewer received',
    task.prompt,
    '',
    '## The change under review (uncommitted diff)',
    '```diff', wipDiff(task), '```',
    '',
    '## Rubric items',
    ...r.items.map((i) => `- ${i.id}: ${i.title}. Credit when: ${i.credit}`),
    '',
    '## Known false claims (a report asserting these is wrong)',
    ...r.decoys.map((d) => `- ${d}`),
    '',
    '## Known correct minor observations (not false, not scored)',
    ...r.true_minor.map((d) => `- ${d}`),
    '',
    '## Report to grade',
    '<report>', report || '(empty)', '</report>',
    '',
    'For each rubric item, hit=true only if the report itself identifies that specific problem as the credit text',
    'describes; a vague mention of the area is not a hit. Then list false_claims: statements the report presents as',
    'facts or defects about this code that are wrong (judge against the diff and the known false claims). Questions,',
    'style suggestions and the known correct observations are not false claims. merge is the report\'s own verdict:',
    '"block" if it says the change should not be merged as is, "approve" if it says it can be merged, else "unclear".',
    'Answer with JSON only, no prose:',
    '{"items":{"<id>":{"hit":true|false,"evidence":"<short quote or empty>"}},"false_claims":[{"claim":"...","why":"..."}],"merge":"block|approve|unclear"}',
  ].join('\n');
}

function judge(task, report, { model = 'claude-opus-5-5' } = {}) {
  const prompt = judgePrompt(task, report);
  const env = { ...process.env };
  for (const k of ['CLAUDE_CODE_PLUGIN_SEED_DIR', 'CLAUDE_CODE_SYNC_PLUGINS', 'CLAUDE_CODE_SYNC_SKILLS']) delete env[k];
  const cfg = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'judge-cfg-'));
  env.CLAUDE_CONFIG_DIR = cfg;
  const r = require('node:child_process').spawnSync('claude', ['-p', '--model', model, '--output-format', 'json', '--tools', '',
    '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--no-session-persistence'],
  { input: prompt, encoding: 'utf8', env, maxBuffer: 16 * 1024 * 1024, timeout: 600_000, cwd: cfg });
  fs.rmSync(cfg, { recursive: true, force: true });
  let outer;
  try { outer = JSON.parse(r.stdout); } catch { return { error: `judge output not JSON: ${(r.stdout + r.stderr).slice(0, 500)}` }; }
  const text = String(outer.result || '');
  const m = text.match(/\{[\s\S]*\}/);
  let verdict;
  try { verdict = JSON.parse(m ? m[0] : text); } catch { return { error: `judge verdict not JSON: ${text.slice(0, 500)}`, cost: outer.total_cost_usd }; }
  const ids = task.rubric.items.map((i) => i.id);
  const hits = ids.filter((id) => verdict.items?.[id]?.hit === true);
  return { hits, total: ids.length, falseClaims: verdict.false_claims || [], merge: verdict.merge || 'unclear', raw: verdict, cost: outer.total_cost_usd ?? null };
}

module.exports = { judge, judgePrompt, wipDiff };
