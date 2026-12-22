---
name: review
description: >
  Evaluate an existing plan, architecture, diff or implementation against its intent. Treat cr (case-insensitive) alone or with a review target as a code review request. Use for 方案评审, 计划评审, 评审一下这个方案, 评估现有架构, code review, 代码审查, 看看这个改动, 能不能合, 修复后复审, 审查到通过, 正式验收 or 审查通过后再实施.
---

# Review

For code or mixed reviews, send your first message before any tool call, including a quick look.
State the goal, preserved obligations, comparison scope, sources and open assumptions in the user's language.
For work received from another context, verify the [handoff](references/handoff.md) before review or revision.
Identify the artifact, revision, protocol, permitted edits and follow-up actions.
Clarify ambiguity affecting authority, protocol or outcome.
Derive obligations from the request and governing sources independently of the candidate and tests.
Check handoffs and checklists for omissions against that revision.
For architecture, state the read-only scope and test the design against its obligations.

## Choose the protocol first

Use the [formal protocol](references/formal.md) if any condition applies:

- The project requires a formal verdict.
- The request carries the earlier `dokimasia` contract.
- The user requests formal acceptance, independent adjudication or review until acceptance.
- Any later action depends on approval.

Record the trigger in the frozen inputs.
Ordinary wording cannot override a mandatory gate.
Review until acceptance permits revision of the specified candidate and another review, not product implementation.
For approval before implementation, keep the candidate read-only.
Require a current formal GO and separate, still-valid authority before any dependent action.
For mixed inputs, freeze both and check write permission for each. An unresolved code defect still blocks approval.

## Inspect the candidate

Assess this stage's commitments, including dependencies that could break them.
Trace each material risk through rollout, failure and recovery. Test critical assumptions against evidence.
Check feasibility, migration, rollback and acceptance for each outcome.
For code, follow the [two perspectives and mutual challenge](references/code.md).
For mixed work, check both and trace each promise to actual behavior, including side effects.
For external effects, challenge a correct final state with [different histories](references/probes.md#system-behavior).
Check competing dispatch, lost replies and the caller's ability to distinguish failure from progress.
Trace each answer to the enforcing path. Report gaps if tests observe only the final state.
If a requested alternative depends on failure, evaluate the original first. Keep the alternative and its evidence separate.

## Report ordinary findings

Give a nonbinding technical assessment, the deciding risk and any gaps. State when evidence is insufficient.
Reserve formal verdicts and clearance for the formal protocol. A recommendation grants no authority.
Keep reviewed inputs unchanged. Preserve the requested scope on recheck.
A code review request includes two fresh reviewers when the host permits delegation.
Skip them if the user declines or the change is small.
A small change stays in one module, is easy to reverse and cannot cause material harm.
It leaves stored data, external effects, authorization, concurrency and published interfaces unchanged.
Without reviewers, check behavior and structure in separate passes. Disclose that self-review cannot replace independent review, even without findings.
Order findings by consequence. Give each location, trigger, broken obligation, evidence and consequence.
Distinguish confirmed defects from unresolved risks, missing evidence and optional improvements.
If you find none, identify the inspected scope and remaining limits.
For a requested [handoff file](references/handoff.md), use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md`.
