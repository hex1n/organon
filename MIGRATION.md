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

### Legacy skill links

Take the backups below first. Pause writers. Ordinary upgrades never remove links.
Run these commands from the new checkout. Replace placeholders with the values from the preview.

```sh
node scripts/install-plugin.cjs --unlink-legacy
node scripts/install-plugin.cjs --unlink-legacy --apply --confirm=<digest>
```

Check each path and stored target. The preview covers this checkout and recognized registered Organon checkouts.
For an unregistered prior checkout, add `--legacy-root=/absolute/path` to both commands.
For the pre-plugin layout, explicitly supply the old checkout containing the asdf-skills manifest and original installer.
Only known, same-name links under .agents, .claude and .codex qualify. Shared directories count once.
Check aliases, missing checkouts, external skill directories and personal overrides manually.
Do not proceed with unresolved links. Uninstalled hosts temporarily lose these skills.
A changed plan needs a fresh preview. No matching links means no changes.

Cleanup moves the links themselves into a private home directory. Save the printed backup ID.
It does not change registrations or caches. If a move fails, check the reported rollback status and backup.
After restoring the prior runtime state, preview `node scripts/install-plugin.cjs --restore-legacy=<id>`.
Inspect every target, then repeat with `--apply`. Keep the backup until verification succeeds.
Restore never overwrites a conflicting entry. Fix the conflict before retrying.

### Installation identity

Run `node scripts/assert-installation-state.cjs --identity --json` to inspect registered sources independently of this checkout.
The source revision, manifest version and plugin SHA-256 must match the [release registry](scripts/baselines.cjs) for RELEASE.
DEVELOPMENT identifies matching Git content outside that registry. DRIFT means inconsistent evidence.
UNKNOWN means insufficient evidence, including an ambiguous cache. Stop on DRIFT or UNKNOWN.
Inspect the enabled flag separately. A missing flag does not prove activation.
Codex checks cache bytes. Claude registration alone cannot prove loading: add `--runtime` to inspect its CLI report.
Identity does not replace the strict checkout check or fresh-session verification.

### Codex development and release markets

This checkout advertises `organon@organon-dev`. Use `node scripts/install-plugin.cjs --runtime=codex`
without pin options only in a separate development environment. Check the preview before adding `--apply`.
The installer refuses to replace a release or a pin. Do not register a development checkout as a release.
Claude Code keeps its existing marketplace. The six skill names do not change.

For release distribution, run the current packager **after** recording the release in the registry:

```sh
node scripts/codex-market.cjs /path/to/verified-release-checkout /path/to/new-export
```

Use a new directory outside all development checkouts. The command does not install or publish anything.
It copies the verified plugin and generates the Codex `organon` marketplace. Distribute the entire directory, including `.agents`.
For this Git-free export, `--identity --json` reports `source: "export"` and the revision matched by the registered digest.
This verifies the release payload, not a Git history or a signature.

Only in a clean Codex environment that never scans historical Organon checkouts, register the extracted directory
with `codex plugin marketplace add /path/to/new-export`, then run `codex plugin add organon@organon`.
Keep the directory in place. Verify the digest, six loaded paths and hook state in a fresh session.

### Isolated Codex installation

Codex can discover a checkout's local marketplace during `plugin/list`.
With the same plugin and marketplace names, a different version can replace the installed cache.
Changing branches or pulling does not itself refresh that cache. A later scan can.
Old revisions still advertise `organon@organon`. A new development name cannot change those revisions.
If you open historical checkouts, keep `organon-pinned` until scans preserve both cache bytes and loaded paths.
Never enable multiple Organon identities in one Codex home.

1. Back up the existing installation as described below. Use the default Codex home.
   Run `node scripts/install-plugin.cjs --runtime=codex --pin-source=/absolute/path/to/checkout`.
   Verify the Git revision and SHA-256 against the intended source. The installer reads only committed plugin bytes.
2. If the old ID remains registered, stop. With separate authorization, remove only that plugin via
   `codex plugin remove organon@organon`. Never enable a disabled installation during migration.
   To replace a different pin, first back it up, then remove `organon@organon-pinned` and its
   `organon-pinned` marketplace with the client. Keep the previous snapshot for recovery.
   The installer never removes either registration automatically. Repeat the preview.
3. Repeat the successful preview with `--apply --confirm=TOKEN` using its exact token.
   It copies the verified plugin under `~/.codex/organon-pins/REVISION-SHA256`.
   Only this snapshot advertises `organon@organon-pinned`. The skill names stay unchanged.
   Do not edit it. A changed snapshot blocks reuse. Interrupted registration can resume with the same verified inputs.
4. Check `node scripts/assert-installation-state.cjs --identity --json` and the fresh session.
   Verify one enabled Codex ID, six skills, the intended digest and the hook state. Trust does not transfer between IDs.
   A non-release pin reports SNAPSHOT: its receipt matches its directory and bytes.
   Git was checked at creation, not reauthenticated from the snapshot. A local receipt is not a signature.
   For the strict comparison pass `--root=/absolute/path/to/checkout` to the installation check.
   On failure, stop and restore the previous installation. Never use the old installer to repair a pin.

### Release evidence

The historical reference is 00db8d6. See [versioned baselines](evals/regression/README.md) for the shipping arm. Historical P2/P3 harnesses belong to 4871e9d.
Inventory active jobs, configuration and external callers before switching.
Unknown ownership, mixed roots or unverified activation blocks switching.
Keep the registered checkout intact. Back up both registrations, caches, records and enabled states.
Use a separate pinned checkout. Resolve legacy skill links as described above before switching.
Stop if the runtimes cannot be switched independently or if a disabled plugin would be enabled.

1. Follow “Isolated Codex installation” above for this target only.
2. Stop. Verify the registered source and version, cache bytes, enabled state and six entries in a fresh session.
   Confirm that the other runtime still matches its backup. CLI success alone is insufficient.
3. Only after verification use `--runtime=claude` without pin options. Check the actual loaded folder, not just the recorded version.
   Skip absent runtimes. Run combined checks only after both have switched.
4. On any failure or uncertainty stop and restore both registrations, caches, records and enabled states from backup.
   Verify the prior sources and entries in new sessions. Record recovery time and unresolved effects.
Refer to [ADR-009](architecture/decisions/ADR-009.md) for rollback and [ADR-010](architecture/decisions/ADR-010.md) for trial admission.
