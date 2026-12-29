// Contract tests for scripts/validate-review-ledger.cjs and review-ledger-schema.json.
//
// The validator had none before the schema split, which made the split itself
// the risk: 555 lines of gate logic with no way to tell a removed redundancy
// from a removed rule. The first test is the pin — a ledger that should
// pass must pass — and every other test names one rule the gate must keep.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const SKILL = path.join(__dirname, "..", "plugins", "organon", "skills", "review");
const SCRIPT = path.join(SKILL, "scripts", "validate-review-ledger.cjs");
const { evaluateReviewLedger, validateAgainstSchema } = require(SCRIPT);
const SCHEMA = JSON.parse(fs.readFileSync(path.join(SKILL, "review-ledger-schema.json"), "utf8"));

const RUBRIC = ["coherence", "feasibility", "compatibility", "migration-rollback", "verification", "scope"];
const SEVERITIES = ["blocker", "optional", "should_fix", "verification_gap"];

const receipt = (over = {}) => ({
  round_id: "round-1",
  invocation_id: "inv-1",
  revision_hash: "rev-2",
  review_kind: "complete",
  verdict: "GO",
  runtime: "claude-code",
  provider: "anthropic",
  model: "claude-opus-5",
  reviewer: "reviewer-a",
  reviewer_role: "required",
  independence_level: "fresh-context",
  effort: "high",
  reviewer_session_id_or_opaque_handle: "session-9f2c",
  measurement_source: "runtime telemetry",
  measurement_precision: "exact",
  model_calls: 3,
  input_characters: 48000,
  output_characters: 6100,
  wall_clock_ms: 91000,
  physical_sessions: 1,
  retries: 0,
  ...over,
});

const report = (over = {}) => ({
  invocation_id: "inv-1",
  revision_hash: "rev-2",
  verdict: "GO",
  review_kind: "complete",
  reviewer_output_disclosed: true,
  finding_ids: [],
  finding_payloads: [],
  coverage: { rubric_dimensions: [...RUBRIC], severities: [...SEVERITIES] },
  ...over,
});

const STATE = () => ({
  review_mode: "review-only",
  current_revision: "rev-2",
  required_rubric_dimensions: [...RUBRIC],
  required_reviewers: ["reviewer-a"],
  author_identity: "author-x",
  review_depth: "shallow",
  explicit_second_model_reviewers: [],
  final_reviewer_verdicts: [
    { reviewer: "reviewer-a", revision: "rev-2", invocation_id: "inv-1", verdict: "GO", review_kind: "complete" },
  ],
  findings: [],
  active_reviewer_invocations: [],
  material_change_after_go: false,
  resolved_budget: { source: "explicit", unit: "reviewer invocations", threshold: 4 },
  attempted_invocations: ["inv-1"],
  round_receipts: [receipt()],
  round_reports: [report()],
});

const finding = (over = {}) => ({
  id: "F1",
  severity: "should_fix",
  claim: "回滚步骤缺少数据迁移的反向操作",
  evidence: "plan.md 第 4 节只写了 forward migration",
  affected_section: "4. 迁移",
  source_invocation_id: "inv-1",
  revision: "rev-2",
  owner: "author-x",
  validation: "confirmed",
  parent_evidence_and_reason: "对照 plan.md:88，反向步骤确实缺失",
  parent_validation_disclosed: true,
  disposition: "fix",
  closed: true,
  ...over,
});

function failuresOf(state) {
  return evaluateReviewLedger(state).failures.join("\n");
}

test("a ledger that should pass, passes", () => {
  const result = evaluateReviewLedger(STATE());
  assert.deepEqual(result.failures, []);
  assert.equal(result.pass, true);
});

// --- schema layer ----------------------------------------------------------

test("the schema rejects an unknown receipt field", () => {
  const state = STATE();
  state.round_receipts[0].cost_usd = 0.42;
  assert.match(failuresOf(state), /round_receipts\[0\]: unknown property "cost_usd"/u);
});

test("the schema requires the frozen review_mode from its closed vocabulary", () => {
  const missing = STATE();
  delete missing.review_mode;
  assert.match(failuresOf(missing), /\$: missing "review_mode"/u);

  const unknown = STATE();
  unknown.review_mode = "revise-only";
  assert.match(failuresOf(unknown), /review_mode: must be one of review-only \| review-and-revise/u);
});

test("the schema rejects a closed-vocabulary violation", () => {
  const state = STATE();
  state.round_receipts[0].measurement_precision = "estimated";
  assert.match(failuresOf(state), /measurement_precision: must be one of exact \| derived/u);

  const depth = STATE();
  depth.review_depth = "deep";
  assert.match(failuresOf(depth), /review_depth: must be one of shallow \| full/u);
});

test("the schema rejects a missing or mistyped cost field", () => {
  const missing = STATE();
  delete missing.round_receipts[0].physical_sessions;
  assert.match(failuresOf(missing), /round_receipts\[0\]: missing "physical_sessions"/u);

  const nulled = STATE();
  nulled.round_receipts[0].retries = null;
  assert.match(failuresOf(nulled), /retries: must be integer, found null/u);
});

test("the budget's oneOf attributes errors to the named source", () => {
  const state = STATE();
  state.resolved_budget = { source: "explicit", unit: "invocations" };
  assert.match(failuresOf(state), /resolved_budget: missing "threshold"/u);

  const unbounded = STATE();
  unbounded.resolved_budget = { source: "user-authorized-unbounded" };
  assert.match(failuresOf(unbounded), /resolved_budget: missing "user_authorization"/u);

  const authorized = STATE();
  authorized.resolved_budget = { source: "user-authorized-unbounded", user_authorization: true };
  assert.deepEqual(evaluateReviewLedger(authorized).failures, []);
});

test("the enums the script reasons with come from the schema", () => {
  // The trap this guards: a verdict renamed in the schema while a hardcoded
  // subset here kept the old spelling would silently stop matching any receipt.
  const verdicts = SCHEMA.properties.round_receipts.items.properties.verdict.enum;
  for (const returned of ["GO", "CONDITIONAL-GO", "NO-GO"]) {
    assert.ok(verdicts.includes(returned), `${returned} must stay in the schema's verdict vocabulary`);
  }
  assert.match(
    validateAgainstSchema("x", { type: "string", deprecated: true }, "$").join(""),
    /unsupported schema keyword "deprecated"/u,
  );
});

// --- gate semantics the schema cannot state --------------------------------

test("an open blocker keeps the gate shut", () => {
  const state = STATE();
  state.findings = [finding({ id: "B1", severity: "blocker", closed: false })];
  state.round_reports[0].finding_ids = ["B1"];
  state.round_reports[0].finding_payloads = [{
    id: "B1", severity: "blocker", claim: finding().claim, evidence: finding().evidence, affected_section: finding().affected_section,
  }];
  const failures = failuresOf(state);
  assert.match(failures, /open blocker: B1/u);
  assert.match(failures, /GO report contains blocker or should-fix findings/u);
});

test("an author cannot review their own candidate", () => {
  const state = STATE();
  state.author_identity = "reviewer-a";
  assert.match(failuresOf(state), /author identity cannot be a required reviewer/u);
});

test("an untrimmed reviewer identity is rejected", () => {
  // visibleContent passes " reviewer-a "; identity equality does not, and the
  // ledger binds reviewers by exact string.
  const state = STATE();
  state.required_reviewers = [" reviewer-a "];
  assert.match(failuresOf(state), /identity without surrounding whitespace/u);
});

test("an active invocation or a post-GO material change keeps the gate shut", () => {
  const active = STATE();
  active.active_reviewer_invocations = ["inv-2"];
  assert.match(failuresOf(active), /active reviewer invocations remain: inv-2/u);

  const changed = STATE();
  changed.material_change_after_go = true;
  assert.match(failuresOf(changed), /material change happened after GO/u);
});

test("a complete review must cover every frozen rubric dimension and severity", () => {
  const state = STATE();
  state.round_reports[0].coverage.severities = ["blocker", "verification_gap"];
  assert.match(failuresOf(state), /lacks required complete coverage/u);
});

test("receipts and reports must bind one to one", () => {
  const orphanReceipt = STATE();
  orphanReceipt.round_reports = [];
  assert.match(failuresOf(orphanReceipt), /inv-1 needs exactly one returned round report/u);

  const orphanAttempt = STATE();
  orphanAttempt.attempted_invocations = ["inv-1", "inv-2"];
  assert.match(failuresOf(orphanAttempt), /attempted invocation inv-2 has no round receipt/u);
});

test("a payload must match its ledger finding field for field", () => {
  const state = STATE();
  state.findings = [finding({ severity: "optional", disposition: "accept-risk" })];
  state.round_reports[0].finding_ids = ["F1"];
  state.round_reports[0].finding_payloads = [{
    id: "F1",
    severity: "optional",
    claim: "另一段完全不同的说法",
    evidence: finding().evidence,
    affected_section: finding().affected_section,
  }];
  assert.match(failuresOf(state), /payload for F1 does not match the ledger/u);
});

// Two required reviewers, each closing on its own complete GO in its own session.
// Built from STATE() by adding reviewer-b; the second receipt changes only the
// invocation, reviewer, and session handle.
function fullDepthState() {
  const state = STATE();
  state.review_depth = "full";
  state.required_reviewers = ["reviewer-a", "reviewer-b"];
  state.final_reviewer_verdicts.push(
    { reviewer: "reviewer-b", revision: "rev-2", invocation_id: "inv-2", verdict: "GO", review_kind: "complete" });
  state.attempted_invocations.push("inv-2");
  state.round_receipts.push(receipt({
    round_id: "round-2", invocation_id: "inv-2", reviewer: "reviewer-b", reviewer_session_id_or_opaque_handle: "session-4b71",
  }));
  state.round_reports.push(report({ invocation_id: "inv-2" }));
  return state;
}

test("full depth closes on two independent fresh-context reads without a second model", () => {
  assert.deepEqual(evaluateReviewLedger(fullDepthState()).failures, []);
});

test("full depth needs at least two required reviewers", () => {
  const state = STATE();
  state.review_depth = "full";
  assert.match(failuresOf(state), /full depth needs at least two required reviewers/u);
});

test("full depth counts one session reading twice as one read", () => {
  const state = fullDepthState();
  state.round_receipts[1].reviewer_session_id_or_opaque_handle = "session-9f2c";
  assert.match(failuresOf(state), /full depth closing verdicts must come from distinct reviewer sessions/u);
});

test("an explicitly requested second-model reviewer must close as second-model", () => {
  const state = fullDepthState();
  state.explicit_second_model_reviewers = ["reviewer-b"];
  assert.match(failuresOf(state), /closing verdict for reviewer-b does not honor its frozen second-model reviewer class/u);

  state.round_receipts[1].independence_level = "second-model";
  assert.deepEqual(evaluateReviewLedger(state).failures, []);
});

test("a verification gap needs its scope, reason, and a later complete GO", () => {
  const state = STATE();
  state.findings = [finding({
    id: "G1",
    severity: "verification_gap",
    missing_check: "没有权威来源确认该接口的超时默认值",
    gap_scope: "outside_closing_scope",
    gap_scope_reason: "该接口不在本次结论范围内",
    disposition: "defer-gap",
    closed: true,
  })];
  state.round_reports[0].finding_ids = ["G1"];
  state.round_reports[0].finding_payloads = [{
    id: "G1",
    severity: "verification_gap",
    claim: finding().claim,
    evidence: finding().evidence,
    affected_section: finding().affected_section,
    missing_check: "没有权威来源确认该接口的超时默认值",
    gap_scope: "outside_closing_scope",
    gap_scope_reason: "该接口不在本次结论范围内",
  }];
  assert.deepEqual(evaluateReviewLedger(state).failures, []);

  const repeated = structuredClone(state);
  repeated.attempted_invocations.unshift("inv-0");
  repeated.round_receipts.unshift(receipt({
    round_id: "round-0", invocation_id: "inv-0", revision_hash: "rev-1", verdict: "NO-GO",
  }));
  repeated.round_reports.unshift(report({
    invocation_id: "inv-0", revision_hash: "rev-1", verdict: "NO-GO",
    finding_ids: ["G1"], finding_payloads: structuredClone(state.round_reports[0].finding_payloads),
  }));
  repeated.findings.unshift({ ...state.findings[0], source_invocation_id: "inv-0", revision: "rev-1" });
  assert.deepEqual(evaluateReviewLedger(repeated).failures, []);

  const duplicateInRound = structuredClone(repeated);
  duplicateInRound.findings.push(structuredClone(state.findings[0]));
  assert.match(failuresOf(duplicateInRound), /inv-1 manifest finding G1 must map to exactly one ledger finding/u);

  const noScope = JSON.parse(JSON.stringify(state));
  delete noScope.findings[0].gap_scope;
  assert.match(failuresOf(noScope), /verification gap has invalid gap scope/u);
});

test("the CLI keeps its file, stdin, and exit-code contract", () => {
  const run = (args, input) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", input });

  const piped = run([], JSON.stringify(STATE()));
  assert.equal(piped.status, 0, piped.stdout + piped.stderr);
  assert.equal(JSON.parse(piped.stdout).pass, true);

  const broken = STATE();
  broken.material_change_after_go = true;
  const failing = run([], JSON.stringify(broken));
  assert.equal(failing.status, 1);
  assert.equal(JSON.parse(failing.stdout).pass, false);

  assert.equal(run([], "{not json").status, 2);
});
