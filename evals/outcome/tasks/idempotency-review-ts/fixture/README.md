# jobsvc

HTTP API that accepts batch jobs (`POST /jobs`) and puts them on the job queue.
TypeScript run directly by Node (type stripping): no build step, no
dependencies. Requires Node 22.6+.

- API contract for clients: [docs/api.md](docs/api.md)
- How it runs in production: [docs/deploy.md](docs/deploy.md)

Run tests: `npm test`.
