# Formal review

Look for evidence that disproves the specified plan, code or mixed candidate.
Use `review_mode: review-only` by default. Keep the candidate unchanged.
If the user explicitly requests revision or review until acceptance, use `review-and-revise`.
Edit only that candidate. Do not implement the product.

## Parent reply

Start every final reply with these two plain lines, even for a short or localized reply.
Keep the explanation within the user's length limit. Link the complete report when necessary and permitted.
Replace each placeholder with one value. Keep headings and Markdown out of these lines.

```text
technical_verdict: <GO | NO_GO | SUSPENDED | NONE>
candidate_sha256: <verified lowercase hex | UNVERIFIED>
```

Select the first applicable verdict:

- `NONE`: No candidate exists or the user withdrew the review.
- `SUSPENDED`: A [stop condition](#close-or-continue) applies, even if a defect seems obvious.
- `NO_GO`: The review confirms a material defect. Reviewers and the ledger use `NO-GO`.
- `GO`: Every requirement of the [Exact Gate](#exact-gate) holds.

If no verdict applies yet, continue the review within its budget.
Explain the result below the two lines. Label preliminary observations separately.
For a missing candidate, request the artifact. Do not invent receipts or costs.

## Review scope

Assess the candidate against the requested outcome and constraints.
For code, also apply the [code checks](code.md). Keep the formal output and independence requirements.
Preserve user decisions, including a decision to defer implementation.
Apply [engineering tradeoffs](../SKILL.md#weigh-remedies) to proposed remedies without changing severity, closure or the verdict.
Assess business investment only on request or when the design depends on it.

If the user asks whether work can start, distinguish technical readiness from authorization for this revision and scope.
Report missing approval separately. Neither a plan nor technical GO grants permission to act.

## Exact Gate

### Verify the revision

If the review is already blocked, calculate the digest only on separate request.
Before dispatch, use a permitted tool to calculate the SHA-256 digest.

- For a file, use the original bytes. Include all attachments.
- For multiple files, freeze order, paths, byte lengths, individual digests and a combined SHA-256 digest.
  Frame paths and contents with their byte lengths before concatenation. Record the encoding.
- For chat, use the agreed text in UTF-8. Do not add a newline.

Report only the digest that the tool returns. Do not trust a supplied value without verification.
If no verified digest exists, report `UNVERIFIED` and the reason.
If no calculation ran, say so. If a call failed, cite the call and error.
Without a verified digest, do not dispatch reviewers or record a revision.

If suspended without a verified digest before dispatch, use the [recovery note](protocol.md#before-dispatch-without-a-digest) for requested records.

### Prepare the review

Before dispatch, freeze these inputs:

- Candidate, verified digest, original request, intended outcome and confirmed choices
- Versions or recoverable snapshots of the sources that govern the outcome
- Mode, scope, constraints and rubric
- The formal trigger and its governing source. Copy both into `review_trigger` for new ledgers.
- Author, review depth and rationale, required reviewers and independence classes
- Reviewer for the release analysis at full depth
- Budget and review ledger for attempts, results, validations and dispositions

For the first round, use a fresh read-only context for each required reviewer. Exclude authors, revisers and coordinators. Keep the adjudication contexts read-only.
Use shallow depth only for a reversible plan without the risks below. It requires one independent reviewer:

- Data destruction
- Effects on external interfaces
- Effects on permissions or funds

Otherwise, or if eligibility is uncertain, use full depth with at least two distinct reviewer sessions and separate briefs.
Use a second model only on explicit user request. Record that choice as the reviewer's independence class.

Use the user's limit or a calibrated default.
Use `unbounded` only with explicit user authorization.
For a finite budget, record the observable unit, positive threshold and rationale.
Base depth, expected rounds and default budget on reversibility, scope of impact and value.
Check that the budget covers the candidate.

Include outcome fit, coherence, feasibility, compatibility, migration, rollback, verification and scope in the rubric.
Add criteria for other claims such as source fidelity or completeness.
Record a verification gap for each unsupported claim about the existing system.
At full depth, assign one reviewer to examine the release as written before the complete review.
Require the activation step, failure signal, rollback procedure, duration and limits of recovery.

### Requirements for GO

```text
every required reviewer returned a complete GO on the same current revision
open blockers = 0; open should_fix findings = 0; unvalidated findings = 0
every optional finding has a disposition
verification gaps satisfy their closure or outside-scope deferral contract
verified receipts and valid ledger; checker exit code = 0 and pass = true
active reviewer invocations = 0; no material change after those reviews
```

A material edit invalidates prior GO.
If a governing source changes, reassess affected conclusions even if the digest stays the same.
After GO, mark translations or format changes `derived-unreviewed` unless the bytes match.

## Evidence Loop

### Review

Give each initial reviewer the frozen request, governing sources, candidate, constraints, rubric and evidence scope.
Exclude the author's rationale.
For long or remote transfers, use [the compact packet](protocol.md#compact-review-packet).
For runtime selection, retries or unavailable reviewers, see [invocation handling](protocol.md#runtime-and-invocation).
For helpers, also check [their scope](protocol.md#helper-agents).

Reviewers return [the reviewer payload](protocol.md#reviewer-return) directly with stable IDs and explicit coverage.
Reviewers do not write the candidate or the review records.
The parent must preserve the returned fields without additions or upgrades.
Check every criterion and severity, even after the first blocker.
Only in `review-and-revise`, consider a [blocker sweep](revision.md#blocker-sweep) before the complete review.

Derive expectations from the frozen request and governing sources before comparing them with the supplied obligations.
Check each material omission against the candidate, including forbidden effects.
Check whether the mechanism can produce the outcome under the actual constraints.
Internal consistency and the candidate's own tests do not establish independent expectations.
Preserve confirmed product and scope choices. If no source establishes the required outcome, record a verification gap.

Trace the assumptions that each boundary must preserve.
A local check cannot prove the entire guarantee. Record missing links as verification gaps.
Use the same context, preconditions, policy scope and authority order for claims and rebuttals.
Treat conflicting failure, partial success or fallback outcomes under identical conditions as blockers until a governing source resolves them.

Record one finding per independent root cause.
Merge symptoms only with common evidence, owner and remedy. Keep affected sections and the highest severity.
Split findings if the owner, remedy or disposition can differ.
Group gaps by the missing source and next check.
Classify by consequence, not cost:

- `blocker`: Unsafe, incorrect, impossible or unverifiable result
- `should_fix`: Material defect in execution, compatibility, migration, rollback, acceptance evidence or decisions
- `optional`: Minor issue of clarity, precision or convenience
- `verification_gap`: Missing evidence with the required check, scope and reason

### Disclose and validate

After each attempted invocation, immediately record its [round receipt](protocol.md#round-receipt), even on failure.
Before any correction, disclose the complete verdict and all findings.
Include each ID, severity, claim, evidence, affected section and missing check.
If the full report exceeds the chat limit, link it. Counts and summaries cannot replace it.

The parent independently checks the whole round against the frozen candidate, rubric and governing sources in one pass.
Preserve each reviewer's claim separately.
Disclose `confirmed`, `challenged` or `needs_evidence` with `parent_evidence_and_reason` for each finding.
Keep challenges open until the reviewer accepts an evidence-based rebuttal.
Keep `needs_evidence` open at its original severity.
Only a subsequent reviewer response can change it to a gap.

If a rebuttal adds no evidence or narrows no disagreement, retain both claims.
In that case, suspend the disputed gate.

Assign an owner and one disposition to each finding:

- `fix`, `rebut` or `needs-input`
- `accept-risk` for optional findings only
- `defer-gap` only outside the scope of closure, with an owner and next check

A proposed correction is not an applied correction.
Preserve original gap payloads. For resolution or deferral, follow [gap closure](protocol.md#verification-gap-closure).
For review only, deliver validated findings and proposed remedies without edits.
For authorized revisions, read [revision.md](revision.md) before edits or another round.

### Close or continue

Suspend an active review if any condition applies:

- No verified digest is available.
- A required reviewer cannot participate.
- Correctness remains undecidable or a disagreement remains unresolved.
- The budget expires before the review finishes.
- A necessary user decision is missing.

Before GO, verify the final bytes against the reviewed digest.
If validation is unavailable, suspend the verdict. Before GO, run `node <skill>/scripts/validate-review-ledger.cjs <ledger>`.
Require exit code 0 and JSON field `pass: true`. A failed or missing check prevents GO.

Correct any record error against the actual receipts and repeat validation. Otherwise, suspend.
A consistent ledger does not verify the candidate bytes.

Use [Review Artifacts](protocol.md#review-artifacts) to choose chat or saved records.
After the [parent reply](#parent-reply) header, give the applicable details:

- Final revision, each reviewer's last revision and independence class
- Rounds, models and costs per round
- Complete findings, parent validations and dispositions
- Remaining gaps and next action
