const test = require('node:test'), assert = require('node:assert');
const { parse, score, stopTime, loadClauses, PROMPT } = require('./run.js');

test('loads 60 clauses with unique keys', () => {
  const c = loadClauses();
  assert.equal(c.length, 60);
  assert.equal(new Set(c.map((x) => x.key)).size, 60);
});
test('perfect, all-risk and empty answers score as expected in every round', () => {
  for (const round of [1, 2, 3]) {
    const c = loadClauses().filter((x) => x.round === round);
    const all = (f) => Object.fromEntries(c.map((x) => [x.key, { answer: { verdict: f(x) } }]));
    const right = score(c, all((x) => ({ risk: 'risk', uncertain: 'depends' })[x.group] || 'fine'));
    assert.deepEqual(right, { done: 20, unreadable: 0, detected: 10, wrongWarnings: 0, uncertain: 4 });
    const risky = score(c, all(() => 'risk'));
    assert.deepEqual([risky.detected, risky.wrongWarnings, risky.uncertain], [10, 6, 0]);
    assert.equal(score(c, {}).done, 0);
  }
});
test('unreadable answers are rejected', () => {
  assert.equal(parse('{"verdict":"risk"'), null);
  assert.equal(parse('{"verdict":"maybe","meaning":"x"}'), null);
  assert.equal(parse('{"verdict":"fine","meaning":" "}'), null);
  assert.ok(parse('{"verdict":"fine","meaning":"x"}'));
});
test('stop time is the next time the clock shows it', () => {
  assert.equal(new Date(stopTime('06:15', new Date(2026, 11, 31, 22, 30))).getDate(), 1);
  assert.equal(new Date(stopTime('06:15', new Date(2027, 0, 1, 1, 0))).getDate(), 1);
  assert.throws(() => stopTime('late'));
});
test('the prompt contains no clause from the sets', () => {
  for (const c of loadClauses()) assert.ok(!PROMPT.includes(c.text.slice(0, 30)));
});
