# Compare alternatives

## Make the decision

For a clear local choice, the recommendation and decisive reason suffice.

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

When costs matter, compare delivery and maintenance effort against the baseline, team capacity and deadlines.
Estimate returns only on request or when they affect the decision. State assumptions instead of inventing figures.

## Compare mechanisms

For a formal architecture decision record (ADR), follow [Formal ADR](decision.md#formal-adr).
Use design guides only for unresolved design questions.
For architecture, system design, coupled choices or changes across boundaries, derive one [System Model](reasoning.md#system-model).
Select the checks that can change the recommendation:

- For structure, dependencies or change isolation, use [Architecture](architecture.md#structural-decisions).
- For system design, runtime contracts, capacity, access or recovery, use [System Design](system-design.md#design-questions).
- When both matter, use both guides. Test the proposed boundaries against the same operation and failure.

For material tradeoffs, compare the simplest complete mechanism with its strongest [alternative](reasoning.md#option-categories) under the same obligations.

Justify extra state, coordination or layers by a specific gap in results, operating limits or cost.
Include work that shifts to callers or operators.
State when the preferred option fails. Identify what remains unsolved.
For close or coupled choices, use [Bestness Check](reasoning.md#bestness-check).

For quantitative guarantees, use [Bounds](reasoning.md#bounds) to separate proof from observed performance.
For quantitative or cross-boundary guarantees, apply the [Inversion Test](reasoning.md#inversion-test) to the complete path and each proposed correction.
For assumptions that can change, specify [Revisit Triggers](reasoning.md#revisit-triggers).

## Independent checks

Compare options directly unless independent work is required or could resolve a material uncertainty.
Honor requested or mandated independence. Use an [independent context](reasoning.md#independent-context) only within the authorized scope.
If independence is unavailable, disclose the limitation.

When a framework supplies requirements, map each to a plan item or an explicit exclusion.
Check coverage against the original requirements.

## Give the recommendation

Lead with the recommendation and decisive evidence. Respect the requested language and length.
Include the closest alternative, failure condition or next check when they affect the decision.
Distinguish facts, assumptions and proposals.
For separate plan decisions, use [Decision Synthesis](reasoning.md#decision-synthesis) for stable IDs and dependencies across revisions.
For a single choice without a requested format, answer directly without a template or decision numbers.

If the user's approach depends on a disputed premise, explain when it would work.
For an implementation plan, preserve [plan obligations](reasoning.md#plan-synthesis).
Cover responsibilities, dependencies, migration, recovery and acceptance evidence as applicable.
Before you recommend a rollback, check data integrity, version compatibility and recovery of writes since cutover.

On challenge, reassess the evidence and criteria. Explain any change.
Stop when further comparison cannot change the recommendation or next action.

For saved output, check [artifact location](plan.md#artifact-location) and [plan delivery](plan.md#plan-file-output).
For comparisons, use [decision views](reasoning.md#decision-views).
