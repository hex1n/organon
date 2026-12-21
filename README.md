# Organon 1.0

[简体中文](README.zh-CN.md) · [Migration](MIGRATION.md)

Four core skills help coding agents investigate, design, implement and review changes. An extension covers API documentation.
Choose an entry by the requested deliverable. One entry can serve several scenarios.
Agent Kit is optional. The user, runtime and project own permissions.

| Request | Entry |
|---|---|
| Choose a design from first principles | [`design`](plugins/organon/skills/design/SKILL.md) |
| Prepare an implementation plan for an agreed design without changing code | [`design`](plugins/organon/skills/design/SKILL.md) |
| Record a settled decision, without reopening it | [`design`](plugins/organon/skills/design/SKILL.md) |
| Review a plan formally, read-only, with digest, receipts and ledger | [`review`](plugins/organon/skills/review/SKILL.md) |
| Get a technical assessment and independence limits, not release clearance | [`review`](plugins/organon/skills/review/SKILL.md) |
| Investigate a cause without fixing it | [`investigate`](plugins/organon/skills/investigate/SKILL.md) |
| Implement an authorized change and verify callers | [`implement`](plugins/organon/skills/implement/SKILL.md) |
| Write standalone HTTP or RPC handoffs for developers and agents | [`document-api`](plugins/organon/skills/document-api/SKILL.md) |

Use `$organon:design` in Codex or `/organon:design` in Claude Code.
A required formal review cannot become ordinary advice. Dependent work needs a current GO and separate authority.
The plugin does not collect live history.

**Known runtime limitation:** In [Claude Code trials](evals/regression/1.0.1.md), Opus 5.5 High automatically loaded `review` but read files before announcing the comparison and scope.
If the opening is required, verify the message order. A summary at the end does not count.

In a [read-only short-edit check](evals/regression/README.md), Opus 5.5 High did not load `implement` for a CRLF-to-LF request on either v1.0.1 or P1. The expected skill remains `implement`.

The [trail tool](plugins/organon/tools/trail.cjs) is separate. A check alone needs no ADR.
Run `node scripts/gate.mjs` and `node evals/codex/selftest.cjs` for offline checks. Neither proves runtime activation.

[v1.0.1 release record](architecture/releases/v1.0.1.md): one-time owner exception; technical preflight remained SUSPENDED.

## Install or upgrade

[Back up existing installations](MIGRATION.md) and keep their sources intact. Use the same command for installation and updates, one runtime at a time.

```sh
node scripts/install-plugin.cjs --runtime=codex
node scripts/install-plugin.cjs --runtime=codex --apply
```

Check the source, version, digest and actions in the preview. Replace `codex` with `claude` for Claude Code.
Claude Code reads this checkout. Codex reuses its registered release directory or uses this checkout for development.
To install a verified Codex export or select a new one, append `--source=/path/to/export` to both commands.
A fresh Codex home without an explicit export uses the development checkout.
Keep one identity per Codex home. Follow [migration](MIGRATION.md) before changing markets.

Check the result, then confirm the skills in a fresh session. Stop and restore from backup on failure.
Use an [isolated experiment](MIGRATION.md) for other versions. Scanning historical checkouts can change your daily cache.
No global rules are required. The installer preserves host instructions and hook trust.

## Compatibility

The [migration guide](MIGRATION.md) maps all nine previous names. No aliases are installed.
The Stop hook still runs the project's `docs/tools/run-agent-gates.mjs` if present.
Organon does not install global instructions. Optional [Git hooks](tools/git-hooks/README.md)
and [Java formatting](tools/java-formatter/README.md) have separate setup steps.
See the [architecture](architecture/overview.md) for the original proposal and [maintenance](MAINTENANCE.md) for verification.
