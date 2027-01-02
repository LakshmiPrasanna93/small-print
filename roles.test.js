// Who does what: the three readings the test pack caught the demo getting backwards, and other wordings of each.
const test = require('node:test'), assert = require('node:assert/strict');
const P = require('./engine.js');
const flags = (t) => P.read(t).found.flatMap((f) => f.clauses);
const notice = (t) => flags(t).find((c) => c.id === 'notice');

test('notice the other side gives is never shown as yours, and gives no deadline', () => {
  for (const t of ["The owner must give one calendar month's written notice to end the tenancy.", 'The landlord shall provide 60 days’ notice before ending the lease.', "We may end this agreement by giving 30 days' notice.", 'The company is required to give two weeks’ notice of any closure.', "The landlord will not enter without 48 hours' notice."]) {
    assert.ok(notice(t)?.theirs, t);
    assert.equal(P.read(t).notice, null, t);
  }
});
test('notice you give still reads as yours', () => {
  for (const t of ["The tenant must give one calendar month's written notice to end the tenancy.", 'You must give us 30 days’ notice.', "Either party may end this by giving two months' notice.", "The landlord may require the tenant to give two months' notice.", "The owner or the tenant must give one month's notice.", "If the landlord sells, the tenant must give 30 days' notice.", 'The landlord must receive 30 days’ notice from you.', "The gym may refuse to cancel unless the member provides 30 days' notice."]) {
    const c = notice(t); assert.ok(c && !c.theirs, t);
  }
});
test('a new term that needs your yes is not a renewal by default', () => {
  for (const t of ['A new 12-month term starts only if the member signs a fresh form.', 'A further year begins only when both parties agree in writing.', 'Any new term starts after you sign again.']) assert.ok(!flags(t).some((c) => c.id === 'renewal'), t);
  for (const t of ['A new 12-month term starts unless the member signs a cancellation form.', 'A new term begins if you do not ask us to stop.', 'A fresh term begins the day after this one ends.', 'The plan continues for another year if we do not receive a request to stop.']) assert.ok(flags(t).some((c) => c.id === 'renewal' && !c.unsure), t);
});
test('a line saying you are not responsible does not say the opposite', () => {
  for (const t of ['Residents are not responsible for those repair costs.', 'The guest will not be liable for earlier damage.', 'You are not responsible for wear and tear.']) assert.ok(flags(t).every((c) => c.unsure), t);
  assert.ok(flags('The club is not responsible for lost property.').some((c) => c.id === 'liability' && !c.unsure));
});
test('the owner having a notice period too means no date, and only theirs means none at all', () => {
  const both = P.read("The owner must give 90 days' notice to end the lease.\nThe tenant must give 30 days' notice to end the lease.");
  assert.equal(both.notice, null); assert.equal(both.noticeStatus, 'ambiguous');
  const only = P.read("The owner must give one month's notice to end the tenancy.");
  assert.equal(only.notice, null); assert.equal(only.noticeStatus, 'none');
  const visit = P.read("The landlord will not enter without 48 hours' notice.\nThe tenant must give 30 days' notice to end the lease.");
  assert.equal(visit.notice.n, 30);
});
