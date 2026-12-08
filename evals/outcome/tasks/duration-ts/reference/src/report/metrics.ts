import type { PollConfig } from '../config/load.ts';

/** Prometheus text line for the poll interval. Name and unit are a public contract: see docs/metrics.md. */
export function intervalMetric(cfg: PollConfig): string {
  return `pollkit_poll_interval_minutes{feed="${cfg.feed}"} ${cfg.everySeconds / 60}`;
}
