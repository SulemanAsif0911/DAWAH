// Runs the REAL search-worker.js inside Node (shims fetch/importScripts/postMessage) to test accuracy offline.
//   node tools/test-search.mjs "patience" "جہاد" "kindness to parents"
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const Core = require(path.join(ROOT, 'search-core.js'));
const sandbox = {
  self: { location: { href: 'http://localhost/search-worker.js' }, postMessage: (m) => sandbox.__resolve(m) },
  importScripts: () => { sandbox.self.SakeenahCore = Core; },
  fetch: async (url) => { const p = path.join(ROOT, decodeURIComponent(new URL(url).pathname)); if (!fs.existsSync(p)) return { ok: false };
    const b = fs.readFileSync(p); return { ok: true, json: async () => JSON.parse(b.toString('utf8')), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; },
  URL, TextDecoder, console, Map, Set, Math, JSON, Date, DataView, Uint8Array, String, Number, Promise, Error, Object, Array,
};
sandbox.self.fetch = sandbox.fetch;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'search-worker.js'), 'utf8'), sandbox);
let seq = 0; const waiters = {};
sandbox.__resolve = (m) => waiters[m.id] && waiters[m.id](m);
const call = (msg) => new Promise((res) => { const id = ++seq; waiters[id] = res; sandbox.self.onmessage({ data: { id, ...msg } }); });
const strip = (h) => String(h).replace(/<mark class="hit">/g, '[[').replace(/<mark class="rel">/g, '{{').replace(/<\/mark>/g, ']]');
await call({ type: 'init' });
const queries = process.argv.slice(2);
const N = +(process.env.TOP || 6);
for (const q of queries) {
  const t = Date.now(); const r = (await call({ type: 'search', query: q, opts: { limit: 40 } })).result || {};
  console.log(`\n══ "${q}"  → ${r.results ? r.results.length : 0} ayahs in ${Date.now() - t}ms | concepts: ${(r.concepts || []).join(', ') || '-'} | fuzzy: ${(r.fuzzy || []).map((f) => f.typed + '→' + f.tried.join('/')).join('; ') || '-'}`);
  (r.results || []).slice(0, N).forEach((x, i) => {
    console.log(`  ${i + 1}. ${x.surah}:${x.ayah} [${x.strength}] score=${x.score} cov=${x.coverage}\n     EN: ${strip(x.hl ? x.hl.en : x.en).slice(0, 170)}\n     WHY: ${x.reasonEn}`);
    if (process.env.TAFSIR) (x.evidence || []).forEach((ev) => console.log(`       • ${ev.short}: ${strip(ev.html).slice(0, 200)}`));
  });
}
