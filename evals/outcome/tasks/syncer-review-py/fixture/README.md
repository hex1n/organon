# syncer

Copies catalog records from the upstream catalog API into the local SQLite
store used by search. Runs every few minutes; each run resumes from the
checkpoint the previous run saved. Upstream behaviour is described in
[docs/upstream-api.md](docs/upstream-api.md).

Run tests: `python -m pytest`.
