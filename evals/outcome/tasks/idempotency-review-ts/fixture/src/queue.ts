export interface Job {
  id: string;
  userId: string;
  kind: string;
  input: string;
}

export class JobQueue {
  readonly jobs: Job[] = [];
  private seq = 0;
  private readonly limit: number;

  constructor(limit: number) {
    this.limit = limit;
  }

  /** Returns the new job id, or undefined when the queue is full. */
  push(userId: string, kind: string, input: string): string | undefined {
    if (this.jobs.length >= this.limit) {
      return undefined;
    }
    const id = `job-${++this.seq}`;
    this.jobs.push({ id, userId, kind, input });
    return id;
  }
}
