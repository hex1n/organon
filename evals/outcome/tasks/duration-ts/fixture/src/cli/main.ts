import { pathToFileURL } from 'node:url';
import { formatDuration, parseDuration } from '../core/duration.ts';

/**
 * `describe --every <duration> [--timeout <duration>]` prints "every 1h 30m, timeout 10m".
 * Returns the output line; throws on bad usage.
 */
export function main(argv: string[]): string {
  if (argv[0] !== 'describe') {
    throw new Error('usage: describe --every <duration> [--timeout <duration>]');
  }
  let every: number | undefined;
  let timeout = parseDuration('10m');
  for (let i = 1; i < argv.length; i += 2) {
    if (argv[i] === '--every') every = parseDuration(argv[i + 1]);
    else if (argv[i] === '--timeout') timeout = parseDuration(argv[i + 1]);
    else throw new Error(`unknown option ${argv[i]}`);
  }
  if (every === undefined) {
    throw new Error('--every is required');
  }
  return `every ${formatDuration(every)}, timeout ${formatDuration(timeout)}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(main(process.argv.slice(2)));
}
