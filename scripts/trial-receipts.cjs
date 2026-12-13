// The caller keeps the returned manifest digest outside the run directory.
// Never write a new result over an old one or infer success from a partial run.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { sha } = require("./trial-launch.cjs");

function safeDir(dir) {
  const s = fs.lstatSync(dir);
  assert(s.isDirectory() && s.uid === process.getuid() && !(s.mode & 0o077));
  assert.equal(fs.realpathSync(dir), dir);
}

function read(dir, name) {
  assert(/^[a-z][a-z0-9-]*\.json$/u.test(name));
  const file = path.join(dir, name);
  const s = fs.lstatSync(file);
  assert(s.isFile() && s.nlink === 1 && s.uid === process.getuid() && !(s.mode & 0o077));
  return fs.readFileSync(file);
}

function verifyOne(dir, anchor) {
  safeDir(dir);
  const bytes = read(dir, "manifest.json");
  assert.equal(sha(bytes), anchor, "Manifest digest mismatch");
  const manifest = JSON.parse(bytes);
  assert.equal(manifest.run, path.basename(dir));
  assert.deepEqual(fs.readdirSync(dir).sort(), ["manifest.json", ...manifest.files.map(f => f.name)].sort(),
    "Unexpected evidence set");
  for (const f of manifest.files) {
    const b = read(dir, f.name);
    assert(b.length === f.bytes && sha(b) === f.sha256, "Changed artifact: " + f.name);
  }
  return manifest;
}

function verify(dir, anchor, requireTip = false) {
  const current = verifyOne(dir, anchor);
  const seen = new Set([current.run]);
  let ref = current.previous;
  while (ref !== null) {
    assert(/^preflight-[A-Za-z0-9]{6}$/u.test(ref.run) && !seen.has(ref.run));
    seen.add(ref.run);
    ref = verifyOne(path.join(path.dirname(dir), ref.run), ref.digest).previous;
  }
  if (requireTip) {
    assert.deepEqual(fs.readdirSync(path.dirname(dir)).sort(), [...seen].sort(),
      "Expected the current unbroken chain; inspect newer or incomplete runs");
  }
  return current;
}

function begin(parent, previous = null) {
  assert.equal(fs.realpathSync(parent), parent);
  if (previous) {
    assert(/^preflight-[A-Za-z0-9]{6}$/u.test(previous.run));
    verify(path.join(parent, previous.run), previous.digest, true);
  } else assert.equal(fs.readdirSync(parent).length, 0, "Use --after with the latest evidence anchor");
  const dir = fs.mkdtempSync(path.join(parent, "preflight-"));
  safeDir(dir);
  const files = [];
  let closed = false;
  const write = (name, value) => {
    const b = Buffer.from(JSON.stringify(value) + "\n");
    fs.writeFileSync(path.join(dir, name), b, { mode: 0o600, flag: "wx", flush: true });
    assert(read(dir, name).equals(b), "Evidence read-back failed");
    return { name, bytes: b.length, sha256: sha(b) };
  };
  const save = (name, value) => {
    assert(!closed && name !== "manifest" && /^[a-z][a-z0-9-]*$/u.test(name));
    files.push(write(name + ".json", value));
  };
  function seal(status) {
    assert(!closed && ["passed", "failed"].includes(status));
    closed = true;
    const run = path.basename(dir);
    const { sha256: digest } = write("manifest.json", { run, status, previous, files });
    verify(dir, digest, true);
    return { run, digest, status };
  }
  return { dir, save, seal };
}

module.exports = { begin, verify };
