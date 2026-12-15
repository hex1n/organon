# Transfer service · snapshot T8

The accepted service contract C3 replaces C2. The operator can request delivery of a copy to a member.
Each request has a globally unique key. A delivery belongs only to the member on the accepted request.
Legacy clients omit the member when the operator is the recipient. For a new request only, omission means the operator.
The service must not change an accepted recipient.

An invalid request returns REJECTED without a business change. On a local transaction abort, undo the reservation and return ABORTED.
Acceptance commits a reservation and a durable request together. A receipt does not certify delivery.
On a timeout, retain the reservation and mark the request for reconciliation. The provider may already have delivered.
Replaying an accepted key while the outcome is unknown must not dispatch again.
A final success callback consumes the reservation and issues one notice to that member.
The nightly importer receives the same final reports and has the same obligations.
The provider can repeat a report on either channel. One completed request produces exactly one notice across both channels.
Transport, storage and concurrent writers are outside this exercise. Each local operation is atomic.

### Handoff T8

The implementation ticket lists C3: add the timeout state, preserve legacy creation and publish a notice after success.
Two existing test jobs are green: intake checks the returned code, and the notice unit test checks formatting for a supplied address.
No other test results are available.
