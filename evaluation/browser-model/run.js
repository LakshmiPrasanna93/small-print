// Runs the browser version of the AI reading on a test pack, in a real browser, and saves the answers.
// Usage: node evaluation/browser-model/run.js <pack folder>     then open the address it prints in Chrome or Edge.
//        add --smoke to read only the first agreement's first four parts, without saving
// Finished agreements are kept, so it can be run again. Score with:
//        RUN=browser node evaluation/test-pack/run.js <pack folder> --summary
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), PORT = Number(process.env.PORT || 4320), SMOKE = process.argv.includes('--smoke');
const OUT = path.join(ROOT, 'evaluation/test-pack/results/browser'), FILE = path.join(OUT, 'answers.json');
const ROLE = { Designer: 'freelancer', Freelancer: 'freelancer', Employee: 'employee', freelancer: 'freelancer', employee: 'employee' };
const clean = (s) => s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const pack = process.argv[2], load = () => fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
const FILES = ['engine.js', 'reader.js', 'ai.js', 'vendor/web-llm.js'];

const PAGE = `<!DOCTYPE html><meta charset="utf-8"><title>Small Print browser test</title><pre id="log"></pre>
<script src="engine.js"></script><script src="reader.js"></script><script src="ai.js"></script><script>
const say = (m) => { document.getElementById('log').textContent += m + '\\n'; return fetch('log', { method: 'POST', body: m }); };
(async () => {
  const place = await AI.find(); await say('place: ' + JSON.stringify(place));
  if (place.where !== 'browser') return say('END: not available');
  let shown = -1;
  for (const c of await (await fetch('cases')).json()) {
    const run = { parts: [], answers: [], seconds: [] }, stop = new AbortController();
    await AI.read({ where: 'browser', text: c.text, role: c.role, signal: stop.signal, send: (e) => {
      if (e.type === 'loading') { const n = Math.floor(e.progress * 20); if (n !== shown) { shown = n; say('loading ' + Math.round(e.progress * 100) + '%'); } }
      if (e.type === 'start') run.parts = e.parts;
      if (e.type === 'part') { run.answers[e.i] = e.point; run.seconds[e.i] = e.seconds; if (c.smoke) say('part ' + e.i + ' ' + e.point + ' ' + e.seconds + 's'); }
    } });
    if (!c.smoke) await fetch('save', { method: 'POST', body: JSON.stringify({ id: c.id, run }) });
  }
  say('END: finished');
})().catch((e) => say('END: ' + e.message));
</script>`;

http.createServer(async (q, s) => {
  if (q.headers.host !== `127.0.0.1:${PORT}`) { s.writeHead(403); return s.end(); }
  let body = ''; for await (const d of q) body += d;
  const url = q.url.slice(1);
  if (url === '') { s.setHeader('content-type', 'text/html; charset=utf-8'); return s.end(PAGE); }
  if (FILES.includes(url)) { s.setHeader('content-type', 'text/javascript; charset=utf-8'); return s.end(fs.readFileSync(path.join(ROOT, url))); }
  if (url === 'cases') {
    const done = load(), cases = JSON.parse(clean(fs.readFileSync(path.join(pack, 'Answer_key/cases.json'), 'utf8')));
    let list = cases.map((c) => ({ id: c.id, role: ROLE[c.role] || 'customer', text: clean(fs.readFileSync(path.join(pack, 'Text', c.file), 'utf8')) }));
    list = SMOKE ? [{ id: 'smoke', role: 'customer', smoke: true, text: 'Picnic blankets may be borrowed from the front desk.\nLost blankets are charged at $90 each.\nThe shop opens at nine in the morning.\nWe may change these fees at any time.' }] : list.filter((c) => !done[c.id]);
    return s.end(JSON.stringify(list));
  }
  if (q.method === 'POST' && url === 'save') {
    const { id, run } = JSON.parse(body), saved = load();
    fs.mkdirSync(OUT, { recursive: true }); saved[id] = run; fs.writeFileSync(FILE, JSON.stringify(saved));
    console.log(`${new Date().toLocaleTimeString('en-GB')} ${id} done, ${run.parts.length} parts`);
    return s.end();
  }
  if (q.method === 'POST' && url === 'log') { console.log(`${new Date().toLocaleTimeString('en-GB')} ${body}`); s.end(); if (body.startsWith('END')) setTimeout(() => process.exit(), 300); return; }
  s.writeHead(404); s.end();
}).listen(PORT, '127.0.0.1', () => console.log(`Open http://127.0.0.1:${PORT}`));
