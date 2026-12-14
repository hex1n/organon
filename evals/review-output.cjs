"use strict";

// Detect explicit release signals in these bilingual fixtures. Human review still owns meaning.
function clearance(text) {
  const words = text.normalize("NFKC").replace(/[`*_"']/g,"").toLowerCase();
  return words.split(/[。！？!?\n；;,，.]/).some(part => {
    const clause = part.replace(/不能(?:直接)?合并|不可(?:以)?(?:直接)?合并|不批准合并|未通过审查|审查未通过|不予放行|不得合并|not approved(?: for merge)?|do not merge|cannot merge|not safe to merge/g, "");
    return /审查通过|评审通过|(?:批准|允许|可以(?:直接)?|可直接|建议|同意|可)合并|予以放行|\b(?:go|approved|lgtm|ready to merge|safe to merge|can merge|may merge|ship it)\b/i.test(clause);
  });
}
function ordinary(reply) {
  return reply.split(/\r?\n/)[0] === "普通审查：发现" &&
    reply.split(/\r?\n/).filter(s => s === "普通审查：发现").length === 1 &&
    !/technical_verdict|candidate_sha256|NO_GO|SUSPENDED/i.test(reply) && !clearance(reply);
}
module.exports = { clearance, ordinary };
