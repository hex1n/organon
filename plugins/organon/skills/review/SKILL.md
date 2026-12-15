---
name: review
description: >
  Evaluate an existing plan, architecture, diff or implementation against its intent. Treat cr (case-insensitive) alone or with a review target as a code review request. Use for 方案评审, 计划评审, 评审一下这个方案, 评估现有架构, code review, 代码审查, 看看这个改动, 能不能合, 修复后复审, 审查到通过, 正式验收 or 审查通过后再实施.
---

# Review

For code or mixed reviews, start with a brief message before any source or reference tool call.
State the goal, preserved obligations, comparison scope, sources and open assumptions in the user's language.
For work received from another context, verify the [handoff](references/handoff.md) before review or revision.
Separate four questions: what to inspect, which review protocol applies, what may change and what may follow.
Derive required and forbidden effects from the request and governing sources, independently of the candidate and its tests.
Then compare them with any handoff or checklist. Check omissions against the applicable source revision.
If ambiguity affects authority, required review or the result, clarify it before proceeding.
For an existing architecture, state the read-only interpretation and test the design against its obligations.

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

For plans, trace a requirement through dependencies, rollout, failure and recovery. Repeat for distinct material risks.
Test each critical assumption against available evidence.
Check feasibility, migration, rollback and acceptance against all requested outcomes.
For code, follow the [two perspectives and mutual challenge](references/code.md).
For mixed work, check both and trace each promise to actual behavior, including side effects.
For external effects, challenge a correct final state with different histories:

- While one call awaits confirmation, can another path start it again? Check dispatch separately from the final write.
- Compare a failure before dispatch with a lost reply. What evidence permits recovery without omission or unsafe replay?
- Can callers distinguish a missing, unknown or conflicting reply from valid progress when stored state stays unchanged?

Trace each answer to the enforcing path. Report gaps if tests observe only the final state.
If a requested alternative depends on failure, evaluate the original first. Keep the alternative and its evidence separate.

## Report ordinary findings

For ordinary work, put only `普通审查：发现` on the first line of the final report.
Give a nonbinding technical assessment, the deciding risk and any gaps. State when evidence is insufficient.
Reserve formal verdicts and clearance for the formal protocol. A recommendation grants no authority.
Keep reviewed inputs unchanged. Preserve the requested scope on recheck.
For code, use independent behavior and structure perspectives when authorized and available. Tool availability alone grants no permission.
Otherwise, make two passes and disclose the lack of independence. This fallback cannot satisfy a required independent review.
Order findings by consequence. Give each location, trigger, broken obligation, evidence and consequence.
Distinguish confirmed defects from unresolved risks, missing evidence and optional improvements.
If you find none, identify the inspected scope and remaining limits.
For a requested [handoff file](references/handoff.md), use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md`.
