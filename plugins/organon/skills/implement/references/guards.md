# Guards

Establish each guard's real entry, owner and oracle. Before relaxing it, trace the original failure or protected outcome.

- **Real entry:** identify the production path that delivers the illegal shape. Neither theoretical absence nor a missing sample value establishes a production path. A model, database or upstream constraint may exclude it.
- **Owner:** identify the database, model or constructor, input boundary or module that owns the invariant. Establish which operations the guard can reject or skip and which obligations remain on either branch. Reuse upstream invariants. If a guard only synchronizes parallel maps, parameters or indexes, merge them into one type that excludes contradictions. Keep backfill, migration and repair equalities in SQL, deployment checks or a one-off gate, off the business path.
- **Oracle:** use a production-reachable case whose test fails without the guard or with the wrong error code. Before removal or relaxation, show that the entry disappeared or the owner enforces the rule. Confirm the owning test still passes on required behavior.

Reject unsupported new guards. Keep existing protections until removal is justified.
Report the evidence and ask the user about unresolved policy choices.
