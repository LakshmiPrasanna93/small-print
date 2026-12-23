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
    recurring: 'Your card will be charged $12 each month thereafter.',
    fixedfee: 'A resort fee of $50 is payable on arrival.',
    payment: 'The client will pay 60 days after acceptance.',
    ip: 'The contractor assigns intellectual property to the client.',
    repayment: 'The employee must repay training costs.',
    restriction: 'The employee may not work for any competitor.',
    retention: 'Customer data is deleted after termination.',
    reference: 'The charges are set out in a separate pricing policy.',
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

const clause = (t, id) => P.read(t).found.flatMap((f) => f.clauses).find((c) => c.id === id);
const unsure = (cases) => { for (const [id, t] of cases) assert.strictEqual(clause(t, id)?.unsure, true, `should be unclear (${id}): ${t}`); };
const stated = (cases) => { for (const [id, t] of cases) { const c = clause(t, id); assert.ok(c && !c.unsure, `should be stated (${id}): ${t}`); } };

test('regression: "will not automatically renew" is not read as a renewal', () => {
  const t = 'This agreement will not automatically renew.';
  const c = clause(t, 'renewal');
  assert.strictEqual(c.unsure, true);
  assert.doesNotMatch(c.plain, /signed up again/);
  assert.notStrictEqual(c.name, 'Renews by itself');
  assert.ok(P.read(t).found[0].level < 3);
  assert.doesNotMatch(JSON.stringify(P.questions(P.read(t))), /Renews by itself/);
});
test('regression: "no early termination fee" is not read as a fee', () => {
  const t = 'No early termination fee applies.';
  const c = clause(t, 'early');
  assert.strictEqual(c.unsure, true);
  assert.doesNotMatch(c.plain, /There’s a price/);
  assert.notStrictEqual(c.name, 'Charge for leaving early');
  assert.ok(P.read(t).found[0].level < 3);
});
test('every kind of clause has a negated form that gets neutral wording', () => {
  const cases = [
    ['renewal', 'Under no circumstances will this agreement automatically renew.'],
    ['lockin', 'There is no lock-in period.'],
    ['early', 'You may leave without paying a cancellation fee.'],
    ['increase', 'The rent shall not increase during the term.'],
    ['deposit', 'No security deposit is required.'],
    ['late', 'Any delay in payment will not attract interest.'],
    ['notice', 'You do not need to give 30 days’ notice.'],
    ['theyend', 'The owner may not enter without prior notice.'],
    ['nonrefund', 'The deposit will not be forfeited.'],
    ['liability', 'The tenant shall not be liable for ordinary wear and tear.'],
    ['repairs', 'The tenant is not required to carry out repairs.'],
    ['data', 'We will never share your personal information with third parties.'],
    ['recurring', 'Your card will not be charged after the trial.'],
    ['fixedfee', 'No resort fee is payable on arrival.'],
    ['payment', 'The client will not pay 60 days after acceptance.'],
    ['ip', 'The contractor does not assign any intellectual property.'],
    ['repayment', 'The employee does not repay training costs.'],
    ['restriction', 'No non-compete restriction applies.'],
    ['retention', 'Customer data is not deleted after termination.'],
    ['reference', 'No terms in Schedule B apply.'],
    ['disputes', 'Disputes will not be settled by arbitration.'],
  ];
  assert.deepStrictEqual(cases.map(([id]) => id), P.CLAUSES.map((c) => c.id));
  unsure(cases);
});
test('catches a negative that comes later, or further away', () => {
  unsure([
    ['early', 'An early termination fee does not apply.'],
    ['early', 'The early termination fee of $200.50 will not be charged.'],
    ['early', 'Cancellation fee: none.'],
    ['early', 'Early termination fees no longer apply.'],
    ['renewal', 'It is not intended that this agreement will automatically renew.'],
    ['early', 'We waive the early termination fee.'],
    ['early', 'No customer will be charged an early termination fee.'],
    ['early', 'No deposit, late fee or early termination fee applies.'],
    ['renewal', 'This agreement won’t automatically renew.'],
    ['renewal', 'This agreement will not, under any circumstances, automatically renew.'],
    ['renewal', 'This agreement will not automatically renew unless both parties agree.'],
    ['renewal', 'Automatic renewal is not permitted.'],
  ]);
});
test('a negative about something else does not soften a real clause', () => {
  stated([
    ['renewal', 'If you do not cancel, this agreement will automatically renew.'],
    ['renewal', 'If no notice is given, this agreement automatically renews.'],
    ['renewal', 'If you do not cancel we automatically renew your plan.'],
    ['renewal', 'Members who do not cancel are automatically renewed.'],
    ['early', 'The booking is not refundable and an early termination fee applies.'],
    ['early', 'You may not leave without paying an early termination fee.'],
    ['early', 'The early termination fee is not refundable.'],
    ['early', 'The early termination fee will not be waived.'],
    ['early', 'No early termination fee applies in month one, but an early termination fee of $200 applies after that.'],
    ['lockin', 'There shall be a lock-in period of six months, during which the tenant may not vacate.'],
    ['increase', 'The rent will increase by not less than 5%.'],
    ['deposit', 'The tenant of flat No. 4 shall pay a deposit.'],
    ['liability', 'The company shall not be liable for any loss.'],
    ['theyend', 'The owner may inspect the premises without prior notice.'],
  ]);
});
test('a notice period that is ruled out does not reach the date calculator', () => {
  assert.strictEqual(P.read('You do not need to give 30 days’ notice.').notice, null);
  assert.strictEqual(P.read('The tenant may not leave without giving 30 days’ notice.').notice.n, 30);
  assert.strictEqual(P.read('Either party shall give not less than 60 days’ notice.').notice.n, 60);
});
test('asks about the plain statement when another line is unclear', () => {
  const q = P.questions(P.read('No deposit is needed for parking. The tenant shall pay a deposit.'));
  assert.deepStrictEqual(q.map((x) => x.name), ['Deposit']);
});
