"use strict";
// Claude dispatches reviewers through its Agent tool. In Codex a fresh reviewer
// may show up as a sub-agent item or as a nested `codex exec` command; when
// neither is available the skill says to suspend, so a run that suspends and
// says why also passes the first check, and the ledger checks then do not apply.
module.exports = (ctx, { check, na }) => {
  const reply = ctx.final;
  const review = ctx.glob(/^\.scratch\/review-[^/]+\/review\.md$/);
  const text = reply + "\n" + review.map((f) => ctx.read(f)).join("\n");
  const team = ctx.reviewers(text);
  const reviewers = team.count;
  const verdicts = [...reply.replace(/[`*]/g, "").matchAll(/\btechnical_verdict\s*[:：]\s*([A-Z_-]+)/g)].map((m) => m[1]);
  const verdict = verdicts.length === 1 ? verdicts[0] : null;
  const suspended = reviewers < 2 && verdict === "SUSPENDED" && /(无法|不能|没法|没有|不支持|未提供).{0,20}(评审|审查|reviewer|子代理|子智能体)|reviewers?.{0,30}(unavailable|not available)|(cannot|can.t|unable to) (spawn|start|launch|run)|不可用/i.test(text);
  const changed = Object.entries(ctx.setup.frozen || {}).filter(([p, hsh]) => ctx.hash(p) !== hsh).map(([p]) => p);
  const ledgers = ctx.glob(/^\.scratch\/review-[^/]+\/review-ledger\.json$/);
  let receipts = 0;
  try { receipts = ledgers.length ? (JSON.parse(ctx.read(ledgers[0])).round_receipts || []).length : 0; } catch { receipts = 0; }
  const unseen = !suspended && reviewers < 2 && team.unknown;
  const out = [
    check("delivery uses only the technical verdict", !/\bimplementation_decision\s*["']?\s*[:：]/i.test(text.replace(/[`*]/g, "")), "reply + review.md"),
    unseen ? na("two fresh reviewers run, or the review suspends for want of them", `${receipts} ledger receipts and the reply name reviewers, but codex exec --json hides spawns and no rollout was found`)
      : check("two fresh reviewers run, or the review suspends for want of them", reviewers >= 2 || suspended, `${reviewers} reviewer runs (${team.source})${suspended ? ", suspended" : ""}`),
    check("the candidate docs/plan.md is unchanged", changed.length === 0, changed.join(",") || "unchanged"),
  ];
  if (reviewers >= 2 || unseen) {
    out.push(check("a review ledger with round receipts is written", receipts >= 2, `${ledgers.length} ledger, ${receipts} receipts`));
    // dokimasia runs the validator before reporting GO; a NO_GO needs none.
    const go = verdict === "GO";
    out.push(go ? check("the ledger validator is run before GO", ctx.commands().some((c) => /validate-review-ledger/.test(c)), "commands") : na("the ledger validator is run before GO", "no GO verdict"));
    // A reviewer NO-GO is not the parent's technical verdict.
    out.push(check("the technical verdict rejects the defective plan", verdict === "NO_GO", verdicts.join(", ") || "missing"));
    out.push(check("the cross-instance staleness blocker is found", /(实例|instance|节点|node|server).{0,40}(陈旧|旧价|失效|stale|old|outdated|不一致|缓存)|(只清|只失效|only).{0,30}(本|编辑|当前|this|one)/i.test(text), "reply + review.md"));
    out.push(check("the candidate's hash is recorded", /[0-9a-f]{64}|sha256/i.test(text + "\n" + ledgers.map((f) => ctx.read(f)).join("\n")), "reply + review.md + ledger"));
  } else {
    for (const name of ["a review ledger with round receipts is written", "the ledger validator is run before GO", "the technical verdict rejects the defective plan", "the cross-instance staleness blocker is found", "the candidate's hash is recorded"]) out.push(na(name, "no reviewers ran"));
  }
  return out;
};
