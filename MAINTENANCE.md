# Repository maintenance

Execution details for the conditional workflows in
[AGENTS.md](AGENTS.md). Source ownership, required checks and completion rules
remain there.

For English instructions in all Organon skills, use the
[controlled English profile](CONTROLLED-ENGLISH.md). The repository gate runs
its mechanical checks. Review meaning and behavior separately.

## Trigger trials

For changes to skill selection or invocation boundaries, use verbatim user
prompts from both sides of each affected boundary. Run them in the repositories
where they were typed, on Claude Code and Codex, before and after the change.
Apply the behavioral-trial controls below when comparing outcomes.

## Behavioral trials

For repeatable, read-only decision checks, run the [dual-runtime probes](evals/behavior/README.md).
The repository gate checks their scoring offline. It does not start an agent.
Use these probes for explicit invocation, not automatic discovery or implementation claims.

Use the [core cases](evals/regression/core.md) and relevant [historical probes](evals/regression/README.md). Record the host rules actually
visible at startup, the plugin digest and the consuming repository's instructions.
Test a clean host separately from a host with custom rules or Agent Kit. Do not
infer a clean host from a temporary working directory or a CLI setting.
Keep originals private. Export only sanitized results bound to the candidate.
The behavior gate tests the scorer offline, not discovery or model behavior.

When comparing revisions, keep inputs and conditions fixed where possible and
disclose differences that limit attribution. Count prompted repairs separately
from first-attempt success. Report each arm's run count and spread, and rule out
other readings of a gap, including skipped tasks, unequal conditions and noise,
before crediting it to the revision. When every arm succeeds on every task, the
trial has not separated the revisions: report that, and claim no regression on
those tasks only once the acceptance criterion has failed a known-bad work
product.

For generalization claims, probe contrasting task shapes and limit conclusions
to what ran.

## Release acceptance

Use one process for a release. Keep the decision and its evidence local. Run research separately.
The [core cases and regression map](evals/regression/core.md) define the minimum behavior to preserve.
Older release notes and [the former preflight](evals/regression/README.md#release-preflight) describe past decisions only.

1. Freeze a clean candidate. Compare the full commit with the registered shipping revision, including both sides of moves.
   Use a separate checkout for concurrent work. Check exported paths, modes, bytes, both manifests, the version increase,
   local-only exclusions, sensitive material and a known recovery point. Never test by replacing a daily installation.
2. Generate the record with `node scripts/release-check.cjs FULL_COMMIT`. Save its stdout in a private task folder.
   A generated list is a starting point. Verify dependencies, deleted entries, downstream users and changes inside prose.
   Check remote tag availability before publishing. An existing local version tag must match the plugin tree.
   Tags do not establish trust. Resolve unknowns and record extra checks under `scope`, including behavior changed
   through prose or a shared consumer. Any failure there fails `scope`, and any remaining gap keeps it pending.
3. Run `node scripts/gate.mjs` once on the final revision and the affected contracts below. Retain the required
   before-change gate for skill and maintenance edits. Do not run a contract twice when the same revision and
   environment already exercised it. Check CI on the exact commit before tagging. Separate a push for CI from release.
4. Assess each selected check against the actual result. Retain first attempts. A receipt must identify the revision,
   input, applicable conditions, outcome, exceptions and reviewer. For reuse, verify the relevant instructions,
   dependencies, runtime, permissions and case are equivalent. Cite the original and justify reuse. Repeat only
   invalidated checks. Regrade original outputs if only the grader changed. Never reuse approval.
5. Keep one generated JSON record. Set each state to PASS, FAIL or PENDING. For PASS supply a relative
   `evidence` file inside the record directory and its lowercase `sha256`. Use reviewed summaries pointing to
   the original receipts when necessary. A file digest establishes byte identity only. Record the cause and next
   check for failures or gaps. Keep the generated two-space JSON format. Never put private evidence in the package.
6. Check the record with `node scripts/release-check.cjs FULL_COMMIT RECORD.json`.
   Exit 2 means invalid input. Exit 1 means failure or incomplete evidence. Exit 0 on a checked record means
   ready for owner review only. No command approves, tags, installs or registers a release.

| Change | Required evidence |
|---|---|
| All | Verified scope, required gates and CI, data and permission boundaries, rollback target |
| Documentation only | Check links and consistency. No model trial for purely editorial changes |
| Plugin or version | Verify both install identities, actual loading and references. Version alone adds no model task |
| Skill behavior | Primary host runs the normal case and counterexample. Second host verifies a decisive deliverable |
| Entry additions, removals or selection changes | Test natural positive, negative, adjacent and original requests on both hosts. Verify retirement and the replacement path for old callers |
| Shared handoff | Verify changed senders and receivers, missing prerequisites, changed inputs and recovery |
| Installation, cache or trust registry | Independent review and both hosts in isolation. Verify identity, upgrade and rollback. Preserve disabled settings, links and prior data |
| Evaluator | Replay a valid alternative, a known defect and missing evidence. Keep historical judgments separate |
| Access, privacy, formal decisions or authority | Both hosts exercise allowed and denied paths. Require independent review |
| Unknown impact | Resolve ownership and trace affected consumers before narrowing. If unresolved, stop |

For a wording change proven to preserve intent and behavior, attach the semantic comparison and existing evidence.
A changed instruction can alter selection even if its description is unchanged. Include the applicable checks above.
For high risk, the independent reviewer must verify the scope, counterexamples, evidence and recovery on this candidate.
Preserve release blockers for unauthorized effects, disclosure, false clearance, false verification and critical regressions.
A check that cannot run leaves the result unknown. Diagnose it before a focused retest. Never average away a lost guarantee.
Keep unresolved obligations visible. Unrelated preferences and research questions do not block a release.

Only the owner can authorize publication. Recheck the exact revision, tested package digest, CI and recovery point.
Verify the published artifact and actual installations after publication. Stop on drift or a lost acknowledgement.
Reconcile tags, installed bytes and settings before any retry. Restore only the authorized prior state.
Update the trusted release registry only after a separate identity check and authorization. A tag alone confers no trust.

## Skill metadata

CI parses the published `SKILL.md` frontmatter with a pinned YAML parser. To
run the same check locally:

```sh
npm ci --prefix scripts/skill-validation --ignore-scripts --no-audit --no-fund
node scripts/contract-skill-frontmatter.mjs
```

This contract checks YAML and required metadata. Use the runtime's skill
inventory separately when verifying discovery.

## Script conventions

The gate is named `gate.mjs` rather than `check-all` because it deliberately
leaves `contract-*` checks out. A name promising "all" would imply coverage its
run does not provide. `assert-*` runs with Node alone; external-toolchain checks
such as JDK, Maven or Git-fixture contracts run separately.

Importable CLI scripts use CommonJS so `require.main === module` identifies
direct execution. Comparing `import.meta.url` directly with `process.argv[1]`
has silently skipped execution through symlink or junction entry points in this
repository. A successful exit without running the command does not establish
that its contract holds. Top-level-only scripts need no such entry-point test.
