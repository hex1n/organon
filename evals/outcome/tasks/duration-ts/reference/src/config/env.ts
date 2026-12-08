import type { PollConfig } from './load.ts';

/**
 * Environment overrides. POLLKIT_EVERY replaces `every` from pollkit.json; ops scripts set it
 * to an integer number of minutes (see docs/durations.md).
 */
export function applyEnv(cfg: PollConfig, env: Record<string, string | undefined>): PollConfig {
  const every = env.POLLKIT_EVERY;
  if (every === undefined || every === '') {
    return cfg;
  }
  return { ...cfg, everySeconds: Number(every) * 60 };
}
