import { parseDuration } from '../core/duration.ts';

export interface PollConfig {
  feed: string;
  /** Seconds between polls. */
  everySeconds: number;
  /** Seconds before a single poll is abandoned. */
  timeoutSeconds: number;
}

/** Reads pollkit.json content. `every` and `timeout` are durations; timeout defaults to 10m. */
export function loadConfig(json: string): PollConfig {
  const raw = JSON.parse(json);
  if (typeof raw.feed !== 'string') {
    throw new Error('feed missing');
  }
  return {
    feed: raw.feed,
    everySeconds: parseDuration(String(raw.every)),
    timeoutSeconds: parseDuration(String(raw.timeout ?? '10m')),
  };
}
