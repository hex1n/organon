import { importRows, type Schema } from '../import/rows.ts';

const SCHEMA: Schema = { id: 'string', opened: 'int', sla: 'duration', closed: 'int' };

/**
 * Ids of tickets that breached their SLA. Columns: id, opened (epoch ms), sla (duration),
 * closed (epoch ms, 0 = still open; open tickets are measured against nowMs).
 */
export function slaBreaches(csv: string, nowMs: number): string[] {
  const rows = importRows(csv, SCHEMA);
  return rows
    .filter((r) => {
      const end = (r.closed as number) || nowMs;
      const elapsedMinutes = (end - (r.opened as number)) / 60_000;
      return elapsedMinutes > (r.sla as number);
    })
    .map((r) => r.id as string);
}
