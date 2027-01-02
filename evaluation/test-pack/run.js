// Puts every agreement in a test pack through the running laptop version, and scores the labelled checks.
// Usage: start local/server.js, then: node evaluation/test-pack/run.js <pack folder> [--summary]
// The pack folder holds Text/ and Answer_key/cases.json. Finished agreements are kept, so it can be run again.
const fs = require('fs'), path = require('path');
const APP = process.env.APP || 'http://127.0.0.1:4317';
const OUT = path.join(__dirname, 'results', process.env.RUN || ''), FILE = path.join(OUT, 'answers.json');
// Who the reader is, in the words the app uses. Everyone else is the tenant, member or customer.
const ROLE = { Designer: 'freelancer', Freelancer: 'freelancer', Employee: 'employee', freelancer: 'freelancer', employee: 'employee' };
const clean = (s) => s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

// true, false, or null when nothing was pointed to and a part couldn't be read.
function pointed(text, excerpt, run) {
  const at = text.indexOf(excerpt);
  if (at < 0) throw new Error(`Not in the text: ${excerpt.slice(0, 50)}`);
  const hits = run.parts.map((p, i) => ({ ...p, a: run.answers[i] })).filter((p) => p.start < at + excerpt.length && p.end > at);
  return hits.some((h) => h.a === true) ? true : hits.some((h) => h.a !== false) ? null : false;
}

function summary(dir, cases, saved) {
  const total = {};
  for (const c of cases) {
    const run = saved[c.id];
    if (!run) { console.log(`${c.id}: not run`); continue; }
    const text = clean(fs.readFileSync(path.join(dir, 'Text', c.file), 'utf8'));
    const marks = c.checks.map((k) => {
      const p = pointed(text, k.excerpt, run), t = ((total[c.track] ||= {})[k.group] ||= { pointed: 0, unread: 0, of: 0 });
      t.of++; if (p) t.pointed++; if (p === null) t.unread++;
      return `${k.ref} ${k.group} ${p === null ? 'UNREAD' : p === (k.group !== 'no-risk') ? 'ok' : p ? 'POINTED' : 'MISSED'}`;
    });
    const secs = Math.round(run.seconds.reduce((a, b) => a + b, 0));
    console.log(`${c.id} ${c.title} (${c.track}): ${marks.join(' | ')} | all parts pointed to: ${run.answers.map((a, i) => a ? i : -1).filter((i) => i >= 0).join(',')} of ${run.parts.length}, headings skipped ${run.parts.filter((p) => p.heading).length} | ${secs}s`);
  }
  for (const [track, g] of Object.entries(total)) for (const [group, t] of Object.entries(g)) console.log(`${track} ${group}: pointed to ${t.pointed} of ${t.of}, unread ${t.unread}`);
}

async function main() {
  const dir = process.argv[2];
  const cases = JSON.parse(clean(fs.readFileSync(path.join(dir, 'Answer_key', 'cases.json'), 'utf8')));
  fs.mkdirSync(OUT, { recursive: true });
  const saved = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
  if (!process.argv.includes('--summary')) for (const c of cases) {
    if (saved[c.id]) continue;
    const text = clean(fs.readFileSync(path.join(dir, 'Text', c.file), 'utf8'));
    const r = await fetch(APP + '/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, role: ROLE[c.role] || 'customer' }) });
    if (!r.ok) throw new Error((await r.json()).message);
    const run = { parts: [], answers: [], seconds: [] };
    let finished = false, rest = '';
    for await (const chunk of r.body.pipeThrough(new TextDecoderStream())) {
      const lines = (rest + chunk).split('\n'); rest = lines.pop();
      for (const e of lines.map((l) => JSON.parse(l))) {
        if (e.type === 'start') run.parts = e.parts;
        if (e.type === 'part') { run.answers[e.i] = e.point; run.seconds[e.i] = e.seconds; }
        if (e.type === 'error') throw new Error(e.message);
        if (e.type === 'done') finished = true;
      }
    }
    if (!finished) throw new Error(`${c.id} stopped early`);
    saved[c.id] = run;
    fs.writeFileSync(FILE, JSON.stringify(saved));
    console.log(`${new Date().toLocaleTimeString('en-GB')} ${c.id} done, ${run.parts.length} parts`);
  }
  summary(dir, cases, saved);
}
main().catch((e) => { console.error(`Stopped: ${e.message}`); process.exitCode = 1; });
