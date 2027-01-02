// Asks a local model which lines of an agreement are worth reading. Nothing leaves the device.
// Usage: node run.js            every line and every whole agreement, picking up where it stopped
//        node run.js --smoke    two made-up lines that aren't in the set
//        node run.js --check    check the clause file without printing any clause
//        node run.js --summary  print the scores
// Settings: MODEL, STOP_AT (local time such as 06:15).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { HOST, get, log, stopTime, waitUntilFree } = require('../local-model/run.js');
const engine = require('../../engine.js');

const MODEL = process.env.MODEL || 'qwen3:4b';
const OUT = path.join(__dirname, 'results'), FILE = path.join(OUT, 'answers.json');
const AGREEMENTS = ['rental', 'gym', 'subscription', 'warranty'];
const MIX = { risk: 10, harmless: 6, open: 4 };

const ROLE = 'You help a person decide which lines of a contract to read closely before they sign it. They are the customer, tenant or member, not the company or landlord.';
const RULE = `Point to a line if it can cost the signer money, take away their options, or leaves something important open, so that the text alone does not settle what applies to them.
Do not point to a line that protects the signer, or that is an ordinary rule or practical information.`;
const PROMPTS = {
  line: `${ROLE}\n${RULE}\n\nYou get one line. Answer in JSON.\nnote: a few words on what the line does to the signer.\npoint: "yes" or "no".`,
  whole: `${ROLE}\n${RULE}\n\nYou get a whole agreement with numbered lines. Answer in JSON.\nlines: the numbers of every line to point to.`,
};
const SCHEMAS = {
  line: { type: 'object', properties: { note: { type: 'string' }, point: { type: 'string', enum: ['yes', 'no'] } }, required: ['note', 'point'] },
  whole: { type: 'object', properties: { lines: { type: 'array', items: { type: 'integer' } } }, required: ['lines'] },
};
const OPTIONS = { temperature: 0, seed: 7, num_ctx: 4096, num_predict: 300 };

const load = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'clauses.json'), 'utf8'));

function check(clauses) {
  const bad = [];
  for (const a of AGREEMENTS) {
    const mine = clauses.filter((c) => c.agreement === a);
    for (const [g, n] of Object.entries(MIX)) {
      const got = mine.filter((c) => c.group === g).length;
      if (got !== n) bad.push(`${a}: ${got} ${g}, expected ${n}`);
    }
    if (mine.map((c) => c.line).join() !== Array.from({ length: 20 }, (_, i) => i + 1).join()) bad.push(`${a}: lines aren't 1 to 20 in order`);
  }
  if (clauses.length !== 80) bad.push(`${clauses.length} lines, expected 80`);
  if (clauses.some((c) => typeof c.text !== 'string' || !c.text.trim() || /\n/.test(c.text) || !c.reason)) bad.push('a line has no text or reason, or has a line break');
  if (new Set(clauses.map((c) => c.text)).size !== clauses.length) bad.push('two lines are the same');
  return bad;
}

const parseLine = (raw) => { try { const a = JSON.parse(raw); return ['yes', 'no'].includes(a.point) ? a : null; } catch { return null; } };
const parseWhole = (raw) => { try { const a = JSON.parse(raw); return Array.isArray(a.lines) ? [...new Set(a.lines)] : null; } catch { return null; } };

// pointed: true, false, or null when the answer couldn't be read.
function score(clauses, pointed) {
  const n = (g, v) => clauses.filter((c) => c.group === g && pointed(c) === v).length;
  const s = { risk: n('risk', true), open: n('open', true), harmless: n('harmless', true), unreadable: clauses.filter((c) => pointed(c) === null).length };
  return { ...s, pass: s.risk >= 8 && s.open >= 3 && s.harmless <= 1 };
}

async function ask(kind, content, thinks) {
  const started = Date.now();
  const r = await fetch(HOST + '/api/chat', {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(280000),
    body: JSON.stringify({
      model: MODEL, stream: false, format: SCHEMAS[kind], options: OPTIONS, keep_alive: '2m', ...(thinks ? { think: false } : {}),
      messages: [{ role: 'system', content: PROMPTS[kind] }, { role: 'user', content }],
    }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error || `status ${r.status}`);
  return { raw: body.message.content, seconds: Math.round((Date.now() - started) / 100) / 10 };
}

function summary() {
  const clauses = load(), saved = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')).answers : {};
  const ways = {
    [`${MODEL}, line by line`]: (c) => { const a = saved[`line ${c.agreement} ${c.line}`]; return a ? (parseLine(a.raw) ? parseLine(a.raw).point === 'yes' : null) : undefined; },
    [`${MODEL}, whole agreement`]: (c) => { const a = saved[`whole ${c.agreement}`]; return a ? (parseWhole(a.raw) ? parseWhole(a.raw).includes(c.line) : null) : undefined; },
    'rules engine': (c) => engine.read(c.text).found.length > 0,
  };
  for (const [name, pointed] of Object.entries(ways)) {
    console.log(name);
    for (const a of AGREEMENTS) {
      const mine = clauses.filter((c) => c.agreement === a);
      if (mine.some((c) => pointed(c) === undefined)) { console.log(`  ${a}: not finished`); continue; }
      const s = score(mine, pointed);
      console.log(`  ${a}: risky ${s.risk}/10, open ${s.open}/4, harmless ${s.harmless}/6, unreadable ${s.unreadable}, ${s.pass ? 'meets the marks' : 'misses the marks'}${a === 'warranty' ? ' (reported only)' : ''}`);
      const wrong = mine.filter((c) => pointed(c) !== (c.group !== 'harmless'));
      console.log(`    wrong on: ${wrong.map((c) => `${c.line} (${c.group})`).join(', ') || 'none'}`);
    }
  }
  const mid = (kind) => { const t = Object.entries(saved).filter(([k]) => k.startsWith(kind)).map(([, a]) => a.seconds).sort((a, b) => a - b); return t[Math.floor(t.length / 2)] ?? '-'; };
  console.log(`middle time: ${mid('line')}s a line, ${mid('whole')}s a whole agreement`);
}

async function main() {
  const smoke = process.argv.includes('--smoke');
  if (!smoke) {
    const bad = check(load());
    if (bad.length) throw new Error(`clauses.json: ${bad.join('; ')}`);
    if (process.argv.includes('--check')) return log('clauses.json is complete');
    if (process.argv.includes('--summary')) return summary();
  }
  const stopAt = stopTime(process.env.STOP_AT);
  const info = (await get('/api/tags')).models.find((m) => m.name === MODEL);
  if (!info) throw new Error(`${MODEL} isn't installed`);
  const clauses = smoke ? [] : load();
  const jobs = smoke
    ? [{ key: 'line a', kind: 'line', content: 'Line:\nPicnic blankets may be borrowed from the front desk.' }, { key: 'whole a', kind: 'whole', content: '1. Picnic blankets may be borrowed from the front desk.\n2. Lost blankets are charged at $90 each.' }]
    : [...clauses.map((c) => ({ key: `line ${c.agreement} ${c.line}`, kind: 'line', content: `Line:\n${c.text}` })),
      ...AGREEMENTS.map((a) => ({ key: `whole ${a}`, kind: 'whole', content: clauses.filter((c) => c.agreement === a).map((c) => `${c.line}. ${c.text}`).join('\n') }))];
  // A changed prompt, setting, clause or model starts again. The old answers are kept beside the new ones.
  const version = crypto.createHash('sha256').update(JSON.stringify([PROMPTS, SCHEMAS, OPTIONS, clauses, info.digest])).digest('hex').slice(0, 12);
  fs.mkdirSync(OUT, { recursive: true });
  let saved = !smoke && fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null;
  if (saved && saved.version !== version) { fs.renameSync(FILE, path.join(OUT, `answers.${saved.version}.old.json`)); saved = null; }
  saved ||= { model: MODEL, digest: info.digest, version, answers: {} };
  const todo = jobs.filter((j) => !saved.answers[j.key]);
  if (!todo.length) { log('Pointing test: already complete'); return; }
  if (!(await waitUntilFree(stopAt))) return log('Stopped: out of time.');
  const show = await fetch(HOST + '/api/show', { method: 'POST', body: JSON.stringify({ model: MODEL }) }).then((r) => r.json());
  const thinks = (show.capabilities || []).includes('thinking');
  log(`Pointing test, ${MODEL}: ${todo.length} to run`);
  let failures = 0;
  for (const j of todo) {
    if (Date.now() >= stopAt) return log('Stopped: out of time. The next run carries on from here.');
    try {
      const a = await ask(j.kind, j.content, thinks);
      failures = 0;
      log(`${j.key}: ${a.raw.replace(/\s+/g, ' ')} (${a.seconds}s)`);
      if (smoke) continue;
      saved.answers[j.key] = a;
      fs.writeFileSync(FILE + '.tmp', JSON.stringify(saved, null, 2));
      fs.renameSync(FILE + '.tmp', FILE);
    } catch (e) {
      log(`${j.key}: failed, ${e.message}`);
      if (++failures === 3) { log('Stopped: three failures in a row.'); break; }
    }
  }
  await fetch(HOST + '/api/generate', { method: 'POST', body: JSON.stringify({ model: MODEL, keep_alive: 0 }) }).catch(() => {});
  if (!smoke) summary();
}

module.exports = { check, score, parseLine, parseWhole, AGREEMENTS, MIX, PROMPTS, SCHEMAS, OPTIONS };
if (require.main === module) main().catch((e) => { log(`Stopped: ${e.message}`); process.exitCode = 1; });
