---
name: design
description: >
  Resolve open choices from first principles, including architecture and system design. Use for 第一性原理, 最佳方案, 选型, 选哪个, 哪个更好, 该设多少, 要不要做, 架构设计, 系统设计 or A 还是 B. Record settled decisions or prepare implementation plans for 记一下这个决定, 留痕, 写 ADR or 实施计划.
---

# Design

Identify the deliverable and baseline. Preserve settled decisions.
Give independent designers the original goal, constraints, requested revision and any assigned mechanism family.
Assign critique or revision of existing work only if requested.
Respect order, dependencies and authority for each part. A recommendation grants no execution authority.
A file request authorizes only that file under project rules. Keep other drafts in chat unless saving is authorized.

For a transfer, verify the [handoff](references/handoff.md) before any write.
Use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md` for a requested handoff file.

Explain a choice when asked. A question grants no edit permission. Act on explicit changes within scope.
If the recommendation changes, explain what changed the decision.
Reopen only choices affected by a changed requirement or failed premise. Preserve the others during conversion.
Use the requested form for settled choices.

- For a requested task trail, use [the trail tool](references/record-only.md#task-trail).
- To document a settled choice, [record the decision](references/record-only.md).
- To prepare an [implementation plan](references/plan.md#plan-synthesis), preserve the agreed design.

Reserve option analysis and system design for open choices.

## Choose from first principles

Name the observer, required result and success condition.
Trace disputed constraints to their source and scope. Separate them from conventions, measurements and assumptions.
Use the user's language and requested format. For ambiguous Chinese requests, check [language examples](references/localization.md).

If impact is unclear, establish the affected operation before treating the choice as local.
For a proven mechanical change, verify the local effect.
For a feature within one boundary, check the caller, success and refusal.
For a simple local choice with known effects, give the recommendation and decisive reason. Honor any additional requirements.
For requested comparisons, explain the closest alternative, main failure mode and next check.
For other choices, include these details when they affect the decision.

Before adding a mechanism, trace the existing path and identify what reuse would miss.
Test sufficiency on every allowed path and necessity by removing the proposed condition.
One valid alternative disproves necessity. Apply both tests to the outcome and implementation.

Compare the simplest complete option with its strongest alternative under the same obligations.
Consider reuse or no change where feasible. Justify added state, coordination and operating work.
For disputed constraints, coupled choices, independent proposals, formal frameworks or decision costs, use [comparison rules](references/choice.md).

## Connect structure and operation

For shared data or cross-boundary work, derive a [system model](references/reasoning.md#system-model).
For high-risk effects, also specify independent checks of invariants, failure and safe recovery.

Distinguish the actor from each party whose rights or obligations change.
Compare their duties after success, failure and replay. Trace the evidence the next owner needs before reusing a mechanism.
If evidence conflicts, expose the choice.

For external effects, separate permission to start a call from permission to record its result.
Check competing calls, lost replies and invalid responses that look like progress. Apply the [recovery checks](references/guarantees.md#recovery).
If evidence cannot distinguish the histories, name the missing guarantee and the reconciliation owner.

For architecture, test ownership, dependency direction and [change isolation](references/architecture.md#structural-decisions).
For system design, trace an operation through [interfaces, storage, capacity, trust and recovery](references/system-design.md#design-questions).
For both, use the same operation and failure. Resolve gaps or narrow the promised result.

For deadlines, uncertain outcomes or retries, apply the [guarantee checks](references/guarantees.md).
For a decision set, preserve [decision IDs and dependencies](references/reasoning.md#decision-synthesis).

For an open choice followed by a requested ADR, use the [record format](references/decision.md).
For consequential choices, state unresolved risks and the evidence that would reverse the recommendation. Keep summaries consistent.
