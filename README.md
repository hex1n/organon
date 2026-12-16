# Organon 1.0

[简体中文](README.zh-CN.md) · [Migration](MIGRATION.md)

Four core skills help coding agents investigate, design, implement and review changes. Two extensions cover API documentation and scoped session reviews.
Choose an entry by the requested deliverable. One entry can serve several scenarios.
Agent Kit is optional. The user, runtime and project own permissions.

| Request | Entry |
|---|---|
| Choose a design from first principles | [`design`](plugins/organon/skills/design/SKILL.md) |
| Split a settled plan without implementing it | [`design`](plugins/organon/skills/design/SKILL.md) |
| Record a settled decision, without reopening it | [`design`](plugins/organon/skills/design/SKILL.md) |
| Review a plan formally, read-only, with digest, receipts and ledger | [`review`](plugins/organon/skills/review/SKILL.md) |
| Get a technical assessment and independence limits, not release clearance | [`review`](plugins/organon/skills/review/SKILL.md) |
| Investigate a cause without fixing it | [`investigate`](plugins/organon/skills/investigate/SKILL.md) |
| Implement an authorized change and verify callers | [`implement`](plugins/organon/skills/implement/SKILL.md) |
| Write standalone HTTP or RPC handoffs for developers and agents | [`document-api`](plugins/organon/skills/document-api/SKILL.md) |
| Review scoped evidence without opening live history | [`review-sessions`](plugins/organon/skills/review-sessions/SKILL.md) |

Use `$organon:design` in Codex or `/organon:design` in Claude Code.
A required formal review cannot become ordinary advice. Dependent work needs a current GO and separate authority.
Supply authorized session excerpts, exact projects and a time window. The plugin does not collect live history.
For mixed exports, use the optional [local filter](tools/session-filter/README.md) before sending any data.

**Known runtime limitation:** In [Claude Code trials](evals/regression/1.0.1.md), Opus 5.5 High automatically loaded `review` but read files before announcing the comparison and scope.
If the opening is required, verify the message order. A summary at the end does not count.

In a [read-only short-edit check](evals/regression/README.md), Opus 5.5 High did not load `implement` for a CRLF-to-LF request on either v1.0.1 or P1. The expected skill remains `implement`.

The [trail tool](plugins/organon/tools/trail.cjs) is separate. A check alone needs no ADR.
Run `node scripts/gate.mjs` and `node evals/codex/selftest.cjs` for offline checks. Neither proves runtime activation.

[v1.0.1 release record](architecture/releases/v1.0.1.md): one-time owner exception; technical preflight remained SUSPENDED.

## Install or upgrade

No global instructions are required. The local installers stop on a broken legacy rule reference to this checkout.
Follow [migration](MIGRATION.md) to back up both runtimes. Claude Code can read the old checkout directly.
Leave it intact. Preview old links with `node scripts/install-plugin.cjs --unlink-legacy`.
Use the [separate cleanup and recovery steps](MIGRATION.md) before upgrading.
Check registered bytes with `node scripts/assert-installation-state.cjs --identity`. A version alone does not identify a release.
If you open Organon checkouts in Codex, see “Isolated Codex installation” in the [migration guide](MIGRATION.md).
This checkout advertises `organon@organon-dev`. A historical checkout can still replace the cache of `organon@organon` during plugin discovery.
From this installer, preview a separate, verified source. Apply only after checking the token:

```sh
node scripts/install-plugin.cjs --runtime=codex --pin-source=/absolute/path/to/checkout
node scripts/install-plugin.cjs --runtime=codex --pin-source=/absolute/path/to/checkout --apply --confirm=TOKEN
```

Stop. In a fresh session verify the version, source and six entries. Check that the other runtime is unchanged.
If verification fails or is incomplete, restore both and stop. Only then upgrade Claude Code from the selected checkout with `--runtime=claude` and no pin options.
For a single runtime select only that target. Finally run `node scripts/assert-installation-state.cjs`.
With Claude Code installed, also run `node scripts/contract-installation-state.mjs` to check its load path.
For Codex, use a [standalone release export](MIGRATION.md) only in an environment that never scans old checkouts.
Keep one Organon plugin enabled per Codex home. Claude Code still uses `organon@organon`.

## Compatibility

The [migration guide](MIGRATION.md) maps all nine previous names. No aliases are installed.
The Stop hook still runs the project's `docs/tools/run-agent-gates.mjs` if present.
Organon does not install global instructions. Optional [Git hooks](tools/git-hooks/README.md)
and [Java formatting](tools/java-formatter/README.md) have separate setup steps.
See the [architecture](architecture/overview.md) for the original proposal and [maintenance](MAINTENANCE.md) for verification.
