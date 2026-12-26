# Code checks

Check that the code meets a justified business goal and preserves system obligations. Assess the cost of expressing those rules.

## Establish what correct means

Start with the user's objective, confirmed decisions and applicable business or interface rules.
Separate the outcome, approach and implementation. A faithful implementation need not achieve the goal.

Compare the candidate and tests with obligations to existing consumers, including duties omitted from the handoff.
Distinguish missing coverage from a reachable violation.

Explain unresolved business assumptions and conflicts. Cite their sources.
Investigate discoverable facts. Leave policy choices to the user while you review independent parts.

Without a specification, use supported caller and data contracts. State which business intent remains unknown.

If the [opening basis](../SKILL.md#review) changes, update the user. Distinguish confirmed rules from assumptions.

## Enter a fresh review context

For formal reviews, each perspective is a starting point. Each required reviewer must cover the full rubric independently.
Do not close unresolved challenges.

Apply the [ordinary delegation rule](../SKILL.md#report-ordinary-findings) or the formal protocol.

For delegation, use two fresh reviewers on the current model: **Business and system behavior** and **Implementation and structure**.
Give each the request, relevant sources, code scope and its perspective below.
Exclude builder reasoning and proposed findings. Each reviewer derives expectations before reading the other's conclusions.
Assigned reviewers perform their perspective directly. They do not restart coordination.

Use the requested comparison. Otherwise compare:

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

Trace each distinct outcome through decisions, stored state and effects to consumers.
Check write-back against actual writer and reader behavior. Account for removed duties.
Check unchanged branches receiving new inputs, intermediate states, rejection and recovery.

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

Connect each obligation to a supported trigger, causal path and consequence.
Trace joint constraints from actual producers to consumers. A possible input alone does not establish reachability.
Seek contrary evidence, including upstream invariants and downstream effects.

Source analysis can establish a complete path. Report each unverified material premise as a risk.
Even with identical outputs, a structural finding needs a concrete ownership or maintenance consequence.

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

In ordinary self-review, challenge each pass from the other perspective. Report unresolved risks without starting additional reviewers.

With delegation, after both returns, ask each reviewer to challenge the other's conclusions about acceptance, business scope or required remedies.
If a reviewer cannot resume, give a fresh reviewer on the current model its findings and the same sources.
Disclose the replacement.

Challenge agreement and favorable judgments too.
Test business authority, reachability, invariant ownership and structural cost against the strongest supported alternative explanation.
For further challenges to favorable judgments, use existing coverage to prioritize unresolved premises that could change the assessment.

With authorized delegation, for decisive conclusions, obtain a fresh falsifier on the current model if either condition applies:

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

Separate policy decisions from defects. Missing authority limits the affected claim.
Give the next check for unresolved risks. Use the user's language and requested format.
Repairs require separate authorization.

On re-review, answer each prior concern against current code. Check the effects of repairs.
Close a concern only with evidence that its mechanism is gone or its premise was false.
Deferral, deletion or a repair claim alone cannot establish resolution.
