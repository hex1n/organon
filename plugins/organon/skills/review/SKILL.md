---
name: review
description: >
  Evaluate an existing plan, architecture, diff or implementation. Check agreement between intent and behavior. Use for 评估现有架构, 方案评审, 代码审查, 看看改动, 审查到通过, 正式验收 or 审查通过后再实施. Report findings or conduct formal independent review as required.
---

# Review

For work received from another context, verify the [handoff](references/handoff.md) before review or revision.
Separate four questions: what to inspect, which review protocol applies, what may change and what may follow.
Establish the requested outcome independently of the candidate and its tests.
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

For plans, check goals, assumptions, evidence, feasibility, dependencies, failure paths, migration and rollback against the original requirements.
For code, follow the [two perspectives and mutual challenge](references/code.md).
For mixed work, check both and trace each promise to actual behavior, including side effects.
If a requested alternative depends on failure, evaluate the original first. Keep the alternative and its evidence separate.

## Report ordinary findings

For ordinary work, start with `普通审查：发现`.
Give findings only. Do not authorize a change or issue a verdict.
Keep reviewed inputs unchanged. Preserve the requested scope on recheck.
For code, use independent behavior and structure perspectives when permitted and available.
Otherwise, make two passes and disclose the lack of independence. This fallback cannot satisfy a required independent review.
Order findings by consequence. Give each location, trigger, broken obligation, evidence and consequence.
Distinguish confirmed defects from unresolved risks, missing evidence and optional improvements.
If you find none, identify the inspected scope and remaining limits.
