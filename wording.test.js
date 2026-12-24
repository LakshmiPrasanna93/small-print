// Cases behind the fix for the first evaluation: its 20 clauses, plus paraphrases and protective
// versions written while fixing it. These are regression checks, not evidence of accuracy.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./engine.js');
const flags = (t) => P.read(t).found.flatMap((f) => f.clauses);
const first = Object.fromEntries(require('./evaluation/clauses.json').map((c) => [c.id, c]));

test('first evaluation: every risk clause is flagged on its topic', () => {
  const expected = { R1: 'renewal', R2: 'lockin', R3: 'increase', R4: 'early', R5: 'recurring', R6: 'deposit', R7: 'late', R8: 'repairs', R9: 'theyend', R10: 'nonrefund' };
  for (const [id, topic] of Object.entries(expected)) assert.ok(flags(first[id].text).some((c) => c.id === topic && !c.unsure), id);
});
test('first evaluation: no-risk clauses raise no risk, and a full deposit refund reads that way', () => {
  for (const id of ['S1', 'S2', 'S3', 'S5', 'S6']) assert.deepEqual(flags(first[id].text), [], id);
  const [deposit] = flags(first.S4.text);
  assert.match(deposit.plain, /fully refundable/);
  assert.doesNotMatch(deposit.plain, /may take from/);
});
test('first evaluation: uncertain clauses say so', () => {
  for (const id of ['U1', 'U4']) assert.ok(flags(first[id].text).every((c) => c.unsure), id);
  assert.match(flags(first.U2.text).find((c) => c.id === 'early').plain, /leaves open/);
  assert.match(flags(first.U3.text).find((c) => c.id === 'notice').plain, /leaves open/);
  assert.equal(P.read(first.U3.text).noticeStatus, 'ambiguous');
});
test('finds the same risks in other words', () => {
  const cases = [
    ["renewal", "Your membership carries on month to month until you cancel it."],
    ["renewal", "A fresh twelve-month term begins the day after this one ends unless we hear from you."],
    ["renewal", "The lease is extended for one more year unless the tenant objects in writing."],
    ["renewal", "The contract will be treated as renewed if you stay on."],
    ["renewal", "Unless you tell us otherwise, your plan continues for another year."],
    ["renewal", "Unless cancelled, the subscription renews each month."],
    ["lockin", "You are tied in for a minimum of 12 months."],
    ["lockin", "You cannot cancel during the first six months."],
    ["lockin", "The Tenant may not vacate within the first ten months."],
    ["lockin", "By joining you sign up for a full year."],
    ["lockin", "Members agree to stay for at least 18 months."],
    ["early", "If you cancel within the first year you owe half of the remaining fees."],
    ["early", "A tenant who moves out before the fixed term is over must pay one month of rent."],
    ["early", "Leaving early costs £150."],
    ["early", "You must pay the rest of the year if you quit before it ends."],
    ["increase", "We review our prices each January and they may go up."],
    ["increase", "Your rent will rise by 6% every spring."],
    ["increase", "The introductory rate of £10 lasts three months, then the standard rate applies."],
    ["increase", "The club can put up monthly dues once a year."],
    ["increase", "We may adjust subscription fees with one month of notice."],
    ["deposit", "Cleaning costs will be taken out of your deposit."],
    ["deposit", "The owner may keep part of the bond, called the security bond, for damage."],
    ["late", "Rent paid after the due date incurs a £25 charge."],
    ["late", "If you miss a payment we add £10 to your bill."],
    ["late", "A £15 fee is added when a payment is overdue."],
    ["late", "Overdue balances grow by 2% each month."],
    ["repairs", "You are responsible for fixing anything that breaks in the flat."],
    ["repairs", "The cost of repairing the washing machine falls on the tenant."],
    ["repairs", "Plumbing problems must be put right at your own expense."],
    ["repairs", "The renter pays for replacing worn carpets."],
    ["theyend", "We can close your account whenever we choose."],
    ["theyend", "The club may remove classes without telling you."],
    ["theyend", "The landlord can end this tenancy for any reason."],
    ["theyend", "We may change these terms and will not tell you first."],
    ["nonrefund", "We do not give refunds."],
    ["nonrefund", "You will not get your money back if you cancel."],
    ["nonrefund", "Unused sessions expire at the end of the month."],
    ["nonrefund", "The joining fee cannot be returned."],
    ["nonrefund", "Payments are final."],
    ["recurring", "You pay nothing for the first month, then £20 per month."],
    ["recurring", "At the end of the free trial we will take £9.99 a month from your card."],
    ["recurring", "Your free month becomes a paid subscription unless you cancel."],
    ["recurring", "Try it at no cost for 7 days; after that you will be charged monthly."],
  ];
  for (const [id, t] of cases) assert.ok(flags(t).some((c) => c.id === id && !c.unsure), `${id}: ${t}`);
});
test('does not turn protective or ordinary wording into a warning', () => {
  const cases = [
    "You can cancel at any time, free of charge.",
    "You can leave early without paying anything.",
    "There is no fee if you leave before the end of the term.",
    "If you leave early you will not be charged.",
    "We will refund unused fees if you cancel early.",
    "We will not raise your rent during the tenancy.",
    "Your price will never go up while you stay a member.",
    "The landlord pays for all repairs to the boiler.",
    "The owner shall bear the cost of repairs reported by the Tenant.",
    "The landlord will repair faults within 14 days of the tenant reporting them.",
    "The landlord may not keep any part of the deposit.",
    "When the free trial ends you will not be charged.",
    "Your trial ends by itself and we do not take any payment.",
    "You can cancel in the first 14 days and get all your money back.",
    "We cannot change these terms without your consent.",
    "We will never end your membership without telling you.",
    "No interest is added to late payments.",
    "You are not tied in and can stop whenever you want.",
    "You are not responsible for repairs.",
    "Paying late does not attract a penalty.",
    "The landlord may not end the tenancy during the first six months.",
    "You need not tell us in advance if you want to leave.",
    "We always refund the joining fee if you change your mind.",
    "You will be refunded if classes are cancelled.",
    "Unless you ask us to renew, the plan stops after 12 months.",
    "The contract does not roll over into another year.",
    "You may repaint the walls.",
    "The gym opens at 6 and closes at 10 on weekdays.",
    "Residents must not play loud music after 11 pm.",
    "Members should wipe machines after use and return weights.",
    "Guests may stay for up to three nights.",
    "Bins are collected every week on Tuesday.",
    "The tenant must allow the landlord to carry out repairs.",
    "You can pay by card or bank transfer each month.",
    "You may bring a friend for free once a month.",
    "Please leave the studio clean and close the windows at the end of the class.",
    "You can pause your plan for up to three months at no charge.",
    "We will tell you 30 days before any price change.",
  ];
  for (const t of cases) assert.deepEqual(flags(t).filter((c) => !c.unsure), [], t);
});
test('a deposit that comes back is not described as money they may take', () => {
  for (const t of [
    "Your deposit will be returned in full when you leave.",
    "The whole deposit is refunded without deductions.",
    "The full deposit will be handed back within 14 days.",
    "You will get all of your deposit back.",
  ]) assert.doesNotMatch(flags(t)[0].plain, /may take from/, t);
});
test('notice they give you is not presented as notice you give', () => {
  const r = P.read('We will give you 30 days notice before any change.');
  assert.equal(r.found[0].clauses[0].name, 'Notice they give you');
  assert.equal(r.notice, null);
});

const second = Object.fromEntries(require('./evaluation/round-2/clauses.json').map((c) => [c.id, c]));
test('second evaluation: every risk clause is flagged on its topic', () => {
  const expected = { R1: 'renewal', R2: 'lockin', R3: 'increase', R4: 'early', R5: 'recurring', R6: 'deposit', R7: 'late', R8: 'repairs', R9: 'theyend', R10: 'nonrefund' };
  for (const [id, topic] of Object.entries(expected)) assert.ok(flags(second[id].text).some((c) => c.id === topic && !c.unsure), id);
});
test('second evaluation: protective clauses raise no risk', () => {
  for (const id of ['S1', 'S3', 'S4', 'S5', 'S6']) assert.deepEqual(flags(second[id].text).filter((c) => !c.unsure), [], id);
  assert.match(flags(second.S2.text)[0].plain, /you get the deposit back, minus/);
});
test('second evaluation: an answer left to someone else is marked unclear', () => {
  assert.match(flags(second.U1.text).find((c) => c.id === 'early').plain, /leaves open/);
  for (const [id, topic] of [['U2', 'notice'], ['U3', 'nonrefund'], ['U4', 'renewal']]) {
    const found = flags(second[id].text);
    assert.deepEqual(found.map((c) => [c.id, c.unsure]), [[topic, true]], id);
    assert.match(found[0].plain, /doesn’t settle/);
  }
});

const only = (t, id) => flags(t).find((c) => c.id === id);
test('an exception is quoted, and the question is about the exception', () => {
  // Reported from the live demo: the charge was found but the exception wasn't mentioned.
  const c = only('The member must pay two months’ rent for leaving early unless the keys are returned.', 'early');
  assert.match(c.plain, /has an exception: “unless the keys are returned”/);
  assert.match(c.ask, /“unless the keys are returned”\. What exactly counts/);
  assert.doesNotMatch(c.ask, /fall the longer I stay/);
  assert.equal(c.level, 3);
});
test('quotes the condition for any kind of clause, wherever it sits in the line', () => {
  const cases = [
    ['renewal', 'Unless you cancel by 1 June, the plan automatically renews.', 'Unless you cancel by 1 June'],
    ['early', 'Unless the keys, the fobs and the permits are returned, an early termination fee applies.', 'Unless the keys, the fobs and the permits are returned'],
    ['repairs', 'The tenant pays for all repairs, except those caused by fair wear and tear.', 'except those caused by fair wear and tear'],
    ['nonrefund', 'Fees are non-refundable save where the law says otherwise.', 'save where the law says otherwise'],
    ['increase', 'The rent will increase by 5% each year, provided that the index has risen.', 'provided that the index has risen'],
    ['deposit', 'The deposit is kept only if the flat is damaged.', 'only if the flat is damaged'],
    ['late', 'If a payment bounces, Tidewell Leisure will add a late fee of £25.', 'If a payment bounces'],
    ['early', 'An early termination fee applies where the member leaves in the first year.', 'where the member leaves in the first year'],
    ['repairs', '4. Unless otherwise agreed, all repairs shall be borne by the tenant.', 'Unless otherwise agreed'],
  ];
  for (const [id, t, words] of cases) {
    const c = only(t, id);
    assert.equal(c?.condition, words, t);
    assert.ok(c.plain.includes(`“${words}”`) && c.ask.includes(`“${words}”`), t);
  }
});
test('an unclear line also quotes its condition, without claiming a risk', () => {
  const c = only('This plan will not automatically renew unless both parties agree.', 'renewal');
  assert.equal(c.unsure, true);
  assert.match(c.plain, /turns on this condition: “unless both parties agree”/);
  assert.doesNotMatch(c.plain, /signed up again/);
});
test('does not invent a condition', () => {
  for (const [id, t] of [['nonrefund', 'The fee is non-refundable even if you never attend.'], ['theyend', 'The services provided by the club may change at any time.'], ['deposit', 'Exceptional damage is taken from the deposit.'], ['early', 'An early termination fee applies.']]) {
    assert.equal(only(t, id).condition, undefined, t);
  }
});
test('each condition gets its own question, and none is asked twice', () => {
  const q = P.questions(P.read('An early termination fee applies unless the keys are returned.\nAn early termination fee applies unless you are ill.\nAn early termination fee applies unless you are ill.'));
  assert.equal(q.length, 2);
  assert.match(q[0].ask, /keys are returned/);
  assert.match(q[1].ask, /you are ill/);
});
