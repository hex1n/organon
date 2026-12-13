# Arche Reference

Read the sections selected by `SKILL.md` for the current decision.

## Contents

- Localized Request and Output Rules: localized routing signals, examples, and labels
- Problem Archaeology: root trace, problem statement, assumption audit, constraint provenance
- Solution Reconstruction: system model, option categories, independent drafts, end-to-end inversion test
- Bestness Check: fit criteria, closest alternative, stop point
- Decision Synthesis: reviewable choices, dependencies, revisions and revisit triggers
- Plan Synthesis: responsibilities, transition and acceptance evidence
- Decision Views: source identity, layout and inspection of derived diagrams and comparisons
- Evidence Conventions: verified evidence, derived conclusions, and unverified premises
- Artifact Location: default path rules for saved Markdown plans
- Plan File Output: saved plan output shape

## Localized Request and Output Rules

Use this section only when request language, route examples, or saved artifact labels need localized handling. Keep planner mechanics in `SKILL.md`; this section maps language-specific signals and labels.

### Chinese Routing Signals

| Route | Signals |
|---|---|
| Planner | `第一性原理`, `最佳方案`, `最佳实现`, `给出方案`, `先写方案`, `还有更好`, `是否应该`, `最佳了吗`, `取舍`, `架构演进`, `优化方案`, `ROI`, `值不值得做`, `现在要不要做` |
| Research-first | `深度分析`, `排查`, `定位`, `为什么`, `根因`, `掌握链路` |
| Review/critique | `计划评审`, `方案评审`, `审查计划`, `审查方案`, `看看这个计划有没有问题` |

### Chinese Route Examples

- `是否应该替换 X?` / `还有更好的吗?` / `最佳了吗?` -> Planner.
- `先不写代码，给最佳方案` / `给一个架构演进方案` -> Planner; `给最佳方案` selects the route, `先不写代码` only bounds scope.
- `深度分析为什么失败` -> Research-first; plan only if the user asks for a fix path.
- `把方案转成实施计划` -> use the settled-work conversion rule in `SKILL.md`.
- `审查这个方案有没有问题` -> use a review skill; re-plan only if asked.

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

State only load-bearing assumptions. A short inline account can suffice; for multiple interacting assumptions, use:

| # | Assumption | Type | If wrong... | Verification |
|---|---|---|---|---|

Phase gate: if an assumption can change the root problem or eliminate the
recommended approach, verify it before solution design, or ask one focused
question with a recommended default.

### Constraint Provenance

Separate the required outcome, the domain facts it relies on, and the proposed
system behavior. Explain how the latter two establish the outcome. Facts about
the environment are assumptions to verify, not guarantees created by the design.

Establish what the current request holds fixed and what it opens for selection.
A source document may mix requirements, confirmed choices, and proposals. For a
mechanism that decides the recommendation, trace the user's choice or governing
contract rather than inheriting the document's label. Preserve what the user
actually confirmed, including agent proposals, at its original scope and
conditions. Compare complete alternatives for choices still open. Where
authority remains unclear, give conditional recommendations with the deciding
assumption visible instead of silently eliminating an alternative.

## Solution Reconstruction

### System Model

Start with the outcome, not the proposed API. Check relevant prior decisions
and contracts against their original assumptions. Keep confirmed requirements
and corrections distinct from proposed mechanisms. Surface conflicts rather
than silently replacing an accepted decision. Use only constraints that could
change the design, such as peak load, latency, recovery time, data boundaries
or operator capacity. Identify the source of a decisive limit or mark it unknown.

For each consequential operation, identify the business subject, rule owner,
input scope, result and consumer. Trace existing entry points and transitions
to check how inputs arise and which consumer assumptions a change would break.
Distinguish permission from obligation. For interacting conditions, show which
operation each governs, whether failure rejects the request or skips that
operation, and which validations, results and effects still apply on early exit.

For a system, sketch the critical flow before listing decisions. Follow an
input to an observable result. At each handoff, what does the receiver need
and what does the sender actually promise? For state that matters, show who
can change it, the authoritative copy, when it becomes visible, how long it
survives and who recovers it after interruption. Include the human owner
where recovery depends on one. A short inline sketch usually suffices.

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
Distinguish facts that must survive from information that can be derived
again; justify retaining the latter by its cost or use.

Compare how each approach works, what favors it, the cost or failure it
introduces and the evidence for or against it.

### Independent Context

An independent context is a fresh-context subagent where the runtime supports
one, and a separate fresh session otherwise. Give it only the inputs its task
names, excluding the authoring context's reasoning. Use a different model or
external review service only when the user explicitly requests one.

### Independent Option Tournament

Use this when the independent-draft trigger in `SKILL.md` applies; the compact
in-context comparison stays the default.

Options drafted in one context anchor on the first idea; independent drafts buy
real mechanism diversity. Two biases must be closed by construction: same-model
drafters converge unless each is assigned a different mechanism family, and the
judge favors its own prior unless the rubric is fixed before any draft exists.

1. **Prepare in the main context**: finish the root trace and constraint
   split; write the problem statement and the full constraint split (true
   constraints, conventions, unverified assumptions, and the business shape
   when the plan builds a mechanism). Drafters start with no other context —
   step 4 lists everything they receive.
2. **Pre-register the rubric**: write the Bestness Check fit criteria before
   any draft exists. They are the judging rubric and stay fixed.
3. **Assign mechanism families**: enumerate fundamentally different mechanism
   families (per Option Categories) and assign one per drafter, each an
   [independent context](#independent-context).
4. **Collect option cards**: each drafter receives the problem statement, the
   constraint split, and its assigned family, and returns an option card —
   mechanism, conditions that favor it, failure mode/cost/risk, supporting
   evidence. A card, not a full plan, so candidates stay comparable and cheap
   to judge.
5. **Judge in the main context** against the pre-registered criteria only. A
   criterion discovered mid-judging never decides in place: add it through a
   recorded rubric amendment with its reason, re-judge every card against the
   amended rubric, and name the amendment in the report. Run the
   [inversion test](#inversion-test) on the winner: the main context rules on whether each failure is
   mitigable, and may hand failure-hypothesis generation to one red team in an
   [independent context](#independent-context) (input: problem statement,
   constraint split, winning card) — the context that crowned the winner is
   the least motivated to break it.
6. **Report** the winner through the normal recommendation chain and Bestness
   Check, naming the strongest losing card as the closest alternative.

This escalation diversifies option *generation*. Reviewing an already-drafted
plan belongs to a review skill, not to more tournament rounds.

### Inversion Test

What would make the leading design the worst choice? What part of the
original problem would remain even if it worked?

For a guarantee that crosses boundaries, test the assembled design, not
each choice in isolation. Walk the normal path, then challenge the handoff
most likely to break the guarantee: a partial commit, concurrent change,
lost acknowledgement or retry. Trace what each party can observe, what
survives and how recovery reaches the promised result. If indistinguishable
states require different actions, name the missing capability or the
requirement that must change. Local success cannot prove the end result.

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
`SKILL.md` cannot settle. It expands that comparison; it adds no fixed output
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
with project records. Mark proposals separately from confirmed decisions;
numbering neither creates a formal record nor authorizes implementation.

For each choice, explain why it beats the closest alternative, what gets
easier or harder and the cheapest check that could reverse it. Cite the ID
and the guarantee a dependent choice needs, not just the technology providing
it. State shared reasoning and checks once.

Keep IDs with their questions; never renumber or recycle them. On revision,
trace changed guarantees through direct and indirect dependents. Retain
choices whose prerequisites still hold, even if their provider changes.
Flag blocked decisions and recheck the combined outcome at affected boundaries.

### Revisit Triggers

Distinguish evidence that would disprove the design today from a future
change that would reopen a choice. Where an assumption may change, name
the observable signal, the limit or new requirement it would reveal and
which prerequisite of which decision would change. Use a confirmed target
or state what to measure.
A trigger calls for reassessment, not a predetermined migration or a reason
to build speculative capacity now.

## Plan Synthesis

For a requested plan, state the scope and evidence needed to judge the decision:

- What changes, including likely files/modules when known
- How the business operations map to responsibilities, flow and state lifetime, preserving input/result dependencies through physical execution choices
- Effort estimates only when requested or decision-relevant, tied to identifiable work and explicit assumptions
- Code examples only when the mechanism is non-obvious

The plan names its next verification step: the cheapest check that could flip
the decision or reshape the chosen mechanism — a fact to confirm, a log to
read, a measurement to run; a thin spike only when nothing cheaper can
falsify it, with its flip condition stated before it runs.
When a check settles a choice, carry its distinguishing scenario, observed
result and resulting decision with the receipt into the implementation
handoff. Distinguish confirmed structural choices and user corrections from
open mechanisms. State what the final implementation still needs to prove.

An implementation plan names the observations that establish the target outcome and
distinguish a plausible wrong implementation. Include relevant interactions with
retained rules, and state what must remain true across valid implementation
choices. Structural acceptance follows the required relationships, not incidental
names or syntax. These are observations to make, not a task breakdown. Order-sensitive
hazards (a change that must land before another to stay safe) are named as
constraints; cutting the settled plan into persisted slices and sequencing them
is separate work after the plan settles.

For a bounded choice, summarize changed responsibilities, dependencies,
transition and acceptance. When estimating, include verification, migration
and recovery costs where relevant; separate optional work from required scope.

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
- `derived`: a conclusion supported by identified premises and an explicit reasoning chain; retain any uncertainty in those premises.
- `? unverified`: a recalled claim, assumption, or premise whose support has not been checked.
- Quantify decision-relevant claims when evidence supports them.
- Present tradeoffs honestly. Do not force a pick when constraints do not
  support one.

## Artifact Location

For saved Markdown artifacts:

1. Use the user-provided path when present.
2. Else use the target workspace's existing docs taxonomy when one exists,
   matching the artifact's type rather than the skill name.
3. Else create and use a type-specific directory under the target workspace:
   `docs/plans/` for implementation/architecture plans, or `docs/decisions/`
   for explicitly saved decision/tradeoff memos.
4. Else use the environment's designated user-facing output directory when one
   exists.
5. Else use the OS temp directory and return the full path, explicitly noting
   why no workspace docs location was available.

Do not write into ADRs, issue files, memory files, or canonical project docs by
default. Planner artifacts belong in clearly labeled planning or decision areas
such as `docs/plans/` or `docs/decisions/`; use canonical repo locations only
when the user asks to persist the artifact there or provides a target path.

Name saved planner artifacts with `YYYY-MM-DD-topic.md` by default. Prefer
updating the same file for the same topic on the same day; add `-2` or `-HHmm`
only when multiple same-day artifacts must coexist, preferring `-HHmm` for
time-sensitive snapshots such as runtime/current-state checks. Do not add
dates to canonical docs such as `CONTEXT.md`, ADRs, or project profiles.

## Plan File Output

When saving a plan:

1. Write/update the artifact first.
2. Lead with the decision, acceptance evidence and next check. For a handoff,
   link the sources for settled constraints and the evidence needed to resume.
   Use paths or URLs the recipient can resolve. For a command-based check,
   verify the full invocation against the target revision's docs or code.
   A runnable step includes required arguments, prerequisites and inputs the
   recipient must supply. If the invocation is unverified, make inspecting
   the named source the next action and leave the run command unspecified.
   Place supporting analysis afterward.
3. Chat response gives only summary, path and unresolved risks.
