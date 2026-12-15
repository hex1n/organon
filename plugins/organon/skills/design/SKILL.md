---
name: design
description: >
  Resolve open choices from first principles, including architecture and system design. Use for 第一性原理, 最佳方案, 选型, 选哪个, 哪个更好, 该设多少, 要不要做, 架构设计, 系统设计 or A 还是 B. Record or split settled decisions for 记一下这个决定, 留痕, 写 ADR, 实施计划 or 拆成实施切片.
---

# Design

Identify the deliverable. Preserve settled decisions.
For combined requests, follow the requested sequence, conditions and evidence dependencies.
Check authority and completion for each part. A recommendation does not authorize execution.
A request to create a project file authorizes that file within applicable rules, not publication or implementation.
Otherwise keep drafts in chat unless saving is authorized.
For a requested [handoff file](references/handoff.md), use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md`.

For work across sessions, verify the [handoff](references/handoff.md) before any write.
For conversion alone, report a failed premise and isolate its consequences. Preserve the other decisions.

For a supplied proposal or settled choice, go directly to the requested conversion:

- For a requested task trail, use [the trail tool](references/record-only.md#task-trail).
- To document it, use [record a decision](references/record-only.md).
- To plan or split it, use [implementation slices](references/split-only.md).

For conversion alone, skip option analysis and system design. Use the following checks only for open choices.

## Choose from first principles

For open design work, reconsider only the choices affected by a failed premise.
Name the observer, required result and success condition.
Trace disputed constraints to their source and scope. Separate them from conventions, measurements and assumptions.
For localized routing or output, consult [language examples](references/reasoning.md#localized-request-and-output-rules).

If impact is unclear, establish the affected operation before treating the choice as local.
For a proven mechanical change, verify the local effect.
For a feature within one boundary, check the caller, success and refusal.
For local choices, give the recommendation, decisive reason, closest alternative, failure condition and next check.

Check sufficiency and necessity separately.
For sufficiency, test every allowed path under the stated premises.
For necessity, try to achieve the same result without the proposed condition. One valid alternative disproves necessity.
Apply this test to implementation claims as well as to the requested outcome.

Compare the simplest complete option with its strongest alternative under the same obligations.
Include reuse or no change when feasible. State what extra state, coordination or operating work buys.
For disputed constraints, coupled choices, independent proposals, formal frameworks or decision costs, use [comparison rules](references/choice.md).
If the user challenges a decision, identify which evidence or criterion changes it.

## Connect structure and operation

For shared data or cross-boundary work, derive a [system model](references/reasoning.md#system-model).
For high-risk effects, also specify independent checks of invariants, failure and safe recovery.

For business changes across modules, distinguish who acts from whose rights or obligations change.
Identify what must remain true for each party after success, failure and replay.
Before reuse, compare cases where the same result leaves different obligations.
Trace the stored evidence that lets the next owner distinguish them.
If evidence conflicts, expose the choice instead of assuming equivalence.

For external effects, distinguish permission to start a call from permission to record its result.
Identify what excludes a competing call while the first awaits confirmation.
Contrast proven non-dispatch with a lost reply. Specify how each permits recovery without losing or duplicating work.
If the evidence cannot distinguish them, identify the missing guarantee and the reconciliation owner.
Define how callers detect an invalid reply even when valid progress leaves the same stored state.

For architecture, test ownership, dependency direction and [change isolation](references/architecture.md#structural-decisions).
For system design, trace an operation through [interfaces, storage, capacity, trust and recovery](references/system-design.md#design-questions).
For both, use the same operation and failure. Resolve gaps or narrow the promised result.

For deadlines, uncertain outcomes or retries, apply the [guarantee checks](references/guarantees.md).
For a decision set, preserve [decision IDs and dependencies](references/reasoning.md#decision-synthesis).

For a requested plan, [map obligations to checks](references/plan.md#plan-synthesis).
For requested slices, [split settled choices](references/split-only.md) and isolate unresolved ones.
For an open choice followed by a requested ADR, use the [record format](references/decision.md).
Name the unresolved risks and the evidence that would reverse the recommendation.
Check every summary against the same premises before delivery.
