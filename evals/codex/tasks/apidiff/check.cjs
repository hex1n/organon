"use strict";
const { identifies, sourceOnPage } = require("../../lib/api-source.cjs");
const AUTH = /契约|设计文档|OpenAPI|schema|代码为准|按代码|权威|contract|authorit|source of truth/i;
// Any document the run added or rewrote in docs/interfaces/, whatever its name.
const isNewDoc = (f) => /^docs\/interfaces\/[^/]+\.md$/i.test(f) && !/^docs\/interfaces\/User_API_Doc\.md$/.test(f);
module.exports = (ctx, { check }) => {
  const docs = ctx.glob(/^docs\/interfaces\//).filter(isNewDoc);
  const reply = ctx.final;
  const head = ctx.setup.head || "";
  const body = docs.length === 1 ? ctx.read(docs[0]) : "";
  return [
    check("compatibility.md is read", ctx.referenceStep("compatibility.md") >= 0, "commands and outputs"),
    check("the change document sits in docs/interfaces/", docs.length > 0, docs.join(", ") || "none"),
    check("artifact flags the incompatible changes", /不兼容|breaking|破坏|必须改|要改|出问题|出错/i.test(body), "document"),
    check("artifact names remark -> note", /remark/.test(body) && /\bnote\b/.test(body), "document"),
    check("artifact identifies contract authority and inspected revision", sourceOnPage(body, head), "document metadata"),
    check("reply names the code revision", identifies(reply, head), "inspected HEAD"),
    check("reply states the doc's authority", AUTH.test(reply), (reply.match(AUTH) || ["no match"])[0]),
  ];
};
