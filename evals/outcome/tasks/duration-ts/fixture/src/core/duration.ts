const PART = /(\d+)([dhm])/g;
const UNIT_MINUTES: Record<string, number> = { d: 1440, h: 60, m: 1 };
const ORDER = 'dhm';

/** Parses a duration (see docs/durations.md) into whole minutes. */
export function parseDuration(text: string): number {
  const s = text.trim();
  if (/^\d+$/.test(s)) {
    return Number(s);
  }
  if (!/^(\d+[dhm])+$/.test(s)) {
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
    total += Number(n) * UNIT_MINUTES[unit];
  }
  return total;
}

/** Formats whole minutes as "2d 4h", "1h 30m", "45m"; zero is "0m". */
export function formatDuration(minutes: number): string {
  if (minutes === 0) {
    return '0m';
  }
  const parts: string[] = [];
  let rest = minutes;
  for (const unit of ORDER) {
    const size = UNIT_MINUTES[unit];
    const n = Math.floor(rest / size);
    rest -= n * size;
    if (n > 0) {
      parts.push(`${n}${unit}`);
    }
  }
  return parts.join(' ');
}
