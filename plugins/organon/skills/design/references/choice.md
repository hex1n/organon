# Compare alternatives

## Make the decision

Identify the required outcome and its observable result.
Preserve confirmed goals, scope and mechanisms.
Reopen a decision only if new evidence invalidates its assumptions.

Separate constraints, conventions and assumptions.
For unclear goals or disputed constraints, use [Root Trace](reasoning.md#root-trace),
[Assumption Audit](reasoning.md#assumption-audit) or [Constraint Provenance](reasoning.md#constraint-provenance).
Check the first missing capability that could prevent success.
If the intent remains unclear, state what the recommendation depends on.

If the mechanism remains open, compare reuse or a process change with the simplest complete system change.
Consider no change only if the need for change remains open.
If no change is best, explain why and what would change the decision.

Estimate returns only on request or when decision-relevant.
Compare the observed baseline with the least expensive credible alternative.
Compare delivery and maintenance costs against team capacity, experience, deadlines and available infrastructure.
State assumptions and decisive unknowns instead of unsupported figures.

## Compare mechanisms

For a local choice with known obligations, compare the options directly.
For a formal architecture decision record (ADR), follow [Formal ADR](decision.md#formal-adr).
Use design guides only for unresolved design questions.
For architecture, system design, coupled choices or changes across boundaries, derive one [System Model](reasoning.md#system-model).
Select the checks that can change the recommendation:

- For structure, dependencies or change isolation, use [Architecture](architecture.md#structural-decisions).
- For system design, runtime contracts, capacity, access or recovery, use [System Design](system-design.md#design-questions).
- When both matter, use both guides. Test the proposed boundaries against the same operation and failure.

Compare the simplest complete mechanism with its strongest [alternative](reasoning.md#option-categories) under the same obligations.
Explain any sole viable option.

Justify extra state, coordination or layers by a specific gap in results, operating limits or cost.
Include work that shifts to callers or operators.
State when the preferred option fails. Identify what remains unsolved.
For close or coupled choices, use [Bestness Check](reasoning.md#bestness-check).

For quantitative guarantees, use [Bounds](reasoning.md#bounds) to separate proof from observed performance.
For quantitative or cross-boundary guarantees, apply the [Inversion Test](reasoning.md#inversion-test) to the complete path and each proposed correction.
For assumptions that can change, specify [Revisit Triggers](reasoning.md#revisit-triggers).

## Independent checks

Use the [Independent Option Tournament](reasoning.md#independent-option-tournament) in either case:

- The user requests independent drafts.
- Reversal is expensive and a short comparison cannot resolve a material uncertainty.

If a source framework defines the requirements:

1. Preserve the meaning of each requirement.
2. Map each requirement to a plan item or an explicit exclusion.
3. Give an [independent context](reasoning.md#independent-context) only the source and the final plan.
4. Ask it to check coverage.

## Give the recommendation

Use the user's language and respect the requested length.
Give the recommendation, decisive evidence, closest alternative, failure condition and next check.
Distinguish facts, assumptions and proposals.
For separate plan decisions, use [Decision Synthesis](reasoning.md#decision-synthesis) for stable IDs and dependencies across revisions.
For a single choice without a requested format, answer directly without a template or decision numbers.

Before you reject the user's approach, explain when it would work.
Give a practical path if the user still chooses it.
For an implementation plan, preserve [plan obligations](reasoning.md#plan-synthesis).
Cover responsibilities, dependencies, migration, recovery and acceptance evidence as applicable.
Before you recommend a rollback, check data integrity, version compatibility and recovery of writes since cutover.

Stop when further comparison cannot change the recommendation or next check.
If the user challenges the decision again, identify the new evidence or criterion that changes it.
Otherwise, retain the supported recommendation and next check.

For saved output, check [artifact location](reasoning.md#artifact-location) and [plan delivery](reasoning.md#plan-file-output).
For comparisons, use [decision views](reasoning.md#decision-views).
