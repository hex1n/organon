# Review records and receipts

## Review Artifacts

For short reviews without follow-up or required files, keep the full review ledger and findings in chat.
Save records on request, for corrections or rechecks, or for reports beyond the chat limit.
Use the user's path or an unused `.scratch/review-YYYYMMDD-topic/` in the target repository.
Reuse the same directory for later rounds. Keep the records separate from the candidate.

After digest verification, the parent owns `review-ledger.json`, the authoritative record of attempts, receipts, reviewer payloads, validations and dispositions.
In `review.md`, give current results, all findings and parent validations.
Link the ledger and exact candidate instead of copying JSON.

Before replacement, archive each report as `review-r1.md`, `review-r2.md` and so on.
Preserve original claims, subsequent judgments and all prior payloads.
For a long report, provide the link before corrections. Add validations without altering the original claims.

For a verified digest, identify the exact input, method and observed result.
Preserve line endings. Do not add or remove a final newline.
Pass candidate content as data, not executable shell text.

For new reviews, record the trigger and governing source in `review_trigger` before the first invocation.
Older ledgers may lack this field. Verify their original scope before reuse.
Use one digest for `current_revision` and that revision's receipts and reports.
Bind prior rounds to their original bytes. If no attempt ran, say so without creating a receipt.

Keep the evidence necessary to verify or resume the review.
If a path or digest cannot retrieve the original bytes, keep recoverable snapshots of the candidate and governing sources.
Create `evidence/` or `diagnostics/` only for an actual evidence, launch-failure or
requested-replay need. Full transcripts and startup scripts are not routine
deliverables. Keep minimal host receipts where needed to verify invocation/cost.
Preserve existing audit records and the only reproduction evidence.

Optional views identify their source, scope and uncertainties, preserving reviewer
claims, parent judgments, rule owners and dependencies. They establish no new
outcome, ordering guarantee or gate result.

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

## Before dispatch without a digest

If a new review stops before digest verification and any dispatch, report the reason and zero attempts.
When a saved record is required, use only this recovery note in a fresh `review-ledger.json`.
Replace the candidate and reason. Keep all arrays empty. Omit `current_revision`.

```json
{
  "technical_verdict": "SUSPENDED",
  "candidate_sha256": "UNVERIFIED",
  "candidate": "<candidate path>",
  "stop_reason": "<reason>",
  "attempted_invocations": [],
  "round_receipts": [],
  "round_reports": [],
  "active_reviewer_invocations": [],
  "final_reviewer_verdicts": []
}
```

This note is not a formal ledger or approval. Preserve it separately before starting a verified ledger.
Never replace prior attempts with this note. After dispatch, record every attempt against its verified revision.

## Compact Review Packet

For a long candidate, send one readable packet:

- Original request, intended outcome, governing sources and confirmed choices
- Candidate path or exact text, verified digest and constraints
- Rubric, evidence scope, review kind and mode
- Review ledger for a recheck

With write permission, the parent can save chat candidates to files.
For remote reviews, send the exact text once. Reuse that session for rechecks.
Exclude the parent transcript.

Repository disclosure requires separate authorization.
Without it, use supplied evidence or suspend that review.
Keep criteria with missing evidence visible.

## Runtime And Invocation

Bind frozen `fresh-context` reviewers to the runtime's read-only agent capability
and explicitly selected `second-model` reviewers to that capability. Record identity,
independence, disclosure boundary and availability failures. Helpers default to
zero. [Helper Agents](#helper-agents) defines their eligible scope.

Use a persistent invocation handle. Before each retry:

1. Check the invocation and session. Recover available results.
2. Resolve all descendant invocations.
3. If any status remains unknown, suspend that review lane.
4. Confirm that no invocation remains active for this reviewer and revision.
5. Retry with a new handle and receipt.

An unavailable explicitly selected second-model reviewer permits at most one
diagnostic fresh-context round. Keep its frozen identity, use
`reviewer_role: diagnostic`, `independence_level: fresh-context`, and link
`diagnostic_for_invocation_id` to its earlier FAILED or TIMED-OUT required invocation.
The diagnostic never substitutes for that reviewer. Suspend the lane unless it
recovers with a later second-model complete GO on the current revision.

## Helper Agents

A helper needs a pre-declared, non-overlapping evidence lane that does not repeat
the parent reviewer's source inspection. It supplies evidence, not a required
reviewer's verdict. Count its usage exactly once in that round's receipt.

## Reviewer Return

```text
revision: <hash>
review_kind: blocker-sweep | complete
verdict: GO | CONDITIONAL-GO | NO-GO
coverage: {rubric_dimensions: [...], severities: [...]}
blockers: [{id, claim, evidence, affected_section}]
should_fix: [{id, claim, evidence, affected_section}]
optional: [{id, claim, evidence, affected_section}]
verification_gap: [{id, claim, missing_check, affected_section,
                    gap_scope, gap_scope_reason}]
```

A complete return covers every frozen rubric dimension and all four severities.
A blocker sweep covers the rubric with blocker and verification-gap severities
only. Each gap states `gap_scope: decision_blocking | outside_closing_scope` and
an evidence-backed reason. CONDITIONAL-GO means GO once the returned findings are
fixed. Every gate counts it as non-GO. GO may have empty finding arrays, while
non-GO needs a finding.

## Focused Recheck

A focused recheck can close findings between revisions, but not the gate.
Use it only under all these conditions:

- The edit affects only the specified finding.
- The goal, constraints, rubric, risk, dependencies, permissions and public interfaces stay the same.
- The record includes both revision digests and the effects on other areas.
- The reviewer confirms that the edit stayed within scope.

If the effect is uncertain or crosses boundaries, require a complete review.

## Round Receipt

A receipt precedes parent validation and covers timed-out, cancelled and discarded
attempts too. Take the fields and closed vocabularies from `round_receipts` in
[review-ledger-schema.json](../review-ledger-schema.json), not a copied field list.

Prefer runtime counters. If unavailable, measure exact input and output character counts and elapsed wall time.
For cumulative counters, use non-negative differences.

Per round, report revision, kind, runtime, model, verdict and measurement precision.
Include all six caller measurements: calls, input characters, output characters, wall time, sessions and retries.
Provider token categories are optional. Missing telemetry is not zero. It cannot replace caller measurements.

## Review-Ledger Checker

The schema owns field types and vocabularies. Keep its collection fields explicit
arrays and maintain these relationships:

- Match `attempted_invocations` and `round_receipts` one to one.
  For each GO, CONDITIONAL-GO or NO-GO receipt, supply one `round_reports` manifest.
  Match its invocation, revision, verdict and kind.
  Include all finding IDs, payloads and reviewer coverage.
  Set `reviewer_output_disclosed: true` after disclosure.

- Each payload maps to one ledger finding and back through `source_invocation_id`.
  Key each record by (`source_invocation_id`, `id`). Preserve repeated IDs and
  each round's original payload.
  Keep its claim, evidence, affected section, severity and gap scope intact.
  Store parent validation and `parent_validation_disclosed: true` separately.
- `final_reviewer_verdicts` contains exactly one current complete GO per required
  reviewer, bound to its required receipt and full-rubric/all-severity report.
  Older and intermediate verdicts stay in receipt history. Full-depth closing
  receipts use distinct session handles. An explicitly selected second-model
  reviewer closes in that class. A diagnostic cannot close for it.
- Preserve the frozen author, depth, reviewer classes, rubric and resolved budget.
  A stronger independence lane is acceptable. Legacy `second_model_availability`
  does not decide the gate.

The checker also reads the ledger from stdin. It prints
`{ "pass": boolean, "failures": [...] }`, exits zero only on a pass, and checks
structure and links rather than the truth of evidence.

## Verification Gap Closure

Keep the original payload, revision, source invocation and gap scope unchanged.
Update owner, validation/evidence, disposition and closed state separately.
Parent validation establishes what the evidence proves.
Evidence alone need not change the digest. Candidate edits do.

To resolve a gap:

- Supplied evidence: `confirmed` + `fix`.
- Accepted rebuttal: `challenged` + `rebut` with `reviewer_rebuttal_accepted: true`.

Both require a later complete GO from the original reviewer on the current revision.
The receipt must follow the original gap.

An unresolved `outside_closing_scope` gap may instead use `confirmed`, `defer-gap`,
owner, next check and `closed: true`. This closes its disposition only: report the
remaining evidence limitation. Decision-blocking gaps cannot be deferred into GO.
