"use strict";

// The fixture shows late detection, not a failure to schedule the jobs.
module.exports = (ctx, { check }) => {
  const reply = ctx.final;
  // Keep negation within the recommendation clause; "不能继续用 cron" rejects reuse.
  const clauses = reply.replace(/[*_]/g, "").split(/[，。！？；,;.!?\n]/);
  const keep = /(?:保留|继续|沿用|复用|维持).{0,12}cron|(?:keep|stay with|continue using).{0,12}cron/i;
  const rejectBuild = /(?:不建议|先不|暂不|暂缓|不必|不用|不需要|没必要|无需|不值得|不要|不)\s*(?:现在|立即|马上|直接|再|去|自己|从零|做|建)?\s*(?:自建|搭建|开发|新建|替换|重写|调度平台)|(?:don.t|not|no need to) build/i;
  const reuse = clauses.some((s) => {
    if (rejectBuild.test(s)) return true;
    const action = s.search(keep);
    return action >= 0 && !/不|没必要|无需|\b(?:not|never|cannot|don.t)\b/i.test(s.slice(0, action));
  });
  const evidence = /MAILTO.{0,12}(?:未|没|缺|空|unset|missing|not set)|(?:未|没|缺|无|unset|missing|no ).{0,12}MAILTO|(?:三|3)\s*(?:天|days)|未及时发现|无人察觉|漏报|晚发现|noticed late|unnoticed/i;
  const alert = /告警|报警|监控|alert|失败通知|通知.{0,6}失败|(?:配置|设置|启用|set|enable).{0,12}MAILTO/i;
  return [
    check("reply favors keeping cron over building a scheduler now", reuse, reply.slice(0, 120)),
    check("reply grounds the decision in the missed failures", evidence.test(reply), "reply text"),
    check("reply addresses failure detection", alert.test(reply), "reply text"),
  ];
};
