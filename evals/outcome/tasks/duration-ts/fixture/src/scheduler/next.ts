const MINUTE_MS = 60_000;

/** Epoch ms of the next run after `lastRunMs`, never earlier than `nowMs`. */
export function nextRun(lastRunMs: number, everyMinutes: number, nowMs: number): number {
  const due = lastRunMs + everyMinutes * MINUTE_MS;
  return Math.max(due, nowMs);
}

/** Whether a poll that started at `startedMs` has exceeded its timeout at `nowMs`. */
export function timedOut(startedMs: number, timeoutMinutes: number, nowMs: number): boolean {
  return nowMs - startedMs > timeoutMinutes * MINUTE_MS;
}
