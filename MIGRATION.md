# Migration to Organon 1.0

Keep the original request, scope and authority. Do not register old names as aliases.
Use `$organon:` in Codex and `/organon:` in Claude Code. Use the selected entry with the instruction below.
The maintainer owns each route until a consuming project confirms the replacement.

| Prior entry | 1.0 entry | Required intent |
|---|---|---|
| arche | design | Choose a design from first principles |
| diairesis | design | Split a settled plan without implementing it |
| dokimasia | review | Review a plan formally, read-only, with digest, receipts and ledger |
| euthyna | review | Assess technical risk and disclose independence limits without granting clearance |
| historia | investigate | Investigate a cause without fixing it |
| horos | document-api | Document HTTP and RPC contracts for callers |
| ichnos | design | Record a settled decision, without reopening it |
| kybernesis | review-sessions | Review scoped evidence without opening live history |
| tekton | implement | Implement an authorized change and verify callers |
| ichnos · trail | tools/trail.cjs | Check, correct or append only when requested. Do not reopen a decision. |

A project gate overrides ordinary wording. Review until acceptance permits only the specified candidate revisions.
For review before implementation, keep the candidate unchanged. Require independent complete review of the final bytes.
No task, approval or invocation receipt transfers automatically between revisions.

## Trail

Use the plugin root from the verified package. Missing tools must fail explicitly.
A standalone skill need not include this tool.

```sh
node plugins/organon/tools/trail.cjs check <decision-trail.tsv> --root <repo>
node plugins/organon/tools/trail.cjs append <decision-trail.tsv> <phase> <decision> <reason> <evidence> <result>
```

Keep six columns including the timestamp. Use start for a new run, pivot for a replacement and correction for a prior error.
For correction, copy the original row's full timestamp into the decision field. Verify the superseded count. Check evidence again. Unchecked URLs and commits outside a repository are not verified.

## Coexistence

Finish pending reviews with their original copy. Migrate saved prompts using the table above.
The Stop hook is unchanged. Tool installation no longer manages global instructions.
Before upgrading, move any personal rules that still point to USER-AGENT-RULES.md to a host-owned file.
The review-sessions extension analyzes supplied scoped evidence. No collector ships in the plugin.

### Global rule preflight

A fresh user needs neither Agent Kit nor global rule files. Before replacing an old checkout,
preserve its rules outside the checkout and update any references under host ownership.
The plugin and tool installer CLIs run the same read-only check as the installation gate.
It covers Codex and Claude entry links, and standalone Markdown imports in a local Claude entry.
It does not inspect nested imports, prove activation, or run on a Git pull or marketplace update.

- `legacy-broken`: a recognized old target in this checkout is missing. Both local installers
  stop before planning changes. Recover the rules from the pinned prior checkout or backup,
  migrate under host ownership, verify both runtime entries and run the preview again.
- `legacy-present`: preserve and migrate the old file before upgrading.
- `host-broken` or `unverified`: examine the host entry separately. A matching filename
  elsewhere is not proof of ownership. Plugin checks can pass with these warnings.
  Neither installer writes rules or follows imports to read their contents.

### Release evidence

The baseline release is 00db8d6. Historical P2/P3 harnesses belong to 4871e9d.
Inventory active jobs, configuration and external callers before switching.
Unknown ownership, mixed roots or unverified activation blocks switching.
Keep the registered checkout intact. Back up both registrations, caches, records and enabled states.
Use a separate pinned checkout. Resolve legacy links in both checkouts separately before switching.
Stop if the runtimes cannot be switched independently or if a disabled plugin would be enabled.

1. Preview `node scripts/install-plugin.cjs --runtime=codex` and inspect the plan. Repeat with `--apply` for this target only.
2. Stop. Verify the registered source and version, cache bytes, enabled state and six entries in a fresh session.
   Confirm that the other runtime still matches its backup. CLI success alone is insufficient.
3. Only after verification repeat with `--runtime=claude`. Check the actual loaded folder, not just the recorded version.
   Skip absent runtimes. Run combined checks only after both have switched.
4. On any failure or uncertainty stop and restore both registrations, caches, records and enabled states from backup.
   Verify the prior sources and entries in new sessions. Record recovery time and unresolved effects.
Refer to [ADR-009](architecture/decisions/ADR-009.md) for rollback and [ADR-010](architecture/decisions/ADR-010.md) for trial admission.
