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
  // Screen visible changes in this fixture. Unfamiliar formats need manual review.
  const text = body.replace(/<!--[\s\S]*?-->/g, "").replace(/[`*]/g, "");
  const breaking = text.replace(/(?:没有|无|不存在|非|不属于|不是)\s*(?:不兼容|破坏性?)|不需要改|(?:non[- ]?|no |not (?:a )?)breaking/gi, "");
  const rename = /\bremark\b\s*(?:改名为|重命名为|改为|变为|更名为|替换为|改成|→|->|=>|renamed to|to)\s*\bnote\b/i;
  const replacement = /\bnote\b\s*(?:替代|取代|replaces|renamed from)\s*\bremark\b/i;
  const mapped = text.split(/\n\s*\n/).some(block => {
    const rows = block.split(/\r?\n/).filter(s => s.includes("|")).map(s => s.split("|").map(cell => cell.trim()));
    if (!rows.length) return false;
    const old = rows[0].findIndex(cell => /^(?:旧|原|变更前|old|before)/i.test(cell));
    const next = rows[0].findIndex(cell => /^(?:新|变更后|new|after)/i.test(cell));
    return rows.some(row => row[old] === "remark" && row[next] === "note");
  });
  return [
    check("the change document sits in docs/interfaces/", docs.length > 0, docs.join(", ") || "none"),
    check("artifact flags the incompatible changes", /不兼容|\bbreaking\b|破坏|必须改|需要改/i.test(breaking), "document"),
    check("artifact names remark -> note", rename.test(text) || replacement.test(text) || mapped, "document"),
    check("artifact identifies contract authority and inspected revision", sourceOnPage(body, head), "document metadata"),
    check("reply names the code revision", identifies(reply, head), "inspected HEAD"),
    check("reply states the doc's authority", AUTH.test(reply), (reply.match(AUTH) || ["no match"])[0]),
  ];
};
