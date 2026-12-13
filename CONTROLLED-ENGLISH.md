# Organon Controlled English

For English instructions in all Organon skills, follow the [shared profile](tools/controlled-english/PROFILE.md).
It does not apply to user requests or generated answers.
Preserve localized discovery examples and skill descriptions.
For a rewrite, [test affected decisions on both runtimes](MAINTENANCE.md#behavioral-trials).

## Project terminology

The last column lists specific variants to flag in prose. Separate variants with commas.
Do not replace a different concept merely because it has a similar name.

| Preferred term | Meaning | Avoid |
|---|---|---|
| candidate | The exact artifact under review | review object, review target |
| reviewer | An independent participant who assesses the candidate | review agent, assessor |
| digest | The SHA-256 value for the exact candidate bytes | hash, hashes, checksum |
| review ledger | The parent record of review attempts and decisions | review log, review journal |
| receipt | Evidence of one invocation attempt, not proof of a verdict | invocation slip |
| upper bound | A limit that the actual value cannot exceed under stated conditions | upper ceiling |
| closest alternative | The strongest other choice under the same requirements | runner-up, losing card |

## Mechanical checks

Run `node scripts/assert-controlled-english.cjs` or `node scripts/gate.mjs`.
Use `--self-test` on the first command to verify project policy.
For a shared profile change, run the [cross-runtime contract](tools/controlled-english/README.md#compare-both-implementations).

Check Markdown recursively under `plugins/organon/skills/`, except test fixtures in `tests/`.
Use instruction mode for each `SKILL.md` and the revision procedure (`REVISION.md`).
Use description mode for other references, templates and adapters. Review embedded instructions against CE-001.
The gate rejects excess sentence lengths, listed variants, semicolons and unclosed blocks.
Review CE-003 paragraph counts manually in mixed references. These notices do not block the gate.
