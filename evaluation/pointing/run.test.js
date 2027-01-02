const test = require('node:test'), assert = require('node:assert');
const { check, score, parseLine, parseWhole, AGREEMENTS, MIX } = require('./run.js');

const sample = () => AGREEMENTS.flatMap((agreement) => Object.entries(MIX).flatMap(([group, n]) => Array(n).fill(group))
  .map((group, i) => ({ agreement, line: i + 1, group, text: `${agreement} ${i}`, reason: 'x' })));

test('a complete set passes the check, and gaps are named', () => {
  assert.deepEqual(check(sample()), []);
  assert.ok(check(sample().slice(1)).length);
  const s = sample(); s[0].group = 'open';
  assert.ok(check(s).some((b) => b.includes('rental')));
});
test('pointing at the right lines passes; at everything or nothing fails', () => {
  const s = sample().filter((c) => c.agreement === 'gym');
  assert.deepEqual(score(s, (c) => c.group !== 'harmless'), { risk: 10, open: 4, harmless: 0, unreadable: 0, pass: true });
  assert.equal(score(s, () => true).pass, false);
  assert.equal(score(s, () => false).pass, false);
  assert.equal(score(s, () => null).unreadable, 20);
});
test('answers that cannot be read are null', () => {
  assert.equal(parseLine('{"point":"maybe"}'), null);
  assert.equal(parseLine('{"note":"x","poi'), null);
  assert.equal(parseWhole('{"lines":"1"}'), null);
  assert.deepEqual(parseWhole('{"lines":[2,2,5]}'), [2, 5]);
});
