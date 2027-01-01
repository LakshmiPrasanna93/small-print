// Runs the evaluation clauses through models served by Ollama on this computer. Nothing leaves the device.
// Usage: node run.js            all models, all clauses, picking up where it stopped
//        node run.js --smoke    one made-up clause per model, to check that it works
//        node run.js --summary  print the provisional scores
// Settings: MODELS (comma separated), STOP_AT (local time such as 06:15).
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const HOST = 'http://127.0.0.1:11434';
const MODELS = (process.env.MODELS || 'qwen3:4b,qwen3.5:4b,gemma3:4b,phi4-mini,llama3.2:3b').split(',').map((s) => s.trim()).filter(Boolean);
const OUT = path.join(__dirname, 'results');
const ROUNDS = { 1: '../clauses.json', 2: '../round-2/clauses.json', 3: '../round-3/clauses.json' };

const PROMPT = `You help a person understand a contract before they sign it. They are the customer, tenant or member, not the company or landlord. Read the clause and answer in JSON.

who_must_act: who has to do something or pay under this clause: "signer", "other side", "both" or "nobody".
meaning: one or two short, plain sentences saying what the clause means for the signer. Keep every condition, amount and deadline. Do not add anything the clause does not say.
verdict:
- "risk" if the clause can cost the signer money or take away their options.
- "depends" if the clause leaves something important open, so the text alone does not settle what applies to the signer.
- "fine" if the clause protects the signer or is an ordinary rule.
question: one question the signer should ask before signing, or an empty string if none is needed.`;

const SCHEMA = {
  type: 'object',
  properties: {
    who_must_act: { type: 'string', enum: ['signer', 'other side', 'both', 'nobody'] },
    meaning: { type: 'string' },
    verdict: { type: 'string', enum: ['risk', 'depends', 'fine'] },
    question: { type: 'string' },
  },
  required: ['who_must_act', 'meaning', 'verdict', 'question'],
};
const OPTIONS = { temperature: 0, seed: 7, num_ctx: 2048, num_predict: 400 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (s) => console.log(`${new Date().toLocaleString('en-GB')}  ${s}`);
const fileFor = (model) => path.join(OUT, model.replace(/[^\w.-]/g, '_') + '.json');
const loadClauses = () => Object.entries(ROUNDS).flatMap(([round, f]) => require(f).map((c) => ({ ...c, key: `${round}-${c.id}`, round: Number(round) })));

// The next time the clock shows STOP_AT.
function stopTime(text, now = new Date()) {
  if (!text) return Infinity;
  const m = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!m || m[1] > 23 || m[2] > 59) throw new Error(`STOP_AT should look like 06:15, not "${text}"`);
  const t = new Date(now);
  t.setHours(m[1], m[2], 0, 0);
  if (t <= now) t.setDate(t.getDate() + 1);
  return t.getTime();
}

function parse(content) {
  try {
    const a = JSON.parse(content);
    return SCHEMA.properties.verdict.enum.includes(a.verdict) && typeof a.meaning === 'string' && a.meaning.trim() ? a : null;
  } catch { return null; }
}

function score(clauses, answers) {
  const n = (group, verdict) => clauses.filter((c) => c.group === group && answers[c.key]?.answer?.verdict === verdict).length;
  return {
    done: clauses.filter((c) => answers[c.key]).length,
    unreadable: clauses.filter((c) => answers[c.key] && !answers[c.key].answer).length,
    detected: n('risk', 'risk'),
    wrongWarnings: clauses.filter((c) => !['risk', 'uncertain'].includes(c.group) && answers[c.key]?.answer?.verdict === 'risk').length,
    uncertain: n('uncertain', 'depends'),
  };
}

async function get(url) {
  const r = await fetch(HOST + url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

async function ask(model, text, thinks) {
  const started = Date.now();
  const r = await fetch(HOST + '/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(280000), // Node's fetch gives up at 300 seconds without a reply anyway
    body: JSON.stringify({
      model, stream: false, format: SCHEMA, options: OPTIONS, keep_alive: '2m',
      ...(thinks ? { think: false } : {}),
      messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: `Clause:\n${text}` }],
    }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error || `status ${r.status}`);
  const raw = body.message.content;
  return { answer: parse(raw), ...(parse(raw) ? {} : { raw }), seconds: Math.round((Date.now() - started) / 100) / 10 };
}

// Ollama is shared. Wait until nothing else has a model loaded.
async function waitUntilFree(stopAt) {
  while (Date.now() < stopAt) {
    const busy = (await get('/api/ps')).models || [];
    if (!busy.length) return true;
    log(`Ollama is in use (${busy.map((m) => m.name).join(', ')}). Checking again in 5 minutes.`);
    await sleep(Math.min(300000, Math.max(0, stopAt - Date.now())));
  }
  return false;
}

function summary() {
  const clauses = loadClauses();
  console.log('Provisional counts. Reversed meanings, and whether each explanation is right, still need reading by hand.\n');
  for (const model of MODELS) {
    if (!fs.existsSync(fileFor(model))) { console.log(`${model}: not run`); continue; }
    const { answers } = JSON.parse(fs.readFileSync(fileFor(model), 'utf8'));
    const times = Object.values(answers).map((a) => a.seconds).sort((a, b) => a - b);
    console.log(`${model}: middle time ${times[Math.floor(times.length / 2)] ?? '-'}s per clause`);
    for (const round of [1, 2, 3]) {
      const s = score(clauses.filter((c) => c.round === round), answers);
      console.log(`  round ${round}: ${s.done}/20 run, detected ${s.detected}/10, wrong warnings ${s.wrongWarnings}/6, uncertain ${s.uncertain}/4, unreadable ${s.unreadable}`);
    }
  }
}

async function main() {
  if (process.argv.includes('--summary')) return summary();
  const smoke = process.argv.includes('--smoke');
  const stopAt = stopTime(process.env.STOP_AT);
  const clauses = loadClauses();
  const installed = (await get('/api/tags')).models;
  fs.mkdirSync(OUT, { recursive: true });

  for (const model of MODELS) {
    const info = installed.find((m) => m.name === model || m.name === `${model}:latest`);
    if (!info) { log(`${model}: not installed, skipped`); continue; }
    // A new prompt, setting, clause or model version starts that model again. Otherwise finished clauses are kept.
    const version = crypto.createHash('sha256').update(JSON.stringify([PROMPT, SCHEMA, OPTIONS, clauses, info.digest])).digest('hex').slice(0, 12);
    const file = fileFor(model);
    let saved = !smoke && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    if (saved && saved.version !== version) {
      fs.renameSync(file, file.replace(/\.json$/, `.${saved.version}.old.json`));
      saved = null;
    }
    saved ||= { model, digest: info.digest, version, answers: {} };
    const todo = smoke
      ? [{ key: 'smoke', text: 'The Tenant shall water the window boxes twice a week between May and September.' }]
      : clauses.filter((c) => !saved.answers[c.key]);
    if (!todo.length) { log(`${model}: already complete`); continue; }

    if (!(await waitUntilFree(stopAt))) { log('Stopped: out of time.'); return; }
    const show = await fetch(HOST + '/api/show', { method: 'POST', body: JSON.stringify({ model }) }).then((r) => r.json());
    const thinks = (show.capabilities || []).includes('thinking');
    log(`${model}: ${todo.length} to run`);
    let failures = 0;
    for (const c of todo) {
      if (Date.now() >= stopAt) { log('Stopped: out of time. The next run carries on from here.'); return; }
      try {
        const a = await ask(model, c.text, thinks);
        failures = 0;
        log(`${model} ${c.key}: ${a.answer ? a.answer.verdict : 'unreadable'} (${a.seconds}s)`);
        if (smoke) { console.log(JSON.stringify(a, null, 2)); continue; }
        saved.answers[c.key] = a;
        fs.writeFileSync(file + '.tmp', JSON.stringify(saved, null, 2));
        fs.renameSync(file + '.tmp', file);
      } catch (e) {
        // Left out of the results, so the next run tries it again.
        log(`${model} ${c.key}: failed, ${e.message}`);
        if (++failures === 3) { log(`${model}: three failures in a row, moving on`); break; }
      }
    }
    // Free the memory for whatever runs next.
    await fetch(HOST + '/api/generate', { method: 'POST', body: JSON.stringify({ model, keep_alive: 0 }) }).catch(() => {});
    await sleep(5000);
  }
  if (!smoke) summary();
}

module.exports = { parse, score, stopTime, loadClauses, PROMPT, HOST, get, log, waitUntilFree };
if (require.main === module) main().catch((e) => { log(`Stopped: ${e.message}`); process.exitCode = 1; });
