# Compare alternatives

## Make the decision

For unclear goals or disputed constraints, use [Root Trace](reasoning.md#root-trace),
[Assumption Audit](reasoning.md#assumption-audit) or [Constraint Provenance](reasoning.md#constraint-provenance).
Check the first missing capability that could prevent success.
If the intent remains unclear, state what the recommendation depends on.

Compare adapting existing capabilities, changing the process or replacing the mechanism where feasible.
Consider no change only if the need remains open. Explain what would reverse that choice.

When costs matter, compare delivery and maintenance effort against the baseline, team capacity and deadlines.
Estimate returns only on request or when they affect the decision. State assumptions instead of inventing figures.

## Compare mechanisms

Use the same obligations to compare [alternatives](reasoning.md#option-categories).
Include work shifted to callers and operators. State when the preferred option fails and what remains unsolved.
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

Lead with the deciding evidence or the unresolved fact that separates the options.
Distinguish facts, assumptions and proposals. Keep the requested language and length.
Explain when a disputed proposal would work. Include the closest alternative, failure condition or next check when relevant.

Before recommending rollback, check data integrity, version compatibility and recovery of writes since cutover.

On challenge, reassess the evidence and criteria. Explain any change.
Stop when further comparison cannot change the recommendation or next action.

For saved output, check [artifact location](plan.md#artifact-location) and [plan delivery](plan.md#plan-file-output).
For a diagram or interactive comparison, read [decision views](decision-views.md).
