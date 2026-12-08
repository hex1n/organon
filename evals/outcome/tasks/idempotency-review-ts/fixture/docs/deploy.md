# Deployment

jobsvc runs as 3 replicas behind a round-robin load balancer; a client's
retries usually reach a different replica than the first attempt. Replicas are
restarted on every deploy.

State that must outlive a request is kept in the shared key-value store
(`KvStore`, Redis in production; `MemoryKv` in tests and local runs). Nothing
in process memory survives a deploy or is seen by the other replicas.

Configuration comes from `src/config.ts`.
