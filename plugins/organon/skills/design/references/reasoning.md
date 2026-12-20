# Decision methods

Read the sections selected by `SKILL.md` for the current decision.

## Contents

- Problem Archaeology: root trace, problem statement, assumption audit, constraint provenance
- Solution Reconstruction: system model, option categories, independent drafts, bounds and end-to-end inversion test
- Bestness Check: fit criteria, closest alternative, stop point
- Decision Synthesis: reviewable choices, dependencies, revisions and revisit triggers
- Plan Synthesis: responsibilities, transition and acceptance evidence
- Decision Views: source identity, layout and inspection of derived diagrams and comparisons
- Evidence Conventions: verified evidence, derived conclusions, and unverified premises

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

Compare viable alternatives against the same requirements.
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
Distinguish permission from obligation.
Trace inputs through each transition and commit point. Distinguish a response, durable acceptance and completion.

From the result, trace back to other writers and entry points that could change it.
Check indirect consumers and compatibility with old inputs and stored data.
If a path remains unknown, limit the guarantee.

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

For independent drafts, give each author the problem, constraints and criteria without other authors' reasoning.
For a coverage check, supply the requirements and proposed plan.
Use a fresh context when independence matters. Disclose any limits on independence.
Use another model or external review service only on explicit user request.

Evaluate competing proposals against the same criteria. If a criterion changes, reconsider all affected options.
For a costly decision, target the uncertainty that could reverse it.
A direct measurement may settle it better than another proposal.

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

Use these questions as needed for close or coupled tradeoffs.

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

For an implementation plan, apply the [plan requirements](plan.md#plan-synthesis).
Keep open decisions separate from the plan for settled work.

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
