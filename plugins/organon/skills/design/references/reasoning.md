# Decision methods

Read the sections selected by `SKILL.md` for the current decision.

## Contents

- Localized Request and Output Rules: localized routing signals, examples, and labels
- Problem Archaeology: root trace, problem statement, assumption audit, constraint provenance
- Solution Reconstruction: system model, option categories, independent drafts, bounds and end-to-end inversion test
- Bestness Check: fit criteria, closest alternative, stop point
- Decision Synthesis: reviewable choices, dependencies, revisions and revisit triggers
- Plan Synthesis: responsibilities, transition and acceptance evidence
- Decision Views: source identity, layout and inspection of derived diagrams and comparisons
- Evidence Conventions: verified evidence, derived conclusions, and unverified premises
- Artifact Location: default path rules for saved Markdown plans
- Plan File Output: saved plan output shape

## Localized Request and Output Rules

Use this section only when request language, route examples, or saved artifact labels need localized handling. Keep planner mechanics in `SKILL.md`. This section maps language-specific signals and labels.

### Chinese Routing Signals

| Route | Signals |
|---|---|
| Planner | `第一性原理`, `最佳方案`, `最佳实现`, `给出方案`, `先写方案`, `还有更好`, `是否应该`, `最佳了吗`, `取舍`, `架构演进`, `优化方案`, `ROI`, `值不值得做`, `现在要不要做` |
| Research-first | `深度分析`, `排查`, `定位`, `为什么`, `根因`, `掌握链路` |
| Review/critique | `计划评审`, `方案评审`, `审查计划`, `审查方案`, `看看这个计划有没有问题` |

### Chinese Route Examples

- `是否应该替换 X?` / `还有更好的吗?` / `最佳了吗?` -> Planner.
- `先不写代码，给最佳方案` / `给一个架构演进方案` -> Planner. `给最佳方案` selects the route, `先不写代码` only bounds scope.
- `深度分析为什么失败` -> Research-first. Plan only if the user asks for a fix path.
- `把方案转成实施计划` -> preserve the chosen solution. For an unavailable conversion, report that limit.
- `审查这个方案有没有问题` -> evaluate the existing proposal read-only. State any missing review capability.

### Chinese Output Labels

For Chinese requests, use Chinese prose and section labels. Keep code identifiers, commands, paths, status tokens, and quoted source text unchanged.

| English label | Chinese label |
|---|---|
| Input sources | 输入来源 |
| Recommendation | 建议 |
| Current-best path | 当前最佳路径 |
| Bestness Check | 最佳性检查 |
| Coverage map | 覆盖映射 |
| Next verification step | 下一步验证 |
| Root problem | 根问题 |
| True constraints | 真实约束 |
| Assumptions | 假设 |
| Closest alternative | 最接近替代方案 |
| Failure mode | 失败条件 |
| Open questions | 开放问题 |

## Problem Archaeology

### Root Trace

Use Five Whys only when the request is a single solution-shaped statement.

Example:

```text
Stated: "We need to migrate from X to Y"
Why?   -> "X cannot handle our scale"
Why?   -> "X assumes single-tenant architecture"
Why?   -> "X was chosen when we were single-tenant"
Root:  architectural mismatch with current scale, not migration itself
```

For complex systems, prefer multiple traces:

| Trace | Question |
|---|---|
| Business/user outcome | Who is harmed, and what outcome must improve? |
| Technical constraint | What must be true because of architecture, data, API, or runtime? |
| Historical convention | What are we preserving only because it already exists? |
| Operational/release constraint | What must stay safe because of rollout, ownership, compliance, or support? |

Each trace must end in one of:

- **True constraint**: external contract, physical limit, legal/risk boundary
- **Convention**: changeable habit, legacy decision, local preference
- **Unverified assumption**: claim that must be checked before it bears weight

### Problem Statement

Write the problem in outcome terms:

- Undesirable state, without naming a solution
- Who is affected and how
- What "solved" looks like, measured by outcome rather than mechanism

Bad: "We need to add caching to the API."

Good: "Dashboard P95 response time exceeds 2s, causing user drop-off. Solved =
P95 below 500ms without sacrificing data freshness."

### Assumption Audit

State only assumptions that can affect the choice.
For several related assumptions, use this table:

| # | Assumption | Type | If wrong... | Verification |
|---|---|---|---|---|

Before design, verify any assumption that could change the problem or rule out the recommendation.
If verification is impossible, ask one focused question with a recommended default.

### Constraint Provenance

Separate the required outcome, the domain facts it relies on, and the proposed
system behavior. Explain how the latter two establish the outcome. Facts about
the environment are assumptions to verify, not guarantees created by the design.

Identify what the user fixed and what remains open.
Sources can mix requirements, confirmed choices and proposals.
For decisive mechanisms, trace the user's decision or governing contract. Do not rely on a document label.
Preserve the scope and conditions of each confirmed choice, including proposals the user accepted.

For open choices, compare complete alternatives.
If authority remains unclear, state the decisive assumption.
Give conditional recommendations instead of silently rejecting an alternative.

## Solution Reconstruction

### System Model

Start with the outcome, not the proposed API. Separate confirmed requirements and corrections from proposed mechanisms.

For existing systems, find the applicable design records and contracts in the available project sources.
Follow replacement links to the current decision. Check why the team rejected earlier alternatives.
Report conflicts and missing evidence. Reconsider an alternative only if its rejection reason no longer applies.

Keep constraints that could change the design, such as peak load, latency, recovery time, data boundaries or operator capacity.
Identify the source of a decisive limit or mark it unknown.

For each material operation, identify its subject, rule owner, input scope, result and consumer.
Trace inputs from existing entry points through each transition.
Identify consumer assumptions that the change could invalidate.
Distinguish permission from obligation.

For each condition, identify the operation it controls.
Does failure reject the request or skip only that operation?
Which checks, results and effects still apply after an early exit?

Before you list system decisions, sketch the critical path from input to observable result.
Compare each receiver's needs with the sender's guarantees.
For each important state, identify the authoritative copy, permitted writers, visibility, lifetime and recovery owner.
Include the human owner if recovery depends on that person. A short sketch usually suffices.

Derive dependencies and observable ordering from those obligations. Keep
subjects, rules and relationships recognizable, even when a single query or
module implements several operations. Equivalent results or fewer steps alone
do not establish structural fit. Choose components only after the model
explains the outcome independently of their shape. Revise affected operations
together when evidence breaks an assumption.

### Option Categories

Allocate operations to available capabilities under the same required
outcomes, assumptions and operating conditions. Stronger guarantees are
additional scope, not grounds for rejecting a sufficient path. Different
concepts or lifetimes alone do not require separate stores or services.
Distinguish durable facts from information that the system can derive again.
Justify storage of derived information by its cost or use.

Compare each mechanism, favorable conditions, new costs or failures and evidence for or against it.

### Independent Context

An independent context is a fresh-context subagent where the runtime supports
one, and a separate fresh session otherwise. Give it only the inputs its task
names, excluding the authoring context's reasoning. Use a different model or
external review service only when the user explicitly requests one.

### Independent Option Tournament

Use this procedure for the triggers in [independent checks](choice.md#independent-checks).
Otherwise compare options in the main context.
Different mechanism families reduce the risk of similar drafts.
A fixed rubric limits bias toward the original idea.

1. In the main context, trace the root problem.
   Record the problem, constraints, conventions and unverified assumptions.
   For a mechanism, include the required business operations and relationships.
2. Before any draft exists, record the criteria from [Bestness Check](#bestness-check).
3. Identify distinct mechanism families with [Option Categories](#option-categories).
   Assign each family to a different [independent context](#independent-context).
4. Give each author only the problem, constraint analysis and assigned family.
   Request a short option card, not a complete plan.
   Each card describes the mechanism, favorable conditions, failures, costs, risks and evidence.
5. In the main context, assess every card against the recorded criteria only.
   If a new criterion is necessary, record the change and its reason.
   Reassess every card against the revised rubric.
   Disclose the change in the report.
6. Apply the [Inversion Test](#inversion-test) to the preferred option.
   One [independent context](#independent-context) may propose failures from only the problem, constraint analysis and preferred card.
   The main context decides which failures the design can prevent or mitigate.
7. Report the result with the recommendation chain and Bestness Check.
   Identify the strongest other card as the closest alternative.

Use this procedure to generate options, not to review a completed plan.

### Bounds

Show the decisive inequality, units and evidence for each bound.
A minimum interval between starts does not set a maximum wait.
Sample maxima and percentiles can reveal a failure but cannot prove a hard upper bound.
Identify what guarantees successful completion by the deadline.
A timeout signals failure. It cannot guarantee completion.

Check each question separately:

- Did a stage exceed its limit?
- Do the available bounds still prove the overall guarantee?
- Did the actual elapsed time exceed the total limit?

Faster stages can offset a delay even if the original budgets leave no margin.

### Inversion Test

What would make the leading design the worst choice? What part of the
original problem would remain even if it worked?

For guarantees across boundaries, check the complete design.
Trace the normal path. Challenge the weakest handoff with a partial commit, concurrent change, lost acknowledgment or retry.
Check what each party observes, what survives and how recovery achieves the outcome.
If identical observations require different actions, identify the missing capability or the requirement that must change.

For a time limit, measure from the start event to observable success under the specified conditions.
Preserve the direction of each inequality.
Distinguish the available budget from the mechanism that enforces it.
Count each serial delay, queue and publication step once.
Allow overlap only if dependencies permit it and the bounds hold under contention.

Check a possible worst-case schedule against the target.
State assumptions about capacity and batches.
An upper bound above the target alone does not prove a failure.
A possible schedule that misses the target disproves the guarantee.
Check the enforcement mechanism under load.
Distinguish evidence of a guarantee from a search for counterexamples.

Show the decisive scenario and an observable check that would expose a
wrong design. Distinguish a predicted outcome from a test actually run.
Reopen the affected choices for a plausible unmitigated failure or an unmet
core claim. Measure remaining gaps against the original goal or each mapped
source obligation, not a narrower restatement. Report lesser gaps as residual
scope or explicit non-goals.

### Recommendation Chain

Recommend the approach that best satisfies:

- Root problem solved
- True constraints satisfied
- Conventions changed only with clear value
- Primary risk mitigated

If the root differs from the user's framing, reframe explicitly. If the root
confirms their instinct, validate it with evidence.

### Bestness Check

Use this to resolve close or coupled tradeoffs that the compact comparison in
`SKILL.md` cannot settle. It expands that comparison. It adds no fixed output
template or second acceptance pass.

Answer these five checks compactly:

| Check | Question |
|---|---|
| Fit criteria | Which load-bearing constraints decide "best" for this problem? |
| Winner | Which mechanism wins against those criteria, and why? |
| Closest alternative | What is the strongest competing mechanism? |
| Defeat condition | What new fact would make the closest alternative better? |
| Marginal-gain stop | What further improvement would be too small, too costly, or not decision-relevant? |

## Decision Synthesis

Lead with how the design solves the root problem. Split where the user could
accept one choice and defer another. Keep inseparable choices together.
Number decisions, not alternatives, components or implementation steps.

Reuse established IDs. For new architecture proposals, default to plan-local
IDs such as `ADR-001` unless another convention applies. Avoid collisions
with project records. Mark proposals separately from confirmed decisions.
A plan ID neither reserves a [formal ADR](decision.md#formal-adr) number nor authorizes implementation.

For each choice, explain its advantage over the closest alternative.
Describe what becomes easier or harder.
Name the least expensive check that could reverse the choice.
For dependencies, cite the decision ID and required guarantee, not just the technology.
State shared reasons and checks once.

Keep each ID with its question. Do not renumber or reuse IDs.
When a guarantee changes, trace its direct and indirect dependents.
If the prerequisites still hold, retain the decision even if the provider changes.
Flag blocked decisions. Check the combined outcome again at each affected boundary.

### Revisit Triggers

Distinguish present counterevidence from future changes that would reopen a choice.
For each assumption that can change, identify the observable signal and the limit or new requirement it reveals.
Name the affected decision and prerequisite. Use a confirmed target or state what to measure.

A trigger calls for reassessment, not a predetermined migration or a reason
to build speculative capacity now.

## Plan Synthesis

State the plan's scope and evidence:

- What changes, including likely files/modules when known
- How the business operations map to responsibilities, flow and state lifetime, preserving input/result dependencies through physical execution choices
- Effort estimates only when requested or decision-relevant, tied to identifiable work and explicit assumptions
- Code examples only when the mechanism is non-obvious

Name the cheapest check that could overturn the choice or reshape the mechanism.
Prototype only if cheaper checks cannot falsify it.
State the reversal condition before prototyping.

Hand off the decisive scenario, observed result, decision and receipt.
Separate confirmed structural choices and user corrections from open choices.
Specify what the implementation must still prove.

Identify observations that distinguish success from a plausible implementation error.
Include interactions with retained rules and obligations across valid implementations.
Check required relationships, not incidental names or syntax.
State necessary order constraints. Leave the task breakdown and sequence of work for later.

For a bounded choice, summarize changed responsibilities, dependencies, transition and acceptance.
Include relevant verification, migration and recovery costs in estimates.
Separate optional work from required scope.

If the old data cannot support a safe rollback, identify the missing recovery evidence.
Do not assume that an old copy contains later writes.

Lead with the recommendation, acceptance evidence and next check.
Put analysis after that content. State each piece of reasoning once.

## Decision Views

For a derived diagram or interactive comparison, identify its source plan or
decision record, revision, scope and material uncertainties. Keep governing
requirements and confirmed decisions in their authoritative text or record.
Preserve business subjects, rule owners, conditions, permissions and required
dependencies. Distinguish observations, assumptions and proposals. Show order
or guarantees only when the source establishes them.

Make the recommendation and option split easy to scan, and check the view
against its source.

<!-- >>> shared-derived-views -->
For diagrams, separate overview from reference detail. Give each node one role,
state or action with a short, consistent label. Put field lists, predicates and
caveats in keyed adjacent notes; keep conditions that change a relationship with
that relationship. Make the reading path clear: choose grouping and direction
for the relationships, align related items, give them space and reduce crossing
or backtracking edges. If the overview is still dense, revise its abstraction or
split complementary views rather than shrink the text. Use restrained colour
with sufficient contrast; convey status and unknown relationships in text.

Check content and inspect the rendered view at its intended reading size,
including dense branches and long labels. Fix unreadable text, collisions,
clipping and connections that are hard to trace; a successful render alone is
insufficient. Revise grouping, layout or format when needed. Exercise the
interactions used in the explanation and state what remains unverified.
<!-- <<< shared-derived-views -->

## Evidence Conventions

- `verified`: source evidence whose identity and relevant version/environment have been established, including still-applicable prior receipts.
- `derived`: a conclusion supported by identified premises and an explicit reasoning chain. Retain any uncertainty in those premises.
- `? unverified`: a recalled claim, assumption, or premise whose support has not been checked.
- Quantify decision-relevant claims when evidence supports them.
- Present tradeoffs honestly. Do not force a pick when constraints do not
  support one.

## Artifact Location

For saved Markdown artifacts, select the first applicable location:

1. The path that the user supplies.
2. The existing workspace documentation area for that artifact type, not the skill name.
3. A new workspace directory: `docs/plans/` for plans, `docs/decisions/` for decision memos or `docs/adr/` for formal ADRs.
4. The environment's designated user-facing output directory.
5. The OS temporary directory. Return the full path and explain why no workspace location was available.

Write to ADRs, issues, memory or canonical project documents only on request or at a supplied path.

Use `YYYY-MM-DD-topic.md` for new plans by default.
Update the same file for the same topic and date.
If multiple artifacts must coexist, add `-2` or use `-HHmm` for time-sensitive snapshots.
Do not date canonical files such as `CONTEXT.md`, ADRs or project profiles.

## Plan File Output

When you save a plan, write or update the artifact first.
Start with the decision, acceptance evidence and next check. Put supporting analysis after them.

For a handoff, link the sources for confirmed constraints and the evidence needed to resume.
Use paths or URLs the recipient can resolve.

For a command-based check, verify the full command against the target revision's documentation or code.

- If verified, include all required arguments, prerequisites and inputs the recipient must supply.
- Otherwise, name the source to inspect next. Do not supply a run command.

After you save the plan, give only the summary, path and unresolved risks in chat.
