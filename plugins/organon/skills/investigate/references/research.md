# Investigation methods

Read only the relevant sections. For authority and mixed sources, see [investigation depth](investigation.md#2-investigate).

## Choosing Sources

- For local behavior, use the relevant code, runtime evidence and project contracts.
  A local observation alone cannot establish general product behavior.
- For external behavior, prefer original specifications, official documentation, release notes or source code.
  Cite the source and applicable version or channel. Include the date when freshness matters.
- Before applying external guidance locally, compare the version, settings and active execution path.
  If they differ, explain which claims still apply and what remains unresolved.

## Method Selection

Trace consequential summaries to raw evidence.
Choose a query, replay, independent measurement or held-out comparison that distinguishes the live explanations.
Use another discipline when it exposes a missing variable or testable mechanism.
Trace simulations to observations and identify untested assumptions.

## Implicit State Machines

Use this method when prior events change permitted actions or their effects. State can span flags, records, resource existence or derived predicates. Trace guarded actions and state writers to callers and readers. Status names identify candidates, not transitions.

For an inventory, list source and verification entry points inspected and search exclusions. Check filters before declaring material absent. Ignored tests or generated sources may still be in scope. Account for reconstructed machines, ordinary classifications and unresolved candidates with missing evidence. Include initialization, callbacks, scheduled work and manual recovery that write the same state.

Report uninspected areas separately. Matches do not prove you found every application machine.

For each reconstructed machine, identify the entity or correlation key, what
represents its state, and who can change it. Keep independent state dimensions
separate and identify the guards or invariants that couple them. Distinguish
process-local bookkeeping, durable processing records and external outcomes.
Tie explanatory state names to source predicates rather than inventing stored
values. Trace consequential transitions through trigger, guard, writes and effects,
commit boundary, and what readers observe, citing their owners.

Follow reachable failures, retries, duplicate or out-of-order events and restarts
through the affected transitions. Establish what survives interruption and which
entry can resume, compensate or deliberately end the work. A missing recovery
transition is a defect only when a supported obligation requires one. An unusual
combination of independent states is not by itself an invalid state.

Separate source reconstruction from exercised transitions and unsupported
assumptions. Identify what existing tests actually cover. Use a compact transition
table or prose where sufficient. Recommend a representation change only for a
demonstrated behavior or maintenance problem. Discovery does not require replacing
the implementation with a state-machine framework.

## Perspective Scan

For exploratory questions with external sources, choose perspectives with methods, incentives or evidence that could expose omissions or disagreement. Use [method selection](#method-selection) to turn each perspective into a concrete investigation. Skip this scan when available evidence settles the question.

When a material dispute emerges, [reassess the split](../SKILL.md#split-the-investigation) across competing explanations.

Verify competing claims against primary evidence. Check the strongest credible opposition before reporting agreement.
If the initial scan missed a credible opposing view, repeat the scan with that perspective.
Check affected conclusions again. Identify the decisive observation and any unresolved gaps.
Report agreement only within the checked scope.

## Parallel Research

Use the [same scheduling rule](../SKILL.md#split-the-investigation) for local, external and mixed work.
Match roles and team size to the independent questions and available capacity.
Reuse overlapping searches. Keep assignments distinct by stating what each investigator must verify and what evidence could overturn it.

- **External research.** Split by claim, evidence source or competing explanation. If reports share a study, check which conclusions rely on its sample and what independent evidence remains.
- **Change impact.** Give the reverse investigator the resource identifiers and scope, including later discoveries.
  Request a compact [access inventory](../SKILL.md#check-change-impact) with references and unresolved paths. Derive it independently of the known callers.
  Return it to the lead for comparison before synthesis.
- **Mixed research.** Check external claims and local behavior independently, then verify [local applicability](#choosing-sources).

Give each investigator the goal, a bounded question, permitted sources, relevant dates or versions, user limits and completion criteria.
Exclude sensitive inputs. Use a different model or external service only on explicit user request.
Only the lead assigns follow-up work and makes requested recommendations.

Return findings, conditions, exceptions and contradictions with precise sources.
Flag untraced dependencies separately as soon as they matter. Give the identifier or citation, where it surfaced, the possible consequence and the missing check.
Return findings in the conversation unless the [save rules](investigation.md#5-save) allow a supporting artifact.

The lead verifies material claims against original evidence. Distinguish independent observations from repeated citations or reanalysis of the same data.
Compare definitions, samples, methods and time periods before treating divergent results as a conflict.

Compare original questions and later discoveries with the evidence and [final answer](../SKILL.md#close-or-hand-off).
Restore findings lost in synthesis. Explain how unresolved gaps or conflicts limit the conclusion.

## Current-State Research

Check the [effective revision and request path](../SKILL.md#choose-the-evidence). Trace disputed behavior to its purpose when that affects the diagnosis.

Report unavailable tools up front. Never substitute simulations for available observations.
Changes require a user request and environment permission.

- Respect permissions and data minimization. Inspect the smallest state needed.
- Separate before-state, action, after-state, and code explanation.
- Prefer observed state/results over hypothetical behavior when the question is about current reality.
- Record exact filters, lookup keys, freshness windows, and state boundaries used for lookup.
- Redact secrets, credentials, hosts, and connection strings from saved artifacts.
- If current state is mutable, include query time or state freshness.

## Session-History Research

Before association, verify the source, explicit authorization, exact projects, allowed fields and absolute time window.
Check every event time. Include the start but exclude the end.

If any check fails or evidence is missing, stop. Request a verified, filtered excerpt from the provider.
Do not salvage, quote, analyze or store a mixed or unverified paste. Never collect live history.
Keep reports within the same scope. Explain exclusions by reason only, without names, identifiers, counts or content.

Raw session logs are noisy. Do not treat these as user intent without corroboration:

- metadata records (dates, paths and environment facts only)
- injected system/developer instructions
- full skill bodies injected into prompts, unless the skill itself is the target
- tool outputs (command/result corroboration only)
- approval or safety-review transcripts
- delegated task scaffolding, unless the task itself is the evidence

Prefer:

- explicit user prompts
- assistant commentary and final messages
- memory, summaries, and handoffs
- saved artifacts produced by the session

When keyword matching is used, keep a false-positive note and manually inspect representative samples.

## Research-To-Work Handoff

For a local fix, give the decisive evidence and next check.
For larger transfers, use the [handoff](handoff.md) or the project record.
For each material obligation, link the applicable condition, source revision, required and forbidden effects, checks and gaps.
Distinguish approved obligations from observed behavior and assumptions.

Make the decision usable without reading the full investigation. Give a runnable check when possible.
Without authority for edits, stop at the research result.

## Broad Task Staging

For "deeply understand everything", "entire project", "every detail", or "generate docs and diagrams" requests:

1. Produce source inventory and boundaries.
2. Identify the first useful slice or decision.
3. Build the core flow.
4. Add edge cases and current-state evidence only where they change conclusions.
5. End with risks, open questions, and next slices.

If scope keeps expanding, report the verified portion and outstanding questions.
For change impact, apply the [impact check](../SKILL.md#check-change-impact) before treating a partial result as sufficient.

## Output Patterns

Use prose when sufficient, tables for comparisons and diagrams for relationships or transitions.
Show only relevant participants. Mark uncertain relationships and state what the view establishes.
Use interactive views when changing inputs helps the reader examine the conclusion.

Each derived view identifies its sources, revisions, scope and material
uncertainties. Facts and executable instructions remain authoritative in their
source text or record. Preserve source terms, conditions, permissions, business
subjects, rule owners and required dependencies. Distinguish observations,
assumptions and proposals. Show order or guarantees only when the sources
establish them.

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
