---
name: design
description: >
  Resolve open choices from first principles, including architecture and system design. Use for 第一性原理, 最佳方案, 选型, 选哪个, 哪个更好, 该设多少, 要不要做, 架构设计, 系统设计 or A 还是 B. Record settled decisions or prepare implementation plans for 记一下这个决定, 留痕, 写 ADR or 实施计划.
---

# Design

Identify the deliverable and the baseline in force. Preserve what was decided, within its scope and conditions.
Give independent designers the original goal, constraints, requested revision and any assigned mechanism family.
Assign critique or revision of existing work only if requested.
Respect order, dependencies and authority for each part. A recommendation grants no execution authority.
A file request authorizes only that file under project rules. Keep other drafts in chat unless saving is authorized.

For a transfer, verify the [handoff](references/handoff.md) before any write.
Use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md` for a requested handoff file.

Explain a choice when asked. A question grants no edit permission. Act on explicit changes within scope.
On revision, separate the problem raised from the remedy suggested. A prior draft alone cannot settle a choice.
When requirements or premises change, update only dependent choices. Explain why and preserve the rest in the requested form.

- For a requested task trail, use [the trail tool](references/record-only.md#task-trail).
- To document a settled choice, [record the decision](references/record-only.md).
- To prepare an [implementation plan](references/plan.md#plan-synthesis), preserve the agreed design.

Reserve option analysis and system design for open choices.

## Derive from first principles

Use the user's language and requested format. For ambiguous Chinese requests, check [language examples](references/localization.md).
For a mechanical change, verify the local effect. For a single feature, check the caller, success and refusal.
For a simple local choice with known effects, give the recommendation and decisive reason unless more is required.

For open designs, derive the outcome before choosing a mechanism.

1. **Define success.** From each operation's starting state, what must change for whom? What must stay true? What must never happen? Who recovers on failure?
2. **Check constraints.** Honor explicit decisions and binding contracts. Check whether the reasons for inherited limits still apply. Distinguish necessary consequences from current practice, assumptions and proposals.
   For shared data or work across components, read [System Model](references/reasoning.md#system-model) before assigning responsibilities.
   Trace consumers to producers and other entries. Check whether callers sharing a path need different results.
3. **Rebuild from requirements.** Map the minimum work and information onto the actual system, including unchanged components.
   Compare the simplest complete option with its strongest alternative, including reuse or no change where feasible.
   Verify that precedents apply. Account for migration and justify extra state, coordination and operating work.
   For disputed constraints, coupled choices, independent proposals, formal frameworks or decision costs, use [comparison rules](references/choice.md).
4. **Challenge the choice.** Remove a proposed condition to test necessity. Check allowed paths for missing or repeated effects, including [failure and recovery](#connect-structure-and-operation).
   Run the smallest check that could disprove the deciding premise. If it fails, revise every dependent choice, including the summary.
5. **Explain the decision.** Name the deciding evidence. If a choice depends on an unknown, explain the condition and its effect. Show how to check it before recommending a path.
   Keep each stage's scope, responsibilities and guarantees consistent with that evidence.

For requested comparisons, include the closest alternative, main failure mode and next check.

## Connect structure and operation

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
For consequential choices, state the risks and what would reverse the decision.
