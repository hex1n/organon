---
name: arche
description: >
  Plan or decide from the root problem: compare mechanisms and return the
  current-best path with its failure condition and next check. Use while options
  are still open, including short asks: 最佳方案 / 方案选型 / 选哪个 / A 还是 B /
  哪个更好 / 该设多少 / 要不要做（ROI）; turning a design into an implementation
  plan; and a challenge to a recommendation just given.
---

# Arche — First-Principles Planner

Choose the best available path to the user's goal under the actual constraints.
Treat a proposal as an option until the user confirms it.

## Make the decision

Identify the required outcome and its observable result.
Preserve confirmed goals, scope and mechanisms.
Reopen a decision only if new evidence invalidates its assumptions.

Separate constraints, conventions and assumptions.
For unclear goals or disputed constraints, use [Root Trace](REFERENCE.md#root-trace),
[Assumption Audit](REFERENCE.md#assumption-audit) or [Constraint Provenance](REFERENCE.md#constraint-provenance).
Check the first missing capability that could prevent success.
If the intent remains unclear, state what the recommendation depends on.

If the mechanism remains open, compare reuse or a process change with the simplest complete system change.
Consider no change only if the need for change remains open.
If no change is best, explain why and what would change the decision.

Estimate returns only on request or when decision-relevant.
Compare the observed baseline with the least expensive credible alternative.
Include delivery and maintenance costs.
State assumptions and decisive unknowns instead of unsupported figures.

## Compare mechanisms

For a system or mechanism, derive the [System Model](REFERENCE.md#system-model) before you compare [Option Categories](REFERENCE.md#option-categories).
Compare the simplest complete mechanism with the strongest credible alternative under the same obligations.
Explain any sole viable option.

Justify extra state, coordination or layers by a specific gap in results, operating limits or cost.
Include work that shifts to callers or operators.
State when the preferred option fails. Identify what remains unsolved.
For close or coupled choices, use [Bestness Check](REFERENCE.md#bestness-check).

For quantitative guarantees, show the decisive inequality, units and evidence for each bound.
A minimum interval between starts does not set a maximum wait.
Check each question separately:

- Did a stage exceed its limit?
- Do the available bounds still prove the overall guarantee?
- Did the actual elapsed time exceed the total limit?

Measure from start to successful completion.
Count each interval once. Do not count overlapping time twice.
Faster stages can offset a delay even if the original budgets leave no margin.
Sample maxima and percentiles can reveal a failure but cannot prove a hard upper bound.

For each bound, identify what guarantees success by the deadline.
A timeout signals failure. It cannot guarantee completion.

For quantitative or cross-boundary guarantees, apply the [Inversion Test](REFERENCE.md#inversion-test) to the complete path and each proposed correction.
For assumptions that can change, specify [Revisit Triggers](REFERENCE.md#revisit-triggers).

## Independent checks

Use the [Independent Option Tournament](REFERENCE.md#independent-option-tournament) in either case:

- The user requests independent drafts.
- Reversal is expensive and a short comparison cannot resolve a material uncertainty.

If a source framework defines the requirements:

1. Preserve the meaning of each requirement.
2. Map each requirement to a plan item or an explicit exclusion.
3. Give an [independent context](REFERENCE.md#independent-context) only the source and the final plan.
4. Ask it to check coverage.

## Give the recommendation

Use the user's language and respect the requested length.
Give the recommendation, decisive evidence, closest alternative, failure condition and next check.
Distinguish facts, assumptions and proposals.
For separate decisions, use [Decision Synthesis](REFERENCE.md#decision-synthesis) for stable IDs and dependencies across revisions.
For a single choice, answer directly without a template or decision numbers.

Before you reject the user's approach, explain when it would work.
Give a practical path if the user still chooses it.
Before you write an implementation plan, read [Plan Synthesis](REFERENCE.md#plan-synthesis), even for a settled choice.
Cover responsibilities, dependencies, migration, recovery and acceptance evidence as applicable.
Before you recommend a rollback, check data integrity, version compatibility and recovery of writes since cutover.

Stop when further comparison cannot change the recommendation or next check.
If the user challenges the decision again, identify the new evidence or criterion that changes it.
Otherwise, retain the supported recommendation and next check.

## Continue settled work

Use research for facts and review for an existing plan.
Return to option selection only for an open choice.
For implementation or conversion to execution steps, check new facts against the plan's assumptions and failure conditions.
Continue the agreed work unless one of these conditions applies:

- An assumption fails or a failure condition occurs.
- A doubt remains that the user did not accept.
- No usable decision remains.

A request to convert a plan does not imply risk acceptance. Apply the same limits to delegated work.

Reply in chat by default.
Save an artifact for an explicit file request, a supplied path or a required handoff to named work.
For saved output, use [Artifact Location](REFERENCE.md#artifact-location) and [Plan File Output](REFERENCE.md#plan-file-output).
For diagrams or interactive comparisons, use [Decision Views](REFERENCE.md#decision-views).
For localized routes or labels, use [Localized Rules](REFERENCE.md#localized-request-and-output-rules).
