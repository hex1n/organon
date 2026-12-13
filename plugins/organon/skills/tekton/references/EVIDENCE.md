# Evidence

Read the section the situation names: defect closure, independent review, or build and evidence reuse.

## Closing a defect

Close a defect where reproduced. Show failure before and success after through the same entry, inputs and environment. Use project harness notes when available. A different surface, unit test alone or inconclusive run leaves the original defect open. A check passing both versions can protect behavior without reproducing the defect.

Identify intermittent or unavailable reproduction. Revert a change if evidence refutes its hypothesis. Preserve concurrent work.

## Independent review

Follow governing delegation and model
authorization. Use the named reviewer's protocol. If using installed euthyna, read
[its reviewer setup](../../euthyna/SKILL.md#enter-a-fresh-review-context) before
dispatch and [its re-review rule](../../euthyna/SKILL.md#deliver-and-re-review)
before remediation.
Other work is self-reviewed.

## Reusing evidence and retrying

Reuse a healthy process only if its loaded code matches relevant checkout inputs. Include uncommitted source, resources, build settings and resolved dependencies. Establish the match through build provenance or distinguishing behavior. Otherwise start a matching artifact or build the target and prerequisites with valid outputs. Start it when verification needs a service. Honor required clean builds and fresh starts.

Rerun checks invalidated by source, input or environment changes and follow final-version gates. Keep pre-existing or environmental blockers open with receipts. Retry when relevant inputs change or a run tests a new hypothesis. A proven focused check can verify independent claims while a gate stays blocked.

If a finding refutes similar claims, rederive them. Test a suspected shared cause before repairs and verify each finding afterward. Keep independent defects separate.
