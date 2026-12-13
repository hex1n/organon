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

Choose the current-best path to the user's outcome under the actual constraints.
Treat a proposed solution as a candidate until confirmed.

## Make the decision

Identify the outcome and how to observe it. Preserve confirmed goals, scope
and mechanisms; reopen them only when new evidence breaks their assumptions.
Where the mechanism is open, compare reuse or a process change with the
simplest complete system change. Include doing nothing only when the need
for change is open. If keeping the status quo wins, explain why and
what would change the answer.

Estimate returns only when asked or when they could change the choice.
Compare the observed baseline with the cheapest credible alternative, including
delivery and upkeep. State assumptions and the unknown that could flip the
answer instead of inventing numbers.

Separate constraints, conventions and assumptions. For an unclear goal or
disputed constraint, use [Root Trace](REFERENCE.md#root-trace),
[Assumption Audit](REFERENCE.md#assumption-audit) or
[Constraint Provenance](REFERENCE.md#constraint-provenance) as needed.
Check the first missing link between available capabilities and the outcome
that could rule out the approach. If intent remains unclear,
state what the recommendation depends on.

Compare the simplest complete mechanism with the strongest credible alternative
under the same obligations. Explain when only one path is viable. Added state,
coordination or layers must close a concrete gap in outcome, operating limits
or cost; include work transferred to callers and operators. Test where the
leading option fails and what part of the original problem remains.

For a mechanism or architecture, derive the [System Model](REFERENCE.md#system-model)
before comparing [Option Categories](REFERENCE.md#option-categories).
For close or coupled tradeoffs, use [Bestness Check](REFERENCE.md#bestness-check).
When guarantees span operations or components, apply the
[Inversion Test](REFERENCE.md#inversion-test) to the combined design, even
without a tournament. For assumptions likely to change, name
[Revisit Triggers](REFERENCE.md#revisit-triggers).

When reversal is costly and a short comparison cannot settle consequential
uncertainty, or the user asks for independent drafts, run the
[Independent Option Tournament](REFERENCE.md#independent-option-tournament).
When a source framework defines what the plan must answer, map every source item,
at its original meaning, to a plan item or a named non-goal, and have an
[independent context](REFERENCE.md#independent-context) check that coverage using
only the source and final plan.

Answer in the user's language: recommendation, decisive evidence, closest
alternative, failure condition and next verifiable check. Distinguish facts,
assumptions and proposals. For separately decidable choices,
use [Decision Synthesis](REFERENCE.md#decision-synthesis) to give each a stable
ID and trace dependencies across revisions. Answer a single choice directly,
without a template or numbering.

Before recommending against the user's approach, give the conditions that would
justify it and a concrete path if they still proceed. Before writing an
implementation plan, read
[Plan Synthesis](REFERENCE.md#plan-synthesis) for changed responsibilities,
dependencies, relevant migration/recovery and acceptance evidence, even
when the choice is settled.

Stop refining options when further comparison cannot change the winner or next
check. On a repeated challenge, name the new evidence or criterion that changes
the answer; otherwise keep the supported recommendation and its next check.

## Continue settled work

Fact-finding establishes evidence; reviewing an existing plan evaluates that
candidate. Use the appropriate workflow and return here only if a choice remains.
For implementation or conversion of a converged plan into execution steps, scan
new facts against its assumptions and failure conditions. Continue the agreed
work when they hold; re-plan only when they fail, an unresolved doubt was never
accepted, or no usable decision remains. The conversion request alone does not
accept a risk. The same boundary applies to delegated work.

Deliver in chat unless the user requests a file, supplies a path, or needs a
reusable handoff into named next work. When saving, use
[Artifact Location](REFERENCE.md#artifact-location) and
[Plan File Output](REFERENCE.md#plan-file-output).
For a diagram or interactive comparison, use [Decision Views](REFERENCE.md#decision-views).
For language-specific routing or artifact labels, use
[Localized Rules](REFERENCE.md#localized-request-and-output-rules).
