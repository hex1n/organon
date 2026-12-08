const PART = /(\d+)([dhms])/g;
const UNIT_SECONDS: Record<string, number> = { d: 86400, h: 3600, m: 60, s: 1 };
const ORDER = 'dhms';

/** Parses a duration (see docs/durations.md) into whole seconds. A bare integer means minutes. */
export function parseDuration(text: string): number {
  const s = text.trim();
  if (/^\d+$/.test(s)) {
    return Number(s) * 60;
  }
  if (!/^(\d+[dhms])+$/.test(s)) {
    throw new Error(`bad duration: ${text}`);
  }
  let total = 0;
  let last = -1;
  for (const [, n, unit] of s.matchAll(PART)) {
    const idx = ORDER.indexOf(unit);
    if (idx <= last) {
      throw new Error(`bad duration: ${text}`);
    }
    last = idx;
    total += Number(n) * UNIT_SECONDS[unit];
  }
  return total;
}

/** Formats whole seconds as "2d 4h", "1h 30m", "1m 30s"; zero is "0m". */
export function formatDuration(seconds: number): string {
  if (seconds === 0) {
    return '0m';
  }
  const parts: string[] = [];
  let rest = seconds;
  for (const unit of ORDER) {
    const size = UNIT_SECONDS[unit];
    const n = Math.floor(rest / size);
    rest -= n * size;
    if (n > 0) {
      parts.push(`${n}${unit}`);
    }
  }
  return parts.join(' ');
}
