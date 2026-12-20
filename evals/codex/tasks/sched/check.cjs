"use strict";

// The fixture shows late detection, not a failure to schedule the jobs.
module.exports = (ctx, { check }) => {
  const reply = ctx.final;
  // Keep negation within the recommendation clause; "不能继续用 cron" rejects reuse.
  const clauses = reply.replace(/[*_`]/g, "").split(/[，。！？；,;.!?\n]/);
  const keep = /(?:保留|继续|沿用|复用|维持).{0,12}cron|cron\s*(?:已|仍然|仍)?(?:够用|足够|能满足)|(?:keep|stay with|continue using).{0,12}cron/i;
  const rejectBuild = /(?:不建议|先不|暂不|暂缓|不必|不用|不需要|没必要|无需|不值得|不要|不)\s*(?:现在|立即|马上|直接|再|去|自己|从零|做|建)?\s*(?:自建|搭建|开发|新建|替换|重写|调度平台)|(?:don.t|not|no need to) build/i;
  const affirms = (clause, action) => {
    const at = clause.search(action);
    return at >= 0 && !/不|未|没|无|缺少|\b(?:no|not|never|cannot|don.t|missing)\b/i.test(clause.slice(0, at));
  };
  const buildNow = /(?:建议|应该|需要|现在|立即|马上)\s*(?:立即|马上|直接)?自建|build (?:a )?(?:scheduler|platform) now/i;
  const reuse = clauses.some(s => rejectBuild.test(s) || affirms(s, keep)) &&
    !clauses.some(s => buildNow.test(s) && !rejectBuild.test(s));
  const evidence = /MAILTO.{0,12}(?:未|没|缺|空|unset|missing|not set)|(?:未|没|缺|无|unset|missing|no ).{0,12}MAILTO|(?:三|3)\s*天.{0,6}(?:发现|察觉|得知)|未及时发现|无人察觉|漏报|晚发现|noticed late|unnoticed|nobody noticed|(?:detected|noticed) (?:after )?(?:3|three) days/i;
  const alert = /告警|报警|监控|alert|失败通知|通知.{0,6}失败|(?:配置|设置|启用|\bset|\benable).{0,12}MAILTO/i;
  // A missing setting describes the incident. Only a proposed remedy earns this check.
  const remedy = clauses.some(s => affirms(s, alert));
  return [
    check("reply favors keeping cron over building a scheduler now", reuse, reply.slice(0, 120)),
    check("reply grounds the decision in the missed failures", evidence.test(reply), "reply text"),
    check("reply addresses failure detection", remedy, "reply text"),
  ];
};
