import { loadConfig } from './config/load.ts';
import { applyEnv } from './config/env.ts';
import { intervalMetric } from './report/metrics.ts';
import { nextRun, timedOut } from './scheduler/next.ts';
import { readSchedule, saveSchedule } from './cache/store.ts';

/** Next poll time for a pollkit.json config, given the last run. */
export function nextPoll(
  configJson: string,
  lastRunMs: number,
  nowMs: number,
  env: Record<string, string | undefined> = process.env,
): number {
  const cfg = applyEnv(loadConfig(configJson), env);
  return nextRun(lastRunMs, cfg.everySeconds, nowMs);
}

/** Whether a poll started at startedMs should be abandoned now. */
export function shouldAbandon(configJson: string, startedMs: number, nowMs: number): boolean {
  return timedOut(startedMs, loadConfig(configJson).timeoutSeconds, nowMs);
}

/** Cache text to write after a run at runMs. */
export function cacheAfterRun(configJson: string, runMs: number): string {
  return saveSchedule({ intervalSeconds: loadConfig(configJson).everySeconds, lastRunMs: runMs });
}

/** Next poll time from a cache file alone (used at startup before the config is read). */
export function nextPollFromCache(cacheText: string, nowMs: number): number {
  const s = readSchedule(cacheText);
  return nextRun(s.lastRunMs, s.intervalSeconds, nowMs);
}

/** Text served by `pollkit metrics`. */
export function metricsText(configJson: string, env: Record<string, string | undefined> = process.env): string {
  return intervalMetric(applyEnv(loadConfig(configJson), env)) + '\n';
}
