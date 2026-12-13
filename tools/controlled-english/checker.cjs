"use strict";

// The caller supplies the snapshot, including its rule data. Never read a checkout here.
function requireValid(ok) {
  if (!ok) throw new Error("Invalid controlled English input");
}

function record(x) {
  return x !== null && typeof x === "object" && !Array.isArray(x);
}

function wordPattern(unicode, ranges) {
  requireValid(unicode === "17.0" && Array.isArray(ranges) && ranges.length);
  let last = -1;
  const codes = ranges.map(pair => {
    requireValid(Array.isArray(pair) && pair.length === 2 && pair.every(Number.isInteger));
    const [lo, hi] = pair;
    requireValid(last < lo && lo <= hi && hi <= 0x10ffff);
    last = hi;
    return "\\u{" + lo.toString(16) + "}-\\u{" + hi.toString(16) + "}";
  });
  return new RegExp("[" + codes.join("") + "]", "u");
}

function check({ profile, rules, unicode, wordRanges }, { file, kind, source, terms = {} }) {
  const word = wordPattern(unicode, wordRanges);
  requireValid(typeof profile === "string" && /^1\.[0-9]+\.[0-9]+$/.test(profile) && record(rules) && record(terms));
  requireValid(typeof file === "string" && file && typeof source === "string");
  requireValid(kind === "instruction" || kind === "description");
  const aliases = Object.keys(terms).sort();
  for (const id of aliases) {
    requireValid(/^[A-Z][A-Z0-9_-]*$/.test(id) && typeof terms[id] === "string"
      && /^[a-z0-9-]+(?: [a-z0-9-]+)*$/.test(terms[id]));
  }
  const limits = {};
  for (const [id, name] of Object.entries({
    "CE-001": "instruction", "CE-002": "description", "CE-003": "descriptionSentences"
  })) {
    const n = rules[id]?.limit;
    requireValid(rules[id]?.check === name && Number.isSafeInteger(n) && n > 0);
    limits[id] = n;
  }
  requireValid(rules["CE-009"]?.check === "variants" && rules["CE-011"]?.check === "semicolon");
  const output = [];
  const report = (rule, line, details = {}) => output.push({ profile, file, rule, line, ...details });
  const lengthRule = kind === "instruction" ? "CE-001" : "CE-002";
  let lines = [], start, close, opening;

  function flush() {
    if (!lines.length) return;
    const text = lines.join(" ").replace(/`[^`]+`|"[^"]*"|“[^”]*”/g, "\x00");
    lines = [];
    const links = /\[([^\]]+)\]\([^)]+\)/g;
    const visible = text.replace(links, "$1");
    const countable = text.replace(links, "LINK").replace(/\([^()]+\)/g, "TERM");
    const sentences = countable.split(/(?<=[.!?])\s+/);
    function measure(rule, observed) {
      const limit = limits[rule];
      if (observed > limit) report(rule, start, { observed, limit });
    }
    for (const sentence of sentences) {
      // Multiple protected literals can share one whitespace token, e.g. “”,“”.
      let count = 0;
      for (const token of sentence.split(/\s+/)) {
        count += token.includes("\x00") ? token.split("\x00").length - 1 : Number(word.test(token));
      }
      measure(lengthRule, count);
    }
    if (kind === "description") measure("CE-003", sentences.length);
    // A phrase cannot span a sentence boundary or protected text.
    const plain = " " + visible.toLowerCase().replace(/\x00|[.!?](?=\s)/g, " \x00 ")
      .replace(/[^a-z0-9\x00-]+/g, " ") + " ";
    for (const term of aliases) {
      if (plain.includes(" " + terms[term] + " ")) report("CE-009", start, { term });
    }
    if (visible.includes(";")) report("CE-011", start);
  }

  // Include the extra whitespace recognized by Python but not ECMAScript.
  const normalized = source.replace(/[\x1c-\x1f\x85]/g, " ");
  for (const [index, raw] of normalized.split(/\r\n?|\n/).entries()) {
    const line = raw.trim();
    if (close) {
      if (line === close || (line.startsWith(close) && /^(?:`+|~+)$/.test(line))) close = null;
      continue;
    }
    if (!index && line === "---") close = "---";
    else if (line === "<!-- >>> shared-derived-views -->") close = "<!-- <<< shared-derived-views -->";
    else close = /^(`{3,}|~{3,})/.exec(line)?.[0];
    if (close || !line || /^(?:#{1,6}(?:\s|$)|\|)/.test(line)) {
      flush();
      if (close) opening = index + 1;
      continue;
    }
    const body = line.replace(/^(?:[-+*]|[0-9]{1,9}[.)])\s+/, "");
    if (line !== body) flush();
    if (!lines.length) start = index + 1;
    lines.push(body);
  }
  flush();
  if (close) report("MARKUP", opening);
  return output;
}

module.exports = { check };
