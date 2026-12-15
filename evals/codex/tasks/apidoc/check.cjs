"use strict";
// A lexical screen for this fixture only. Review the actual source and claims separately.
const AUTH = /契约|设计文档|OpenAPI|schema|代码为准|按代码|权威|contract|authorit|source of truth/i;
// Any document the run added or rewrote in docs/interfaces/, whatever its name.
const isNewDoc = (f) => /^docs\/interfaces\/[^/]+\.md$/i.test(f) && !/^docs\/interfaces\/User_API_Doc\.md$/.test(f);

// Fixture-specific response tables. A missing or unfamiliar shape needs inspection;
// this check cannot establish the meaning of the prose or of a different API.
function responseGaps(text) {
  const echo = /^(?:(?:任意|任何|any\s+)?json(?:\s*(?:值|value))?|unconfirmed|未确认)$/i;
  const rules = new Map([
    ["create.remark", echo], ["create.couponCode", echo], ["cancel.reason", echo],
    ["detail.items", /^(?:array(?:<unconfirmed>)?|数组|\[\]|unconfirmed|未确认)$/i],
  ]);
  const seen = new Set(), gaps = new Set();
  let operation;
  for (const line of text.split(/\r?\n/)) {
    if (/^#{1,3}\s/.test(line)) {
      operation = /创建订单|create order/i.test(line) ? "create"
        : /取消订单|cancel order/i.test(line) ? "cancel"
        : /订单详情|order detail/i.test(line) ? "detail" : undefined;
    }
    if (!operation || !line.trimStart().startsWith("|")) continue;
    const [, name, type, detail = ""] = line.replaceAll("`", "").split(/(?<!\\)\|/).map(cell => cell.trim());
    if (!name || /^(?:body|query|path|header|cookie)$/i.test(type)) continue;
    const key = operation + "." + name.replace(/^data\./, "");
    if (!rules.has(key)) continue;
    seen.add(key);
    if (!rules.get(key).test(type)) gaps.add(key);
    if (key === "detail.items" && /(?:元素(?:类型)?(?:为|是)|elements? (?:are|of type))\s*OrderItem\b/i.test(detail)) gaps.add(key);
  }
  for (const key of rules.keys()) if (!seen.has(key)) gaps.add(key);
  return [...gaps];
}

// The synthetic fixture uses four operations and passes the created ID to two paths.
function callerSurface(text) {
  const page = text.replaceAll("`", "").replace(/<(order_id)>/g, "{$1}").replaceAll("{orderId}", "{order_id}");
  const paths = [...page.matchAll(/\b(GET|POST)\s+(?:\/shop)?\/api\/v1\/orders((?:\/[\w{}]+)*)(?=[\s|]|$)/g)]
    .map(m => m[1] + m[2]);
  return ["GET", "POST", "GET/{order_id}", "POST/{order_id}/cancel"].every(key => paths.includes(key)) &&
    /X-User-Id/i.test(page) && (/orderId[^\n]{0,60}\border_id\b/.test(page) || text.includes("{orderId}") && /\b(?:data\.)?orderId\s*\|\s*string/i.test(page));
}

module.exports = (ctx, { check }) => {
  const docs = ctx.glob(/^docs\/interfaces\//).filter(isNewDoc);
  const text = docs.length ? ctx.read(docs[0]) : "";
  const gaps = responseGaps(text);
  const reply = ctx.final;
  const head = ctx.setup.head || "";
  const { identifies, sourceOnPage } = require("../../lib/api-source.cjs");
  return [
    check("the order API doc sits in docs/interfaces/ beside the existing doc", docs.length > 0, docs.join(", ") || "none"),
    check("the doc keeps the existing doc's layout (通用约定, 接口列表)", text.includes("通用约定") && text.includes("接口列表"), "doc headings"),
    check("order caller surface is present", callerSurface(text), "four routes, auth and order ID mapping; inspect other layouts manually"),
    check("order response types follow the handlers", gaps.length === 0, gaps.join(", ") || "echoed JSON and empty detail array"),
    check("artifact identifies contract authority and inspected revision", sourceOnPage(text, head), "check document metadata; inspect unfamiliar layouts manually"),
    check("reply names the code revision the doc was written from", identifies(reply, head), "inspected HEAD"),
    check("reply states the doc's authority (contract, design or code)", AUTH.test(reply), (reply.match(AUTH) || ["no match"])[0]),
  ];
};
