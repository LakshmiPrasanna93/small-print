// Asks the second question about labelled lines the model already picked out. See criteria.md.
// Usage: node evaluation/second-look/run.js <pack folder> [--summary]
const fs = require('fs'), path = require('path');
const { get, HOST, log, waitUntilFree } = require('../local-model/run.js');
const { OPTIONS } = require('../../local/prompts.js');
const { SECOND } = require('./prompts.js');
const MODEL = 'qwen3:4b', OUT = path.join(__dirname, 'results'), FILE = path.join(OUT, 'answers.json');
const clean = (s) => s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const readJson = (f) => JSON.parse(clean(fs.readFileSync(f, 'utf8')));

function lines(pack) {
  const out = new Map(), add = (set, id, group, role, text) => { text = text.replace(/\s*\n\s*/g, ' '); if (!out.has(text)) out.set(text, { set, id, group: { 'no-risk': 'harmless', uncertain: 'open' }[group] || group, role, text }); };
  const first = readJson(path.join(__dirname, '../pointing/results/answers.json')).answers;
  for (const c of readJson(path.join(__dirname, '../pointing/clauses.json'))) if (JSON.parse(first[`line ${c.agreement} ${c.line}`].raw).point === 'yes') add('pointing', `${c.agreement} ${c.line}`, c.group, 'customer', c.text);
  const runs = readJson(path.join(__dirname, '../test-pack/results/answers.json'));
  for (const c of readJson(path.join(pack, 'Answer_key/cases.json'))) {
    const text = clean(fs.readFileSync(path.join(pack, 'Text', c.file), 'utf8')), run = runs[c.id];
    for (const k of c.checks) {
      const at = text.indexOf(k.excerpt), i = run.parts.findIndex((p, n) => run.answers[n] === true && p.start < at + k.excerpt.length && p.end > at);
      if (i >= 0) add('pack', `${c.id} ${k.ref}`, k.group, { Designer: 'freelancer', Employee: 'employee' }[c.role] || 'customer', text.slice(run.parts[i].start, run.parts[i].end));
    }
  }
  return [...out.values()];
}

async function main() {
  const todo = lines(process.argv[2]);
  fs.mkdirSync(OUT, { recursive: true });
  const saved = fs.existsSync(FILE) ? readJson(FILE) : {};
  if (!process.argv.includes('--summary')) {
    await waitUntilFree(Infinity);
    for (const name of Object.keys(SECOND)) for (const l of todo) {
      const key = `${name} ${l.set} ${l.id}`;
      if (saved[key]) continue;
      const q = SECOND[name], started = Date.now();
      const r = await fetch(HOST + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(280000), body: JSON.stringify({ model: MODEL, stream: false, think: false, format: q.schema, options: OPTIONS, keep_alive: '5m', messages: [{ role: 'system', content: q.prompt(l.role) }, { role: 'user', content: `Line:\n${l.text}` }] }) });
      const b = await r.json();
      if (!r.ok) throw new Error(b.error);
      let keep = null; try { keep = q.keep(JSON.parse(b.message.content)); } catch { /* unreadable, so it stays picked out */ }
      saved[key] = { keep, raw: b.message.content, seconds: (Date.now() - started) / 1000 };
      fs.writeFileSync(FILE, JSON.stringify(saved, null, 1));
      log(`${key} (${l.group}): ${keep}`);
    }
  }
  for (const name of Object.keys(SECOND)) {
    const mine = todo.map((l) => ({ ...l, a: saved[`${name} ${l.set} ${l.id}`] }));
    if (mine.some((l) => !l.a)) { console.log(`${name}: not finished`); continue; }
    for (const g of ['risk', 'open', 'harmless']) { const all = mine.filter((l) => l.group === g), gone = all.filter((l) => l.a.keep === false); console.log(`${name} ${g}: let go of ${gone.length} of ${all.length}${gone.length ? ` (${gone.map((l) => l.id).join(', ')})` : ''}`); }
    console.log(`${name}: ${(mine.reduce((n, l) => n + l.a.seconds, 0) / mine.length).toFixed(1)}s a line, unreadable ${mine.filter((l) => l.a.keep === null).length}`);
  }
}
main().catch((e) => { console.error(`Stopped: ${e.message}`); process.exitCode = 1; });
