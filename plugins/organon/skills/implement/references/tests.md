# Tests

Read before writing or changing tests. Also read before judging structural checks, test doubles or reduced contexts such as slices.

## Writing tests

A test is an oracle: it goes red for the real reason. See a new or changed
test fail without the change it covers, in either order of writing.

- **Real core, faked boundaries.** Execute the real logic under test. Fake only data boundaries (external data access, clocks and calendars, configuration). Back each fake with a captured real fact. Make data-reading fakes fail on unprepared input. An empty default return fakes a kill.
- **Real values.** Assert exact amounts, counts and order, and error codes instead of messages. Compare each business store with its expected final state. Sort consistently and omit non-business timestamps. Non-null checks and call counts alone do not establish the result.
- **Failure boundaries.** Check each affected store at the failure point and after recovery.
  Where the contract requires rollback or no change, compare with the state before the operation.
  After acceptance, check retained obligations before retry or reconciliation. Verify external effects separately from local state.
- **The owning boundary.** Give each contract one owning test at the strongest boundary. Test another layer only for risks the owner cannot reach, such as transport or lifecycle. Extend the owner's table case or shared fixture and merge duplicated setup. Test through the production boundary. Move tests that need a nonproduction export, flag, wrapper or hook there when you touch them. A documented tool self-test entry or export is a production boundary.

  Delete production code left with only test callers by this change, together with those tests.
- **Behavior over implementation.** Before landing, rewrite tests that break on behavior-preserving refactors at the owning boundary. Assert details only for contractual behavior. Examples include observable call order or a user-facing key, byte or path best guarded by a cheap source check. Keep existing implementation-shaped tests until you name the contract they fail to guard.
- **Real samples.** When a real data source exists, survey target existence, count and distribution before deriving expectations. Choose one real sample with its complete record set and prior state. Do not alter values or combine samples. Trace every fixture value to a named real record or stated derivation. If real data cannot distinguish a fault, report that limitation instead of inventing data.
- **Test docs.** Limit method docs to shape construction, expected value sources and why a real sample cannot produce the shape. Omit design arguments and review history.

## Derive business expectations

Search decision records with the consumer's terms and the producer's field names.
Read the rule, its exceptions and the relevant history before declaring a gap.
Match the operation, version, units and event to the requirement. A related operation gives a hypothesis, not authority.
Separate what the contract requires from what the code does.

For each disputed result, work backwards from the assertion. Calculate both predictions independently of the code under test.
If they agree, change the input until the observed values differ. Put that case in the test.
Keep the distinguishing cases within the requested limits by grouping related inputs.

- For an initial state, distinguish a calculation default from the value stored for the next operation.
- For a sequence, derive each input from the previous result. Compare histories with the same visible state but different retained facts.
- For a conversion, try both orders near a boundary. Check where lost precision changes a later decision.

If rules disagree, show the shortest reachable example and what each rule predicts.
Test the governing requirement even if the current code might fail.
If authority is unclear, test the common obligations and identify the decision that would settle the difference.
Do not accept either result merely to make the test pass.

## Checking the oracle

Derive the assertion from the contract. For a structural check, identify the
required roles and relationships, then try a relevant change that preserves them.
If the check rejects incidental naming, syntax or layout, narrow it to the
required property. A spelling or representation is fixed only when the contract
fixes it. Accept a dependency-direction change by the module-level reference
graph, re-exported after the change, not by type names.

At deciding test-double or reduced-context boundaries, preserve behavior selection and data semantics. Check competing implementations, lifecycle and interception, identity creation, order, normalization, replaced or retained fields, and transaction effects. Identify what the substitution removes. Use the real boundary if the substitute cannot preserve the test condition. Identify unavailable semantics.

If isolated tests bypass the connection, try a wrong key or an ignored result through the real caller.
If the error escapes, leave that claim open until a check distinguishes it.

Run the same assertions against a plausible defect and a valid alternative through the real entry.
Verify that only the defect fails for the predicted reason.
Save the source, inputs and controls in the task folder `.scratch/YYYYMMDD-task-name/`.
