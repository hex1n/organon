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

The agent gathers evidence and drafts proposals. The user decides what changes.
Compare each episode with the user's intent. Identify missing safeguards, context or tools instead of assigning blame.
Judge prior lessons. Include a carrier, counterfactual, cost, replay and retirement condition for each proposal.

Keep transcripts on this machine. Read them locally. Delegate only to local subagents.
Quote only what a finding needs. Keep raw transcripts out of the ledger.

## Collect

Use the task folder `.scratch/YYYYMMDD-session-review/` in the current
repository, dated in the user's timezone, or the path the user names. The
ledger directory is the path the user names, else `~/.kybernesis/`. Run:

```
node <skill-dir>/scripts/collect.cjs --out <task-folder>/collect --days 30
```

Use `--project <cwd substring>` to select one project.
Session homes follow `CLAUDE_CONFIG_DIR` and `CODEX_HOME`. The options `--claude-home` and `--codex-home` override them.
Only `--include-headless` includes subagent and headless sessions (scripted or agent-launched).

`signals.md` ranks sessions by friction. It lists churned files, long agent turns and hinted messages with `file:line` pointers.
If available, also read the Claude Code `/insights` report under `<claude-home>/usage-data/`.

## Map the working loop

Before you judge episodes, describe the user's recurring workflow across tasks.
Use `signals.md` to group sessions across runtimes by quoted session ID or common task folder they write to.
Each row in `turns.md` covers one typed message until the next.
Check loaded skills, written documents, code edits and commands.

Identify stages by recurring requests and outputs, not skills alone.
Examples include research, decisions, plans, slices, tested code and deployments.
Use the timelines to establish order. Tasks can reorder or skip stages.

For each stage, identify the user's usual trigger words, output, downstream use, duration and redirect count.
Identify who drives each transition. Consider chaining stages the user starts manually every time.
For returns, distinguish rework from planned iteration. Explain why.

Consider a new skill for recurring work without one if the agent repeatedly reinvents the requested artifact structure.
Investigate unusual task paths and stages every task skips.

## Select episodes

An episode is one request and the work that answered it. Select:

- Stage changes, including returns to earlier stages
- Episodes from sessions with the most friction
- Every hinted message. In `triage.md`, classify each as redirect, domain question or routine steering. Give a reason.
- Some long sessions with little friction to identify what worked
- episodes that test a ledger lesson due for a verdict.

Hints depend on language, keywords and interruptions. In high-friction sessions, read user turns for redirects phrased as ordinary instructions.

## Review each episode

Answer the [after-action questions](REFERENCE.md#after-action-review) from session evidence.
Compare intent and events. Explain differences and what to keep or change.
Check relevant [dimensions](REFERENCE.md#dimensions), including the human side.
For each gap, record the instructions then in context (loaded skills, cached plugin version and project rules).
Give the [cause class](REFERENCE.md#cause-classes) with evidence pointers.

Read pointers with `node <skill-dir>/scripts/show.cjs <session.jsonl>:<line>`. Use `--before` and `--after` to adjust the window.
The tool prints one row per record.

Dispatch fresh read-only local subagents per runtime or small group of episodes.
Supply the [episode brief](REFERENCE.md#episode-brief): episodes, pointers and relevant instructions without your hypotheses.
Verify returned claims against their pointers. Label inferences. Encrypted reasoning leaves intent unknown.

## Judge earlier lessons

Read `ledger.md` in the ledger directory.
Check `git log` for global rule and skill changes in the window. Check project instruction history too.
Judge each applied lesson and each rule change:

- **held**: no later episode of that class. Count sessions where the rule could apply.
- **recurred**: identify the episodes.
- **untested**: no opportunity to assess it.

Consider deletion when a lesson meets its retirement condition or an instruction never mattered across reviews.

## Propose changes

Require at least two episodes or one serious impact. Would current code, documentation and rules still permit recurrence?
If not, write nothing. Otherwise, select the cheapest effective [carrier](REFERENCE.md#carriers) that would have been in context then.
Find the sentence to replace or merge. Deletion and consolidation count as proposals.

For each proposal, list episodes, carrier, location, change and cost.
Include a replay that would demonstrate success, a retirement condition and escalation for recurrence.

## Report and update the ledger

Write `report.md` in the task folder with the [report skeleton](REFERENCE.md#report-skeleton).
If the runtime refuses, return the full report for the caller to save.
Follow the [ledger format](REFERENCE.md#ledger). Keep pointers and short descriptions, not transcripts.
Record each proposal as `proposed` and each verdict on earlier lessons.
Copy the summary to `reviews/YYYY-MM-DD.md`.

In the user's language, describe the observed workflow, leading proposals, changed verdicts and successes.
Include evidence limits and the report path.
