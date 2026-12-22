# Migration to Organon 1.0

Keep the original request, scope and authority. Do not register old names as aliases.
Use `$organon:` in Codex and `/organon:` in Claude Code. Use the selected entry with the instruction below.
The maintainer owns each route until a consuming project confirms the replacement.

| Prior entry | 1.0 entry | Required intent |
|---|---|---|
| arche | design | Choose a design from first principles |
| diairesis | Retired | Use design for an implementation plan. It no longer generates indexed implementation slices. |
| dokimasia | review | Review a plan formally, read-only, with digest, receipts and ledger |
| euthyna | review | Assess technical risk and disclose independence limits without granting clearance |
| historia | investigate | Investigate a cause without fixing it |
| horos | document-api | Document HTTP and RPC contracts for callers |
| ichnos | design | Record a settled decision, without reopening it |
| kybernesis, review-sessions | Retired | No replacement skill. Remove explicit calls from saved prompts. |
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
The plugin no longer registers a Stop hook. A project that relied on `docs/tools/run-agent-gates.mjs`
must enable the [repository gates tool](tools/repo-gates/README.md) before upgrading. Tool installation no longer manages global instructions.
Before upgrading, move any personal rules that still point to USER-AGENT-RULES.md to a host-owned file.
The plugin does not collect live history. Removing the session review entry leaves the standalone filter and privacy checks intact.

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
only in a separate development environment. Check the preview before adding `--apply`.
The installer refuses to replace another market. Do not register a development checkout as a release.
Claude Code keeps its existing marketplace. Check each version against its own skill inventory. The current checkout has five skills.

For release distribution, run the current packager **after** recording the release in the registry:

```sh
node scripts/codex-market.cjs /path/to/verified-release-checkout /path/to/new-export
```

Use a new directory outside all development checkouts. The command does not install or publish anything.
It copies the verified plugin and generates the Codex `organon` marketplace. Distribute the entire directory, including `.agents`.
For this Git-free export, `--identity --json` reports `source: "export"` and the revision matched by the registered digest.
This verifies the release payload, not a Git history or a signature.

Use a clean Codex home for the first release installation. Keep the export outside your checkout.
Run the installer from this checkout with the same export on both calls.

```sh
node scripts/install-plugin.cjs --runtime=codex --source=/path/to/new-export
node scripts/install-plugin.cjs --runtime=codex --source=/path/to/new-export --apply
```

Keep that directory in place. Omit `--source` to check or refresh the registered export.
To upgrade, supply the new verified export explicitly. A version number alone cannot identify it.
A missing, ambiguous, disabled or unverified registration must be resolved before switching.
The installer checks the Codex cache or Claude runtime after applying. Confirm the expected skills and hook state in a fresh session.

### Isolated Codex experiments

Use a fresh home and a neutral working directory for each Codex command. Preview without `--apply`.

```sh
node scripts/install-plugin.cjs --experiment --apply -- codex plugin list --json
```

On Windows use the native `codex.exe` path where a shell shim would be used.
Add `--source=/absolute/path/to/export` before `--` to test a release. The default tests the current checkout.
The installer starts the program after verification and removes the temporary home and working directory on exit.
Use absolute paths for inputs and save any needed results outside those directories.
The child inherits environment variables. It has no copy of your usual Codex settings or cache.
Use trusted commands only. Files outside these directories remain accessible with your normal permissions.

### Isolate historical checkouts

Use `organon@organon` for daily work and `organon@organon-dev` for development.
Keep only one identity in each Codex home. Use a separate profile with independent configuration and caches
for historical checkouts. Never point that profile at the daily cache or open old tags in the daily client.
A Git switch alone does not refresh the cache. A later `plugin/list` scan can replace installed bytes
because older commits still advertise the daily market name. Check the actual skill paths after any accidental scan.

### Retire the legacy Codex market

The snapshot installer is retired. Its old registration blocks installation; leftover hook records alone do not.
Use a neutral working directory. Back up the prior registration, enabled state, snapshot and cache.
Verify the replacement's source and digest before removing anything. Stop on an unexpected or disabled registration.

1. Remove only the retired plugin with `codex plugin remove organon@organon-pinned`.
   Then remove its market with `codex plugin marketplace remove organon-pinned`. Skip steps already completed.
2. If the verified `organon` market is already registered, reuse it. Otherwise register the release directory as above.
   Install `codex plugin add organon@organon`. Do not grant new hook permissions.
3. Check `node scripts/assert-installation-state.cjs --identity --json`, one enabled plugin and the loaded paths for the selected release.
   A matching Git checkout outside the registry reports DEVELOPMENT even when its market is named `organon`.
   Confirm the other runtime did not change. Only then retire the old snapshot.
4. If a step fails, inspect the current registration before retrying. Undo only this migration's changes.
   Restore the old market from the saved snapshot with the native client, restore the plugin and verify the previous bytes.

### Release evidence

The historical reference is 00db8d6. See [versioned baselines](evals/regression/README.md) for the shipping arm. Historical P2/P3 harnesses belong to 4871e9d.
Inventory active jobs, configuration and external callers before switching.
Unknown ownership, mixed roots or unverified activation blocks switching.
Keep the registered checkout intact. Back up both registrations, caches, records and enabled states.
Use a separate pinned checkout. Resolve legacy skill links as described above before switching.
Stop if the runtimes cannot be switched independently or if a disabled plugin would be enabled.

1. Use the verified Codex release export above. Retire any legacy market first.
2. Stop. Verify the registered source and version, cache bytes, enabled state and expected entries in a fresh session.
   Confirm that the other runtime still matches its backup. CLI success alone is insufficient.
3. Only after verification use `--runtime=claude`. Check the actual loaded folder, not just the recorded version.
   Skip absent runtimes. Run combined checks only after both have switched.
4. On any failure or uncertainty stop and restore both registrations, caches, records and enabled states from backup.
   Verify the prior sources and entries in new sessions. Record recovery time and unresolved effects.
Refer to [ADR-009](architecture/decisions/ADR-009.md) for rollback and [ADR-010](architecture/decisions/ADR-010.md) for trial admission.
