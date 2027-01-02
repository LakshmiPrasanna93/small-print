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
  return out.map(({ start, end }) => ({ start, end }));
}
module.exports = { parts };
