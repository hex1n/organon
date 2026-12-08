/** Schedule cache persisted in .pollkit-cache.json. */
export interface CachedSchedule {
  intervalMinutes: number;
  lastRunMs: number;
}

const VERSION = 1;

export function saveSchedule(s: CachedSchedule): string {
  return JSON.stringify({ version: VERSION, intervalMinutes: s.intervalMinutes, lastRunMs: s.lastRunMs });
}

export function readSchedule(text: string): CachedSchedule {
  const raw = JSON.parse(text);
  if (raw.version !== 1) {
    throw new Error(`unsupported cache version ${raw.version}`);
  }
  return { intervalMinutes: raw.intervalMinutes, lastRunMs: raw.lastRunMs };
}
