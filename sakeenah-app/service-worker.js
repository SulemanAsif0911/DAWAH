/**
 * Sakeenah service worker (v3) — makes the whole app work with zero internet.
 *  • On install it pre-caches the app shell, fonts, search engine, and the Qur'an text +
 *    search indexes (~13 MB). Tafsir files (~47 MB) are cached the first time they are
 *    opened, or all at once from Settings → "Save text, tafsir & search for offline use".
 *  • Audio (quran-data/audio/**) is deliberately NOT cached here: it is served straight from
 *    the device/server so the browser can use HTTP range requests (seeking) and so your
 *    storage isn't duplicated. Install audio with tools/download-audio.mjs.
 *  • Cross-origin requests (e.g. online audio fallback) are never touched.
 */
const SHELL_CACHE = 'dawah-shell-v8';
const DATA_CACHE = 'sakeenah-data-v3';
const SHELL = [
  './', './index.html', './manifest.json', './search-core.js', './search-worker.js',
  './icons/icon-192.png', './icons/icon-512.png', './fonts/fonts.css', './fonts/onest-latin-wght-normal.woff2', './icons/logo.png',
  './fonts/amiri-arabic-400-normal.woff2', './fonts/amiri-arabic-700-normal.woff2',
  './fonts/amiri-latin-400-normal.woff2', './fonts/amiri-latin-700-normal.woff2',
  './fonts/inter-latin-wght-normal.woff2', './fonts/ibm-plex-mono-latin-500-normal.woff2',
  './fonts/ibm-plex-mono-latin-600-normal.woff2', './fonts/noto-nastaliq-urdu-arabic-wght-normal.woff2',
  './quran-data/meta.json', './quran-data/reciters.json', './features.js', './features2.js', './features3.js', './features4.js', './features5.js', './features6.js', './features7.js', './features8.js', './tracker.js', './ui-pro.css', './i18n-ur.js', './qr.js', './data/mushaf.json', './data/learn.json', './data/hisn.json', './data/nawawi.json', './data/names99.json',
  './fonts/scheherazade-new-arabic-400-normal.woff2', './fonts/noto-naskh-arabic-arabic-400-normal.woff2', './fonts/lateef-arabic-400-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL.map((u) => shell.add(u).catch(() => {})));
    try {
      const meta = await (await fetch('./quran-data/meta.json')).json();
      const data = await caches.open(DATA_CACHE);
      const urls = [];
      for (let n = 1; n <= 114; n++) urls.push(`./quran-data/text/${n}.json`);
      ['ayah-ar', 'ayah-en', 'ayah-ur'].forEach((x) => urls.push(`./quran-data/index/${x}.idx`));
      meta.editions.forEach((e) => urls.push(`./quran-data/index/tafsir-${e.id}.idx`));
      for (let i = 0; i < urls.length; i += 10) await Promise.all(urls.slice(i, i + 10).map((u) => data.add(u).catch(() => {})));
    } catch (_) { /* first load while offline: fine, it will fill on the next online visit */ }
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, DATA_CACHE]);
    (await caches.keys()).filter((k) => !keep.has(k)).forEach((k) => caches.delete(k));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/quran-data/audio/') || req.headers.has('range')) return;   // let the browser stream audio itself
  const isData = url.pathname.includes('/quran-data/');
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) {
      // keep app code fresh in the background (stale-while-revalidate for shell files only)
      if (!isData) fetch(req).then((r) => r && r.ok && caches.open(SHELL_CACHE).then((c) => c.put(req, r))).catch(() => {});
      return hit;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok) { const c = await caches.open(isData ? DATA_CACHE : SHELL_CACHE); c.put(req, res.clone()); }
      return res;
    } catch (e) {
      if (req.mode === 'navigate') return (await caches.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
