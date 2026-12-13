# Controlled English for agent instructions

Use this profile for English procedures and descriptions. It adapts
[ASD-STE100 Issue 9](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf).
The CE identifiers belong to this project. A successful check does not establish STE compliance.

## Writing and review

Use the source mappings and limits in [rules.json](rules.json).
A section reference identifies guidance, not a claim of full coverage.

| ID | Requirement | Verification |
| --- | --- | --- |
| CE-001 | Limit each procedural sentence to 20 words. | Count |
| CE-002 | Limit each descriptive sentence to 25 words. | Count |
| CE-003 | Give each descriptive paragraph one topic and at most six sentences. | Count and review the topic |
| CE-004 | Give one action per instruction unless actions must occur together. | Review |
| CE-005 | Use active commands. Name the object. If duties differ, name each actor. | Review |
| CE-006 | If a condition changes an action, put the condition first. | Review |
| CE-007 | For prohibitions, use “Do not”. | Review |
| CE-008 | Separate actions from explanations. Specify failure handling. Keep required steps out of notes. | Review |
| CE-009 | Use one term per concept. Check meaning, part of speech and technical usage against the dictionary. | Flag configured variants, then review |
| CE-010 | Preserve identifiers, paths, protocol values, commands, quotations, localized examples and discovery metadata. | Compare originals |
| CE-011 | Do not use semicolons in prose. | Scan visible text |
| CE-012 | Use lists for alternatives, independent conditions and long sequences. | Review |
| CE-013 | Write complete clauses. Avoid abbreviated conditions and verb forms that end in “-ing”. | Review |
| CE-014 | Preserve authority, scope, exceptions, stop conditions and required evidence. | Compare decisions on both runtimes |

If a shorter sentence changes a decision, retain the original meaning. Revise the wording again.
Keep authorization for each external action separate. Do not infer permission for the next action.
For a behavior change, follow the consumer's acceptance procedure on Codex and Claude Code.
Verify expected decisions independently of the checker results.

## Mechanical scope

The caller selects instruction or description mode. In mixed references, review each instruction against CE-001.
Scope the terminology map to the concept under review. A flagged variant does not authorize replacement.
The caller selects English prose. Do not apply English word limits to translated instructions.

- Blank lines and new list items separate paragraphs. A wrapped line continues the current paragraph.
- A vertical list starts new counts for its items. An inline colon does not end a sentence.
- A period, question mark or exclamation mark before whitespace ends a sentence. Count a final fragment too.
- Count whitespace tokens with a letter or number. Use the inclusive Unicode 17.0 letter and number ranges in `rules.json`.
  Count a hyphenated term as one unit.
- Count simple inline code, paired double quotes, link labels and parenthetical text as one unit each.
- Count each empty double-quoted pair as one literal. Check prose between separate literals.
- Check visible link labels and parentheses for variants and semicolons. Exclude code, quoted literals and link destinations.
- Skip initial YAML, ATX headings, pipe-prefixed rows, fenced code and the shared derived-view block.
- Report an unclosed block at its opening line. Report prose findings at the first line of the paragraph or item.

These Markdown conventions approximate section 8. Review nested markup, abbreviations, ambiguous sentence boundaries and counts near a limit manually.
The checkers do not classify grammar, certify vocabulary or compare the meaning of two revisions.
