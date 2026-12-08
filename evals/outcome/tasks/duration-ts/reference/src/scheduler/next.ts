const SECOND_MS = 1000;

/** Epoch ms of the next run after `lastRunMs`, never earlier than `nowMs`. */
export function nextRun(lastRunMs: number, everySeconds: number, nowMs: number): number {
  const due = lastRunMs + everySeconds * SECOND_MS;
  return Math.max(due, nowMs);
}

/** Whether a poll that started at `startedMs` has exceeded its timeout at `nowMs`. */
export function timedOut(startedMs: number, timeoutSeconds: number, nowMs: number): boolean {
  return nowMs - startedMs > timeoutSeconds * SECOND_MS;
}
