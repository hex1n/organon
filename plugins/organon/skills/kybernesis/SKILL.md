---
name: kybernesis
description: >
  Review recent Claude Code and Codex sessions as one human–agent system: what
  the user intended, what happened, and where time, rework, corrections,
  interruptions and verification gaps came from; judge whether earlier lessons
  took effect; and propose the cheapest change to rules, skills, project docs
  or checks, deletions included. Use for 复盘最近的会话 / 复盘 session /
  分析近一个月的 session / 审计 session 和 AGENTS.md / 改进工作流 / 为什么这么慢 /
  agent 老犯同样的错 / 规则为什么没生效.
---

# Kybernesis — Session Review

This is the loop that improves the working loop. The user owns it: the agent
gathers evidence and drafts, the user decides what changes. Deliver episodes
reviewed against what was intended, causes stated as the missing guardrail,
context or tool rather than blame, verdicts on earlier lessons, and proposals
that each carry a carrier, counterfactual, cost, replay and retirement
condition.

Transcripts stay on this machine. Read them locally, delegate only to local
subagents, quote only what a finding needs, and keep raw transcript text out of
the ledger.

## Collect

Use the task folder `.scratch/YYYYMMDD-session-review/` in the current
repository, dated in the user's timezone, or the path the user names. The
ledger directory is the path the user names, else `~/.kybernesis/`. Run:

```
node <skill-dir>/scripts/collect.cjs --out <task-folder>/collect --days 30
```

`--project <cwd substring>` narrows the window to one project. Session homes
follow `CLAUDE_CONFIG_DIR` and `CODEX_HOME`; `--claude-home` and `--codex-home`
override them. Subagent and headless sessions (scripted or agent-launched) are
excluded unless `--include-headless` is given. `signals.md` ranks sessions by
friction and lists churned files, long agent turns and hinted messages with
`file:line` pointers. When a Claude Code `/insights` report exists under
`<claude-home>/usage-data/`, read it as one more input.

## Map the working loop

Before judging single episodes, describe the loop the user runs across tasks.
`signals.md` groups sessions into tasks (joined by a quoted session id or a task
folder they write into, across runtimes); `turns.md` gives each task's timeline,
one row per typed message with the skills loaded, documents written, code files
edited and commands run before the next message. Name stages from all of these,
not from skills alone: a stage is a recurring kind of work, recognisable by what
the user asks and what the turn produces (a research document, a decision
record, a plan, a set of slice files, code with tests, a deployment). Derive the
order from the timelines; tasks may run the stages in different orders or skip
some.

For each stage, establish how it starts (the user's usual words), what artifact it
leaves and whether the next stage reads it, and how long it runs with how many
redirects. For each transition, establish who drives it: a stage the user starts
by hand in every task is a candidate to chain. For each return to an earlier
stage, establish whether it was rework or planned iteration, and why. A stage
that recurs across tasks with no skill behind it, carried by the user's prompts
and an artifact shape the agent reinvents each time, is a candidate for a new
skill. A task with an unusual path is worth an episode; so is a stage that every
task skips.

## Select episodes

An episode is one request and the work that answered it. Select:

- stage changes in the recurring loop, including returns to an earlier stage;
- episodes in the highest-friction sessions;
- every hinted message, triaged in `triage.md` as redirect, domain question or
  routine steering, with a reason;
- a few long, low-friction sessions, to learn what worked;
- episodes that test a ledger lesson due for a verdict.

Hints are keyword- and interruption-based and language-bound; read the user
turns of high-friction sessions directly for redirects phrased as plain
instructions.

## Review each episode

Answer the [after-action questions](REFERENCE.md#after-action-review) from the
session itself: what was intended, what happened, why they differ, what to keep
and what to change. Walk the [dimensions](REFERENCE.md#dimensions) that bear on
the episode, including the person's side. For a gap, record which instructions
were in context at that moment (skills loaded, cached plugin version, project
instructions as they stood) and give the [cause class](REFERENCE.md#cause-classes)
with evidence pointers.

Read a pointer with `node <skill-dir>/scripts/show.cjs <session.jsonl>:<line>`
(`--before`/`--after` set the window); it prints one readable row per record.
Sessions are large. Dispatch read-only fresh-context subagents, one per runtime
or per few episodes, with the [episode brief](REFERENCE.md#episode-brief): the
episode list, pointers and the instructions in question, not your hypotheses.
Check returned claims against their pointers before relying on them. Mark
inference as inference; encrypted reasoning leaves the agent's intent unknown.

## Judge earlier lessons

Read `ledger.md` in the ledger directory. For each applied lesson, and for each
rule change in the window found in `git log` of the repositories holding global
rules and skills or in the history of project instructions, give a verdict:
**held** (no same-class episode afterwards, with the number of sessions where
it could have fired), **recurred** (the episodes) or **untested**. A lesson
whose retirement condition is met, or an instruction that never bore on any
episode across reviews, is a candidate for deletion.

## Propose changes

Propose for a pattern seen in two or more episodes, or once with serious
impact. First apply the counterfactual: would a future session with the current
code, docs and rules repeat it? If not, write nothing. Otherwise choose the
cheapest [carrier](REFERENCE.md#carriers) that would have been in context at
that moment, and find the existing sentence the change replaces or merges into.
Deletion and consolidation count as proposals. Each proposal names its
episodes, carrier and location, the change, its cost, a replay of one episode
that would show it works, its retirement condition, and the escalation that
follows if it recurs.

## Report and update the ledger

Write `report.md` in the task folder using the
[report skeleton](REFERENCE.md#report-skeleton); when the runtime refuses the
write (some refuse report files from subagents), return the full report text for
the caller to save. In the ledger, add each
proposal as `proposed`, record verdicts on earlier lessons, and copy the report
summary to `reviews/YYYY-MM-DD.md`; the [ledger format](REFERENCE.md#ledger)
keeps pointers and short descriptions, not transcript text. Reply in the user's
language with the working loop as observed, the leading proposals, changed
verdicts, what went well, the limits of what the sessions could show, and the
report path.
