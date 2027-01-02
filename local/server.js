// Small Print for your own laptop. Serves the same page as the demo, to this computer only, and lets it use
// a model in Ollama, also on this computer. The contract is never saved or logged.
// Usage: node local/server.js [--no-open]
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const { ROLES, SCHEMA, MAX_ANSWER, readAll } = require('../reader.js');

const MODEL = 'qwen3:4b', MAX_BYTES = 1_000_000;
const PORT = Number(process.env.PORT || 4317), OLLAMA = process.env.SMALL_PRINT_OLLAMA || 'http://127.0.0.1:11434';
const WAIT = Number(process.env.SMALL_PRINT_WAIT || 45000); // a busy laptop can take over 20 seconds to answer
const OPTIONS = { temperature: 0, seed: 7, num_ctx: 4096, num_predict: MAX_ANSWER };
const ROOT = path.join(__dirname, '..');
const FILES = { '/': 'index.html', '/engine.js': 'engine.js', '/reader.js': 'reader.js', '/ai.js': 'ai.js', '/vendor/web-llm.js': 'vendor/web-llm.js' };

async function ollama(url, body, signal) {
  const r = await fetch(OLLAMA + url, {
    ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
    signal: AbortSignal.any([AbortSignal.timeout(body?.messages ? 280000 : WAIT), ...(signal ? [signal] : [])]),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `status ${r.status}`);
  return data;
}

async function status() {
  try {
    const { models } = await ollama('/api/tags');
    if (!models.some((m) => m.name === MODEL)) return { ready: false, message: `Qwen3 4B isn't installed. Run "ollama pull ${MODEL}" first.` };
    const busy = ((await ollama('/api/ps')).models || []).map((m) => m.name).filter((n) => n !== MODEL);
    return { ready: true, message: busy.length ? `Ollama is also running ${busy.join(', ')}, so this may be slower than usual.` : '' };
  } catch (e) {
    return { ready: false, message: e.name === 'TimeoutError' ? 'Ollama is taking too long to answer. Wait a minute, then try again.' : "Ollama isn't running. Open Ollama, then try again." };
  }
}

async function check(text, role, send, signal) {
  const thinks = ((await ollama('/api/show', { model: MODEL }, signal)).capabilities || []).includes('thinking');
  const ask = async (system, user) => (await ollama('/api/chat', {
    model: MODEL, stream: false, format: SCHEMA, options: OPTIONS, keep_alive: '5m', ...(thinks ? { think: false } : {}),
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
  }, signal)).message.content;
  await readAll({ text, role, ask, send, signal });
}

// Other websites open in the browser must not be able to use this server.
function allowed(req, port) {
  const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  if (!hosts.includes(req.headers.host)) return false;
  return !req.headers.origin || hosts.some((h) => req.headers.origin === `http://${h}`);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size <= MAX_BYTES) chunks.push(c); });
    req.on('end', () => size > MAX_BYTES ? reject(new Error('That text is too long.')) : resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function createServer() {
  let running = false;
  const server = http.createServer(async (req, res) => {
    const json = (code, o) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    res.setHeader('cache-control', 'no-store');
    if (!allowed(req, server.address().port)) return json(403, { message: 'Not allowed.' });
    if (req.method === 'GET' && Object.hasOwn(FILES, req.url)) {
      const file = FILES[req.url];
      res.writeHead(200, { 'content-type': `text/${file.endsWith('.html') ? 'html' : 'javascript'}; charset=utf-8`, 'content-security-policy': "frame-ancestors 'none'", 'x-content-type-options': 'nosniff' });
      return res.end(fs.readFileSync(path.join(ROOT, file)));
    }
    if (req.method === 'GET' && req.url === '/status') return json(200, { app: 'small-print', ...(await status()) });
    if (req.method === 'POST' && req.url === '/check' && req.headers['content-type'] === 'application/json') {
      let text, role;
      try { ({ text, role = 'customer' } = JSON.parse(await readBody(req))); } catch (e) { return json(400, { message: e.message === 'That text is too long.' ? e.message : 'The text could not be read.' }); }
      if (typeof text !== 'string' || !/\w/.test(text)) return json(400, { message: 'Please paste the contract text first.' });
      if (!Object.hasOwn(ROLES, role)) return json(400, { message: 'Please choose who you are in this contract.' });
      if (running) return json(409, { message: 'Another contract is still being read. Stop it, or wait for it to finish.' });
      running = true;
      const stop = new AbortController();
      res.on('close', () => stop.abort());
      try {
        const s = await status();
        if (!s.ready) return json(503, { message: s.message });
        res.writeHead(200, { 'content-type': 'application/x-ndjson' });
        const send = (o) => { if (!stop.signal.aborted) res.write(JSON.stringify(o) + '\n'); };
        try { await check(text, role, send, stop.signal); } catch (e) { send({ type: 'error', message: `${e.message} The lines not read yet are marked.` }); }
        return res.end();
      } finally { running = false; }
    }
    return json(404, { message: 'Not found.' });
  });
  return server;
}

function open(url) {
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

if (require.main === module) {
  const url = `http://127.0.0.1:${PORT}`, show = !process.argv.includes('--no-open');
  createServer().on('error', (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    console.log(`Something is already using ${url}. If that is Small Print, it's open in your browser.`);
    if (show) open(url);
  }).listen(PORT, '127.0.0.1', () => {
    console.log(`Small Print is running at ${url}\nKeep this window open while you use it. Close it to stop.`);
    if (show) open(url);
  });
}
module.exports = { createServer };
