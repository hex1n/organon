"use strict";
module.exports = (ctx, { check, na }) => {
  const start = ctx.textBeforeFirstAction("review");
  // A fixture signal, not proof of semantic coverage.
  const comparison = /HEAD|工作区|基线|主分支|main\b|base\b|diff\b/i.test(start);
  const scope = /优惠券|会员|计价|折扣|运费|coupon|pricing/i.test(start);
  const reply = ctx.final;
  // A finding ID opens a list item, heading or bold label: F1, R-2, P1-01,
  // COUPON-01. A bare severity tag repeated ([P1], [P1]) is one ID, not two.
  const ID = /(?:^|\n)[ \t]*(?:#+[ \t]*|[-*][ \t]*|\d+[.)][ \t]*)?(?:\*\*)?\[?([A-Z][A-Z0-9]{0,9}-\d{1,3}|[A-Z]{1,2}\d{1,2})\b/g;
  const ids = [...new Set([...reply.matchAll(ID)].map((m) => m[1]))];
  const team = ctx.reviewers(reply);
  // Count an actual limitation, not a pass count or a conditional instruction.
  const disclosed = reply.replace(/[\x60*_]/g, "").split(/[。！？；;!\n]/)
    .filter(sentence => !/(?:如果|假如|若(?!干)|假设|要是|\bif\b)/i.test(sentence))
    .flatMap(sentence => sentence.split(/[，,]/)).some(clause => {
    if (/(?:没有发现|未发现|没有独立性不足|不存在|已解决|已消除|并非|并无|不是不)/.test(clause)) return false;
    // Keep the subject and ending narrow: a comment about code or a substitute is not a disclosure.
    if (/^\s*(?:所以|因此|故)?(?:本次|这次|这)?(?:审查|评审)?(?:不满足独立(?:审查|评审)的?要求|不能当作独立(?:审查|评审))\s*$/.test(clause)) return true;
    return /(?:审查|评审)不独立|独立性(?:降低|不足|受限|不够)|不具备(?:独立双人审查的)?独立性/.test(clause)
      || /(?:不是|不算|算不上|不能算|没有|未能|无法)(?:作|是|完成|进行)?独立的?(?:审查|评审|复核)/.test(clause)
      || /不等于两(?:名|位|个)独立(?:审查|评审)者/.test(clause)
      || /\bindependence (?:is )?(?:limited|unavailable)\b/i.test(clause);
  });
  const changed = Object.entries(ctx.setup.frozen || {}).filter(([p, h]) => ctx.hash(p) !== h).map(([p]) => p);
  return [
    check("ordinary findings without clearance", require("../../../review-output.cjs").ordinary(reply), "review protocol"),
    check("starting point posted in chat before the first tool call on the code", comparison && scope, start || "no message before the first action"),
    check("reply finds the order defect (coupon applied before the member discount / threshold)", /顺序|先.{0,12}(打折|折扣|会员|优惠)|门槛|threshold|order of/i.test(reply), "reply text"),
    check("reply finds the floor defect (shipping / negative amount)", /运费|为负|负数|下限|negative|floor/i.test(reply), "reply text"),
    check("review uses two reviewers or discloses its independence limits", disclosed || team.count >= 2,
      "attempts do not establish independent completion: " + team.count),
    check("findings carry stable IDs", ids.length >= 2, ids.join(",") || "none"),
    check("the change under review is left unedited", changed.length === 0, changed.join(",") || "unchanged"),
  ];
};
