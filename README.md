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
| Review code for findings only. Disclose independence limits | [`review`](plugins/organon/skills/review/SKILL.md) |
| Investigate a cause without fixing it | [`investigate`](plugins/organon/skills/investigate/SKILL.md) |
| Implement an authorized change and verify callers | [`implement`](plugins/organon/skills/implement/SKILL.md) |
| Document HTTP and RPC contracts for callers | [`document-api`](plugins/organon/skills/document-api/SKILL.md) |
| Review scoped evidence without opening live history | [`review-sessions`](plugins/organon/skills/review-sessions/SKILL.md) |

Use `$organon:design` in Codex or `/organon:design` in Claude Code.
A required formal review cannot become ordinary advice. Dependent work needs a current GO and separate authority.
Session collection accepts verified synthetic fixtures only. Performance questions do not grant history access.

The [trail tool](plugins/organon/tools/trail.cjs) is separate. A check alone needs no ADR.
Run `node scripts/gate.mjs` and `node evals/codex/selftest.cjs` for offline checks. Neither proves runtime activation.

## Install or upgrade

For a local checkout, preview the changes first:

```sh
node scripts/install-plugin.cjs
node scripts/install-plugin.cjs --apply
node scripts/assert-installation-state.cjs
```

The installer targets both installed runtimes, registers this checkout and retires its legacy skill links.
Claude Code can read directly from the checkout. Codex uses a versioned cache.
With Claude Code installed, also run `node scripts/contract-installation-state.mjs` to check its load path.
The offline check alone does not confirm activation. Start new sessions after upgrading and verify all six entries. For a GitHub marketplace, add
`hex1n/organon` and install `organon@organon` with the runtime's plugin manager.

## Compatibility

The [migration guide](MIGRATION.md) maps all nine previous names. No aliases are installed.
The Stop hook still runs the project's `docs/tools/run-agent-gates.mjs` if present.
Organon does not install global instructions. Optional [Git hooks](tools/git-hooks/README.md)
and [Java formatting](tools/java-formatter/README.md) have separate setup steps.
See the [architecture](architecture/overview.md) for the original proposal and [maintenance](MAINTENANCE.md) for verification.
