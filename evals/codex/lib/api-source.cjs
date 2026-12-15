"use strict";

// Fixture-specific triage, not proof of contract correctness. Inspect other layouts manually.
function identifies(value, head) {
  return !!head && (value.match(/\b[a-f0-9]{7,40}\b/gi) || [])
    .some(id => head.startsWith(id.toLowerCase()));
}

function sourceOnPage(text, head) {
  const page = text.replace(/<!--[\s\S]*?-->/g, "").replace(/^(?:\s*~~~|\s*```)[\s\S]*?^(?:\s*~~~|\s*```)/gm, "");
  const named = /(?:契约(?:来源|依据|权威)|权威来源|contract (?:source|authority)|source of truth)[ \t]*[:：为][ \t]*[\p{L}\d]/iu;
  const approved = /已批准的?(?:服务|接口)?契约\s*\S|approved (?:API )?contract\s+v?\d/i;
  const absent = /无(?:独立|已批准的?)?契约|未(?:发现|找到|提供).{0,10}(?:契约|规范|接口定义)|no approved (?:contract|schema)/i;
  const lines = page.replace(/[*`]/g, "").split(/\r?\n/);
  const revision = /(?:修订|版本|快照|代码|观察|检查|revision|snapshot|commit|HEAD|inspected at)\s*(?:main\s*(?:对比|→))?\s*[:：@]?\s*([a-f0-9]{7,40})\b/gi;
  const evidence = lines.filter(line => !/示例|举例|example|illustrative/i.test(line));
  const inspected = evidence.flatMap(line => [...line.matchAll(revision)].map(m => m[1]));
  return evidence.some(line => named.test(line) || approved.test(line) || absent.test(line)) &&
    inspected.length > 0 && inspected.every(id => identifies(id, head));
}

module.exports = { identifies, sourceOnPage };
