import { coerce, type FieldType } from '../fields/registry.ts';

export type Schema = Record<string, FieldType>;
export type Row = Record<string, unknown>;

/** Parses simple CSV (header line, comma-separated, no quoting) and coerces columns by schema. */
export function importRows(csv: string, schema: Schema): Row[] {
  const lines = csv.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  const header = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(',');
    const row: Row = {};
    header.forEach((name, i) => {
      const type = schema[name] ?? 'string';
      row[name] = coerce(type, cells[i] ?? '');
    });
    return row;
  });
}
