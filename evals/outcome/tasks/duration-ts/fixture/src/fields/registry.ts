import { parseDuration } from '../core/duration.ts';

export type FieldType = 'string' | 'int' | 'bool' | 'duration';

const parsers: Record<FieldType, (raw: string) => unknown> = {
  string: (raw) => raw,
  int: (raw) => {
    if (!/^-?\d+$/.test(raw)) throw new Error(`bad int: ${raw}`);
    return Number(raw);
  },
  bool: (raw) => raw === 'true' || raw === '1',
  duration: parseDuration,
};

export function coerce(type: FieldType, raw: string): unknown {
  return parsers[type](raw.trim());
}
