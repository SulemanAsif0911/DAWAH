/* ===========================================================================
 * tracker.js — recitation tracker (position-aware, pause-proof, Quran-wide jump)
 *
 * Why this exists
 *  The old checker aligned everything the phone had ever heard against the text from
 *  word 1 of the page. A pause (new recogniser session), a noisy phrase, or starting
 *  in the middle of a page made it throw the whole result away and "restart".
 *
 *  This engine instead:
 *   1. keeps a persistent cursor + per-word results that are NEVER wiped by a pause,
 *      by the recogniser restarting, or by an unclear phrase;
 *   2. treats every recogniser session as a fragment: it finds WHERE in the text that
 *      fragment starts (near the cursor first, then anywhere on the page);
 *   3. if the fragment does not belong to this page at all, it searches the whole
 *      Qur'an (fuzzy, letter level) and asks the UI to jump to that ayah.
 * ======================================================================== */
(function (root) {
  'use strict';

  /* ---------- normalisation & letter costs (same rules as the checker) ---------- */
  const AR_STRIP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200C-\u200F\uFEFF]/g;
  const nrm = (w) => String(w).replace(AR_STRIP, '').replace(/[أإآٱ]/g, 'ا').replace(/[ىیي]/g, 'ي').replace(/[ةہھه]/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').replace(/[^\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/g, '');
  const VOW = new Set(['ا', 'و', 'ي']);
  const CONF = {};
  ['ثسص', 'ذزظد', 'تط', 'كق', 'حه', 'عا', 'غخ', 'ضظ', 'نم'].forEach((g) => { for (const a of g) for (const b of g) if (a !== b) CONF[a + b] = 1; });
  const subC = (a, b) => (a === b ? 0 : VOW.has(a) && VOW.has(b) ? 0.25 : CONF[a + b] ? 0.5 : 1);
  const gapC = (c) => (VOW.has(c) ? 0.35 : 1);
  const TOL = { strict: 0.1, normal: 0.28, lenient: 0.45 };

  /* fast lookup tables for the Qur'an-wide search */
  const BASE = 0x621, SPAN = 0x6D4 - 0x621;
  const SUB = new Float32Array(SPAN * SPAN), GAP = new Float32Array(SPAN);
  for (let i = 0; i < SPAN; i++) { const a = String.fromCharCode(BASE + i); GAP[i] = gapC(a); for (let j = 0; j < SPAN; j++) SUB[i * SPAN + j] = subC(a, String.fromCharCode(BASE + j)); }
  const code = (s) => { const o = new Int16Array(s.length); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i) - BASE; o[i] = c >= 0 && c < SPAN ? c : 0; } return o; };

  /* ---------- Sellers approximate substring search (free start, free end) ---------- */
  // R, E: Int16Array of letter codes. Returns best cost, its start/end and distinct runner-up candidates.
  function sellers(R, E, from, to) {
    const m = R.length; from = from || 0; to = to == null ? E.length : to;
    if (!m || to <= from) return null;
    let pc = new Float32Array(m + 1), cc = new Float32Array(m + 1), ps = new Int32Array(m + 1), cs = new Int32Array(m + 1);
    ps[0] = from; for (let i = 1; i <= m; i++) { pc[i] = pc[i - 1] + GAP[R[i - 1]]; ps[i] = from; }
    const n = to - from, endCost = new Float32Array(n), endStart = new Int32Array(n);
    for (let j = 0; j < n; j++) {
      const e = E[from + j], ge = GAP[e], ebase = e;
      cc[0] = 0; cs[0] = from + j + 1;
      for (let i = 1; i <= m; i++) {
        const r = R[i - 1];
        let best = pc[i - 1] + SUB[r * SPAN + ebase], bs = ps[i - 1];
        const ins = pc[i] + ge; if (ins < best) { best = ins; bs = ps[i]; }
        const del = cc[i - 1] + GAP[r]; if (del < best) { best = del; bs = cs[i - 1]; }
        cc[i] = best; cs[i] = bs;
      }
      endCost[j] = cc[m]; endStart[j] = cs[m];
      let t = pc; pc = cc; cc = t; t = ps; ps = cs; cs = t;
    }
    let bc = Infinity, bj = 0; for (let j = 0; j < n; j++) if (endCost[j] < bc) { bc = endCost[j]; bj = j; }
    const cands = []; const lim = bc + 0.6;
    for (let j = 0; j < n; j++) { const c = endCost[j]; if (c <= lim && (j === 0 || c <= endCost[j - 1]) && (j === n - 1 || c < endCost[j + 1])) cands.push({ cost: c, start: endStart[j], end: from + j + 1 }); }
    return { cost: bc, start: endStart[bj], end: from + bj + 1, cands };
  }

  /* ---------- char-level alignment of heard letters onto a word list ---------- */
  // all heard letters must be explained; the unspoken tail of the text is free
  function align(words, heard, tol) {
    const E = [], wi = []; words.forEach((w, k) => { for (const ch of w.n) { E.push(ch); wi.push(k); } });
    const R = []; heard.forEach((w) => { for (const ch of w) R.push(ch); });
    const m = R.length, nAll = E.length, n = Math.min(nAll, Math.ceil(m * 1.7) + 90);
    const W = m + 1, D = new Float32Array((n + 1) * W), O = new Uint8Array((n + 1) * W);
    for (let j = 1; j <= m; j++) { D[j] = D[j - 1] + gapC(R[j - 1]); O[j] = 2; }
    for (let i = 1; i <= n; i++) {
      D[i * W] = D[(i - 1) * W] + gapC(E[i - 1]); O[i * W] = 1;
      for (let j = 1; j <= m; j++) {
        const d = D[(i - 1) * W + j - 1] + subC(E[i - 1], R[j - 1]), u = D[(i - 1) * W + j] + gapC(E[i - 1]), l = D[i * W + j - 1] + gapC(R[j - 1]);
        if (d <= u && d <= l) { D[i * W + j] = d; O[i * W + j] = 0; } else if (u <= l) { D[i * W + j] = u; O[i * W + j] = 1; } else { D[i * W + j] = l; O[i * W + j] = 2; }
      }
    }
    let bi = 0, bc = Infinity; for (let i = 0; i <= n; i++) { const c = D[i * W + m]; if (c < bc || (c === bc && i > bi)) { bc = c; bi = i; } }
    if (m === 0) bi = 0;
    if (m >= 6 && bc / m > 0.62) return { unclear: true };
    const cost = new Float32Array(n), hc = new Array(n).fill(''), st = new Uint8Array(n);
    let i = bi, j = m;
    while (i > 0 || j > 0) { const o = O[i * W + j]; if (i > 0 && j > 0 && o === 0) { cost[i - 1] = subC(E[i - 1], R[j - 1]); hc[i - 1] = R[j - 1]; st[i - 1] = 1; i--; j--; } else if (i > 0 && (o === 1 || j === 0)) { cost[i - 1] = gapC(E[i - 1]); st[i - 1] = 2; i--; } else { j--; } }
    const out = words.map(() => ({ state: 'pend', err: 0, heard: '' }));
    let k = 0, p = 0, cur = -1, curCover = 0, curErr = 1;
    while (k < words.length) {
      const len = words[k].n.length; const a = p, b = p + len; p = b;
      if (a >= bi) break;
      if (b > bi) { out[k].state = 'cur'; cur = k; const seen = bi - a; curCover = seen / len; let s = 0; for (let x = a; x < bi; x++) s += cost[x]; curErr = seen ? s / seen : 1; break; }
      let sum = 0, del = 0, h = ''; for (let x = a; x < b; x++) { sum += cost[x]; if (st[x] === 2) del++; h += hc[x] || ''; }
      const err = len ? sum / len : 0; out[k].err = err; out[k].heard = h;
      out[k].state = del === len ? 'miss' : err <= tol ? 'ok' : 'wrong'; k++;
    }
    if (cur < 0) cur = Math.min(k, words.length);
    return { words: out, cursor: cur, curCover, curErr, done: bi >= nAll && m > 0 };
  }

  /* ---------- Qur'an-wide index (letters of all 6236 ayahs) ---------- */
  const IDX = { ready: false, loading: null, E: null, lw: null, ws: null, wa: null, wp: null, wn: 0 };
  // loader(s) -> Promise<{ayahs:[{ar}]}>
  function buildIndex(loader) {
    if (IDX.ready) return Promise.resolve(IDX);
    if (IDX.loading) return IDX.loading;
    IDX.loading = (async () => {
      const chunks = [], lws = [], ws = [], wa = [], wp = []; let wid = 0, total = 0;
      for (let s = 1; s <= 114; s++) {
        const t = await loader(s); if (!t) continue;
        t.ayahs.forEach((ay, ai) => {
          let pos = 0; ay.ar.split(/\s+/).forEach((w) => { const n = nrm(w); if (!n.length) return; chunks.push(n); ws.push(s); wa.push(ai + 1); wp.push(pos++); for (let k = 0; k < n.length; k++) lws.push(wid); wid++; total += n.length; });
        });
      }
      const all = chunks.join(''); IDX.E = code(all); IDX.lw = Uint32Array.from(lws); IDX.ws = Uint8Array.from(ws); IDX.wa = Uint16Array.from(wa); IDX.wp = Uint16Array.from(wp); IDX.wn = wid; IDX.ready = true; return IDX;
    })().catch((e) => { IDX.loading = null; throw e; });
    return IDX.loading;
  }

  /* ---------- tracker ---------- */
  const THR = (m) => (m >= 14 ? 0.40 : m >= 9 ? 0.33 : 0.27);   // max normalised cost to accept a local match
  const JUMP_MIN = 10;                                           // letters needed before we dare jump to another place

  function create(opts) {
    opts = opts || {};
    const T = { tol: opts.tol || 'normal', words: [], committed: [], anchor: 0, sessAnchor: 0, heard: [], ov: null, cursor: 0, done: false, unclear: false, E: null, lw: null, wOff: null };

    T.setWords = function (words, anchor) {
      T.words = words; T.committed = new Array(words.length).fill(null); T.anchor = anchor || 0; T.sessAnchor = T.anchor; T.ov = null; T.cursor = T.anchor; T.done = false; T.unclear = false;
      let s = ''; const lw = [], off = []; words.forEach((w, i) => { off.push(s.length); s += w.n; for (let k = 0; k < w.n.length; k++) lw.push(i); }); off.push(s.length);
      T.E = code(s); T.lw = Int32Array.from(lw); T.wOff = off;
    };
    T.begin = function () { T.commit(); T.sessAnchor = T.anchor; T.heard = []; T.ov = null; };

    const wordAt = (letter) => { const w = T.lw[Math.min(letter, T.lw.length - 1)]; const first = T.wOff[w], len = T.wOff[w + 1] - first; return letter - first > len * 0.5 ? Math.min(w + 1, T.words.length - 1) : w; };

    // where does this heard fragment start on the current page?
    function locatePage(Rc, m) {
      const winStart = T.wOff[Math.max(0, T.sessAnchor - 8)];
      const near = sellers(Rc, T.E, winStart);
      const nearCost = near ? near.cost / m : 9;
      if (near && nearCost <= THR(m)) return { c: wordAt(near.start), how: 'near', score: nearCost };
      const page = sellers(Rc, T.E, 0, winStart > 0 ? T.E.length : 0) || null;
      const pageCost = page ? page.cost / m : 9;
      if (page && pageCost <= THR(m)) return { c: wordAt(page.start), how: 'page', score: pageCost };
      return { c: -1, score: Math.min(nearCost, pageCost) };
    }

    T.feed = function (heardWords) {
      const heard = heardWords.map(nrm).filter(Boolean); T.heard = heard;
      const R = heard.join(''), m = R.length; T.jump = null;
      if (m < 2) return T.view();
      const Rc = code(R.slice(-60)), mm = Rc.length;
      let loc = locatePage(Rc, mm);
      // not on this page? look in the whole Qur'an
      if (loc.c < 0 && IDX.ready && mm >= JUMP_MIN && !T.noGlobal) {
        const g = sellers(Rc.length > 36 ? Rc.slice(-36) : Rc, IDX.E), gm = Math.min(mm, 36);
        if (g && g.cost / gm <= 0.27) {
          // many ayahs share phrases: prefer same surah, ahead of the cursor, otherwise cheapest
          const cw = T.words[T.anchor] || T.words[0] || {}; let pick = g.cands.length ? g.cands[0] : g; let bestPri = 1e9;
          g.cands.forEach((c) => { const w = IDX.lw[c.start]; const same = IDX.ws[w] === cw.s, ahead = same && IDX.wa[w] >= (cw.a || 0); const pri = c.cost * 10 + (ahead ? 0 : same ? 3 : 6); if (pri < bestPri) { bestPri = pri; pick = c; } });
          const w = IDX.lw[pick.start]; T.jump = { s: IDX.ws[w], a: IDX.wa[w], wp: IDX.wp[w], cost: pick.cost / gm };
          return T.view();
        }
      }
      if (loc.c < 0) { T.unclear = m >= 6; return T.view(); }
      T.unclear = false;
      const cap = Math.min(T.words.length - loc.c, heard.length * 2 + 12);
      const r = align(T.words.slice(loc.c, loc.c + cap), heard, TOL[T.tol]);
      if (r.unclear) { T.unclear = true; return T.view(); }
      const ov = new Map();
      r.words.forEach((x, k) => { if (x.state !== 'pend') ov.set(loc.c + k, x); });
      if (loc.how === 'near' && loc.c > T.sessAnchor && loc.c - T.sessAnchor <= 3) for (let i = T.sessAnchor; i < loc.c; i++) if (!T.committed[i] && !ov.has(i)) ov.set(i, { state: 'miss', err: 1, heard: '' });
      T.ov = ov; T.ovInfo = { cursor: loc.c + r.cursor, curCover: r.curCover, curErr: r.curErr, done: r.done && loc.c + cap >= T.words.length };
      return T.view();
    };

    T.view = function () {
      const ov = T.ov, cur = ov ? T.ovInfo.cursor : T.anchor;
      const words = T.words.map((w, i) => { const x = (ov && ov.get(i)) || T.committed[i] || null; return x ? { state: x.state, err: x.err, heard: x.heard } : { state: 'pend', err: 0, heard: '' }; });
      if (cur < words.length && words[cur].state === 'pend') words[cur].state = 'cur';
      T.cursor = cur; T.done = !!(ov && T.ovInfo.done) || (cur >= words.length && words.length > 0);
      return { words, cursor: cur, done: T.done, unclear: T.unclear, jump: T.jump || null };
    };

    // fold the current fragment into permanent results (called on 'final', 'end' and before a new session)
    T.commit = function () {
      if (!T.ov) return;
      let cur = T.ovInfo.cursor;
      T.ov.forEach((x, i) => { if (x.state === 'cur') return; T.committed[i] = x; });
      const c = T.ov.get(cur);
      if (c && c.state === 'cur' && T.ovInfo.curCover >= 0.7 && T.ovInfo.curErr <= TOL[T.tol]) { T.committed[cur] = { state: 'ok', err: T.ovInfo.curErr, heard: '' }; cur++; }
      T.anchor = Math.max(T.anchor, cur > T.anchor ? cur : T.anchor); if (cur >= T.anchor) T.anchor = cur;
      T.ov = null;
    };
    T.setTol = (t) => { T.tol = t; };
    return T;
  }

  root.SKTrack = { create, buildIndex, nrm, align, sellers, code, TOL, index: IDX };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SKTrack;
})(typeof window !== 'undefined' ? window : globalThis);
