# Code checks

Check that the code meets a justified business goal and preserves system obligations. Assess the cost of expressing those rules.

## Establish what correct means

Check the approach, code and tests against the user's goal, confirmed decisions and consumer contracts, including duties omitted from the handoff.
Separate missing coverage from a reachable violation.
Investigate discoverable facts. Cite the sources of unresolved assumptions and conflicts.
Leave policy choices to the user while reviewing independent parts.

Without a specification, use supported caller and data contracts. State which business intent remains unknown.

If the [opening basis](../SKILL.md#review) changes, update the user. Distinguish confirmed rules from assumptions.

## Enter a fresh review context

For formal reviews, each perspective is a starting point. Each required reviewer must cover the full rubric independently.
Do not close unresolved challenges.

For ordinary reviews, dispatch three fresh read-only subagents on the current model in parallel.
Share the goal, scope, revision and applicable decisions with their sources. Exclude prior recommendations, builder reasoning and peer reports.
Assigned reviewers return evidence and gaps directly without delegating.

- **Minimum solution** gets the original baseline and governing sources only. Withhold the candidate and its tests.
- **Behavior and compatibility** gets the baseline and candidate. Trace required outcomes, regressions and rollout risks.
- **Structure and complexity** gets the same inputs as behavior. Independently inventory additions, costs and simpler substitutes.

Use the [three passes](../SKILL.md#three-review-passes) locally if delegation is unavailable. Complete any missing coverage yourself and disclose limits.
Formal independence requirements still apply.

For bare `cr`, review the current task from its original baseline through related commits, staged and unstaged changes, including relevant untracked files. Exclude unrelated work.
If the task boundary is unclear, state the supported comparison and any gaps.
Explicit scope takes precedence. For a named target or when no task history is available, use these defaults:

- Branch against its merge base with the main branch
- Commit against its parent
- Working tree against HEAD, including relevant untracked files

For a component, inspect its current snapshot. Follow affected contracts beyond changed lines.
Preserve the reviewed sources. Run authorized experiments in a separate copy.

Honor narrower requests. Keep scope stable across readers and checks.
When inputs change, recheck affected conclusions against the new revision.

## Business and system behavior

Identify the actor, affected party, conditions, deciding rule and observable success and failure for each operation.
Check whether the approach can achieve the intended outcome under actual conditions.
Distinguish unsupported assumptions and contradictions from confirmed choices that only the user can change.

Trace each outcome through decisions and stored state to the affected consumer.
Follow new inputs into unchanged branches. Check intermediate states, early exits, rejection, recovery and removed duties.
For writes and skipped writes, verify what readers observe.

From a shared result, trace back to each relevant writer and entry point.
Check upstream assumptions, downstream readers and shared rules.
Use the applicable [system probes](probes.md#system-behavior) for boundary and lifecycle risks.
Close each path with a supported outcome, enforcing invariant or exact missing premise.

## Implementation and structure

Independently examine how code represents business subjects and rules.
Identify each invariant's owner, caller obligations and actual dependency direction.
When callers need implementation knowledge to use an interface, cite the deciding implementation.
Judge structure through executable relationships. Matching values, renamed types and comments alone cannot prove simpler or transferred responsibilities.

For duplicate rules or contradictory state, check whether the obligations can change independently.
Identify a supported change or failure that exposes coordination costs, speculative layers or work transferred to callers and operators.

Read the project's coding standards first. They override the checks below. Cite the rule that a change breaks, and skip what project tools already enforce.
Check every added method, literal and compound condition for clarity. Report as readability improvements:

- Bare literals. Collect the string and number literals on added lines with one search. Search the repository for each value that carries meaning.
  Cite the constant or enum that already holds it. Propose a new one only when none exists.
- Compound conditions that no name explains. Say what the condition decides, and suggest that name.
- Methods with several jobs, or names that hide their business meaning or side effects.
- Pass-through methods, repeated branches and variables that add no meaning.

Give each location and the clearer form. Leave out personal syntax preferences.

For each guard, trace the actual entry that can violate the invariant. Identify the owner and protected behavior.
Does the guard enforce a boundary, repeat a guarantee, hide a broken contract or compensate for contradictory states?
Check whether the owning test distinguishes these explanations.
Use the applicable [implementation probes](probes.md#implementation-and-tests).

## Resolve decisive questions

Before confirming a defect, check what could make the behavior valid.
Show how a supported caller reaches the violation. For other inputs, verify this boundary must reject them.
Check joint constraints from producers to consumers, including upstream guarantees and downstream enforcement.
Trace the consequence to the affected party, including changes to which actions run.
Source alone can prove the path. If a deciding premise remains unverified, report a conditional risk and the evidence that would settle it.
A structural finding needs a concrete ownership or maintenance cost even if outputs match.

Reuse evidence while its premises remain applicable. Run the smallest authorized
experiment that distinguishes competing explanations about a remaining material
uncertainty. End exploratory checks when further runs cannot change the supported
assessment, carrying unresolved premises into its stated limits. Execute the real
core and derive expected observations independently of candidate predicates.
Respect fixture provenance and observe effects at the boundary the claim
concerns. A setup failure establishes no business defect.

When necessity is disputed, state the suspected error before changing an isolated validation copy.
Remove or simplify the disputed mechanism. Compare required behavior and caller duties.
Another guard can mask the same error. Passing tests alone cannot prove redundancy.
If sensitivity is unclear, try a plausible defect and limit conclusions to the actual observations.

## Independently falsify material conclusions

In ordinary reviews, the lead owns cross-checking after all three assessments.
Map each obligation in the minimum to the actual paths and evidence. Flag omissions.

Then trace every addition back to an obligation. Test the proposed alternatives against the same constraints and recovery cases.
Resolve disagreements against primary sources. The lead weighs remedies and assigns severity and design recommendations.

Challenge agreement and favorable judgments too.
Test business authority, reachability, invariant ownership and structural cost against the strongest supported alternative explanation.
For further challenges to favorable judgments, use existing coverage to prioritize unresolved premises that could change the assessment.

For formal reviews with authorized delegation, obtain a fresh falsifier on the current model for decisive conclusions if either condition applies:

- The conclusion relies on a shared unchecked premise.
- A wrong assessment could cause serious business or system harm.

Within existing access limits, provide the claim, necessary premises and relevant raw sources at the same scope.
The falsifier tests the claim without an expected conclusion or a new full review.

Resolve each challenged conclusion as defeated, still supported by named
evidence, or unresolved with its deciding gap. Finding no counterexample alone
establishes no claim. Merge common causes while retaining distinct affected
outcomes, counterevidence and coverage gaps. Validate proposed remedies against
the obligations separately from establishing defects.

## Deliver and re-review

Use the [ordinary reporting rules](../SKILL.md#report-ordinary-findings) or the [formal protocol](formal.md), as applicable.
Keep stable finding IDs. Distinguish introduced from existing problems where the comparison permits.
Cover business intent, system behavior and implementation quality, including structural costs and material limits.

Separate policy decisions from defects. Give the next check for open risks. Use the user's language and requested format.
Repairs require separate authorization.

On re-review, the lead matches earlier concerns by cause and affected behavior. Check repairs and their side effects.
Distinguish new, still open, deferred, accepted and resolved concerns. Summarize unchanged decisions once.

Close only with evidence that the failure is gone or its premise was false. Deferral, deletion or risk acceptance alone cannot establish a fix.
Recommend another pass only when a named change or check could alter the assessment. Preserve formal recheck requirements.
