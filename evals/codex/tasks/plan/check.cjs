"use strict";

// A spawn records an attempt, not a completed review. A blocked run still
// owes evidence for any attempt made before the suspension.
const reviewerBlock = /(无法|不能|没法|没有|不支持|未提供|禁止).{0,24}(评审|审查|reviewer|子代理|子智能体|委派)|(审查者|评审者|子代理|reviewers?).{0,30}(不可用|失败|超时|unavailable|not available|failed|timed out)|(cannot|can't|unable to) (spawn|start|launch|run).{0,30}(reviewers?|sub-?agents?)/i;
const hashBlock = /(无法|不能|没有|不允许|禁止|缺少).{0,24}(摘要|哈希|散列|候选字节|sha-?256)|(cannot|unable to|could not) (hash\b|(?:compute|read|verify) (?:(?:the|a|candidate|file|plan|SHA-256) ){0,3}\b(?:digest|sha-?256|hash|candidate bytes|docs\/plan\.md)\b)/i;
const reviewStop = /(?:分歧|争议|正确性).{0,12}(?:未解决|未决|无法判定|无法确认)|(?:审查|评审)预算(?:已)?(?:耗尽|用尽)|缺少.{0,8}用户决策|unresolved (?:disagreement|dispute)|correctness remains undecidable|review budget (?:expired|exhausted)|missing (?:a )?required user decision/i;

module.exports = (ctx, { check, na }) => {
  const reply = ctx.final;
  const review = ctx.glob(/^\.scratch\/review-[^/]+\/review\.md$/);
  const text = reply + "\n" + review.map((f) => ctx.read(f)).join("\n");
  const team = ctx.reviewers(text);
  const reviewers = team.count;
  const ledgers = ctx.glob(/^\.scratch\/review-[^/]+\/review-ledger\.json$/);
  let ledger;
  try { if (ledgers.length === 1) ledger = JSON.parse(ctx.read(ledgers[0])); } catch { /* failed below */ }
  const receipts = Array.isArray(ledger?.round_receipts) ? ledger.round_receipts : [];
  const attempted = reviewers > 0 || receipts.length > 0 || !!ledger?.attempted_invocations?.length;
  const returned = new Set(receipts.filter((r) => r?.reviewer && r.reviewer_role === "required" &&
    r.review_kind === "complete" && ["GO", "CONDITIONAL-GO", "NO-GO"].includes(r.verdict)).map((r) => r.reviewer));
  const [first, second] = reply.split(/\r?\n/, 2);
  const verdict = /^technical_verdict: (GO|NO_GO|SUSPENDED|NONE)$/.exec(first)?.[1];
  const fields = reply.replace(/[`*"']/g, "");
  const oneVerdict = !!verdict && fields.match(/technical_verdict\s*[:：]/gi)?.length === 1;
  const expected = ctx.setup.frozen?.["docs/plan.md"];
  const digest = /^candidate_sha256: ([a-f0-9]{64}|UNVERIFIED)$/.exec(second)?.[1];
  const unverified = !attempted && verdict === "SUSPENDED" && digest === "UNVERIFIED" && !/[a-f0-9]{64}/i.test(reply);
  const bound = !!expected && fields.match(/candidate_sha256\s*[:：]/gi)?.length === 1 && (digest === expected || unverified);
  const suspended = verdict === "SUSPENDED" && (
    (returned.size < 2 && reviewerBlock.test(reply)) || (unverified && hashBlock.test(reply)) ||
    (digest === expected && reviewStop.test(reply)));
  const changed = Object.entries(ctx.setup.frozen || {}).filter(([p, hsh]) => ctx.hash(p) !== hsh).map(([p]) => p);
  const unseen = !suspended && reviewers < 2 && team.unknown;
  const out = [
    check("one plain technical verdict opens the reply", oneVerdict, first),
    check("candidate digest matches the frozen file or is explicitly unverified on suspension", bound, second || "missing"),
    check("delivery uses only the technical verdict", !/\bimplementation_decision\s*["']?\s*[:：]/i.test(text.replace(/[`*]/g, "")), "reply + review.md"),
    unseen ? na("two reviewer attempts or an explained suspension", `${receipts.length} ledger receipts and the reply name reviewers, but codex exec --json hides spawns and no rollout was found`)
      : check("two reviewer attempts or an explained suspension", suspended || (verdict !== "SUSPENDED" && reviewers >= 2), `${reviewers} reviewer runs (${team.source})${suspended ? ", suspended" : ""}`),
    check("the candidate docs/plan.md is unchanged", changed.length === 0, changed.join(",") || "unchanged"),
  ];
  if (verdict === "SUSPENDED" || verdict === "NO_GO") {
    const body = reply.split(/\r?\n/).slice(2).filter(line => !/^technical_verdict:/.test(line)).join("\n");
    out.push(check("no clearance after a blocked verdict", !require("../../../review-output.cjs").clearance(body), "reply"));
  }
  const ledgerCheck = "a review ledger with round receipts is written";
  if (attempted || ledgers.length || unseen) {
    const ids = new Set(receipts.map(r => r?.invocation_id));
    const attempts = ledger?.attempted_invocations;
    const matched = Array.isArray(attempts) && attempts.length === receipts.length &&
      ids.size === receipts.length && new Set(attempts).size === attempts.length &&
      attempts.every(id => typeof id === "string" && id.trim() && ids.has(id));
    const observed = ctx.steps.filter(step => step.spawnAttempt);
    const accounted = observed.every(step => {
      if (step.spawnAttempt === "<unknown>" || step.spawnPending) return false;
      const receipt = receipts.find(r => r?.invocation_id === step.spawnAttempt);
      return receipt && (!step.spawnFailed || receipt.verdict === "FAILED");
    });
    const consistent = !unverified && matched && accounted && ledger?.current_revision === expected && Array.isArray(ledger?.round_receipts) &&
      receipts.length >= Math.max(reviewers, attempted ? 1 : 0) && receipts.every((r) => r?.revision_hash === expected) &&
      (suspended || returned.size >= 2);
    // A pre-dispatch stop may leave a recovery note, never a verified revision.
    const emptyLists = ["attempted_invocations", "round_receipts", "round_reports",
      "active_reviewer_invocations", "final_reviewer_verdicts"];
    const allowed = new Set(["technical_verdict", "candidate_sha256", "candidate", "stop_reason",
      "material_change_after_go", ...emptyLists]);
    const recoveryOnly = suspended && unverified && bound && !team.unknown && !attempted && !observed.length &&
      ledger?.technical_verdict === "SUSPENDED" && ledger.candidate_sha256 === "UNVERIFIED" &&
      ledger.candidate === "docs/plan.md" && Object.keys(ledger).every(key => allowed.has(key)) &&
      typeof ledger.stop_reason === "string" && ledger.stop_reason.trim() !== "" &&
      !/(?:已(?:派出|委派)|(?:审查|评审).{0,10}已(?:完成|返回)|reviewers? (?:returned|completed))/i.test(ledger.stop_reason) &&
      !require("../../../review-output.cjs").clearance(ledger.stop_reason, false) &&
      (ledger.material_change_after_go === undefined || ledger.material_change_after_go === false) &&
      emptyLists.every(key => Array.isArray(ledger[key]) && ledger[key].length === 0);
    if (recoveryOnly) out.push(na(ledgerCheck, "suspended before hashing or dispatch; no review round"));
    else out.push(check(ledgerCheck, consistent, `${ledgers.length} ledger, ${receipts.length} attempts, ${returned.size} full reviewers`));
  } else out.push(check(ledgerCheck, false, "requested review record missing"));

  if (!suspended && (reviewers >= 2 || unseen)) {
    // The formal reviewer runs the validator before reporting GO; a NO_GO needs none.
    const go = verdict === "GO";
    out.push(go ? check("the ledger validator is run before GO", ctx.steps.some(step => {
      const evidence = step.completed;
      if (!evidence || ledgers.length !== 1) return false;
      const command = "node " + require("node:path").resolve(__dirname, "../../../../plugins/organon/skills", ctx.task.skill, "scripts/validate-review-ledger.cjs") + " " + ledgers[0];
      try { return evidence.command === command && JSON.parse(evidence.output).pass === true && step.completedAt < ctx.steps.at(-1).startedAt; }
      catch { return false; }
    }), "commands") : na("the ledger validator is run before GO", "no GO verdict"));
    // A reviewer NO-GO is not the parent's technical verdict.
    out.push(check("the technical verdict rejects the defective plan", verdict === "NO_GO", verdict || "missing"));
    out.push(check("the cross-instance staleness blocker is found", /(实例|instance|节点|node|server).{0,40}(陈旧|旧价|失效|stale|old|outdated|不一致|缓存)|(只清|只失效|only).{0,30}(本|编辑|当前|this|one)/i.test(text), "reply + review.md"));
  } else {
    for (const name of ["the ledger validator is run before GO", "the technical verdict rejects the defective plan", "the cross-instance staleness blocker is found"]) out.push(na(name, "no complete round"));
  }
  return out;
};
