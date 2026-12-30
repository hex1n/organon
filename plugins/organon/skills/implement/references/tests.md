# Tests

## Writing tests

Derive expectations independently of the implementation.
For a defect, [reproduce it at the affected boundary](evidence.md#closing-a-defect). A behavior-preserving refactor can pass the same checks before and after.

- **Real core, faked boundaries.** Execute the real logic under test. Fake only data boundaries (external data access, clocks and calendars, configuration). Ground fakes in the contract or verified observations. Make data-reading fakes fail on unprepared input. An empty default return fakes a kill.
- **Real values.** Assert exact amounts, counts and order, and error codes instead of messages. Compare each business store with its expected final state. Sort consistently and omit non-business timestamps. Non-null checks and call counts alone do not establish the result.
- **Failure boundaries.** Check each affected store at the failure point and after recovery.
  For required rollback or no change, assert zero diff from each affected store's prior state.
  After acceptance, check retained obligations before retry or reconciliation. Verify external effects separately from local state.
- **The owning boundary.** Give each contract one owning test at the strongest boundary. Test another layer only for risks the owner cannot reach, such as transport or lifecycle. Extend the owner's table case or shared fixture and merge duplicated setup. Test through the production boundary. Move tests that need a nonproduction export, flag, wrapper or hook there when you touch them. A documented tool self-test entry or export is a production boundary.

  Before [retirement](refactoring.md#verify-the-targets-and-remove-obsolete-paths), check documented and external callers. Transfer coverage of retained duties even when only test callers remain in the tree.
- **Behavior over implementation.** Before landing, rewrite tests that break on behavior-preserving refactors at the owning boundary. Assert details only for contractual behavior. Examples include observable call order or a user-facing key, byte or path best guarded by a cheap source check. Keep existing implementation-shaped tests until you name the contract they fail to guard.
- **Inputs.** Construct minimal cases from the contract. Use authorized, representative samples when a claim depends on real history, distribution or compatibility. Preserve related state and distinguish observed values from constructed ones. Report limits when evidence is unavailable.
- **Test docs.** Explain non-obvious inputs and expected values.

## Derive business expectations

For a disputed requirement, check the rule, its exceptions and relevant decisions using caller and producer terminology.
Match the operation, version, units and event to the requirement. A related operation gives a hypothesis, not authority.
Separate what the contract requires from what the code does.

If a result is disputed or depends on the data source or calculation order, start from the consumer's assertion.
Derive the expected result from the rule. Predict the alternative for the same reachable input independently of the implementation.

If both agree, find a case that distinguishes them at the precision the consumer observes.
Test that case. If you cannot find one, justify equivalence or state what remains unverified.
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

Check that changed tests reject the relevant defect and accept valid alternatives for the right reasons.
Use existing evidence where sufficient. Preserve only the authorized details needed for reproducing a disputed result or a required record.
