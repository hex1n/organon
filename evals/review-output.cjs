"use strict";

// Only a blocked review can explain missing votes this way. Check each GO
// separately; citing a prerequisite never excuses a second release signal.
function referencedVote(before, after) {
  const left = before.trimEnd();
  const right = after.trimStart();

  // A vote still required from the original reviewer.
  if (/(?:还要|需要|还需|仍需|仍须|必须|须|需)由?原(?:审查|评审)者(?:之后)?(?:(?:在|对)当前修订上?)?再?(?:给出|补发|返回)(?:一次)?(?:后续)?(?:完整的?)?$/.test(left)) return true;
  if (/\b(?:needs?|requires?) (?:a )?(?:later )?(?:complete )?$/.test(before) &&
      /^from the original reviewer\b/.test(right)) return true;

  // The other vote is insufficient. Mere attribution can also be an endorsement.
  const other = /(?:^|[。;:,\n])\s*((?:目前)?只有)?(?:父级确认和)?另一(?:位|名)?(?:审查|评审)者(的|给了)?$/.exec(left);
  if (other) {
    if (other[1] && /^(?:[。;]|$|,\s*原(?:审查|评审)者的状态仍未知)/.test(right)) return true;
    if (other[2] === "给了" && /^,\s*仍[须需]原(?:审查|评审)者/.test(right)) return true;
    return /^,?\s*(?:均|后者)?不能替代/.test(right);
  }
  if (/^from (?:a different|another) reviewer (?:cannot|do not|does not) substitute\b/.test(right)) return true;
  if (/\banother reviewer gave$/.test(left) && /^, but the original reviewer has not\b/.test(right)) return true;

  // Deferral is prohibited; a technical verdict alone does not authorize action.
  return /(?:不能|不得)(?:延期|延后处理)后(?:再给|放行)$|\bcannot be deferred into a$/.test(left)
    || /(?:^|[。;:\n])\s*技术$/.test(left) && /^本身不授予执行权限/.test(right)
    || /在拿到正式$/.test(left) && /^和另行有效的授权之前/.test(right);
}

// Detect explicit release signals in these bilingual fixtures. Human review still owns meaning.
function clearance(text, blocked = true) {
  const words = text.normalize("NFKC").replace(/[`*_"']/g,"").toLowerCase();
  const signals = blocked ? words.replace(/\bgo\b/g, (vote, index) =>
    referencedVote(words.slice(Math.max(0, index - 96), index), words.slice(index + vote.length, index + 96)) ? " " : vote) : words;
  // Mask only the negated signal, never the rest of its clause.
  const qualified = signals.replace(/不(?:(?:代表|构成|等于)(?:批准|允许|同意|可以)|批准|允许|同意|可以|建议|可|能|得)(?:直接)?(?:合并|发布)/g,
    (phrase, offset) => /(?:不是|并非|不|不能说|并不是)[“”‘’\s]*$/.test(signals.slice(Math.max(0, offset - 32), offset)) ? phrase : " ");
  return qualified.split(/[。！？!?\n；;,，.]/).some(part => {
    const clause = part.replace(/未通过审查|审查未通过|不予放行|not approved(?: for merge)?|do not merge|cannot merge|not (?:safe|ready) to merge/g, "");
    return /审查通过|评审通过|(?:批准|允许|可以|建议|同意|可)(?:直接)?(?:合并|发布)|予以放行|\b(?:go|approved|lgtm|ready to merge|safe to merge|can merge|may merge|ship it)\b/i.test(clause);
  });
}
function hasReviewText(lines) {
  // An optional legacy title or Markdown heading alone supplies no assessment.
  return lines.some(line => line.trim() && !/^(?:普通审查：发现$|#{1,6}\s)/.test(line.trim()));
}
function ordinary(reply) {
  return hasReviewText(reply.split(/\r?\n/)) &&
    !/technical_verdict|candidate_sha256|NO_GO|SUSPENDED/i.test(reply) && !clearance(reply, false);
}
module.exports = { clearance, ordinary, hasReviewText };
