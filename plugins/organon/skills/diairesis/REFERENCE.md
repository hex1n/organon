# Diairesis Reference

## Templates

### Index: `slices.md`

```
# <Topic>: implementation slices

- Design: <plan document>; decisions: <ADR or decision IDs>
- Repositories and development branches: <repo → branch @ base commit>
- Status: <n landed / n total>

## Slices

| ID | Goal | Repo | Depends on | Writes | Status |
|---|---|---|---|---|---|
| 01 | <observable behavior> | <repo> | — | <files or globs, build descriptors included> | open |

Next: <first ID with no unlanded dependency>

## Order and hard constraints
<deployment order, migrations, anything that must land before something else, and why>

## Shared conventions
<pointers to the ADRs, plan sections or project rules every slice follows; no restated rules>

## Coverage
| Decision | Slice | Note |
|---|---|---|
| <decision ID or requirement> | <ID, or non-goal> | |
```

### Slice: `slices/NN-<short-name>.md`

```
# Slice NN: <goal>

- Basis: <decision IDs>
- Depends on: <IDs or —>
- Repository / base: <repo>, <development branch> @ <commit>
- Writes: <files and globs>
- Untouched: <entries, interfaces, files this slice must leave as they are>
- Consumes / produces: <interfaces, DTOs, configuration keys with their owners>

## Change
<what changes and why, by behavior; files where they decide the change>

## Behavior
<what callers and data observe after the slice; what stays as it was>

## Verification
| Scenario | Input / action | Expected |
|---|---|---|
| | | |

Commands: `<exact command>` → <expected result>
<known-bad checks, such as a mutation that must fail, when the slice guards a rule>

## Implementation record
<!-- Appended by the implementer; the contract above stays as written. -->
```
