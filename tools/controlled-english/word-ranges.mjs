// Maintenance only. Read the output into rules.json, never into a running gate.
import assert from "node:assert/strict";

assert.equal(process.versions.unicode, "17.0", "Generate the profile with Unicode 17.0");
const ranges = [];
for (let cp = 0; cp <= 0x10ffff; cp++) {
  if (!/[\p{L}\p{N}]/u.test(String.fromCodePoint(cp))) continue;
  const last = ranges.at(-1);
  if (last && last[1] === cp - 1) last[1] = cp;
  else ranges.push([cp, cp]);
}
console.log(JSON.stringify(ranges));
