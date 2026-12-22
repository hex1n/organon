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

Ask why the proposed means matters until you reach an observable outcome or a binding decision.
For recurring failures, follow the evidence to a cause you can change.
For a precedent, compare what each consumer needs with what the reused mechanism actually delivers.

### Problem Statement

Describe the gap between the affected party's current and required outcomes.
Which part of that gap would remain if the requested mechanism worked perfectly?

### Assumption Audit

Trace a decisive belief to its source. Separate observation from inference.
What would you do differently if it were false? Look for evidence that distinguishes those cases before asking the user.
Ask only about unresolved choices that would change the recommendation.

### Constraint Provenance

Trace disputed constraints to the governing contract or the user's actual decision.
A document can mix approved choices, proposals and assumptions. Preserve each approval's scope and conditions.
Distinguish current behavior from promised behavior. Explain any conflict and its effect on the choice.
When evidence changes, reconsider every option that relied on the failed premise.

## Solution Reconstruction

### System Model

Follow the project's contracts and decision records through superseding decisions.
Report conflicts and gaps. Reopen a rejected option only when its rejection reason no longer applies.
Before relaxing an implementation limit, check for an independent obligation to keep it.
Cite the basis for each decisive limit or mark it unknown.

Before assigning responsibilities, sketch the path from input to observable result.
For each operation, identify the subject, rule owner, input scope and consumers.
Distinguish what each party may do from what it owes. Compare each receiver's needs with the sender's guarantees.

Trace transitions and commit points. Distinguish a response, durable acceptance and completion.
For each important state, identify the authoritative copy, permitted writers, visibility, lifetime and recovery owner, including any human role.
If a condition fails, which operation stops? Distinguish rejection from skipping one effect and identify what still applies.

Check other writers, entry points and indirect consumers. Compare outcomes for different starting states, including existing data and old inputs.
Derive dependencies and observable order from those obligations, even within one component.
Narrow guarantees for unknown paths. Revisit affected operations together when a premise fails.

### Option Categories

With the same contracts and operating limits, what would the operation require if the current design did not exist?
For each additional step in the real system, identify the obligation, transition need or measurable benefit it covers.
Include caller work and migration cost. A simpler end state alone cannot justify replacement.

Compare mechanisms under the same conditions. Stronger guarantees are additional scope.
Different concepts or lifetimes alone do not require separate stores or services.
Distinguish durable facts from information that can be derived again. Justify storing derived information by its cost or use.

### Independent Context

For independent drafts, agree on criteria before comparing proposals. Keep other authors' reasoning out of each designer's starting assumptions.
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

Keep options that solve the root problem, satisfy binding constraints and mitigate the primary risk.
Change conventions only for clear value. Explain any difference from the user's framing with evidence.

Distinguish existing guarantees from changes needed to make a proposal work.
When a counterexample defeats the preferred option, revisit the alternatives it displaced.
If none survives, identify the missing capability or decision and limit the recommendation accordingly.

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

Explain how the design solves the root problem. Split where the user could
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
