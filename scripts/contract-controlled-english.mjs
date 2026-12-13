// Cross-runtime contract. Keep the default repository gate Node-only.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "../tools/controlled-english/checker.cjs";

const root = new URL("../tools/controlled-english/", import.meta.url);
const read = name => readFileSync(new URL(name, root));
const json = name => JSON.parse(read(name));
const config = json("rules.json");
const cases = json("cases.json");
const manifest = json("manifest.json");
const python = process.platform === "win32" ? "python" : "python3";

function runPython(config, documents) {
  const result = spawnSync(python, ["-B", fileURLToPath(new URL("checker.py", root))], {
    input: JSON.stringify({ config, documents }), encoding: "utf8"
  });
  if (result.error) throw result.error;
  return result;
}

function expectedDiagnostic(file, [rule, line, value, limit]) {
  const common = { profile: manifest.profile, file, rule, line };
  if (rule === "CE-009") return { ...common, term: value };
  return limit === undefined ? common : { ...common, observed: value, limit };
}

assert.equal(config.profile, manifest.profile);
assert.match(manifest.profile, /^1\.\d+\.\d+$/);
if (process.argv.includes("--verify-unicode")) {
  assert.equal(process.versions.unicode, config.unicode, "CI must regenerate the pinned Unicode table");
}
if (process.versions.unicode === config.unicode) {
  const generated = spawnSync(process.execPath, [fileURLToPath(new URL("word-ranges.mjs", root))], { encoding: "utf8" });
  assert.equal(generated.status, 0);
  assert.deepEqual(config.wordRanges, JSON.parse(generated.stdout));
}
assert.ok(cases.length && new Set(cases.map(c => c.id)).size === cases.length);
const documents = cases.map(({ id, source, kind, terms }) => ({ file: id + ".md", source, kind, terms }));
const result = runPython(config, documents);
assert.equal(result.status, 0, "Python rejected the shared corpus");
const other = JSON.parse(result.stdout);
assert.equal(other.length, cases.length);
for (const [i, doc] of documents.entries()) {
  const expected = cases[i].expected.map(row => expectedDiagnostic(doc.file, row));
  const actual = check(config, doc);
  // Never print the potentially faulty diagnostics: a regression could expose prose.
  for (const [name, output] of [["Node", actual], ["Python", other[i]]]) {
    try {
      assert.deepEqual(output, expected);
    } catch {
      throw new Error(name + " disagrees with the oracle: " + cases[i].id);
    }
  }
  assert.deepEqual(actual, other[i]);
}

const invalid = [
  [{ ...config, unicode: "host" }, documents[0]],
  [{ ...config, wordRanges: [] }, documents[0]],
  [{ ...config, wordRanges: [[97, 122], [100, 110]] }, documents[0]],
  [{ ...config, wordRanges: [[10, 0x110000]] }, documents[0]],
  [{ ...config, wordRanges: [[false, 122]] }, documents[0]],
  [{ ...config, profile: "2.0.0" }, documents[0]],
  [{ ...config, rules: {} }, documents[0]],
  [{ ...config, rules: { ...config.rules, "CE-001": { check: "instruction", limit: 0 } } }, documents[0]],
  [config, { ...documents[0], kind: "unknown" }],
  [config, { ...documents[0], terms: { T1: "" } }]
];
for (const [rules, doc] of invalid) {
  assert.throws(() => check(rules, doc));
  const failure = runPython(rules, [doc]);
  assert.equal(failure.status, 1);
  assert.equal(failure.stdout, "");
  assert.equal(failure.stderr.trim(), "Invalid controlled English input");
}

const files = ["PROFILE.md", "cases.json", "checker.cjs", "checker.py", "rules.json"];
assert.deepEqual(Object.keys(manifest.sha256).sort(), files);
const profile = read("PROFILE.md").toString();
assert.deepEqual([...profile.matchAll(/^\| (CE-\d+) \|/gm)].map(m => m[1]), Object.keys(config.rules));
for (const name of files) {
  const digest = createHash("sha256").update(read(name)).digest("hex");
  assert.equal(digest, manifest.sha256[name], "Unexpected bytes in " + name);
}
console.log("PASS: controlled English " + manifest.profile + " — " + cases.length
  + " labeled cases, " + invalid.length + " rejection cases, Node/Python parity and file digests.");
