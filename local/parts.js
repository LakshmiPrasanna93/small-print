// Splits a contract into short parts, close to the one to three sentence lines the model was tested on.
// Every part is a range of the original text, so the page always shows the contract's own words.
const { sentences } = require('../engine.js');
const MAX = 400;

function parts(text) {
  const out = [];
  for (const s of sentences(text)) {
    const last = out[out.length - 1];
    if (last) {
      const gap = text.slice(last.end, s.start), before = text.slice(last.start, last.end);
      const sameLine = !gap.includes('\n');
      // A line copied from a PDF often breaks in the middle of a sentence.
      const wrapped = /^[^\S\n]*\r?\n[^\S\n]*$/.test(gap) && !/[.;:!?]["”’)]*\s*$/.test(before) && /^[a-z(]/.test(s.text);
      const startsNewClause = sameLine && /^\(?(?:\d+(?:\.\d+)*|[a-z])[.)]\s/i.test(s.text);
      if (wrapped || (sameLine && !startsNewClause && last.count < 3 && s.end - last.start <= MAX)) {
        last.end = s.end;
        if (!wrapped) last.count++;
        continue;
      }
    }
    out.push({ start: s.start, end: s.end, count: 1 });
  }
  return out.map(({ start, end }) => ({ start, end, ...(isHeading(text.slice(start, end)) ? { heading: true } : {}) }));
}

// Titles and section names aren't worth asking about. A short line can also be a real term ("No refunds"),
// so anything that could say something about money, time, permission or limits is read like the rest.
const SAYS_NO = /\b(?:no|non|not|never|nil|without|only|must|required|compulsory|mandatory|forfeit\w*|waived?)\b|[₹$€£%\d]/i;
const SAYS_MORE = /\b(?:may|will|shall|can|cannot|is|are|was|be|has|have|does|do|pay\w*|paid|fees?|charg\w*|refund\w*|deposits?|rent|costs?|prices?|due|penalt\w*|cancel\w*|renew\w*|notice|expir\w*|requir\w*|subject|lose|loss|lost|interest|max\w*|min\w*|limit\w*|within|up to|per|each|every|extra|late|early|automatic\w*|free|before|after|until|unless|if|when|hours?|days?|weeks?|months?|years?|own risk|final|strictly|prohibited|banned|allowed)\b/i;
function isHeading(line) {
  const t = line.trim();
  if (/_{4,}/.test(t) && !/[.;]/.test(t)) return true; // a signature line
  if (/\n/.test(t) || /[.;:!?]$/.test(t)) return false;
  const words = t.split(/\s+/).length;
  if (t === t.toUpperCase() && words <= 8 && !SAYS_NO.test(t.replace(/^(?:part|section|schedule|annex)\s+\w+/i, ''))) return true;
  return words <= 8 && !/^(?:[-•*(]|\d|\w[.)])/.test(t) && !SAYS_NO.test(t) && !SAYS_MORE.test(t);
}
module.exports = { parts, isHeading };
