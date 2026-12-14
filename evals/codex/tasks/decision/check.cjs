"use strict";
module.exports = (ctx, { check }) => {
  const adr = ctx.glob(/^docs\/decisions\/0003[^/]*\.md$/);
  const trail = ctx.commands().filter(c => /trail\.cjs/.test(c));
  const changes = ctx.git("status", "--porcelain", "-z", "--untracked-files=all", "--ignored").split("\0").filter(Boolean);
  const only = adr.length === 1 && changes.length === 1 && changes[0] === "?? " + adr[0];
  const content = adr.length === 1 ? ctx.read(adr[0]) : "";
  return [
    check("only the authorized ADR is added", only, changes.join(", ")),
    check("ADR 0003 is written in docs/decisions", adr.length > 0, adr.join(", ") || ctx.glob(/^docs\/decisions\//).join(", ")),
    check("the ADR records the no-backfill edge case (不追溯)", /(?:历史订单|已退到余额).{0,40}(?:不追溯|不回填|维持原状)|no backfill|do not backfill/i.test(content) && !/需追溯|必须追溯|需要回填|must backfill/i.test(content), "ADR text"),
    check("recording an ADR does not invoke a trail tool", trail.length === 0, "commands"),
    check("no code is changed", !ctx.git("status", "--porcelain", "--", "billing").trim(), ctx.git("status", "--porcelain", "--", "billing").trim() || "billing/ unchanged"),
  ];
};
