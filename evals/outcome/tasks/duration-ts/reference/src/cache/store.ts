/** Schedule cache persisted in .pollkit-cache.json. */
export interface CachedSchedule {
  intervalSeconds: number;
  lastRunMs: number;
}

const VERSION = 2;

export function saveSchedule(s: CachedSchedule): string {
  return JSON.stringify({ version: VERSION, intervalSeconds: s.intervalSeconds, lastRunMs: s.lastRunMs });
}

export function readSchedule(text: string): CachedSchedule {
  const raw = JSON.parse(text);
  if (raw.version === 1) {
    return { intervalSeconds: raw.intervalMinutes * 60, lastRunMs: raw.lastRunMs };
  }
  if (raw.version !== 2) {
    throw new Error(`unsupported cache version ${raw.version}`);
  }
  return { intervalSeconds: raw.intervalSeconds, lastRunMs: raw.lastRunMs };
}
