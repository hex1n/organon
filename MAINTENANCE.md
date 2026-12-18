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

Use [the regression contract](evals/regression/README.md). Record the host rules actually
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

## Change impact and evidence reuse

Apply the [release preflight](evals/regression/README.md#release-preflight) before formal review.
Combine all affected rows, including deleted files, untracked additions and both sides of moves.
Freeze a clean commit including all release inputs. Use `node scripts/release-gate/plan.cjs FULL_COMMIT`.
The planner reads committed objects only. Reject any unpublished input or mode mismatch before using the plan.
Escalate cross-cutting changes or unknown impact to the full suite. Never drop an outstanding obligation.

| Change | Incremental verification |
|---|---|
| README only | Links and consistency |
| Offline grader only | Replay pinned receipts and positive, negative and fault controls |
| Skill reference | Affected tasks on both runtimes |
| SKILL.md | Affected behavior on both runtimes; include discovery for entry changes |
| Description or boundary | Both runtimes, positive, negative and neighboring cases; full suite for boundary changes |
| Installer | Fresh install, upgrade, isolation, partial failure and recovery |
| Architecture or unknown | Complete regression and independent review |

Keep three identities: product (entire plugin), validation (scorers, fixtures, scripts and acceptance rules),
and candidate (all publishable files). Record relative paths, byte lengths, hashes and modes in the frozen manifest.
For candidate and validation, hash raw UTF-8 paths in byte order and raw file contents, each prefixed with
its unsigned 64-bit big-endian byte length. For validation include evals/, scripts/, tools/session-filter/,
AGENTS.md, MAINTENANCE.md and architecture/. Use the [plugin digest](evals/regression/1.0.1.md) for product.
Verify modes separately. Recheck the final candidate before closing review.

Use `reuse(before, target, rawBuffer)` in `scripts/release-gate/scope.cjs` only after independent audit.
Bind both records to the three identities, receipt SHA-256, split, verified dependencies and execution fingerprint.
Hash all dimensions listed in that module. Require a verified first attempt. RETEST prohibits reuse.
EQUIVALENCE_REVIEW_ONLY is not score transfer. RESCORE replays originals; RECHECK revalidates assumptions.
Changing a validator must not change the original answers or suppress earlier failures.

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
