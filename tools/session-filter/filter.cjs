"use strict";

const fs = require("node:fs");
const fields = new Set(["id", "source", "project", "time", "runtime", "session", "role", "content"]);
const label = value => typeof value === "string" && value.trim() === value && value.length > 0;
function requireValid(condition) {
  if (!condition) throw new Error("Invalid scope or event");
}

function utc(value) {
  requireValid(typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value));
  const date = new Date(value);
  requireValid(date.toISOString() === (value.length === 20 ? value.slice(0, -1) + ".000Z" : value));
  return date.getTime();
}

// The caller verifies provenance and supplies policy separately from the untrusted rows.
function project(policy, rows) {
  const { source, projects, start, end, fields: keys } = policy;
  requireValid(Object.keys(policy).length === 5 && label(source));
  requireValid(Array.isArray(projects) && projects.length && projects.every(label));
  requireValid(Array.isArray(keys) && keys.length && keys.every(k => fields.has(k)));
  const from = utc(start), to = utc(end);
  requireValid(from < to && Array.isArray(rows));
  const result = [];
  for (const row of rows) {
    requireValid(row.source === source && label(row.project) && label(row.id));
    const time = utc(row.time);
    if (!projects.includes(row.project) || time < from || time >= to) continue;
    const output = {};
    for (const key of keys) {
      requireValid(Object.hasOwn(row, key) && typeof row[key] === "string");
      output[key] = row[key];
    }
    result.push(output);
  }
  return result;
}

if (require.main === module) {
  try {
    requireValid(process.argv.length === 3);
    const result = project(JSON.parse(process.argv[2]), JSON.parse(fs.readFileSync(0, "utf8")));
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch {
    process.exitCode = 2;
  }
}
module.exports = { project };
