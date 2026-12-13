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

Run trials under the instructions the skill meets in use: the global rules at
the revision under test, and a consuming repository's instructions instead of
this repository's. A Codex agent reads the installed rules copy as it stands
at launch.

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
