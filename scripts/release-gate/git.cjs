"use strict";

// Shared Git inputs only. Never read candidate code from the working tree.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const sha = data => createHash("sha256").update(data).digest("hex");

function git(cwd, args, input) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
  return execFileSync("git", ["--no-replace-objects", ...args], {
    cwd, input, maxBuffer: 64 << 20, env: { ...env, GIT_NO_LAZY_FETCH: "1" }
  });
}

function changes(base, head, cwd) {
  for (const rev of [base, head]) {
    assert.match(rev, /^[0-9a-f]{40}$/);
    assert.equal(git(cwd, ["cat-file", "-t", rev]).toString().trim(), "commit");
  }
  const fields = git(cwd, ["diff", "--raw", "--no-abbrev", "--no-renames", "--no-ext-diff",
    "-z", base, head, "--"]).toString().split("\0");
  assert.equal(fields.pop(), "");
  const out = [];
  for (let i=0; i<fields.length; i+=2) {
    const [from,to,prior,next,status] = fields[i].slice(1).split(" ");
    const path = fields[i+1];
    assert(path && !path.includes("\uFFFD"));
    out.push({path, from, to, prior, next, status});
  }
  return out;
}

// A published version cannot name a different tree, even before trust registration.
function checkTag(cwd, head, version) {
  const tag = "v" + version;
  if (!git(cwd, ["tag", "--list", tag]).length) return;
  const trees = git(cwd, ["rev-parse", head + ":plugins/organon", "refs/tags/" + tag + ":plugins/organon"])
    .toString().trim().split(/\s+/);
  assert(trees.length === 2 && trees[0] === trees[1], "Plugin differs from existing tag " + tag);
}

function identities(head, cwd, files) {
  const entries = git(cwd, ["ls-tree","-rz",head]).toString().split("\0").filter(Boolean).map(row=>{
    const [,mode,oid,path] = /^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/u.exec(row);
    assert(!path.includes("\uFFFD"));
    return {mode,oid,path};
  }).sort((a,b)=>Buffer.compare(Buffer.from(a.path),Buffer.from(b.path)));
  const bytes = git(cwd, ["cat-file","--batch"], entries.map(x=>x.oid+"\n").join(""));
  const all = createHash("sha256"), rules = createHash("sha256"), plugin = new Map();
  let offset = 0;
  for (const {oid,path} of entries) {
    const end = bytes.indexOf(10,offset);
    const [actual,kind,len] = bytes.toString("ascii",offset,end).split(" ");
    assert(actual===oid && kind==="blob");
    const data = bytes.subarray(end+1,end+1+Number(len));
    offset = end+Number(len)+2;
    assert(bytes[offset-1]===10 && data.length===Number(len));
    for (const part of [Buffer.from(path),data]) {
      const size = Buffer.alloc(8);
      size.writeBigUInt64BE(BigInt(part.length));
      all.update(size).update(part);
      if (/^(evals\/|scripts\/|architecture\/|tools\/session-filter\/|AGENTS\.md$|MAINTENANCE\.md$)/.test(path))
        rules.update(size).update(part);
    }
    if (path.startsWith("plugins/organon/")) {
      const name = path.slice("plugins/organon/".length);
      if (files && /\/(SKILL\.md|plugin\.json)$/.test(path)) files.set(path, data.toString("utf8"));
      plugin.set(name,sha(data));
      for (let i=name.indexOf("/");i>=0;i=name.indexOf("/",i+1)) plugin.set(name.slice(0,i),null);
    }
  }
  assert(offset===bytes.length && plugin.size>0);
  return {candidate:all.digest("hex"), validation:rules.digest("hex"),
    product:sha(JSON.stringify([...plugin.keys()].sort().map(k=>[k,plugin.get(k)]))),
    manifest:sha(JSON.stringify(entries))};
}

module.exports = { changes, identities, checkTag, sha };
