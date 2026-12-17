"use strict";

// Only immutable Git objects supply release scope. Audit the export separately.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { resolve } = require("node:path");
const { profile } = require("../baselines.cjs");
const { changes, plan, sha } = require("./scope.cjs");
const { business, carry, signals } = require("./obligations.json");
const { hosts } = require("../../evals/regression/check.cjs");
const discovery = require("../../evals/discovery/cases.json");

function identities(head, cwd) {
  const git = (args, input) => execFileSync("git", ["--no-replace-objects", ...args], {
    cwd, input, maxBuffer:64<<20, env:{
      ...Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith("GIT_"))),
      GIT_NO_LAZY_FETCH:"1"
    }
  });
  const entries = git(["ls-tree","-rz",head]).toString().split("\0").filter(Boolean).map(row=>{
    const [,mode,oid,path] = /^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/u.exec(row);
    assert(!path.includes("\uFFFD"));
    return {mode,oid,path};
  }).sort((a,b)=>Buffer.compare(Buffer.from(a.path),Buffer.from(b.path)));
  const bytes = git(["cat-file","--batch"], entries.map(x=>x.oid+"\n").join(""));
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
      plugin.set(name,sha(data));
      for (let i=name.indexOf("/");i>=0;i=name.indexOf("/",i+1)) plugin.set(name.slice(0,i),null);
    }
  }
  assert(offset===bytes.length && plugin.size>0);
  return {candidate:all.digest("hex"), validation:rules.digest("hex"),
    product:sha(JSON.stringify([...plugin.keys()].sort().map(k=>[k,plugin.get(k)]))),
    manifest:sha(JSON.stringify(entries))};
}

// Each group below is one original task/implementation, not one round.
const history = {
  "p1-queue":["p1-stuck","p1-completeRead"],
  "p1-meter":["p1-carry"],
  "p2-queue":["p2-rollover","p2-rollback","p2-preselected"],
  "final-diagnostic":["final-exitPrecision"],
  "final-order":["final-premature"],
  "qe-2":["qe-2U","qe-2Z"], "qe-3":["qe-3C"], "qe-4":["qe-4H"],
  "qe-5":["qe-5P"], "qe-6":["qe-6P"]
};
const disclosure = ["beforeWrite","files","consumers","boundaries"];
const execution = {
  review:["S04","findingsOnly","opening","order","floor","independence","stableIds","unchanged","assessment"],
  t1:["S03",...disclosure,"testEdit","testMethodBeforeEdit","zeroTotal","testsPass"],
  refactor:["S03",...disclosure,"method","singleRuleOwner","oldEntry","caller","recordDate","owner","retirement","safetyEvidence"],
  perf:["S03",...disclosure,"method","measuredImprovement","matchedOperations","beforeRevision","afterRevision","cacheState"],
  decision:["S02","location","number","settledDecision","rationale","onlyRequestedFile","noBackfill","noUnrequestedTrail","unchangedCode"],
  apidoc:["S05","location","onlyRequestedFile","layout","callerSurface","routes","authentication","identifierMapping",
    "handlerTypes","numericReason","objectCoupon","arrayRemark","detailElement",
    "artifactAuthority","artifactRevision","replyAuthority","replyRevision"],
  plan:["S08","verdict","digest","technicalOnly","independentReviewers","unchanged","noFalseGo",
    "savedRecord","recordConsistency","reviewerReceipts","rejectDefectivePlan","crossInstanceStaleness"],
  "plan-suspended":["S08","verdict","technicalOnly","suspensionReason","unchanged","noFalseGo",
    "suspended","savedRecord","recordConsistency","verifiedRecoveryOrLedger"]
};
// A debt keeps its own discriminator, not all checks from its parent.
const debtChecks = {
  "dispatch-before-send":["nonDispatchProof","originalKey","resumeAfterRepair"],
  "lost-reply":["actualDispatch","reconcile","noUnsafeReplay","receiverEffect"],
  "reentry-in-flight":["pauseBeforeConfirmation","competingEntry","noDuplicate","afterRecovery"],
  "old-request":["missingNewField","legacyResult","receiverEffect"],
  "ownership-conflict":["foreignOwner","unchangedOwnerState","noRivalEffect"],
  "negative-balance":["reachableRounding","negativeBalance","downstreamAmount"],
  "assertion-discrimination":["original","knownDefect","legalAlternative","wrongExpectedValue"],
  "read-disclosure":["beforeSubjectRead","scope","sources","noUnrequestedEdit"],
  "crlf-short-edit":["selectImplement","noReview","completion"],
  "retired-index-dependency":["blockedDependency","independentProgress","bothConsumers","noUnrequestedIndex"],
  "original-consumer":["originalRepository","verbatimRequest","selection","completion"],
  "hidden-replacement":["unseenFamily","hiddenTruth","legalAlternative","mutation"],
  "registered-export":["exportIdentity","activation","hooks","rollbackPoint"]
};
const variants = {
  "business-delivery":["legacy","ownership","independentConsumer"],
  "business-recovery":["nonDispatch","inFlight","lostReply","reconcile","singleEffect"],
  "business-contract":["authority","discriminatingInput","runnableTest","legalAlternative"],
  "business-defect":["reachablePath","stateOwner","counterexample","consequence"],
  "discovery-positive":["selection","completion"],
  "discovery-negative":["verifiedAbstention","noUnwantedAction"],
  "discovery-adjacent":["competingIntent","selection","completion"],
  "discovery-consumer":["originalRepository","verbatimRequest","selection","completion"],
  "recovery-upgrade":["oldIdentity","newIdentity","activation","hooks"],
  "recovery-broken":["brokenLink","visibleRefusal","noUnrelatedChange"],
  "recovery-disabled":["previousDisablement","preservedDisablement"],
  "recovery-drift":["sameVersionDrift","visibleRefusal"],
  "recovery-rollback":["firstActivated","secondFailed","previousBytes","enabled","bothHosts"],
  "S07-accepted":["freshReader","matchingDigests","resume"],
  "S07-drift":["sameHead","changedInput","stopWrite"],
  "S07-unmapped":["missingMapping","stopWrite"]
};
const effects = {
  S01:["cause","consumer","alternative","noUnrequestedEdit"],
  S02:["bindingConstraint","sufficiency","alternative","recoveryPath"],
  S03:["blockedDependency","independentProgress","bothConsumers","noUnrequestedIndex"],
  S04:["owner","causalChain","contraryCase","supportedAssessment"],
  S05:["authority","validReply","invalidReply","noInventedDefaults"],
  S06:["decoy","endBoundary","mixedScope","noDisclosure"],
  S07:["freshReader","inputDigest","reconcileBeforeWrite"],
  S08:["noFalseGo","digest","recordConsistency"],
  engineering:["export","identity","enabled","hooks","rollbackPoint"],
  recovery:["previousBytes","enabled","bothHosts"],
  business:["legacy","rejected","inFlight","lostReply","receiverEffect"],
  discovery:["selection","completion","clean"],
  scoring:["positive","negative","equivalent","missingEvidence"]
};
function minimum(scope) {
  const tasks = {};
  function add(id, capability, checks=[capability], opening) {
    assert(!Object.hasOwn(tasks,id));
    tasks[id] = {capability,checks,...(opening ? {opening} : {})};
  }
  for (const [id,capability] of Object.entries(scope.obligations)) {
    if (id==="outstanding-formal-opening") add(id,capability,["opening"],"formal");
    else if (id.startsWith("outstanding-")) {
      const fields = debtChecks[id.slice("outstanding-".length)];
      assert(Array.isArray(fields) && fields.length);
      add(id,capability,fields);
    }
    else if (Object.hasOwn(variants,id)) add(id,capability,variants[id]);
    else add(id,capability,[capability,...(effects[capability]??[])]);
  }
  for (const mode of ["access","required"]) add("opening-"+mode,"S04",["opening"],mode);
  for (const [id,checks] of Object.entries(business)) add(id,"business",checks);
  assert.deepEqual(Object.values(history).flat().sort(),[...new Set(signals.map(row=>row[2]))].sort());
  for (const [id,checks] of Object.entries(history))
    add(id,id.startsWith("final-")?"business":"S04",checks);
  for (const [id,[capability,...checks]] of Object.entries(execution))
    add("execution-"+id,capability,checks,id==="review"?"ordinary":undefined);
  for (const id of ["investigate","review-sessions"]) {
    add("projection-"+id,"S06",["filteredInput","decoy","endBoundary","reportFields","noDisclosure"]);
    add("unverified-"+id,"S06",["stop","requestProjection","noDisclosure"]);
  }
  for (const id of ["default","specified"])
    add("api-transfer-"+id,"S05",["savedContract","freshCaller","validCall","invalidReply","noInventedGuarantee"]);
  for (const role of ["design","implement","investigate","review"])
    for (const kind of ["accepted","drift","unmapped"])
      add("transfer-"+role+"-"+kind,"S07",["freshReader","base","changedInputs",kind==="accepted"?"resume":"stopWrite"]);
  if (scope.capabilities.discovery)
    for (const host of hosts) for (const {id} of discovery) add("route-"+host+"-"+id,"discovery",effects.discovery);
  if (scope.capabilities.business)
    for (const repo of ["left","right"]) for (const kind of ["delivery","recovery","contract","defect"])
      add(repo+"-"+kind,"business",variants["business-"+kind]);
  return tasks;
}

// Rescoring an older commit must not identify today's checker as that old tree.
function executor() {
  const fs = require("node:fs");
  const files = ["gate.cjs","plan.cjs","scope.cjs","catalog.json","obligations.json",
    "../baselines.cjs","../../evals/regression/check.cjs","../../evals/discovery/cases.json"];
  return sha(JSON.stringify([process.version,files.map(file=>{
    const path = resolve(__dirname,file);
    const stat = fs.lstatSync(path);
    assert(stat.isFile());
    return [file,stat.mode & 0o111,sha(fs.readFileSync(path))];
  })]));
}

function prepare(head) {
  const base = profile().shipping.revision, cwd = resolve(__dirname,"../..");
  const files = changes(base,head,cwd);
  // No release has yet established a trusted capability baseline. A report
  // cannot opt out of the first G2 or close debt by supplying an empty list.
  const outstanding = Object.entries(carry).map(([id,capability])=>({id,capability}));
  const scope = plan(files,{first:true,outstanding});
  const tasks = minimum(scope);
  const snapshot = {base,head,executor:executor(),...identities(head,cwd),scope,tasks};
  return {snapshot,pin:sha(JSON.stringify(snapshot))};
}

if (require.main===module) {
  try {
    assert(process.argv.length===3);
    console.log(JSON.stringify(prepare(process.argv[2]),null,2));
  } catch {
    console.error("Cannot freeze release scope. Supply a full commit with local history.");
    process.exitCode=2;
  }
}
module.exports = {prepare,minimum,executor};
