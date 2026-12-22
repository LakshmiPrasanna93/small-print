const test = require('node:test');
const assert = require('node:assert');
const P = require('./engine.js');
const ids = (t) => P.read(t).seen;

test('finds each kind of clause in ordinary contract wording', () => {
  const samples = {
    renewal: 'This agreement shall automatically renew for a further 11 months.',
    lockin: 'There is a lock-in period of six months.',
    early: 'An early termination fee of $200 applies.',
    increase: 'The rent shall increase by 5% every year.',
    deposit: 'The tenant shall pay a security deposit of Rs. 50,000.',
    late: 'Any delay in payment will attract interest at 18% per annum.',
    notice: 'Either party may leave by giving 30 days’ written notice.',
    theyend: 'We may suspend the service at any time.',
    nonrefund: 'The booking amount is non-refundable.',
    liability: 'The company shall not be liable for any loss.',
    repairs: 'All repairs up to Rs. 3,000 shall be borne by the tenant.',
    data: 'We may share your personal information with our partners.',
    disputes: 'Disputes will be settled by arbitration.',
  };
  for (const [id, text] of Object.entries(samples)) assert.ok(ids(text).includes(id), `${id}: ${ids(text)}`);
  assert.strictEqual(Object.keys(samples).length, P.CLAUSES.length);
});
test('leaves harmless sentences alone', () => {
  assert.deepStrictEqual(ids('The flat has two bedrooms. The tenant may keep one cat. Please notice the view.'), []);
});
test('"Rs." does not end a sentence', () => {
  const s = P.sentences('The deposit is Rs. 50,000 in total. It is paid once.');
  assert.deepStrictEqual(s.map((x) => x.text), ['The deposit is Rs. 50,000 in total.', 'It is paid once.']);
});
test('positions point at the exact text', () => {
  const t = 'One line.\n  The rent shall increase by 5% every year. Fine.';
  for (const s of P.sentences(t)) assert.strictEqual(t.slice(s.start, s.end), s.text);
});
test('pulls out money, percentages and times', () => {
  const f = P.facts('Pay ₹1,200 or 2.5% within seven days, or 2 months later.');
  assert.deepStrictEqual(f.money, ['₹1,200']);
  assert.deepStrictEqual(f.percent, ['2.5%']);
  assert.deepStrictEqual(f.time.map((t) => [t.n, t.unit]), [[7, 'day'], [2, 'month']]);
});
test('picks the notice period, not another time in the same clause', () => {
  const r = P.read('After the first twelve months have passed and all dues are fully cleared, either party may end this by giving two months’ notice.');
  assert.deepStrictEqual([r.notice.n, r.notice.unit], [2, 'month']);
});
test('works out the last day to give notice', () => {
  assert.strictEqual(P.lastDay('2027-03-31', { n: 30, unit: 'day' }), '2027-03-01');
  assert.strictEqual(P.lastDay('2027-03-31', { n: 1, unit: 'month' }), '2027-02-28');
  assert.strictEqual(P.lastDay('2027-01-15', { n: 2, unit: 'month' }), '2026-11-15');
  assert.strictEqual(P.lastDay('', { n: 1, unit: 'month' }), null);
});
test('says what a contract leaves out, but not for a short snippet', () => {
  const long = 'The room is let furnished and includes a bed, a desk, a chair and a lamp. '.repeat(4);
  assert.ok(P.read(long).silent.some((s) => s.id === 'notice'));
  assert.deepStrictEqual(P.read('Hello there.').silent, []);
});
test('asks each question once, most serious first', () => {
  const r = P.read('The deposit is refundable. The deposit is held. This shall automatically renew each year.');
  const q = P.questions(r);
  assert.strictEqual(q.length, 2);
  assert.strictEqual(q[0].name, 'Renews by itself');
});
test('empty text is safe', () => {
  assert.deepStrictEqual(P.read('').found, []);
});
