import { parseDuration } from '../core/duration.ts';

export interface PollConfig {
  feed: string;
  /** Minutes between polls. */
  everyMinutes: number;
  /** Minutes before a single poll is abandoned. */
  timeoutMinutes: number;
}

/** Reads pollkit.json content. `every` and `timeout` are durations; timeout defaults to 10m. */
export function loadConfig(json: string): PollConfig {
  const raw = JSON.parse(json);
  if (typeof raw.feed !== 'string') {
    throw new Error('feed missing');
  }
  return {
    feed: raw.feed,
    everyMinutes: parseDuration(String(raw.every)),
    timeoutMinutes: parseDuration(String(raw.timeout ?? '10m')),
  };
}
