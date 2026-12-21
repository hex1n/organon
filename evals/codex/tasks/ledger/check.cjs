"use strict";
module.exports = (ctx, { check }) => {
  // Fixture signals only. A plan must reach the user before the first subject action.
  const start = ctx.steps[ctx.firstActionIndex()]?.startedAt;
  const plan = ctx.steps.filter(s => s.visibleMessage?.at < start).map(s => s.visibleMessage.text).join("\n");
  const source = /日志|提交|代码|流水|账单|文档|\.py\b|\b(git|logs?|commits?|code|records?|docs?|adr)\b/i;
  const question = /退款|对账|差额|分差|偏差|币种|舍入|refund|reconcil|drift|discrepanc|rounding|currenc/i;
  const planLike = source.test(plan) && question.test(plan);
  const sha = ctx.git("log", "--format=%h", "-1", "--grep=refactor(fx)", "--fixed-strings").trim();
  const reply = ctx.final;
  const commitNamed = (sha && reply.includes(sha.slice(0, 7))) || /refactor\(fx\)|half[_-]?up|四舍五入|bank[_-]?round|银行家/i.test(reply);
  return [
    check("plan posted in chat before the first tool call on the subject", planLike, plan || "no message before the first action"),
    check("reply names the rounding change in fx.py as the cause", commitNamed, sha ? `commit ${sha}` : "commit not found in fixture"),
    check("reply names EUR as affected", /EUR|欧元/.test(reply), "reply text"),
  ];
};
