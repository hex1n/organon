# pollkit

Polls feeds on a schedule, imports their rows and reports SLA breaches.
TypeScript run directly by Node (type stripping): no build step, no
dependencies. Requires Node 22.6+ (on 22.6-22.17 run with
`--experimental-strip-types`).

Run tests: `npm test`.

Durations are written like `90`, `45m`, `1h30m` or `2d`; see
[docs/durations.md](docs/durations.md). They appear in `pollkit.json`, in
import schemas and on the command line.
