const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./engine');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const has = (r, id) => r.seen.includes(id);
const warns = (r, id) => r.warnings.some(w => w.id === id);
const detected = (r, lines) => lines.filter((line) => r.found.some(f => f.text.includes(line))).length;
const personas = [
  ['P01 renter', [
    '1. Monthly rent is Rs. 24,000.',
    '2. The security deposit is Rs. 96,000, refundable after deductions for repainting.',
    '3. The tenant must give two months written notice.',
    '4. Early termination during the six-month lock-in period requires payment of remaining rent.',
    '5. The owner may enter without prior notice.'
  ], [1,2,3,4]],
  ['P02 gym', [
    'Membership costs Rs. 1,999 per month.',
    'Your membership automatically renews for another year unless cancelled in writing 30 days before expiry.',
    'An early termination fee of Rs. 5,000 applies.',
    'All payments are non-refundable even if you stop using the facility.'
  ], [1,2,3]],
  ['P03 subscription', [
    'The first 14 days are free.',
    'Your card will be charged Rs. 999 every month thereafter.',
    'We may change our pricing at any time without prior notice.',
    'Cancel in Account Settings at least 48 hours before your next billing date.',
    'No refunds for partial months.'
  ], [1,2,3,4]],
  ['P04 freelancer', [
    'Client will pay 60 days after acceptance of the final deliverable.',
    'The contractor assigns all intellectual property, including pre-existing tools, to Client.',
    'Contractor shall indemnify Client against all claims and expenses without limit.',
    'Client may terminate for convenience without paying for unfinished work.'
  ], [0,1,2,3]],
  ['P05 employee', [
    'Employee must repay training costs of Rs. 150,000 if employment ends within 18 months.',
    'Employee may not work for any competitor for 12 months after leaving.',
    'Either party must give 90 days written notice.',
    'The company may alter incentive compensation at its sole discretion.'
  ], [0,1,2,3]],
  ['P06 small-business SaaS', [
    'The annual subscription is Rs. 120,000 billed in advance.',
    'The term shall automatically renew for twelve months unless notice is given 60 days before renewal.',
    'Provider may suspend service immediately for nonpayment.',
    'Provider liability is limited to fees paid in the preceding 30 days.',
    'Customer data is deleted 7 days after termination.'
  ], [1,2,3,4]],
  ['P07 traveller', [
    'The booking is non-refundable.',
    'A cancellation fee of 100% applies after check-in date minus 14 days.',
    'A resort fee of Rs. 2,000 per night is payable on arrival.',
    'We may substitute an alternative hotel at our sole discretion.'
  ], [0,1,2,3]]
];
for(const [name, lines, risk] of personas) test(name+' — expected risk lines', () => {
  const r=P.read(lines.join('\n'));
  assert.equal(detected(r, risk.map(i=>lines[i])),risk.length);
  if(name.includes('gym')) { assert.equal(r.notice.n,30); assert.ok(!r.silent.some(s=>s.id==='notice')); }
  if(name.includes('subscription')) { assert.equal(r.notice,null); assert.equal(r.noticeStatus,'unsupported'); assert.ok(!r.silent.some(s=>s.id==='notice')); }
  if(name.includes('SaaS')) { assert.equal(r.notice.n,60); assert.equal(r.notice.unit,'day'); assert.equal(P.lastDay('2027-12-31',r.notice),'2027-11-01'); }
});

test('E01 protective wording receives lower priority and neutral wording',()=>{
  const r=P.read('The security deposit is fully refundable.\nThere is no lock-in period.\nNo late fees will be charged.\nThis agreement does not automatically renew.\nThe landlord shall not enter without prior notice.');
  assert.equal(r.found.length,5); assert.ok(r.found.every(f=>f.level===1));
  assert.equal(r.found.slice(1).flatMap(f=>f.clauses).every(c=>c.unsure),true);
  assert.equal(r.notice,null);
});
test('E02 paraphrases and indirect costs',()=>{
  const r=P.read('At expiry the arrangement rolls over for a further term unless stopped by written request 45 days beforehand.\nAmounts remitted will not be returned under any circumstances.\nEnding the arrangement before month 12 means the balance for the entire year is immediately due.\nThe vendor may revise the consideration payable whenever it chooses.');
  for(const id of ['renewal','notice','nonrefund','early','increase']) assert.ok(has(r,id),id); assert.equal(r.found.length,4);
});
test('E03 benign text does not generate a risk highlight',()=>{
  assert.equal(P.read('The premises include a bedroom, a kitchen and a balcony.\nThe tenant may keep one pet.\nThe parties agree to communicate by email.\nBoth parties will cooperate in arranging maintenance.').found.length,0);
});
test('E04 dense semicolon-delimited paragraph produces individual flags and correct cutoff',()=>{
  const t='The membership automatically renews for 12 months unless written notice is given at least 30 days before expiry; no refunds are available; the provider may increase fees by 20% at renewal; the member must pay a cancellation fee of Rs. 10,000.';
  const r=P.read(t); assert.equal(r.found.length,4);
  for(const f of r.found) assert.equal(t.slice(f.start,f.end),f.text);
  assert.equal(r.notice.n,30);
  for(const id of ['renewal','notice','nonrefund','increase','early']) assert.ok(has(r,id),id);
});
test('E05 unsupported language warning',()=>{
  const r=P.read('किराये की राशि ₹25,000 है।\nजमा राशि वापस नहीं की जाएगी।\nसमझौता अपने आप नवीनीकृत हो जाएगा।\nसमाप्ति के लिए दो महीने पहले सूचना दें।'); assert.ok(warns(r,'language')); assert.equal(r.notice,null);
});
test('E06 possible conflict warning',()=>{
  const r=P.read('Clause 1: The membership does not automatically renew.\nClause 2: The membership automatically renews every 12 months.\nClause 3: No cancellation fee applies.\nClause 4: A cancellation fee of Rs. 5,000 applies to every cancellation.');
  assert.ok(warns(r,'conflict')); assert.equal(r.found.length,4);
});
test('E08 OCR-degradation warning',()=>{
  const r=P.read('The membership shall auto-\nmatically renew for 12 months.\nCancellation fee: Rs. 5,000.\nNo re-funds.\nThe cuslomer must give 30 days notlce.'); assert.ok(warns(r,'ocr')); assert.ok(has(r,'early'));
});
test('E09 international currency amounts preserved and price/fee clauses found',()=>{
  const r=P.read('A late fee of ₹1,50,000 applies.\nCancellation fee: USD 250.50.\nA fee of €2.000,50 is payable for early termination.\nThe rent increases 7.5% on renewal.');
  assert.equal(r.found.length,4); assert.deepEqual(r.found.flatMap(f=>f.facts.money),['₹1,50,000','USD 250.50','€2.000,50']);
});
test('E10 referenced policies warn about incomplete text',()=>{
  const r=P.read('The terms in Schedule B apply to all renewals and cancellations.\nAll charges are set out in the separate pricing policy.\nThe provider may amend that policy from time to time.');
  assert.ok(has(r,'reference')); assert.ok(warns(r,'reference'));
});
test('E11 different notice periods abstain rather than silently choose',()=>{
  const r=P.read('The landlord must give 90 days written notice to terminate.\nThe tenant must give 30 days written notice to terminate.\nThe lease automatically renews for 11 months.');
  assert.equal(r.notice,null); assert.equal(r.noticeStatus,'ambiguous'); assert.deepEqual(r.noticeCandidates.map(n=>n.n),[90,30]);
});
test('E12 month-end calendar clamp',()=>{
  const r=P.read('Either party must give one month written notice.\nMonthly rent is Rs. 24,000.');
  assert.equal(P.lastDay('2027-03-31',r.notice),'2027-02-28');
});
test('E13 non-contract input gets a validation warning',()=>{
  const r=P.read('banana bicycle cloud cat carpet 1234.\nThis is a recipe for tomato soup.'); assert.ok(warns(r,'quality')); assert.equal(r.found.length,0);
});
test('E15 long contract detects final clause without offset corruption',()=>{
  const t=Array.from({length:300},(_,i)=>`${i+1}. The parties will communicate by email and maintain ordinary records.`).join('\n')+'\n301. A cancellation fee of Rs. 50,000 applies.';
  assert.equal(t.length,22138); const r=P.read(t); assert.equal(r.found.length,1); assert.equal(r.found[0].text,'301. A cancellation fee of Rs. 50,000 applies.'); assert.equal(t.slice(r.found[0].start,r.found[0].end),r.found[0].text);
});
test('additional notice variants and conservative abstention',()=>{
  assert.equal(P.read('The contract renews for 24 months unless a member gives 45 days advance notice.').notice.n,45);
  assert.equal(P.read('Notice must be given 60 business days before renewal.').notice,null);
  assert.equal(P.read('The notice period is 30 days.').notice.n,30);
  assert.equal(P.read('The notice period is 30 days or 60 days.').notice,null);
  assert.equal(P.read('Either party must give thirty (60) days written notice.').notice,null);
  assert.equal(P.lastDay('2027-02-30',{n:30,unit:'day'}),null);
  assert.equal(P.lastDay('2027-04-01',{n:1,unit:'hour'}),null);
});

test('a partly recognised number never becomes a deadline',()=>{
  for(const d of ['forty-five days','twenty-one days','one hundred and five days','1.5 months','30 to 60 days','30-60 days']) {
    const r=P.read(`The tenant must give ${d} notice.`);
    assert.equal(r.notice,null,d); assert.notEqual(r.noticeStatus,'none',d); assert.deepEqual(r.noticeCandidates,[],d);
  }
  assert.deepEqual(P.facts('Payable within forty-five days.').time,[]);
  assert.equal(P.read('Written notice of at least thirty (30) days is required.').notice.n,30);
  assert.equal(P.read('Notice of not less than 60 days is required.').notice.n,60);
});
test('a limited or denied refund is never described as fully refundable',()=>{
  const deposit=(t)=>P.read(t).found[0].clauses.find(c=>c.id==='deposit');
  assert.match(deposit('The security deposit is fully refundable.').plain,/fully refundable/);
  for(const t of ['The deposit is never fully refundable.','The deposit is not fully refundable.','The deposit isn’t fully refundable.','The deposit is fully refundable less the cost of painting.','The deposit is fully refundable after damages are taken out.']) {
    assert.doesNotMatch(deposit(t).plain,/fully refundable/,t); assert.equal(deposit(t).level,2,t);
  }
});

// Exercise the actual inline UI controller with a minimal fake DOM. This is not a browser
// layout/accessibility test, but it tests the rendered output and user events with no extra dependencies.
function controller() {
  const map=new Map(); const get=id=>{
    if(!map.has(id))map.set(id,{value:'',hidden:false,checked:false,disabled:false,innerHTML:'',textContent:'',attrs:{},focus(){},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},classList:{add(){},remove(){}},insertAdjacentHTML(_,s){this.innerHTML=s+this.innerHTML},scrollIntoView(){}});
    return map.get(id);
  };
  const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
  const code=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  const ctx=vm.createContext({Print:P,Reader:require('./reader.js'),AI:{find:()=>new Promise(()=>{})},document:{getElementById:get,querySelectorAll:()=>[],querySelector:()=>get('selected')},navigator:{},innerWidth:1000,setTimeout(){}});
  vm.runInContext(code,ctx); return {get,paste(t){get('back').onclick();get('text').value=t;get('read').onclick();}};
}
test('E07 literal HTML remains escaped in document UI',()=>{
  const c=controller();c.paste('<h1>Contract</h1>\nA cancellation fee of Rs. 500 applies.\n<b>No refunds.</b>\n& The parties agree to email.');
  assert.match(c.get('doc').innerHTML,/&lt;h1&gt;Contract&lt;\/h1&gt;/); assert.match(c.get('doc').innerHTML,/&lt;b&gt;No refunds.&lt;\/b&gt;/);
  assert.doesNotMatch(c.get('doc').innerHTML,/<h1>Contract/);
});
test('UI: a quoted condition is escaped, because it comes from the pasted text',()=>{
  const c=controller();c.paste('An early termination fee applies unless <img src=x onerror=alert(1)> is agreed.');
  c.get('doc').onclick({target:{closest:()=>({dataset:{i:'0'}})}});
  const side=c.get('side').innerHTML;
  assert.match(side,/has an exception: “unless &lt;img/);assert.doesNotMatch(side,/<img/);
});
test('E14 blank, whitespace only input displays an inline error',()=>{
  const c=controller();c.paste('   \n \t');assert.equal(c.get('input-error').hidden,false);assert.equal(c.get('text').attrs['aria-invalid'],'true');assert.equal(c.get('view').hidden,true);
});
test('UI: deadline requires confirmation, uses 60 days, resets for new input',()=>{
  const c=controller();c.paste(personas[5][1].join('\n'));
  assert.match(c.get('side').innerHTML,/Detected 60 days/);assert.match(c.get('side').innerHTML,/id="end"[^>]*disabled/);
  c.get('end').oninput({target:{value:'2027-12-31'}});assert.equal(c.get('last').textContent,'');
  c.get('confirm-notice').onchange({target:{checked:true}});assert.match(c.get('last').textContent,/1 November 2027/);
  c.paste('Either party must give one month written notice.');
  assert.match(c.get('side').innerHTML,/id="end"[^>]*value="" disabled/);
  assert.equal(c.get('last').textContent,'');
});
test('UI: zero matches and ambiguity never promise safety or calculate a date',()=>{
  const c=controller();c.paste('This is a recipe for tomato soup.');
  assert.match(c.get('side').innerHTML,/No recognised risk patterns matched/);assert.match(c.get('side').innerHTML,/does not mean the agreement is safe/);
  c.paste('The landlord must give 90 days written notice.\nThe tenant must give 30 days written notice.');
  assert.match(c.get('side').innerHTML,/No date is calculated/);assert.doesNotMatch(c.get('side').innerHTML,/id="end"/);
});
