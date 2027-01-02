// Decides where the AI reading runs, in this order, wherever the page is hosted:
// 1. Ollama, when the page is served by local/server.js on the reader's own computer.
// 2. The reader's browser, when it has a graphics card the model fits on. The model is downloaded once.
// 3. Nowhere. The page then works with its wording rules alone, and says why.
// The contract is never sent to a website in any of them.
(function () {
const BROWSER_MODEL = {
  model: 'https://huggingface.co/mlc-ai/Qwen3-4B-q4f16_1-MLC', model_id: 'Qwen3-4B-q4f16_1-MLC',
  model_lib: 'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models/v0_2_87/base/Qwen3-4B-q4f16_1_cs1k-webgpu.wasm',
  // The model's code has to be the file this was built with.
  integrity: { model_lib: 'sha256-Kvw5ntAdiuZBvqwFKFZ8jOIujJxyA7oIJ8ROE8Yr6Zw=' },
  vram_required_MB: 3431.59, overrides: { context_window_size: 4096 },
};
const CONFIG = { model_list: [BROWSER_MODEL] }, NEEDS = 5e9;
const HOME = /^(127\.0\.0\.1|localhost)$/;
let engine = null;

async function laptop() {
  if (!HOME.test(location.hostname)) return null;
  try { const s = await (await fetch('status')).json(); return s.app === 'small-print' ? s : null; } catch { return null; }
}
const downloaded = async () => { try { return (await (await caches.open('webllm/config')).keys()).some((k) => k.url.includes(BROWSER_MODEL.model_id)) && localStorage.getItem('small-print-model') === BROWSER_MODEL.model_id; } catch { return false; } };

// { where: 'laptop' | 'browser' | 'none', message, downloaded }
async function find() {
  const s = await laptop();
  if (s?.ready) return { where: 'laptop', message: s.message };
  const none = (why) => ({ where: 'none', message: [s?.message, why].filter(Boolean).join(' ') });
  if (!/^https?:$/.test(location.protocol)) return none('Open this page from a web address to use it.');
  if (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) return none('The model is too big for a phone or tablet. Try a computer.');
  if (!navigator.gpu) return none("This browser can't run it. Try an up-to-date Chrome or Edge on a computer.");
  const gpu = await navigator.gpu.requestAdapter().catch(() => null);
  if (!gpu || !gpu.features.has('shader-f16')) return none("This computer's graphics can't run it.");
  if (navigator.deviceMemory && navigator.deviceMemory < 8) return none("This computer doesn't have enough memory for it.");
  const have = await downloaded();
  if (!have) {
    const { quota = Infinity, usage = 0 } = await navigator.storage?.estimate?.().catch(() => ({})) ?? {};
    if (quota - usage < NEEDS) return none("There isn't enough free space for the model. It needs about 5 GB while it downloads, and half that afterwards.");
  }
  return { where: 'browser', message: s?.message || '', downloaded: have };
}

async function load(send, signal) {
  if (engine) return engine;
  send({ type: 'loading', text: 'Getting ready', progress: 0 });
  const { MLCEngine } = await import('./vendor/web-llm.js');
  const e = new MLCEngine({ appConfig: CONFIG, initProgressCallback: (p) => { if (!signal.aborted) send({ type: 'loading', progress: p.progress, cached: /cache\[/.test(p.text) && !/Fetching/.test(p.text) }); } });
  const stop = () => { e.unload().catch(() => {}); };
  signal.addEventListener('abort', stop);
  try { await e.reload(BROWSER_MODEL.model_id); } catch (err) {
    if (signal.aborted) return null;
    throw new Error(/fetch|network/i.test(`${err}`) ? "The model couldn't be downloaded. Check your connection, then try again. It carries on from where it stopped." : "This computer's graphics couldn't run the model.");
  } finally { signal.removeEventListener('abort', stop); }
  if (signal.aborted) return null;
  try { localStorage.setItem('small-print-model', BROWSER_MODEL.model_id); } catch { /* private window */ }
  return (engine = e);
}

async function inBrowser(text, role, send, signal) {
  const e = await load(send, signal);
  if (!e) return;
  const stop = () => e.interruptGenerate();
  signal.addEventListener('abort', stop);
  const ask = async (system, user) => (await e.chat.completions.create({
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    temperature: 0, seed: 7, max_tokens: Reader.MAX_ANSWER, extra_body: { enable_thinking: false },
    response_format: { type: 'json_object', schema: JSON.stringify(Reader.SCHEMA) },
  })).choices[0].message.content;
  try { await Reader.readAll({ text, role, ask, send, signal }); } catch (err) { engine = null; e.unload().catch(() => {}); throw err; } finally { signal.removeEventListener('abort', stop); }
}

async function onLaptop(text, role, send, signal) {
  const r = await fetch('check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, role }), signal });
  if (!r.ok) throw new Error((await r.json()).message);
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  for (let rest = '', ended = false; ;) {
    const { value, done } = await reader.read();
    if (done) { if (!ended) throw new Error('The connection was lost. Check that the Small Print window is still open.'); return; }
    const lines = (rest + value).split('\n'); rest = lines.pop();
    for (const e of lines.map((l) => JSON.parse(l))) {
      if (e.type === 'error') throw new Error(e.message);
      if (e.type === 'done') ended = true;
      send(e);
    }
  }
}

// Sends 'loading', 'start', 'part' and 'done'. Throws with a message for the reader, and returns quietly when stopped.
async function read({ where, text, role, send, signal }) {
  const mine = (e) => { if (!signal.aborted) send(e); };
  try { await (where === 'laptop' ? onLaptop : inBrowser)(text, role, mine, signal); } catch (e) {
    if (signal.aborted) return;
    throw e instanceof TypeError ? new Error(where === 'laptop' ? "Small Print isn't answering. Check that its window is still open." : "The model couldn't be loaded. Check your connection, then try again.") : e;
  }
}
window.AI = { find, read };
})();
