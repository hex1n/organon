import type { Handler, Res } from './http.ts';

interface Saved {
  res: Res;
  at: number;
}

/**
 * Replays the stored response when a request repeats an Idempotency-Key (docs/api.md).
 * Entries older than `ttlMs` are ignored.
 */
export function idempotent(handler: Handler, ttlMs: number): Handler {
  const seen = new Map<string, Saved>();
  return async (req) => {
    const key = req.headers['idempotency-key'];
    if (!key) {
      return handler(req);
    }
    const hit = seen.get(key);
    if (hit && Date.now() - hit.at < ttlMs) {
      return hit.res;
    }
    const res = await handler(req);
    seen.set(key, { res, at: Date.now() });
    return res;
  };
}
