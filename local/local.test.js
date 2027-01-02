const test = require('node:test'), assert = require('node:assert/strict'), http = require('node:http');
const { parts, isHeading } = require('../reader.js');
const say = (t) => parts(t).map((p) => t.slice(p.start, p.end));

test('parts keep every word of the contract', () => {
  for (const r of ['../evaluation/clauses.json', '../evaluation/pointing/clauses.json']) {
    const t = require(r).map((c) => c.text).join('\n');
    assert.equal(say(t).join('').replace(/\s/g, ''), t.replace(/\s/g, ''));
  }
});
test('each tested line stays one part', () => {
  for (const c of require('../evaluation/pointing/clauses.json')) assert.equal(parts(c.text).length, 1, `${c.agreement} ${c.line}`);
});
test('joins wrapped lines, keeps clauses apart and splits long paragraphs', () => {
  assert.deepEqual(say('The tenant shall pay\nthe rent monthly.\nNo refunds.'), ['The tenant shall pay\nthe rent monthly.', 'No refunds.']);
  assert.equal(say('1. Pay rent.\n2. Keep quiet.').length, 2);
  assert.equal(say('One is here. Two is here. Three is here. Four is here.').length, 2);
});

// A stand-in for Ollama. Says yes to lines that mention a fee, and writes a note that must never reach the page.
async function setup(t, o = {}) {
  const asked = [];
  const fake = http.createServer((q, s) => {
    let b = ''; q.on('data', (d) => { b += d; }).on('end', () => {
      const j = (x, code = 200) => { s.writeHead(code); s.end(JSON.stringify(x)); };
      if (o.hang) return;
      if (q.url === '/api/tags') return j({ models: o.missing ? [] : [{ name: 'qwen3:4b' }] });
      if (q.url === '/api/ps') return j({ models: [] });
      if (q.url === '/api/show') return j({ capabilities: ['thinking'] });
      const r = JSON.parse(b), line = r.messages[1].content;
      assert.equal(r.think, false);
      asked.push(r.messages);
      if (o.fail) return j({ error: 'boom' }, 500);
      j({ message: { content: /garbled/.test(line) ? '{"note":' : JSON.stringify({ note: 'SECRET NOTE', point: /fee/.test(line) ? 'yes' : 'no' }) } });
    });
  });
  await new Promise((r) => fake.listen(0, '127.0.0.1', r));
  process.env.SMALL_PRINT_OLLAMA = `http://127.0.0.1:${fake.address().port}`;
  delete require.cache[require.resolve('./server.js')];
  const server = require('./server.js').createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.close(); server.closeAllConnections(); fake.close(); fake.closeAllConnections(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { asked, base, port: server.address().port, post: (text, h = {}, role) => fetch(base + '/check', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify({ text, role }) }) };
}
const events = async (r) => (await r.text()).trim().split('\n').map((l) => JSON.parse(l));

test('points, passes over and admits what it could not read, without the model\'s words', async (t) => {
  const { post } = await setup(t);
  const r = await post('There is a fee.\nBring a towel.\nThis is garbled.');
  const raw = await r.clone().text();
  assert.doesNotMatch(raw, /SECRET/);
  assert.deepEqual((await events(r)).filter((e) => e.type === 'part').map((e) => e.point), [true, false, null]);
});
test('says so when the model stops answering or is missing', async (t) => {
  const a = await setup(t, { fail: true });
  const e = await events(await a.post('One.\nTwo.\nThree.\nFour.'));
  assert.equal(e.at(-1).type, 'error');
  const b = await setup(t, { missing: true });
  assert.equal((await b.post('One.')).status, 503);
});
test('refuses other websites, other host names and empty text', async (t) => {
  const { post, port } = await setup(t);
  assert.equal((await post('x', { origin: 'https://example.com' })).status, 403);
  assert.equal((await post('   ')).status, 400);
  const code = await new Promise((r) => http.get({ port, host: '127.0.0.1', headers: { host: 'evil.example' } }, (s) => { s.resume(); r(s.statusCode); }));
  assert.equal(code, 403);
});
test('tells a slow Ollama from one that is not running', async (t) => {
  process.env.SMALL_PRINT_WAIT = '200';
  t.after(() => { delete process.env.SMALL_PRINT_WAIT; });
  const slow = await setup(t, { hang: true });
  assert.match((await (await slow.post('One.')).json()).message, /too long/);
  process.env.SMALL_PRINT_OLLAMA = 'http://127.0.0.1:1';
  delete require.cache[require.resolve('./server.js')];
  const server = require('./server.js').createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  assert.match((await (await fetch(`http://127.0.0.1:${server.address().port}/status`)).json()).message, /isn't running/);
});
test('titles are skipped, and short lines that say something are not', () => {
  for (const t of ['RESIDENTIAL TENANCY AGREEMENT', 'CANCELLATION', 'PART II   MEASUREMENTS AND CHANGES', 'Owner: Leena Rao    Tenant: Ravi Menon', 'For the customer __________']) assert.ok(isHeading(t), t);
  for (const t of ['No refunds', 'NO REFUNDS', 'DEPOSIT NON-REFUNDABLE', 'One guest maximum', 'Parking at own risk', '3. No pets', 'Adults only', '- Cleaning extra', 'Rent payable weekly', 'Late fee ₹500', 'FEES DOUBLE AFTER 30 DAYS', 'Pets are welcome.']) assert.ok(!isHeading(t), t);
  for (const c of require('../evaluation/pointing/clauses.json')) assert.ok(!isHeading(c.text), c.text);
});
test('the model is not asked about titles, and is told who the reader is', async (t) => {
  const { post, asked } = await setup(t);
  const e = await events(await post('PAYMENT\nThe client will pay late.', {}, 'freelancer'));
  assert.equal(asked.length, 1);
  assert.match(asked[0][0].content, /freelancer or supplier/);
  assert.deepEqual(e.filter((x) => x.type === 'part').map((x) => x.point), [false, false]);
  assert.equal((await post('One.', {}, 'pirate')).status, 400);
});
test('tenants and customers still get the tested question, word for word', () => {
  assert.equal(require('../reader.js').question('customer'), require('../evaluation/pointing/run.js').PROMPTS.line);
});
test('the laptop serves the same files as the demo, and nothing else', async (t) => {
  const { base } = await setup(t), fs = require('node:fs'), path = require('node:path');
  for (const [url, f] of [['/', 'index.html'], ['/engine.js', 'engine.js'], ['/reader.js', 'reader.js'], ['/ai.js', 'ai.js'], ['/vendor/web-llm.js', 'vendor/web-llm.js']]) {
    const r = await fetch(base + url);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
  }
  for (const url of ['/README.md', '/local/server.js', '/..%2fengine.js', '/constructor']) assert.equal((await fetch(base + url)).status, 404);
  assert.equal((await (await fetch(base + '/status')).json()).app, 'small-print');
});
test('the browser model is asked the same question, within the same limits, as the tested one', () => {
  const R = require('../reader.js'), tested = require('../evaluation/pointing/run.js');
  assert.deepEqual(R.SCHEMA, tested.SCHEMAS.line);
  assert.equal(R.MAX_ANSWER, tested.OPTIONS.num_predict);
});
test('an answer that starts with an empty think block is still read', () => {
  const { parse } = require('../reader.js');
  assert.equal(parse('<think>\n\n</think>\n\n{\n  "note": "a",\n  "point": "yes"\n}'), true);
  assert.equal(parse('{"note":"a","point":"no"}'), false);
  assert.equal(parse('<think>It costs money</think>{"note":'), null);
});
