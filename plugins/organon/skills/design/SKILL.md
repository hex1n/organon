---
name: design
description: >
  Resolve open choices from first principles, including architecture and system design. Use for 第一性原理, 最佳方案, 选型, 架构设计, 系统设计 or A 还是 B. Convert settled choices directly into decision records or implementation plans for 写 ADR, 实施计划 or 拆成实施切片.
---

# Design

Identify the deliverable. Preserve settled decisions.
For a combination, follow the requested sequence and conditions, then the evidence dependencies.
Check authority and completion for each part. A recommendation does not authorize execution.
Keep the result in chat unless persistence is authorized.

For work across sessions, verify the [handoff](references/handoff.md) before any write.
For conversion alone, report a failed premise and isolate its consequences. Preserve the other decisions.

For a supplied proposal or settled choice, go directly to the requested conversion:

- To document it, use [record a decision](references/record-only.md).
- To plan or split it, use [implementation slices](references/split-only.md).

For conversion alone, skip option analysis and system design. Use the following checks only for open choices.

## Choose from first principles

For open design work, reconsider only the choices affected by a failed premise.
Name the observer, required result and success condition.
Trace disputed constraints to their source and scope. Separate them from conventions, measurements and assumptions.
For a local choice, answer with the recommendation, decisive reason, closest alternative, failure condition and next check.

Check sufficiency and necessity separately.
For sufficiency, test every allowed path under the stated premises.
For necessity, try to achieve the same result without the proposed condition. One valid alternative disproves necessity.
Apply this test to implementation claims as well as to the requested outcome.

Compare the simplest complete option with its strongest alternative under the same obligations.
Include reuse or no change when feasible. State what extra state, coordination or operating work buys.
For disputed constraints, coupled choices, independent proposals, formal frameworks or decision costs, use [comparison rules](references/choice.md).
If the user challenges a decision, identify which evidence or criterion changes it.

## Connect structure and operation

For cross-boundary work, derive a [system model](references/reasoning.md#system-model).

For business changes across modules, distinguish who acts from whose rights or obligations change.
Identify what must remain true for each party after success, failure and replay.
Before reuse, compare the existing operation with a case where the same result leaves different obligations.
Trace the stored facts to the next decision that distinguishes those cases.
If evidence conflicts, expose the choice instead of assuming equivalence.

For architecture, test ownership, dependency direction and [change isolation](references/architecture.md#structural-decisions).
For system design, trace an operation through [interfaces, storage, capacity, trust and recovery](references/system-design.md#design-questions).
For both, use the same operation and failure. Resolve gaps or narrow the promised result.

For deadlines, uncertain outcomes or retries, apply the [guarantee checks](references/guarantees.md).
For a decision set, preserve [decision IDs and dependencies](references/reasoning.md#decision-synthesis).
For an open choice followed by a requested ADR, use the [record format](references/decision.md).
Name the unresolved risks and the evidence that would reverse the recommendation.
Check every summary against the same premises before delivery.
