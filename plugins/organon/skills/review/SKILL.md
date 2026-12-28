---
name: review
description: >
  Evaluate an existing plan, architecture, diff or implementation against its intent. Treat cr (case-insensitive) alone or with a review target as a code review request. Use for 方案评审, 计划评审, 评审一下这个方案, 评估现有架构, code review, 代码审查, 看看这个改动, 能不能合, 修复后复审, 审查到通过, 正式验收 or 审查通过后再实施.
---

# Review

For code or mixed reviews, start with a brief message before any source or reference tool call.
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

## Three review passes

For ordinary code and mixed reviews, including bare `cr`, use [parallel reviewers](references/code.md#enter-a-fresh-review-context) by default.
Launch all three subagents before waiting for any result. Each works independently.
After all three reports arrive, the lead cross-checks the evidence and compares the cumulative change with the minimum.
For formal reviews, keep the protocol's prechecks, full independent reviews, records and verdicts. Each full reviewer applies all three checks.

### Minimum solution

Start from the last state before the requested change. Derive the simplest complete solution from current obligations and existing capabilities before considering the proposed implementation.
Name the required changes, what can stay unchanged and who handles failure and recovery.
Treat missing baseline evidence as a limit on the comparison.

### Behavior and compatibility

Check feasibility, correctness, compatibility, permissions, dependencies and acceptance evidence for each outcome at this stage.
Trace material risks through rollout, migration, failure, rollback and recovery.
Test decisive assumptions by tracing the same concrete case through the requirement, plan, code, tests and observable effects in scope.

For code, use the [business and system checks](references/code.md#business-and-system-behavior).
In mixed reviews, could following the plan exactly still miss the goal?
Name any missing guarantee in the plan alongside the code's behavior and side effects.

For external effects, challenge a correct final state with [different histories](references/probes.md#system-behavior).
Check competing dispatch, lost replies and the caller's ability to distinguish failure from progress.
Trace each answer to its enforcing path. Flag tests that see only the final state.
If a requested alternative depends on failure, assess the original first and keep their evidence separate.

### Structure and complexity

For code, use the [implementation checks](references/code.md#implementation-and-structure).
Include costs shifted to configuration, dependencies, deployment or other components.
Account for every added mechanism, including repeated guards and unused flexibility. Group only items with the same purpose, evidence and conclusion.
For each, [test necessity](references/probes.md#necessity-and-cost) against removal, reuse or a simpler substitute.
The current implementation, its tests, plan approval and past findings alone establish no requirement.

Before recommending a change, identify what protects old data, mixed versions, stale caches, concurrency and recovery where relevant.
Leave tradeoffs to the user when protection weakens, callers or data are unknown, or a requested mechanism would change.

## Classify findings

Classify each finding by consequence using the [shared severity definitions](references/formal.md#review).
Ordinary reviews use only the severity list from that section.
Keep the formal reviewer payload, coverage, gap scopes and verdict rules unchanged.

## Report ordinary findings

Keep the inputs unchanged. Preserve the requested scope on recheck.
Reserve formal verdicts and clearance for the formal protocol. A recommendation grants no authority.
For code reviewed alone, disclose that self-review cannot replace independent review.

Report in the user's language. Use this order unless the user specifies a format.

1. **Assessment.** State the scope, deciding risk and evidence limits.
2. **Defects and risks.** Label supported findings `blocker`, `should_fix` or `optional`, highest impact first.
   Give the location, trigger, obligation, evidence and consequence. Say explicitly when no defect was confirmed.
3. **Verification gaps and prerequisites.** Label missing evidence `verification_gap`. For each gap, name the missing check, which decision it blocks, or why it falls outside that decision.
   Distinguish conditional risks from observed failures. Identify unexamined areas.
4. **Minimum solution.** Show the smallest complete change from the original baseline.
5. **Design necessity.** Even without defects, give each addition a location, evidence and one of these recommendations.
   - **Keep** — which obligation breaks and why simpler alternatives fail.
   - **Simplify** — how reuse or consolidation preserves that obligation.
   - **Remove** — why no required behavior needs it and what covers the risks.
   - **Needs confirmation** — what evidence would settle necessity.
6. **Next actions.** Prioritize remedies and checks by consequence and dependency.

Use descriptive recommendations without letter codes. They carry no severity or approval.
In Chinese, use 阻断问题、应当修复、可选改进、验证缺口 for the four severities and 保留、简化、移除、待确认 for design choices.
Group optional improvements by cause. A simplification alone does not block acceptance.
For a requested [handoff file](references/handoff.md), use the project convention or `.scratch/YYYYMMDD-task-name/handoff.md`.
