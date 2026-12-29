import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import release from "./release-check.cjs";
import git from "./release-gate/git.cjs";

const roots = fileURLToPath(new URL("../", import.meta.url));
const cases = fs.readFileSync(path.join(roots, "evals/regression/core.md"), "utf8");
const history = JSON.parse(fs.readFileSync(path.join(roots, "scripts/release-gate/obligations.json")));
for (const id of Object.keys(history.carry)) assert(cases.includes("`" + id + "`"), id);
const select = (...paths) => release.select(paths.map(path => ({path, status:"M", from:"100644", to:"100644"})),
  side => JSON.stringify({version:side === "before" ? "1.0.0" : "1.0.1"}));
const caller = "plugins/organon/skills/document-api/references/caller.md";
const version = "plugins/organon/.codex-plugin/plugin.json";
const formal = "plugins/organon/skills/review/references/formal.md";
assert(!select("README.md").includes("load-both"));
assert(!select(version).some(key=>key.startsWith("task/") || key.startsWith("discovery/")));
assert(select(caller, version).includes("task/document-api"));
assert(!select(caller, version).includes("task/review"));
assert(!select(formal, caller).includes("handoff"));
assert(select("plugins/organon/skills/design/references/handoff.md").includes("handoff"));
assert(!select("tools/repo-gates/README.md").includes("installation"));
assert(!select("architecture/product.md").includes("independent"));
for (const id of ["controls","installation","independent","load-both"])
  assert(select("scripts/baselines.cjs").includes(id), id);
assert(select(formal).includes("independent"));
assert(select("scripts/plugin-cache.cjs").includes("installation"));
assert(select("unknown").includes("scope-review"));
const entry = {path:"plugins/organon/skills/review/SKILL.md",status:"M",from:"100644",to:"100644"};
const meta = "---\nname: review\n---\n";
assert(!release.select([entry], side=>meta + side).includes("discovery/review"));
assert(release.select([entry], side=>meta.replace("review",side)).includes("discovery/review"));
const retired = "plugins/organon/skills/review-sessions/";
const removal = release.select(["SKILL.md","agents/openai.yaml"].map(p =>
  ({path: retired + p, status:"D", from:"100644", to:"000000"})), () => assert.fail());
assert(removal.includes("independent") && removal.includes("discovery/review-sessions"));
assert(!removal.includes("task/review-sessions"));
const added = release.select([{path:"plugins/organon/skills/new-skill/SKILL.md",status:"A"}]);
assert(added.includes("task/new-skill") && added.includes("discovery/new-skill"));

const plan = {head:"h",base:"b",version:"v",product:"p",policy:"r",checks:["engineering","privacy"]};
const draft = release.template(plan);
const text = JSON.stringify(draft,null,2);
assert.deepEqual(release.parseRecord("\uFEFF" + text.replaceAll("\n","\r\n")),draft);
assert.throws(() => release.parseRecord(text.replace("{",'{\n  "head": "duplicate",')), /unique/);
const assess = () => release.assess(plan,draft,roots).state;
assert.equal(assess(),"PENDING");
for (const row of Object.values(draft.checks))
  Object.assign(row,{state:"PASS",evidence:"evals/regression/core.md",sha256:git.sha(cases)});
assert.equal(assess(),"READY_FOR_REVIEW");
draft.checks.engineering.evidence = path.join(roots,"evals/regression/core.md");
assert.equal(assess(),"PENDING");
draft.checks.engineering.evidence = "evals/regression/core.md";
draft.checks.engineering.sha256 = git.sha("changed");
assert.equal(assess(),"PENDING");
draft.checks.privacy.state = "FAIL";
assert.equal(assess(),"FAIL");
draft.head = "another commit";
assert.throws(assess,/Stale/);
console.log("PASS: release scope, historical coverage, failure priority and evidence drift");
