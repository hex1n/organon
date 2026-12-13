# Review-and-revise

Use this procedure only for authorized candidate edits or another review round.
On entry, freeze the [Exact Gate](SKILL.md#exact-gate), even after a review-only verdict.
Unless the user or calibration sets another limit, allow three complete rounds at full depth or two at shallow depth.
A correction and its recheck require at least two rounds.

## Revise from evidence

Group compatible corrections.
Verify each new or stronger claim about an existing system against its source.
Cite the exact location.
If evidence disproves a mechanism, derive its replacement from governing sources and domain records.
Limit each revision to the relevant finding.

If a correction changes a confirmed choice or exceeds authorization, propose it without edits.
Ask for a decision. Approval for another scope does not transfer.
Calculate the new candidate digest or return evidence-based rebuttals to the reviewers.
Use a [focused recheck](REFERENCE.md#focused-recheck) only for eligible, limited edits.

## Blocker sweep

For a large candidate, consider an initial sweep if core assumptions remain open or failure paths interact.
Record the reason.
Check all criteria for blockers and verification gaps.
Defer separate `should_fix` and optional findings.
Return the [reviewer payload](REFERENCE.md#reviewer-return) with that coverage.
After all blockers and decision-blocking gaps close, request a complete review of the same revision.

## Re-review and stop

Send the complete revised candidate and review ledger to each required reviewer's existing session.
If that session is unavailable:

1. Use a new session of the same independence class.
2. Supply the same materials and that reviewer's prior findings.
3. Record the new session handle in the receipt.

Between rounds, a reviewer can pause after GO or only optional findings on consecutive revisions.
Other reviewers continue their work.
Before closure, each required reviewer must check the exact final bytes against every criterion and severity.
Even after a justified non-GO result, check for other findings.

Within the frozen budget, continue only while the request remains active.
Continue only if another round could resolve a closure blocker or change the technical verdict.
If all findings that prevent closure concern only text from the last revision, count one churn round.
Suspend in any of these cases:

- Two consecutive churn rounds occur.
- The same blocker survives three consecutive revisions.
- A [shared stop condition](SKILL.md#close-or-continue) applies.

If a confirmed material defect no longer warrants correction, suspend or withdraw.
At a stop condition, return to the user.
