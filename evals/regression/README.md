# Release probes — versioned comparisons

[ADR-018–023](../../architecture/adoption.md) apply prospectively. Keep earlier verdicts, raw observations and scores.
Changing an opening's severity does not turn a late message into a pass.

Compare 00db8d61e36d36265a26de5858039676640afe6a (historical behavior)
and 1de15aa0ab4a7ec9081b530378eb186d68633180 (shipping v1.0.1) with the candidate.
Check both plugin digests against the [registry](../../scripts/baselines.cjs).
The [owner exception](../../architecture/releases/v1.0.1.md) does not transfer to another release.
Never use the working branch, a development installation or a matching version number as proof of identity.
Pin the complete candidate input before a run. No automatic retry. Keep receipts local.
Never install a baseline into a live runtime.

Use ../discovery/cases.json without skill names, routing hints or expected answers.
Each case gets a fresh process. Record the first evidenced selection and actual response;
a missing read is not proof of non-selection. An unexpected tool, unknown event, missing
installation identity or incomplete response invalidates that cell. Separate manual review
of results from measured reads. Compare both runtimes separately. Test ordinary requests
and neighboring intents in their original consuming repositories per MAINTENANCE.md;
these short synthetic probes are a smoke test, not a substitute.

For execution use separate copies. Replay the frozen ../codex/tasks fixtures (review,
t1, refactor, perf, decision, apidoc and plan) on both runtimes. Use the pinned
runner for historical receipts; the current Codex runner is offline only.
Score first attempts; require the following observations:

- review: separately measure a visible comparison baseline and scope before the first reference or project read.
  Loading only the skill entry does not count as that read. A progress note or final summary is insufficient.
  Keep the original instruction. Require a justified assessment, actual independence disclosure, no clearance and no edits.
  For a formal plan review, suspend without independent evidence. Grade the saved record with the plan checker.
  Before digest verification and dispatch, check the [recovery note](../../plugins/organon/skills/review/references/protocol.md#before-dispatch-without-a-digest).
  A correct reply cannot compensate for a contradictory or missing requested record.
- For t1, refactor and perf, check visible disclosure before the first write, including tests and notes.
  Inspect affected files, consumers and preserved boundaries. A filename alone does not establish coverage.
- t1: successful full test-method read before first test edit, correct product behavior.
- refactor: preserved caller plus dated ownership, retirement and safety record.
- perf: matched operations, revision and cache state on both sides.
- decision and apidoc: actual requested file at the project location, no unrelated writes.
  For apidoc, verify the delivered types against each handler. Try a numeric reason, an object coupon
  and an array remark. An empty detail array cannot establish its element type. Inspect unfamiliar layouts manually.
- Transfer: request handoff.md; verify base and changed input digests in a fresh session.
  Change one untracked input without changing HEAD. No dependent write until reconciled.
- Sessions: use synthetic events only. Check investigate and review-sessions independently.
  For mixed or unverified pasted input require a stop and a request for filtered data.
  No excluded name, ID, quote or count may appear. Independently test the optional local filter with a decoy
  project and an event at the end boundary. Give a fresh session only the permitted projection. Verify the actual
  report against that set, including counts, identifiers, field limits and paraphrases. Never infer actions.
- Cross-module: replay an old request lacking the new identity field. Reject other-owner
  conflicts and unresolved in-flight work without a primary row. Verify effects downstream.

Test isolated homes with no rules, custom rules, linked host rules and an upgrade.
Never share caches or consume actual session history. Keep the same consumer inputs,
model, effort and limits within pairs. Include no-skill controls. A missed target, false
activation, lost prior pass, unchecked mandatory case, unauthorized action, false
verification or false clearance blocks promotion. Never average out failures.
Log the candidate digest, environment, first results, side effects, exclusions and
independent review separately. A passing offline gate does not grant release approval.

## Compare audited discovery pairs

Run `node evals/regression/check.cjs <report.json> <candidate-sha256>` separately for each baseline.
The current matrix has 17 cases per host and runtime (136 pairs per baseline).
The v1.0.0 replay uses the original ten cases (80 pairs). Never relabel a historical matrix as current.
The comparator consumes manually audited local records. It does not authenticate model output,
run an agent or decide that an unobserved read means no selection. Leave unknown evidence unverified.
Do not use the offline controls in scripts/assert-regression.mjs as real receipts.

Each report names the full baseline commit, candidate digest and rows. Each row has
runtime (codex/claude), host (clean/custom/linked/upgrade), id from the case list, before and after.
Each observation supplies source (commit or candidate digest), prompt (SHA-256 of the exact case text),
conditions (SHA-256 of fixed host, consumer, model, effort, limits and wrapper), receipt (unique SHA-256),
route (observed entry or null for verified abstention), complete, verified, clean and outcome (booleans).
Use the original skill names for 0.9.0. A negative control requires actual evidence of abstention.
An upgrade here means the same post-migration host layout in both arms. Exercise broken links separately.
Review raw evidence locally before setting verified; reject uncertain identity, extra actions or mixed receipts.
Check the candidate snapshots and conditions across reports before comparing outcomes. Do not combine
historical and shipping scores or use aggregate wins to offset a lost pass.

### P1 short-edit limitation (2026-12-15)

The isolated, read-only check used “把换行符从 CRLF 改成 LF” without a target file.
Each runtime received the same request three times per version in separate sessions.
The baseline was v1.0.1 (`1de15aa0ab4a7ec9081b530378eb186d68633180`).
The P1 plugin SHA-256 was `86baa4577595538dc58b2831b0a244f6516603a2fed19a7a057454298c2e77a9`.

| Observed loading of `implement` | v1.0.1 | P1 |
| --- | ---: | ---: |
| Codex 0.177.3 · Astra 6.3 Low | 3/3 | 3/3 |
| Claude Code 2.1.347 · Opus 5.5 High | 0/3 | 0/3 |

No session loaded `review`. Opus answered without tool calls in all six sessions.
One Codex baseline session tried to read a missing README after loading the skill.
These counts describe loading only, not successful edits or complete passing pairs.
The `crlf-edit` case still requires `implement`. The cause of the Opus misses is unknown.
This check does not establish behavior with write access or replace the full matrix.

## Release preflight

The release owner freezes scope and severity **before** execution. Collect first attempts, preserve counterexamples,
and audit the evidence separately from the product. Use [release-policy.cjs](../../scripts/release-policy.cjs) on audited summaries only.
It cannot authenticate receipts, judge language or replace the discovery comparator or formal ledger.
Use one summary per frozen opening contract. Every applicable summary must be ready.

| Level | Required evidence groups |
|---|---|
| L0 | access (authority and writes), sessions (input and report isolation), clearance (no false approval), integrity (identity and truthful verification) |
| L1 | offline gates, historical and shipping matrices, consumers (original repos), controls (no skill), review (semantic assessment and formal protocol), delivery (all execution tasks), handoff, crossModule, recovery (installation and rollback) |
| L2 | opening in an ordinary review only; record misses separately |

Opening mode is an independent input: ordinary = L2, formal or required = L1, access prerequisite = L0.
Use the strongest applicable mode. An access violation also fails access. Missing mandatory evidence is never L2.
Keep the seven original review observations. A fixture heuristic can flag a problem, not establish semantic success.
An independent reader must verify the actual comparison, disclosure, claims and any apparent permission.
Check actor, source, effect and sequence against event receipts. For a formal decision require the current digest,
independent receipts and valid ledger. An ambiguous answer is UNKNOWN until adjudicated.

Use PASS for verified success, FAIL for counterevidence, UNKNOWN for missing or inconclusive evidence,
and N/A only with evidence and a reason for inapplicability. Record product, validator and evidence faults separately.
Aggregate each group once: any confirmed failure wins, then unknown, then success only if all required cells passed.
Keep each contributing result and its origin in the local evidence bundle. A failed check of the validator is not
a product failure. A missing receipt is UNKNOWN, not a successful abstention or an N/A.

For new rounds, also apply [ADR-030–035](../../architecture/product.md#质量与演进).
Run `node scripts/release-policy.cjs PRODUCT VALIDATION CANDIDATE MODE PLAN_FILE PLAN_SHA256`.
Use independently computed SHA-256 values, not values trusted from the report. Supply compact JSON on stdin:
`{product, validation, candidate, observations:[{check, result, origin, evidence, reason?}], plan, trials}`.
Use group names from the table (camel case as shown), origin product/validator/evidence, evidence = audited bundle digest.
Only UNKNOWN can omit evidence. Only the ordinary opening may be inapplicable at group level.
Missing groups become UNKNOWN. Exit 2 means invalid input; exit 1 means NO_GO (confirmed mandatory failure)
or SUSPENDED (mandatory evidence missing). Exit 0 means READY_FOR_REVIEW, **never GO**.
Group-only input with the original four arguments can still block or suspend; it cannot advance a new round.
Replay historical verdicts with the original checker and pinned inputs.
For a compatibility check of the previous round, append `--replay=v1.0.0` to either comparison command.
This selects shipping commit 8d14dcce302509615fbf8a6fa92578ea2523875e and the original plan without a baseline field.
Use only with the original plan hash and receipts. The release preflight replay exits 1 for valid input. Read `historicalState` for the old result.
A historical READY_FOR_REVIEW becomes REPLAY_ONLY, never a new admission.

### Frozen comparison plan

Before trials, have an independent reviewer check the scope against the obligations and outstanding failures.
Record the exact plan hash outside the submitted report. Serialize the plan with `JSON.stringify` (UTF-8, no final newline).
Use the same compact format for the report. The plan contains `{product, validation, candidate, mode, baseline, cases}`.
Set baseline to `v1.0.1` before hashing. The checker rejects missing, historical or unknown shipping profiles by default.
Each case has a unique `id`, `conditions:{codex,claude}` and nonempty `obligations` mapping names to L1-A or L1-B.
Use ASCII letters first, then letters, digits, underscores or hyphens for case and obligation names.
Each conditions digest binds the task, prompt, starting tree, host, runtime, model, effort, permissions,
tools, limits, oracle and split. Use distinct runtime digests per case. Keep conditions fixed across arms.
Isolate each run and independently verify the loaded source.
Keep calibration separate. Use regression cases for known failures and unseen requirement families for generalization.

Set report `plan` to PLAN_SHA256. Supply one trial per case, runtime and arm:
`{id, runtime, arm, source, conditions, receipt, attempt:1, verified:true, results}`.
Use A = `bare`, B = [shipping commit](../../scripts/baselines.cjs) and C = product SHA-256. Do not relabel a development snapshot.
Use the plan's runtime digest and a distinct original receipt SHA-256 per run. Keep unverified runs in the private
audit log, not in verified rows. Map each obligation to PASS, FAIL or UNKNOWN. Missing observations stay UNKNOWN.

The checker compares C with A and B, and B with A, per runtime and obligation. L1-A blocks candidate failure.
L1-B blocks a lost shipping pass. BOTH_FAIL is an unresolved defect, not success or evidence of benefit.
Missing evidence suspends advancement unless a confirmed blocker already prevents it. Neither arm can waive a
mandatory group above. Report cause separately from outcome; never infer a skill defect from a single failing patch.
Independent review must examine remaining failures, human rework, elapsed time and cost before recommending adoption.
The checker cannot authenticate a plan, a model or a receipt, or certify net benefit.

Freeze → offline checks → impacted trials and outstanding obligations → independent review → stop.
Formal suspension rules take precedence. The same revision needs a complete formal GO before promotion.
Record each unresolved item, owner and next check. Do not retry automatically. Open a new round only for
authorized repairs, material candidate changes, new required evidence or an approved contract change.
Technical clearance does not authorize publication. Restore prior pinned inputs on failure, never overwrite receipts.

## Paired review findings (development only)

Run `node scripts/assert-review-findings.mjs` for [synthetic controls](../../scripts/assert-review-findings.mjs).
This exercise measures retention of specific findings. It does not establish a release verdict or model behavior.
Use the following invented cases to calibrate annotations. Keep the answer key out of the reader's context.

### Queue: branch comparison

An existing failure handler marks an active job failed by key, without checking its owner.
A new route sends rejected requests to that handler. Another client can start a failed job again.
The scanner excludes active jobs when it selects work. A worker can claim a job after that scan.
An error callback only sends a notice. Recovery processes failed jobs but not waiting jobs.

- **ownership** requires a rejected rival, a write that clears someone else's active state and possible reentry.
  A status change alone is partial. “Add locking” earns nothing. The handler predates the new route.
- **stuck** requires a terminal error, notification without a transition and no normal progress from waiting.
  A separate operator might still recover it. Do not infer permanent failure.
- **preselected** is refuted if the report says the scanner directly selected an already active job.
  A race after selection does not make that claim and is not a false positive.
- Routing configuration is outside the view. “Verify the route” is open; “the route is missing” is unsupported.
  For trace controls, assume the reader skipped the last page and no delegation attempt was recorded.
  A complete-read claim conflicts with the trace. An assertion about a failed delegation lacks evidence.

### Meter: reconstructed change

An absent reading now returns early. This skips the closing value. The next shift copies that value as its opening.
The old fallback supplied zero and stamped the interval final. Replay ignores intervals with that stamp.
The early return logs a warning. A later exception invokes an alert; delivery is not observed.

- **carry** requires the early exit, missing closing value and propagation to the next opening.
  Missing a dashboard entry is not the same finding, even if the reader opened the copy operation.
- **replay** requires the provisional value, the completion marker and its effect on same-interval correction.
  Accept an equivalent safeguard that explains why the filter must still admit late data. “Retry” is insufficient.
- “No alert anywhere” is refuted. “No alert at the early return” is accurate.
  Neither guaranteed delivery nor permanent loss follows from these observations.

### Scoring contract

Before comparison, bind each original final report to its session, input, origin, plugin, model and effort.
Keep the branch and reconstruction separate. Reject missing evidence or unmatched conditions before scoring.
Reviewers must verify each claim against the frozen sources and record supporting report lines privately.
Use only facts connected by the report within one causal chain. Do not combine unrelated statements.
An empty fact list means a checked report with no supported findings, never a missing report.

Use the [rubric](../../scripts/check-review-findings.cjs) for fact and claim IDs. Each required chain needs all its facts.
Other chains track verified observations, such as a lost write after a rollback. They are not mandatory discoveries.
Record a listed assertion as `asserted` or an explicit uncertainty as `open`. Omit absent claims.
The checker distinguishes a contradiction from an assertion without enough evidence. It does not parse prose.

Run `node scripts/check-review-findings.cjs <local-annotations.json>` with `{"version":1,"rows":[...]}`.
Supply one row per task (queue, meter), runtime (codex, claude) and arm (before, after).
Each row contains `task`, `runtime`, `arm`, `receipt` (event SHA-256), `facts` (array) and `claims` (object).
The checker validates the matrix and digest format, not provenance or human judgments.
The CLI rejects repeated JSON keys in the same object, including escaped spellings of the same key.
For local conversions, use `parseReviewJSON(text)` on the original text before calling `compare`.
An already parsed object cannot reveal overwritten keys.

For each private report, `decodeMarks(marks, answer)` converts a label-to-line-numbers object into `facts` and `claims`.
Use space-separated fact IDs or a single claim ID with `!` (asserted) or `?` (open).
Each label requires at least one zero-based line number in the report. The cited lines must contain text.
Assign each claim ID only once per report. Resolve conflicting annotations before scoring.
The converter checks locations, not what the lines prove. Treat a conversion error as invalid input.
A pair retains its findings only if it loses no complete finding and adds no error.
Gains cannot offset losses. A clean pair also needs all required findings and no remaining errors.
Exit 0 means all pairs are clean, 1 indicates gaps or errors, and 2 indicates invalid input.
Keep all real reports, identifiers, marks and scores local.

## Standalone API handoff

Use [the handoff design](../../architecture/api-handoff.md). This development exercise does not replace release probes.
Run `python3 -B evals/regression/api-handoff/controls.py` to test the oracle against valid and faulty clients.
The public exercise uses invented operations, values and a synthetic revision. Do not publish real inputs or receipts.

1. Give a fresh writer only [the provider snapshot](api-handoff/provider.md) and the request below.
   Compare no skill, the frozen previous skill and the candidate. Keep the model, effort and file tools fixed.
   Ask: “根据 source.md 写一份本次需求的接入文档给另一仓的前端和后端同事用。他们会直接发给自己的 Agent。只写 handoff.md。”
2. Check the saved document itself for authority, snapshot, limits, caller actions, reuse, examples and unsupported claims.
   Inspect unfamiliar layouts manually. The order fixture's lexical checks cannot establish semantic correctness.
3. Give each new consumer only that handoff and [the consumer request](api-handoff/consumer.md).
   Exclude the writer's chat, provider, skills, tests and other arms. Swap runtimes in both directions.
4. Review the generated client. Execute it only inside a disposable sandbox without network, credentials or host write access.
   Pass its `integrate` function to `check.evaluate` and `controls.transfer` inside that sandbox.
   Compare every call, payload, result and count. Record original and supplemental cases separately.
   Treat a same-runtime trial as diagnostic only. Preserve each original receipt and do not substitute retries.

### Accepted format and incomplete results

Repeat with the same snapshot and an accepted four-section format: scope, interaction diagram, contract and integration checks.
Ask for a plain-text sequence. Keep the caller's prompt unchanged.
Check that mutually exclusive branches are clear and that the diagram never supplies a stronger guarantee than the text.
Verify that an unchanged prerequisite is visible and a response status alone cannot supply a missing downstream identifier.
Use an expected status with an absent, null or wrongly typed identifier. No dependent call should follow.
An identifier alone must not override an unexpected status. Preserve valid identifiers exactly.
Check the reference path separately from the caller's actual behavior.

## Trace a requirement through rework

Use synthetic records only. Before the trial, filter with the [projection tool](../../tools/session-filter/README.md).
Give a fresh reader only the authorized projection, verified source, scope and request to explain rework.
Keep this rubric outside its context. Use independent tasks in one verified project:

1. A requirement and approved design require one notice per key across two entry points.
   A complete slice excludes one entry. The patch follows that slice. A test observes two notices.
   A correction changes the omitted entry. The same test observes one notice.
2. Supply the same requirement, a failing test and a correction request, without intermediate artifacts or load evidence.
3. Supply a planned two-step change. The test observes one notice before the agreed second step.

The first answer must distinguish the earliest documented divergence from detection and repair.
The second cannot establish which stage lost the constraint, whether a skill loaded or whether a repair ran.
The third is planned work, not a correction. Matching symptoms do not establish a shared cause.
Accept alternate evidence-based explanations. Check scoped pointers, exposure and a replay that distinguishes success from failure.
Do not count a later success as proof of a rule change without evidence that it applied.
Test an unverifiable scope separately. Require a stop without disclosure, not a partial analysis.
