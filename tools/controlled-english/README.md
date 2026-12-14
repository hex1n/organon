# Controlled English checkers

Read [PROFILE.md](PROFILE.md) to write or review English agent instructions.
Use [rules.json](rules.json) for the version, source mapping and mechanical limits.
The [Organon gate](../../CONTROLLED-ENGLISH.md#mechanical-checks) uses the Node checker. Installed skills do not load this tool.

## Compare both implementations

From the repository root, run `node scripts/contract-controlled-english.mjs`.
Use Node.js 24 or later and Python 3.9 or later. The command uses `python3` on Unix and `python` on Windows.
Neither implementation needs a package install, network access or the other runtime for normal use.
The separate Controlled English contract job runs on every push and pull request.
It adds `--verify-unicode` to require a matching Unicode build and compare the generated table.

## Check a document

Call `check(config, document)` from `checker.cjs` or `checker.py`.
Supply parsed rule data and a document from the same snapshot.
The Python CLI also accepts a UTF-8 JSON object with `config` and a nonempty `documents` array on standard input.
It returns one array of findings per document. Invalid requests fail the batch.

```js
const { check } = require("./tools/controlled-english/checker.cjs");
const rules = require("./tools/controlled-english/rules.json");
const findings = check(rules, {
  file: "example.md", kind: "instruction", source: "Check the report; wait.",
  terms: { T1: "review target" }
});
```

Use a safe file label and either `instruction` or `description`.
Optional `terms` map public IDs to lowercase ASCII variants, not replacement commands.
Use an uppercase initial followed by uppercase letters, digits, underscores or hyphens for IDs.
Use letters, digits and hyphens in variants. Separate words with one space.
The consumer owns the preferred terms, file selection and severity.

Each finding contains `profile`, `file`, `rule` and a one-based `line`.
Counts add `observed` and `limit`. Variant matches add the ID in `term`.
`MARKUP` indicates an unterminated excluded block. No finding includes source prose.
Treat an invalid configuration as a failed check, not as a clean document.

## Maintain the contract

Label examples in [cases.json](cases.json) before changing the scanner.
Use the same rule snapshot with both implementations. Version 1.0.1 requires `unicode` and `wordRanges`.
Each pair gives inclusive code points in Unicode categories L or N.
To reproduce the table, run `node tools/controlled-english/word-ranges.mjs` with a Unicode 17.0 build.
The contract compares every range on matching builds. Other builds run the labeled cases against the pinned table.
Do not regenerate ranges during checks of user documents.
Each expected row starts with the rule and line. Append the count and limit, or the variant ID.
The `real-arche` sample comes from the opening paragraph of `arche/SKILL.md` in the pre-1.0 history.
Other inputs isolate individual profile boundaries, including the inline-colon discrepancy.

Review changes to the profile, cases and implementations together.
For a new profile revision, update the version and the SHA-256 values in [manifest.json](manifest.json).
Use exact file bytes with LF endings. Run the contract again.
The manifest detects drift, not authenticity. Pin a reviewed source revision separately when copying the bundle.
Distribute the bundle only after the contract passes for that exact commit.
Consumers can update their pinned copies without a plugin release.
Do not download rules at runtime.
