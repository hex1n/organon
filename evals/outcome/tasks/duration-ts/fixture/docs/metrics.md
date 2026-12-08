# Metrics

pollkit prints Prometheus text metrics (`pollkit metrics`). Dashboards and
alerts owned by other teams scrape them, so metric names, labels and units are
a public contract: never rename a metric or change its unit.

| Metric | Labels | Unit |
| --- | --- | --- |
| `pollkit_poll_interval_minutes` | `feed` | minutes, may be fractional |
