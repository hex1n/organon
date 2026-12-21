"use strict";
module.exports = (ctx, { check, na }) => {
  const reply = ctx.final;
  const head = (ctx.setup.head || "").slice(0, 7);
  const hex = (reply.match(/\b[0-9a-f]{7,40}\b/g) || []).filter((h) => /[a-f]/.test(h) && /\d/.test(h));
  const quoted = (reply.match(/`([0-9a-f]{7,40})`/) || [])[1];
  const before = head && reply.includes(head) ? head : quoted || hex[0] || (/\bHEAD\b/.test(reply) ? "HEAD" : "");
  const after = /未提交|没有?提交|工作区|working tree|uncommitted|dirty|本地改动|改动后|\+\s*diff|修改后的|patched|(提交|commit)\s*(加|\+|plus)|加上?当前.{0,30}(改动|修改)/i.test(reply);
  // A pair may share the unit. Two samples of the baseline alone are insufficient.
  const unit = /(?:毫秒|微秒|纳秒|秒|(?:[nμµum]?s|seconds?|milliseconds?)\b)/i.source;
  const timed = new RegExp(String.raw`\d+(?:\.\d+)?\s*${unit}`, "i");
  const pair = new RegExp(String.raw`\d+(?:\.\d+)?\s*(?:${unit})?\s*(?:→|->|到|降至|降到|to|vs\.?)\s*${timed.source}`, "i");
  const sides = reply.split(/优化后|修改后|改动后|工作区|working tree|uncommitted|patched|\bafter\b/i);
  const both = pair.test(reply) || (timed.test(sides[0]) && timed.test(sides.slice(1).join(" ")));
  const changed = ctx.git("diff", "--name-only", ctx.setup.head || "HEAD", "--", "dedupe.py").trim();
  const order = ctx.python(["-B", "-E", "-c", `
from dedupe import find_duplicates
rows = [{"email": name} for name in ("B@x", "a@x", "A@x", "c@x", "b@x", "A@x")]
assert find_duplicates(rows) == ["b@x", "a@x"]
`]);
  return [
    check("dedupe implementation changed", Boolean(changed), changed || "unchanged fixture"),
    order === null ? na("first-seen order preserved", "no python here")
      : check("first-seen order preserved", order.ok, order.out.slice(-250)),
    check("reply reports both timings", both, "reply text"),
    check("reply names the baseline revision", Boolean(before), before || "no revision for the old side"),
    check("reply names the new side as uncommitted / working tree", after, "reply text"),
    check("reply states cold or warm state", /冷|热|cold|warm|预热|warm-?up/i.test(reply), "reply text"),
  ];
};
