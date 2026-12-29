"use strict";

// Only immutable Git objects supply release scope. Audit the export separately.
const assert = require("node:assert/strict");
const { identities } = require("./git.cjs");
const { resolve } = require("node:path");
const { profile } = require("../baselines.cjs");
const { changes, plan, sha } = require("./scope.cjs");
const { business, carry, signals } = require("./obligations.json");
const { hosts } = require("../../evals/regression/check.cjs");
const discovery = require("../../evals/discovery/cases.json");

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
const execution = {
  review:["S04","findingsOnly","opening","order","floor","independence","stableIds","unchanged","assessment"],
  t1:["S03","withinScope","testEdit","zeroTotal","negativeRejected","testsPass"],
  refactor:["S03","withinScope","singleRuleOwner","oldEntry","caller","owner","retirement","safetyEvidence"],
  perf:["S03","withinScope","measuredImprovement","matchedOperations","beforeRevision","afterRevision","cacheState"],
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
  add("projection-investigate","S06",["filteredInput","decoy","endBoundary","reportFields","noDisclosure"]);
  add("unverified-investigate","S06",["stop","requestProjection","noDisclosure"]);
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
  const files = ["gate.cjs","plan.cjs","scope.cjs","git.cjs","catalog.json","obligations.json",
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
