"use strict";

// No runtime dispatch. Compare immutable commits; never read the caller's dirty tree.
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const catalog = require("./catalog.json");
// Union, not an exemption list. Supply both paths of a rename.
function impact(paths) {
  const checks = new Set();
  for (const name of paths) {
    const entry = /^plugins\/organon\/skills\/([^/]+)\/(.+)$/.exec(name);
    if (entry) {
      checks.add(skills.has(entry[1]) ? "behavior:" + entry[1] : "full");
      if (entry[2] === "SKILL.md") checks.add("discovery");
    } else if (/^README(?:\.zh-CN)?\.md$/.test(name)) checks.add("docs");
    else if (/^(scripts\/(?:install-|host-rules|(?:assert|contract)-installation)|MIGRATION\.md)/.test(name)) checks.add("recovery");
    else if (/^(evals\/review-output\.cjs|evals\/codex\/(?:selftest|lib\/check|tasks\/[^/]+\/check)\.cjs|scripts\/assert-(behavior|regression)\.mjs)$/.test(name)) checks.add("replay");
    else checks.add("full");
  }
  return [...checks].sort();
}


const skills = new Set(["investigate","design","implement","review","document-api"]);
const sha = data => createHash("sha256").update(data).digest("hex");
const valid = x => typeof x === "string" && /^[0-9a-f]{64}$/.test(x);
const core = ["design", "implement", "investigate", "review"];

function changes(base, head, cwd) {
  for (const rev of [base, head]) assert.equal(/^[0-9a-f]{40}$/.test(rev), true);
  const git = (...args) => execFileSync("git", ["--no-replace-objects", ...args], {
    cwd, encoding:"utf8", maxBuffer:32 << 20, env:{ ...Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith("GIT_"))), GIT_NO_LAZY_FETCH:"1" }
  });
  for (const rev of [base, head]) assert.equal(git("cat-file","-t",rev).trim(),"commit");
  const fields = git("diff","--raw","--no-abbrev","--no-renames","--no-ext-diff","-z",base,head,"--").split("\0");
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

// This inventory is a conservative lower bound, never permission to omit an old check.
function plan(files, { first=true, outstanding=[], escalations=[] }={}) {
  assert(Array.isArray(files) && Array.isArray(outstanding) && Array.isArray(escalations));
  assert.equal(typeof first, "boolean");
  const triggers = new Map(), changed = new Set(), full = new Set();
  const add = (id, reason) => {
    assert(Object.hasOwn(catalog,id), "unknown capability");
    if (!triggers.has(id)) triggers.set(id,new Set());
    triggers.get(id).add(reason);
  };
  const expand = why => full.add(why);
  const affected=impact(files.map(f=>f.path));
  if (affected.includes("full")) expand("unknown or shared input");
  if (first) expand("no accepted capability baseline");
  if (!files.length && !first) expand("empty or unverified diff");
  for (const reason of escalations) { assert(typeof reason==="string" && reason.trim()); expand(reason); }
  for (const id of Object.keys(catalog)) {
    if (/^S\d\d$/.test(id) || ["engineering","isolation","recovery"].includes(id)) add(id,"release floor");
  }
  const debts=new Map();
  for (const {id,capability} of outstanding) {
    assert(typeof id==="string" && /^[a-zA-Z][\w-]*$/.test(id) && !debts.has(id),"missing or duplicate debt ID");
    assert(typeof capability==="string");
    add(capability,"unresolved obligation: "+id);
    debts.set(id,capability);
  }
  for (const file of files) {
    const {path:p,from,to,status} = file;
    if(status!=="M" || from!==to) expand("added, removed or mode changed: "+p);
    if (/^scripts\/install-/.test(p) && !/^scripts\/install-(plugin|links|agent-tools)\.cjs$/.test(p))
      expand("unclassified installer: "+p);
    if (/^evals\/codex\/tasks\//.test(p) &&
        !/^evals\/codex\/tasks\/(apidiff|refactor|t1|perf|decision|review|sched|apidoc|plan|ledger)\/check\.cjs$/.test(p))
      expand("unclassified evaluator: "+p);
    assert(typeof p==="string" && p && !p.includes("\\") && !p.split("/").some(s=>[".", "..", ""].includes(s)));
    if (!["100644","100755","000000"].includes(from) || !["100644","100755","000000"].includes(to) ||
        !["M","A","D"].includes(status)) expand("unclassified change: "+p);
    const skill = /^plugins\/organon\/skills\/([^/]+)\/(.+)$/.exec(p);
    if (skill && skills.has(skill[1])) {
      const [,owner,part] = skill;
      changed.add(owner);
      for (const [id,row] of Object.entries(catalog)) if (row[0]===owner) add(id,p);
      if (part==="SKILL.md") {
        add("discovery",p);
        if (status!=="M") expand("entry added or removed: "+p);
      }
      if (part==="references/handoff.md") {
        add("S07",p);
        for (const id of ["S01","S02","S03","S04"]) add(id,p);
      }
      if (core.includes(owner)) add("business",p);
      if (part!=="SKILL.md" && !/^references\/[^/]+\.md$/.test(part)) expand("skill helper or unknown dependency: "+p);
      if ((owner==="investigate" && ["SKILL.md","references/research.md"].includes(part)) || /formal|protocol|scope|permission|privacy/.test(part)) expand("trust boundary: "+p);
      if (part==="references/handoff.md") expand("shared handoff: "+p);
    } else if (/^(scripts\/(install|host-rules|plugin-cache|codex-market|.*installation)|MIGRATION\.md$|\.agents\/|\.claude-plugin\/|plugins\/organon\/\.(codex|claude)-plugin\/)/.test(p)) {
      add("recovery",p);
      if (p.includes("market") || p.endsWith("plugin.json")) add("discovery",p);
    } else if (/^(evals\/|scripts\/(assert-|check-|contract-))/.test(p)) {
      add("scoring",p);
      if (/discovery|routes|behavior/.test(p)) add("discovery",p);
      if (/hook|session|permission/.test(p)) expand("trust or isolation: "+p);
      if (!/^(evals\/(behavior|discovery|regression|codex)\/|evals\/(routes\.json|review-output\.cjs)$|scripts\/(assert-regression|assert-behavior|assert-review-findings)\.mjs$)/.test(p)) expand("unclassified evaluator: "+p);
    } else if (!/^README(?:\.zh-CN)?\.md$/.test(p)) {
      expand("policy, shared or unclassified: "+p);
    }
  }
  if (core.filter(k=>changed.has(k)).length>1) expand("shared core behavior");
  if (full.size) for (const id of Object.keys(catalog)) add(id,"full comparison");
  const capabilities = Object.fromEntries([...triggers].sort(([a],[b])=>a.localeCompare(b,"en")).map(
    ([k,v])=>[k,{owner:catalog[k][0],level:catalog[k][1],reasons:[...v].sort()}]));
  const obligations=Object.fromEntries(Object.keys(capabilities).map(id=>[id,id]));
  for(const [id,capability] of debts) obligations["outstanding-"+id]=capability;
  for(const [id,variants] of Object.entries({
    business:["delivery","recovery","contract","defect"],
    discovery:["positive","negative","adjacent","consumer"],
    recovery:["upgrade","broken","disabled","drift","rollback"],
    S07:["accepted","drift","unmapped"]
  })) if(triggers.has(id)) for(const variant of variants) obligations[id+"-"+variant]=id;
  return {affected,obligations, tier:full.size?"G2":[...triggers.values()].some(v=>[...v].some(x=>x!=="release floor"))?"G1":"G0",
    fullReasons:[...full].sort(), capabilities, 
    catalog:sha(JSON.stringify(catalog)), diff:sha(JSON.stringify(files)), research:false};
}

// Arrays have a fixed order. Each component is itself an independently derived SHA-256.
const dimensions = ["reachable","descriptions","runtime","modelEffort","project","prompt","host","permissions","tools","limits","oracle","split"];
function fingerprint(d) {
  assert.deepEqual(Object.keys(d).sort(),[...dimensions].sort());
  assert(dimensions.every(key=>valid(d[key])));
  return sha(JSON.stringify(dimensions.map(key=>[key,d[key]])));
}
function reuse(old, target, raw) {
  if (!Buffer.isBuffer(raw) || !old || !target || old.verified!==true || old.attempt!==1 ||
      old.receipt!==sha(raw) || target.receipt!==old.receipt || !raw.length) return "RETEST";
  for (const x of [old,target]) {
    if (!["development","held-out","regression"].includes(x.split) ||
        x.inputs?.split!==sha(x.split)) return "RETEST";
    if (!["product","candidate","validation","execution"].every(key=>valid(x[key])) ||
        x.dependenciesVerified!==true) return "RETEST";
    try { if (x.execution!==fingerprint(x.inputs)) return "RETEST"; }
    catch { return "RETEST"; }
  }
  if (old.execution!==target.execution) return "RETEST";
  if (old.product!==target.product) return "EQUIVALENCE_REVIEW_ONLY";
  return old.validation===target.validation ? "RECHECK" : "RESCORE";
}
module.exports={changes,plan,fingerprint,dimensions,reuse,sha,valid};
