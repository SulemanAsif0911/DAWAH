/* ===========================================================================
 * search-worker.js — Sakeenah Ayah Finder engine (runs in a Web Worker, 100% offline)
 * ---------------------------------------------------------------------------
 * Searches, in one pass and entirely from files on the device:
 *   • the Arabic Uthmani text           (ayah-ar.idx)
 *   • the English translation           (ayah-en.idx)   Saheeh International
 *   • the Urdu translation              (ayah-ur.idx)   Maududi
 *   • five tafsirs                      (tafsir-*.idx)  Ibn Kathir EN/UR, Ma'arif, Jalalayn, Bayan
 * Every typed word is stemmed, expanded through a multilingual concept lexicon
 * (so "jihad" also looks for strive / struggle / fight / جہاد / جاهدوا …),
 * typo-corrected, scored with BM25 per source, merged per ayah, and returned with
 * the exact highlighted passages that explain WHY each ayah is related.
 * ======================================================================== */
'use strict';
importScripts('./search-core.js');
const C = self.SakeenahCore;
const DATA = new URL('./quran-data/', self.location.href).href;

let META = null;
const IDX = {};            // id -> parsed index
const pending = {};        // id -> Promise
let SEARCH_SEQ = 0; const LAST = {};
const textCache = new Map();
const tafCache = new Map();

const SOURCES = [
  { id: 'en', file: 'ayah-en.idx', kind: 'ayah', script: 'en', w: 1.0, label: 'English translation', labelUr: 'انگریزی ترجمہ' },
  { id: 'ur', file: 'ayah-ur.idx', kind: 'ayah', script: 'ar', w: 0.9, label: 'Urdu translation', labelUr: 'اردو ترجمہ' },
  { id: 'ar', file: 'ayah-ar.idx', kind: 'ayah', script: 'ar', w: 0.9, label: 'Arabic text', labelUr: 'عربی متن' },
];
const TAFSIR_W = { ibnkathir_en: 0.62, maarif_en: 0.46, jalalayn_en: 0.62, ibnkathir_ur: 0.56, bayan_ur: 0.46 };

async function loadMeta() {
  if (META) return META;
  const r = await fetch(DATA + 'meta.json');
  if (!r.ok) throw new Error('offline data pack not found');
  META = await r.json();
  META.editions.forEach((ed) => SOURCES.push({
    id: ed.id, file: `tafsir-${ed.id}.idx`, kind: 'tafsir', script: ed.lang === 'en' ? 'en' : 'ar',
    w: TAFSIR_W[ed.id] || 0.5, label: ed.name, short: ed.short, shortEn: ed.shortEn || ed.short, shortUr: ed.shortUr || ed.short, labelUr: ed.name, lang: ed.lang,
  }));
  return META;
}

function parseIdx(buf) {
  const dv = new DataView(buf);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'SKI1') throw new Error('bad index file');
  const hl = dv.getUint32(4, true);
  const header = JSON.parse(new TextDecoder('utf-8').decode(new Uint8Array(buf, 8, hl)));
  header.post = new Uint8Array(buf, 8 + hl);
  header.map = new Map(header.terms.map((t, i) => [t, i]));
  return header;
}
function loadIdx(src) {
  if (IDX[src.id]) return Promise.resolve(IDX[src.id]);
  if (!pending[src.id]) {
    pending[src.id] = fetch(DATA + 'index/' + src.file)
      .then((r) => { if (!r.ok) throw new Error('missing ' + src.file); return r.arrayBuffer(); })
      .then((b) => (IDX[src.id] = parseIdx(b)))
      .catch((e) => { delete pending[src.id]; throw e; });
  }
  return pending[src.id];
}

function postings(ix, ti) {
  let p = ix.offs[ti]; const end = ix.offs[ti + 1], b = ix.post, docs = [], tfs = [];
  let doc = 0;
  while (p < end) {
    let x = 0, sh = 1, c;
    do { c = b[p++]; x += (c & 127) * sh; sh *= 128; } while (c & 128);
    doc += x; x = 0; sh = 1;
    do { c = b[p++]; x += (c & 127) * sh; sh *= 128; } while (c & 128);
    docs.push(doc); tfs.push(x);
  }
  return [docs, tfs];
}

// BM25 over one index. terms: [{t,w}] → Map(doc -> {s, hit:Set})
function scoreIndex(ix, terms) {
  const K1 = 1.2, B = 0.75, N = ix.N, avg = ix.avgdl || 1, out = new Map();
  for (const q of terms) {
    const ti = ix.map.get(q.t);
    if (ti === undefined) continue;
    const df = ix.dfs[ti];
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    const [docs, tfs] = postings(ix, ti);
    for (let i = 0; i < docs.length; i++) {
      const d = docs[i], tf = tfs[i], dl = ix.dl[d] || 1;
      const s = q.w * idf * ((tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * dl) / avg)));
      let e = out.get(d);
      if (!e) { e = { s: 0, hit: new Set() }; out.set(d, e); }
      e.s += s; e.hit.add(q.t);
    }
  }
  return out;
}

/* ------------------------------- data access ------------------------------- */
async function getText(surah) {
  if (textCache.has(surah)) return textCache.get(surah);
  const r = await fetch(`${DATA}text/${surah}.json`);
  if (!r.ok) throw new Error('missing text ' + surah);
  const j = await r.json();
  textCache.set(surah, j);
  return j;
}
async function getTafsir(ed, surah) {
  const k = ed + '/' + surah;
  if (tafCache.has(k)) return tafCache.get(k);
  const r = await fetch(`${DATA}tafsir/${ed}/${surah}.json`);
  if (!r.ok) throw new Error('missing tafsir ' + k);
  const j = await r.json();
  if (tafCache.size > 24) tafCache.delete(tafCache.keys().next().value);
  tafCache.set(k, j);
  return j;
}
const gidToRef = (g) => {
  const base = META.base; let lo = 0, hi = 113;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (base[m] <= g) lo = m; else hi = m - 1; }
  return [lo + 1, g - base[lo] + 1];
};

/* ------------------------------- fuzzy term repair ------------------------------- */
function vocabFor(script) { return SOURCES.filter((s) => s.script === script && IDX[s.id]).map((s) => IDX[s.id]); }
function termKnown(t, script) { return vocabFor(script).some((ix) => ix.map.has(t)); }
function fuzzyCandidates(t, script) {
  const out = new Map();                       // term -> {w, df}
  if (t.length < 4) return [];
  const maxD = t.length >= 6 ? 2 : 1;
  for (const ix of vocabFor(script)) {
    for (let i = 0; i < ix.terms.length; i++) {
      const v = ix.terms[i];
      if (v === t || Math.abs(v.length - t.length) > maxD) continue;
      let w = 0;
      if (v.length > t.length && v.startsWith(t) && v.length - t.length <= 4) w = 0.6;           // "patien" → patient
      else if (v[0] === t[0] || v[1] === t[1]) {
        const d = C.editDistance(t, v, maxD);
        if (d <= maxD) w = d === 1 ? 0.7 : 0.55;
      }
      if (w) { const cur = out.get(v); const df = ix.dfs[i]; if (!cur || w > cur.w || df > cur.df) out.set(v, { w: Math.max(w, cur ? cur.w : 0), df: Math.max(df, cur ? cur.df : 0) }); }
    }
  }
  const list = [...out.entries()].sort((a, b) => b[1].w - a[1].w || b[1].df - a[1].df);
  const maxDf = list.reduce((m, [, o]) => Math.max(m, o.df), 0);
  // drop rare look-alikes ("merri", "messi") when a clearly common word ("merci") is available
  return list.filter(([, o], i) => i === 0 || o.df >= maxDf * 0.4).slice(0, 3).map(([v, o]) => [v, o.w]);
}

/* ------------------------------- main search ------------------------------- */
async function search(query, opts) {
  const t0 = Date.now();
  opts = opts || {};
  const limit = opts.limit || 60;
  await loadMeta();
  query = String(query || '').trim();
  if (!query) return { results: [], note: 'empty' };

  /* 1) direct reference: 2:255, 2:255-257, "surah 36 ayah 58" */
  const ref = C.parseReference(query);
  if (ref) {
    const cnt = META.counts[ref.surah - 1];
    const to = Math.min(ref.to, cnt), from = Math.min(ref.from, cnt);
    const refs = []; for (let a = from; a <= Math.min(to, from + 29); a++) refs.push([ref.surah, a]);
    return { mode: 'reference', results: await materialize(refs.map(([s, a]) => ({ s, a, kind: 'ref' })), null), tookMs: Date.now() - t0 };
  }
  const nv = C.matchNamedVerse(query);
  if (nv) {
    return { mode: 'named', label: nv.label, results: await materialize(nv.refs.map(([s, a]) => ({ s, a, kind: 'named', label: nv.label })), null), tookMs: Date.now() - t0 };
  }

  /* 2) analyse the query */
  const qa = C.analyzeQuery(query);
  if (!qa.base.length) return { mode: 'search', results: [], note: 'no-terms', tookMs: Date.now() - t0 };

  // make sure ayah indexes are loaded; tafsir indexes load in parallel
  const toLoad = SOURCES.map((s) => loadIdx(s).catch(() => null));
  await Promise.all(toLoad);
  const have = SOURCES.filter((s) => IDX[s.id]);
  if (!have.length) throw new Error('search index missing — offline data pack is not installed');

  // 3) build term list (typed words 'q', related-concept words 'r', typo-repaired words 'f')
  const terms = new Map(); // key script|t -> {t,w,kind,script,slots:Set,concepts:Set,display}
  const put = (t, script, w, kind, slots, concepts, display) => {
    const k = script + '|' + t; const cur = terms.get(k);
    if (cur) { if (w > cur.w) { cur.w = w; cur.kind = kind; } slots.forEach((x) => cur.slots.add(x)); concepts.forEach((x) => cur.concepts.add(x)); return; }
    terms.set(k, { t, w, kind, script, slots: new Set(slots), concepts: new Set(concepts), display });
  };
  const fuzzyNotes = [];
  for (const b of qa.base) {
    const sc = b.script;
    let known = termKnown(b.t, sc) || [...qa.related.values()].some((r) => r.slots.has(b.t)); // concept words are expanded anyway
    put(b.t, sc, 1.0, 'q', [b.t], [], b.raw);
    if (!known) {
      const cands = fuzzyCandidates(b.t, sc);
      cands.forEach(([v, w]) => put(v, sc, w, 'q', [b.t], [], v));
      if (cands.length) fuzzyNotes.push({ typed: b.raw, tried: cands.slice(0, 3).map((c) => c[0]) });
    }
  }
  const relatedShown = [];
  qa.related.forEach((r, t) => {
    // concept words are Latin or Arabic-script; look them up in the matching script's indexes
    put(t, r.script, r.w, 'r', r.slots, r.concepts, r.sample);
    if (relatedShown.length < 16 && r.sample && !relatedShown.includes(r.sample)) relatedShown.push(r.sample);
  });
  const slotsAll = new Set(qa.base.map((b) => b.t));
  const matchSet = new Map(); // token -> 'q'|'r' (for highlighting)
  terms.forEach((x) => { if (!matchSet.has(x.t) || x.kind === 'q') matchSet.set(x.t, x.kind === 'q' ? 'q' : 'r'); });

  // 4) score every source
  const byScript = { en: [], ar: [] };
  terms.forEach((x) => byScript[x.script].push(x));
  const per = new Map(); // gid -> entry
  const ent = (g) => { let e = per.get(g); if (!e) { e = { g, score: 0, text: {}, taf: {}, slots: new Set(), qText: false, rText: false }; per.set(g, e); } return e; };
  const markSlots = (e, hit, script) => {
    hit.forEach((t) => {
      const x = terms.get(script + '|' + t); if (!x) return;
      x.slots.forEach((sl) => e.slots.add(sl));
    });
  };

  const srcScores = {};
  for (const src of have) srcScores[src.id] = scoreIndex(IDX[src.id], byScript[src.script]);

  // 4a) ayah-level sources
  for (const src of have.filter((s) => s.kind === 'ayah')) {
    const m = srcScores[src.id]; let max = 0; m.forEach((v) => { if (v.s > max) max = v.s; });
    m.forEach((v, g) => {
      const e = ent(g); const norm = v.s / max;
      e.score += src.w * norm;
      e.text[src.id] = { s: norm, hit: v.hit };
      markSlots(e, v.hit, src.script);
      v.hit.forEach((t) => { const x = terms.get(src.script + '|' + t); if (x && x.kind === 'q') e.qText = true; else e.rText = true; });
    });
  }
  // 4b) tafsir sources — chunk → every ayah the commentary covers
  for (const src of have.filter((s) => s.kind === 'tafsir')) {
    const ix = IDX[src.id], m = srcScores[src.id];
    const top = [...m.entries()].sort((a, b) => b[1].s - a[1].s).slice(0, 160);
    if (!top.length) continue;
    const max = top[0][1].s;
    for (const [doc, v] of top) {
      const s = ix.cs[doc], a = ix.ca[doc], n = ix.cn[doc], norm = v.s / max;
      for (let k = 0; k < n; k++) {
        const g = META.base[s - 1] + a - 1 + k;
        const e = ent(g);
        const direct = e.qText || e.rText;
        const factor = n === 1 ? 1 : (direct ? 0.9 : 0.75 / Math.sqrt(n));
        const part = src.w * norm * factor;
        const cur = e.taf[src.id];
        if (!cur || part > cur.part) e.taf[src.id] = { doc, part, hit: v.hit, n, a, s };
        if (!e.qTaf) for (const t of v.hit) { const x = terms.get(src.script + '|' + t); if (x && x.kind === 'q') { e.qTaf = true; break; } }
        e.score += part;
        markSlots(e, v.hit, src.script);
      }
    }
  }

  // 5) coverage (multi-word queries) and final ranking
  const nSlots = Math.max(1, slotsAll.size);
  let ranked = [...per.values()].map((e) => {
    const filled = [...e.slots].filter((x) => slotsAll.has(x)).length;
    e.coverage = filled / nSlots;
    e.final = e.score * (nSlots > 1 ? 0.35 + 0.65 * e.coverage : 1) * (e.qText ? 1.5 : e.qTaf ? 1.25 : 1);   // the word the user actually typed outranks synonyms
    return e;
  }).sort((a, b) => b.final - a.final);
  if (!ranked.length) return { mode: 'search', results: [], note: 'no-match', concepts: qa.concepts, related: relatedShown, fuzzy: fuzzyNotes, tookMs: Date.now() - t0 };
  const cut = ranked[0].final * 0.14;
  ranked = ranked.filter((e) => e.final >= cut).slice(0, limit);

  const ctx = { matchSet, terms, qa };
  const items = ranked.map((e) => ({ s: gidToRef(e.g)[0], a: gidToRef(e.g)[1], kind: 'hit', e }));
  const searchId = ++SEARCH_SEQ; LAST[searchId] = { items, ctx }; delete LAST[searchId - 4];
  const PAGE = opts.page || 10;
  const results = await materialize(items.slice(0, PAGE), ctx);
  return {
    mode: 'search', searchId, total: items.length, results, concepts: qa.concepts, related: relatedShown, fuzzy: fuzzyNotes,
    totalCandidates: per.size, tookMs: Date.now() - t0,
    sourcesUsed: have.map((s) => s.id),
  };
}

/* ------------------------------- evidence + explanations ------------------------------- */
function uniq(a) { return [...new Set(a)]; }
function rawHits(text, matchSet) {
  const q = [], r = [];
  C.tokenize(text).forEach((tk) => { const k = matchSet.get(tk.t); if (k === 'q') q.push(tk.raw); else if (k === 'r') r.push(tk.raw); });
  return { q: uniq(q), r: uniq(r) };
}
const niceJoin = (a, and) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + and + ' ' + a[a.length - 1];
const quoteList = (a, n) => niceJoin(a.slice(0, n).map((x) => '“' + x + '”'), 'and');
const quoteListUr = (a, n) => niceJoin(a.slice(0, n).map((x) => '«' + x + '»'), 'اور');

async function materialize(items, ctx) {
  const out = [];
  for (const it of items) {
    let tx; try { tx = await getText(it.s); } catch (_) { continue; }
    const ay = tx.ayahs.find((x) => x.number === it.a); if (!ay) continue;
    const res = { surah: it.s, ayah: it.a, ar: ay.ar, en: ay.en, ur: ay.ur, evidence: [] };
    if (it.kind !== 'hit') {
      res.strength = 'exact';
      res.reasonEn = it.kind === 'named' ? `This is ${it.label}.` : `Direct reference to surah ${it.s}, ayah ${it.a}.`;
      res.reasonUr = it.kind === 'named' ? `یہ ${it.label} ہے۔` : `سورۃ ${it.s}، آیت ${it.a} کا براہِ راست حوالہ۔`;
      out.push(res); continue;
    }
    const { matchSet } = ctx, e = it.e;
    res.score = Math.round(e.final * 1000) / 1000;
    res.coverage = Math.round(e.coverage * 100) / 100;
    res.hl = { ar: C.highlightHtml(ay.ar, matchSet), en: C.highlightHtml(ay.en, matchSet), ur: C.highlightHtml(ay.ur, matchSet) };

    // evidence from the ayah's own text
    const own = { en: rawHits(ay.en, matchSet), ur: rawHits(ay.ur, matchSet), ar: rawHits(ay.ar, matchSet) };
    const qOwn = uniq([...own.en.q, ...own.ur.q, ...own.ar.q]);
    const rOwn = uniq([...own.en.r, ...own.ur.r, ...own.ar.r]);
    const ownParts = []; const ownPartsUr = [];
    const nm = { en: 'the English translation', ur: 'the Urdu translation', ar: 'the Arabic text' };
    const nmUr = { en: 'انگریزی ترجمے', ur: 'اردو ترجمے', ar: 'عربی متن' };
    const where = (kind) => ['en', 'ur', 'ar'].filter((f) => own[f][kind].length);
    const joinW = (arr, m) => niceJoin(arr.map((f) => m[f]), 'and');
    if (qOwn.length) {
      const w = where('q');
      ownParts.push(`${quoteList(qOwn, 4)} ${qOwn.length > 1 ? 'appear' : 'appears'} directly in ${joinW(w, nm)}.`);
      ownPartsUr.push(`${quoteListUr(qOwn, 4)} ${niceJoin(w.map((f) => nmUr[f]), 'اور')} میں براہِ راست موجود ہے۔`);
    }
    if (rOwn.length) {
      const w = where('r');
      const cs = uniq(ctx.qa.concepts).slice(0, 2).join(', ');
      ownParts.push(`It expresses the same idea${cs ? ` (concept: ${cs})` : ''} through related words ${quoteList(rOwn, 4)} in ${joinW(w, nm)}.`);
      ownPartsUr.push(`یہی مفہوم متعلقہ الفاظ ${quoteListUr(rOwn, 4)} کے ذریعے ${niceJoin(w.map((f) => nmUr[f]), 'اور')} میں آیا ہے۔`);
    }

    // evidence from tafsir (best chunk per edition, strongest 3)
    const tafList = Object.entries(e.taf).sort((a, b) => b[1].part - a[1].part).slice(0, 3);
    const tafNames = [], tafNamesUr = []; const tafQ = [], tafR = [];
    for (const [edId, info] of tafList) {
      const src = SOURCES.find((s) => s.id === edId);
      let para = '';
      try {
        const tj = await getTafsir(edId, info.s);
        const ix = IDX[edId];
        const grp = tj.groups[ix.cg[info.doc]];
        para = grp.p[ix.cp[info.doc]];
      } catch (_) { continue; }
      const snip = C.bestSnippet(para, matchSet, 300);
      const hr = rawHits(para, matchSet);
      tafQ.push(...hr.q); tafR.push(...hr.r);
      tafNames.push(src.shortEn); tafNamesUr.push(src.shortUr);
      res.evidence.push({
        type: 'tafsir', ed: edId, name: src.label, short: src.short, lang: src.lang, html: snip.html,
        hits: snip.hits, distinct: snip.distinct, range: info.n > 1 ? [info.a, info.a + info.n - 1] : null,
        ref: { ed: edId, s: info.s, a: info.a },
      });
    }
    if (tafNames.length) {
      const tq = uniq(tafQ), tr = uniq(tafR);
      const subject = tq.length ? quoteList(tq, 3) : quoteList(tr, 3);
      const subjectUr = tq.length ? quoteListUr(tq, 3) : quoteListUr(tr, 3);
      const grp = tafList.map(([, i]) => i).find((i) => i.n > 1);
      const rng = grp ? ` (shared commentary on ayahs ${it.s}:${grp.a}–${grp.a + grp.n - 1})` : '';
      const rngUr = grp ? ` (آیات ${it.s}:${grp.a}–${grp.a + grp.n - 1} کی مشترکہ تفسیر)` : '';
      ownParts.push(`In ${niceJoin(tafNames, 'and')}, the commentary on this verse${rng} discusses ${subject}.`);
      ownPartsUr.push(`${niceJoin(tafNamesUr, 'اور')} میں اس آیت کی تفسیر${rngUr} میں ${subjectUr} کا ذکر موجود ہے۔`);
    }
    res.reasonEn = ownParts.join(' ');
    res.reasonUr = ownPartsUr.join(' ');
    res.strength = qOwn.length ? 'direct' : (rOwn.length && tafQ.length) ? 'strong' : rOwn.length ? 'concept' : 'commentary';
    res.matched = { typed: qOwn.concat(uniq(tafQ)).slice(0, 8), related: rOwn.concat(uniq(tafR)).slice(0, 8) };
    out.push(res);
  }
  return out;
}

/* ------------------------------- messaging ------------------------------- */
self.onmessage = async (ev) => {
  const { id, type, query, opts } = ev.data || {};
  try {
    if (type === 'init') {
      await loadMeta();
      await Promise.all(SOURCES.filter((s) => s.kind === 'ayah').map((s) => loadIdx(s)));
      self.postMessage({ id, ok: true, result: { editions: META.editions, counts: META.counts } });
      // warm tafsir indexes in the background
      SOURCES.filter((s) => s.kind === 'tafsir').forEach((s) => loadIdx(s).catch(() => {}));
    } else if (type === 'search') {
      const r = await search(query, opts);
      self.postMessage({ id, ok: true, result: r });
    } else if (type === 'more') {
      const st = LAST[opts.searchId]; if (!st) throw new Error('search expired');
      const r = await materialize(st.items.slice(opts.from, opts.to), st.ctx);
      self.postMessage({ id, ok: true, result: { results: r } });
    } else if (type === 'tafsir') {
      await loadMeta();
      const tj = await getTafsir(opts.ed, opts.surah);
      self.postMessage({ id, ok: true, result: tj });
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message || err) });
  }
};
