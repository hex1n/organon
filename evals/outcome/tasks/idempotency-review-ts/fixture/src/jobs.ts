import type { Handler } from './http.ts';
import type { JobQueue } from './queue.ts';

export function submitJob(queue: JobQueue): Handler {
  return async (req) => {
    const b = req.body as { kind?: unknown; input?: unknown } | null;
    if (!b || typeof b.kind !== 'string' || typeof b.input !== 'string') {
      return { status: 400, body: { error: 'kind and input are required strings' } };
    }
    const id = queue.push(req.userId, b.kind, b.input);
    if (id === undefined) {
      return { status: 503, body: { error: 'queue full' } };
    }
    return { status: 202, body: { jobId: id } };
  };
}
