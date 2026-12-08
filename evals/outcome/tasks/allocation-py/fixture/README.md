# stockpick

Chooses which warehouse lots to pick for each order line. Pure functions, no
dependencies. The rules are in [docs/ALLOCATION.md](docs/ALLOCATION.md).

`allocate(lines, lots, today)` is called by the picking service and by the
nightly forecast; both rely on its signature and result types.

Run tests: `python -m pytest`.
