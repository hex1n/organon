# Code checks

Check that the code meets a justified business goal and preserves system obligations. Assess the cost of expressing those rules.

## Establish what correct means

Start with the user's objective, confirmed decisions and relevant business or interface rules.
Separate the outcome, approach and implementation. A faithful implementation need not achieve the goal.
Code and matching tests describe behavior. Derive expectations independently.

Identify the affected subjects, operations, rules, observable success and failure conditions, and obligations to preserve.
Explain unresolved business assumptions and conflicts. Cite their sources.
Investigate discoverable facts. Leave policy choices to the user while you review independent parts.

Without a specification, use supported caller and data contracts. State which business intent remains unknown.

Before any tool call on code or sources, send a brief first message in the user's language.
Even a quick look or `git status` counts. From the request, state:

- Stated intent, outcomes and obligations to preserve
- Comparison scope and sources to check
- Material open assumptions

If the basis changes, update the user. Distinguish confirmed rules from reconstruction.

## Enter a fresh review context

For formal reviews, each perspective is a starting point. Each required reviewer must cover the full rubric independently.
Do not close unresolved challenges.

When delegation is authorized and available, coordinate two fresh reviewers on the current model: **Business and system behavior** and **Implementation and structure**.
Give each the request, relevant sources, code scope and its perspective below.
Exclude builder reasoning and proposed findings. Each reviewer derives expectations before reading the other's conclusions.
Assigned reviewers perform their perspective directly. They do not restart coordination.

Use the requested comparison. Otherwise compare:

- Branch against its merge base with the main branch
- Commit against its parent
- Working tree against HEAD, including relevant untracked files

For a component, inspect its current snapshot. Follow affected contracts beyond changed lines.
Preserve the reviewed sources. Run authorized experiments in a separate copy.

Honor narrower requests. If delegation is unavailable, make separate passes for both perspectives. Disclose the loss of independence.
Any user or repository requirement for independent review remains unmet.
Keep scope stable across readers and checks. If inputs change, reopen affected conclusions.

## Business and system behavior

Identify the actor, subject, conditions, deciding rule, expected results and effects of each business operation.
Check whether the approach can achieve the intended outcome under actual conditions.
Distinguish unsupported assumptions and contradictions from confirmed choices that only the user can change.

Trace supported inputs through decisions, transformations, stored state and
effects to affected callers and consumers. For affected write-back paths,
establish from actual writer and reader semantics whether consumers' required
contracts still hold. Check each distinct outcome, including unchanged branches
receiving new inputs. Correct final values also require valid intermediate
states, side effects, rejection behavior and recovery.

Follow upstream assumptions, downstream readers and shared rules. Select relevant boundary and lifecycle cases:

- Partial failure, retries, concurrency and authorization
- Untrusted input, confidential data and scale
- Historical records and coexisting versions

Close each path with a supported outcome, enforcing invariant or exact missing premise.
For deeper checks, use the applicable [system probes](probes.md#system-behavior).

## Implementation and structure

Independently examine how code represents business subjects and rules.
Identify each invariant's owner, caller obligations and actual dependency direction.
Cite each implementation you had to read to predict interface behavior. Callers need that knowledge too.
Judge structure through executable relationships. Matching values, renamed types and comments alone cannot prove simpler or transferred responsibilities.

Treat apparent design problems as hypotheses about cost.
Check for duplicate rule owners, contradictory state, needless coordination, speculative abstractions and complexity transferred to callers.
Identify a supported change or failure that exposes the cost. Compare a simpler implementation under the same obligations.
A label or syntax preference alone is insufficient.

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
verdict, carrying unresolved premises into its stated limits. Execute the real
core and derive expected observations independently of candidate predicates.
Respect fixture provenance and observe effects at the boundary the claim
concerns. A setup failure establishes no business defect.

If necessity is disputed, remove or simplify the guard, branch, state or layer in the validation copy.
Compare required behavior and caller duties. Passing tests alone cannot prove redundancy.
A test can protect behavior across both versions. If its sensitivity is unclear, try a plausible faulty implementation.
Separate observations from broader claims the experiment cannot establish.

## Independently falsify material conclusions

For an ordinary review without delegation, challenge each pass from the other perspective.
Disclose missing independence and unresolved risks. Do not start additional reviewers in this mode.

With delegation, after both returns, ask each reviewer to challenge the other's conclusions about acceptance, business scope or required remedies.
If a reviewer cannot resume, give a fresh reviewer on the current model its findings and the same sources.
Disclose the replacement.

Challenge agreement and favorable judgments too.
Test business authority, reachability, invariant ownership and structural cost against the strongest supported alternative explanation.
For further challenges to favorable judgments, use existing coverage to prioritize unresolved premises that could change the verdict.

With authorized delegation, for decisive conclusions, obtain a fresh falsifier on the current model if either condition applies:

- The conclusion relies on a shared unchecked premise.
- A wrong verdict could cause serious business or system harm.

Within existing access limits, provide the claim, necessary premises and relevant raw sources at the same scope.
The falsifier tests the claim without an expected verdict or a new full review.

Resolve each challenged conclusion as defeated, still supported by named
evidence, or unresolved with its deciding gap. Finding no counterexample alone
establishes no claim. Merge common causes while retaining distinct affected
outcomes, counterevidence and coverage gaps. Validate proposed remedies against
the obligations separately from establishing defects.

## Deliver and re-review

Preserve the required output header. State the inspected scope and evidence limits.
Order material findings by consequence. Include each stable ID, location, trigger, broken obligation or structural cost, deciding evidence and consequence.
Where possible, use the comparison to distinguish introduced and existing problems.
Separate confirmed defects, unresolved risks with their next check, user decisions and optional improvements.

Report conclusions on business intent, system behavior and implementation quality. Include actual checks and material coverage limits.
An empty finding list is valid. Ordinary findings do not grant clearance. For a formal decision, apply the [formal protocol](formal.md).

Missing business authority limits the affected claim.
Use concise prose in the user's language and requested format. Repairs require separate authorization.

On re-review, answer each prior concern against current code. Check the effects of repairs.
Close a concern only with evidence that its mechanism is gone or its premise was false.
Deferral, deletion or a repair claim alone cannot establish resolution.
