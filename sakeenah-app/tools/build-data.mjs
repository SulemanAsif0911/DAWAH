#!/usr/bin/env node
/**
 * tools/build-data.mjs  —  builds the OFFLINE Qur'an data pack used by Sakeenah.
 * ---------------------------------------------------------------------------
 * Produces (inside ./quran-data):
 *   text/{1..114}.json            Arabic (Uthmani) + English (Saheeh Int'l) + Urdu (Maududi) per ayah
 *   tafsir/{edition}/{1..114}.json  cleaned, de-duplicated commentary (5 editions)
 *   index/*.idx                   compact binary inverted indexes (Arabic, English, Urdu, 5 tafsirs)
 *   meta.json                     what's installed + index/edition metadata
 *
 * The shipped app already contains the output, so you normally never need to
 * run this. Re-run it only to rebuild from scratch (needs internet + Node 18+):
 *     node tools/build-data.mjs
 *
 * Options:
 *   --quran-json=<dir>   folder holding quran.json / quran_en.json / quran_ur.json
 *                        (default: downloads `quran-json@3.1.2` from npm)
 *   --tafsir-src=<dir>   folder of raw tafsir (default: downloads from GitHub spa5k/tafsir_api)
 *
 * Sources & licences
 *   Arabic + English + Urdu : npm `quran-json` (CC-BY-4.0) — Uthmani text from The Noble Qur'an
 *       Encyclopedia; English = Saheeh International; Urdu = Abul A'la Maududi (via Tanzil).
 *   Tafsir : github.com/spa5k/tafsir_api (Ibn Kathir EN/UR, Ma'ariful Qur'an EN, Jalalayn EN,
 *       Bayan ul Qur'an UR) — originally from qul.tarteel.ai / altafsir.com.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Core = require('../search-core.js');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'quran-data');
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=');

const EDITIONS = [
  { id: 'ibnkathir_en', src: 'en-tafisr-ibn-kathir',      name: 'Tafsir Ibn Kathir',                       short: 'Ibn Kathir',   shortEn: 'Ibn Kathir', shortUr: 'ابنِ کثیر', lang: 'en', weight: 1.0 },
  { id: 'maarif_en',    src: 'en-tafsir-maarif-ul-quran', name: "Ma'ariful Qur'an (Mufti Muhammad Shafi)", short: "Ma'arif", shortEn: "Ma'ariful Qur'an", shortUr: 'معارف القرآن', lang: 'en', weight: 0.9 },
  { id: 'jalalayn_en',  src: 'en-al-jalalayn',            name: 'Tafsir al-Jalalayn',                      short: 'Jalalayn', shortEn: 'Jalalayn', shortUr: 'جلالین', lang: 'en', weight: 1.1 },
  { id: 'ibnkathir_ur', src: 'ur-tafseer-ibn-e-kaseer',   name: 'تفسیر ابنِ کثیر (اردو)',                  short: 'ابنِ کثیر (اردو)', shortEn: 'Ibn Kathir (Urdu)', shortUr: 'ابنِ کثیر (اردو)', lang: 'ur', weight: 1.0 },
  { id: 'bayan_ur',     src: 'ur-tafsir-bayan-ul-quran',  name: 'بیان القرآن (ڈاکٹر اسرار احمد)',           short: 'بیان القرآن', shortEn: 'Bayan ul-Qur’an (Urdu)', shortUr: 'بیان القرآن', lang: 'ur', weight: 0.9 },
];

const log = (...a) => console.log('[build-data]', ...a);

/* ------------------------------- source acquisition ------------------------------- */
async function getQuranJson() {
  let dir = arg('quran-json');
  if (dir) return dir;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qj-'));
  log('downloading quran-json@3.1.2 from npm …');
  execSync('npm pack quran-json@3.1.2 --silent', { cwd: tmp, stdio: 'inherit' });
  const tgz = fs.readdirSync(tmp).find((f) => f.endsWith('.tgz'));
  execSync(`tar xzf "${tgz}"`, { cwd: tmp });
  return path.join(tmp, 'package', 'dist');
}
async function getTafsirRaw(ed, n, srcDir) {
  const local = srcDir && path.join(srcDir, ed.src, `${n}.json`);
  if (local && fs.existsSync(local)) return JSON.parse(fs.readFileSync(local, 'utf8'));
  const url = `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/${ed.src}/${n}.json`;
  for (let t = 0; t < 4; t++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch (_) {}
    await new Promise((r) => setTimeout(r, 400 * (t + 1)));
  }
  throw new Error('could not fetch ' + url);
}

/* ------------------------------- text helpers ------------------------------- */
const decodeEntities = (t) => String(t || '')
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&')
  .replace(/<\/?[a-z][^>]*>/gi, '').replace(/\s+/g, ' ').trim();
function cleanTafsir(t) {
  return String(t || '')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\r/g, '').replace(/[ \t\u00A0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
// split into readable paragraphs of ~120..900 chars
function toParagraphs(text) {
  const raw = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  let buf = '';
  const flush = () => { if (buf.trim()) out.push(buf.trim()); buf = ''; };
  for (const line of raw) {
    if (buf && (buf.length + line.length) > 900) flush();
    buf += (buf ? '\n' : '') + line;
    if (buf.length >= 160) flush();
  }
  flush();
  // split overlong paragraphs at sentence ends
  const final = [];
  for (const p of out) {
    if (p.length <= 1100) { final.push(p); continue; }
    let cur = '';
    for (const s of p.split(/(?<=[.!?۔؟])\s+/)) {
      if ((cur + ' ' + s).length > 900 && cur) { final.push(cur.trim()); cur = s; } else cur += (cur ? ' ' : '') + s;
    }
    if (cur.trim()) final.push(cur.trim());
  }
  return final;
}

/* ------------------------------- index writer ------------------------------- */
function varintPush(arr, n) { while (n >= 128) { arr.push((n & 127) | 128); n = Math.floor(n / 128); } arr.push(n); }
class IndexBuilder {
  constructor() { this.post = new Map(); this.dl = []; }
  addDoc(tokens) {
    const id = this.dl.length;
    this.dl.push(tokens.length);
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    for (const [t, c] of tf) {
      let p = this.post.get(t);
      if (!p) { p = []; this.post.set(t, p); }
      p.push(id, c);
    }
    return id;
  }
  write(file, extra) {
    const terms = [...this.post.keys()].sort();
    const bytes = [], offs = [], dfs = [];
    for (const t of terms) {
      offs.push(bytes.length);
      const p = this.post.get(t);
      dfs.push(p.length / 2);
      let prev = 0;
      for (let i = 0; i < p.length; i += 2) { varintPush(bytes, p[i] - prev); prev = p[i]; varintPush(bytes, Math.min(p[i + 1], 255)); }
    }
    offs.push(bytes.length);
    const N = this.dl.length;
    const header = Buffer.from(JSON.stringify({
      v: 1, N, avgdl: this.dl.reduce((a, b) => a + b, 0) / Math.max(1, N),
      terms, offs, dfs, dl: this.dl, ...extra,
    }), 'utf8');
    const head = Buffer.alloc(8); head.write('SKI1', 0, 'ascii'); head.writeUInt32LE(header.length, 4);
    fs.writeFileSync(file, Buffer.concat([head, header, Buffer.from(bytes)]));
    return { terms: terms.length, bytes: bytes.length, N };
  }
}

/* ------------------------------- main ------------------------------- */
async function main() {
  const t0 = Date.now();
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const d of ['text', 'index', 'tafsir', 'audio']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

  const qdir = await getQuranJson();
  const qAr = JSON.parse(fs.readFileSync(path.join(qdir, 'quran.json'), 'utf8'));
  const qEn = JSON.parse(fs.readFileSync(path.join(qdir, 'quran_en.json'), 'utf8'));
  const qUr = JSON.parse(fs.readFileSync(path.join(qdir, 'quran_ur.json'), 'utf8'));
  if (qAr.length !== 114) throw new Error('unexpected quran.json');

  const counts = qAr.map((s) => s.verses.length);
  const base = []; let acc = 0; counts.forEach((c) => { base.push(acc); acc += c; });
  const TOTAL = acc; // 6236
  log('ayahs:', TOTAL);

  /* ---- text files + ayah-space indexes ---- */
  const ixAr = new IndexBuilder(), ixEn = new IndexBuilder(), ixUr = new IndexBuilder();
  for (let s = 0; s < 114; s++) {
    const ayahs = qAr[s].verses.map((v, i) => ({
      number: v.id,
      ar: v.text,
      en: decodeEntities(qEn[s].verses[i].translation),
      ur: decodeEntities(qUr[s].verses[i].translation),
    }));
    fs.writeFileSync(path.join(OUT, 'text', `${s + 1}.json`), JSON.stringify({ number: s + 1, ayahs }));
    for (const a of ayahs) {
      ixAr.addDoc(Core.tokenStrings(a.ar));
      ixEn.addDoc(Core.tokenStrings(a.en));
      ixUr.addDoc(Core.tokenStrings(a.ur));
    }
  }
  const sizes = {};
  sizes.ar = ixAr.write(path.join(OUT, 'index', 'ayah-ar.idx'), {});
  sizes.en = ixEn.write(path.join(OUT, 'index', 'ayah-en.idx'), {});
  sizes.ur = ixUr.write(path.join(OUT, 'index', 'ayah-ur.idx'), {});
  log('ayah indexes', JSON.stringify(sizes));

  /* ---- tafsir ---- */
  const tafsirSrc = arg('tafsir-src');
  const editionsMeta = [];
  for (const ed of EDITIONS) {
    const ix = new IndexBuilder();
    const cs = [], cg = [], cp = [], ca = [], cn = [];
    let groupsTotal = 0, ayahsCovered = 0, rawChars = 0, keptChars = 0;
    fs.mkdirSync(path.join(OUT, 'tafsir', ed.id), { recursive: true });
    for (let s = 1; s <= 114; s++) {
      const raw = await getTafsirRaw(ed, s, tafsirSrc);
      const list = (Array.isArray(raw) ? raw : raw.ayahs || [])
        .map((e) => ({ a: +e.ayah, t: cleanTafsir(e.text) }))
        .filter((e) => e.a >= 1 && e.a <= counts[s - 1] && e.t)
        .sort((x, y) => x.a - y.a);
      list.forEach((e) => (rawChars += e.t.length));
      // group consecutive ayahs that share identical commentary
      const groups = [];
      for (const e of list) {
        const g = groups[groups.length - 1];
        if (g && g.t === e.t && g.a + g.n === e.a) g.n++;
        else groups.push({ a: e.a, n: 1, t: e.t });
      }
      const out = groups.map((g, gi) => {
        const paras = toParagraphs(g.t);
        paras.forEach((p, pi) => {
          ix.addDoc(Core.tokenStrings(p));
          cs.push(s); cg.push(gi); cp.push(pi); ca.push(g.a); cn.push(g.n);
          keptChars += p.length;
        });
        ayahsCovered += g.n;
        return { a: g.a, n: g.n, p: paras };
      });
      groupsTotal += out.length;
      fs.writeFileSync(path.join(OUT, 'tafsir', ed.id, `${s}.json`), JSON.stringify({ ed: ed.id, surah: s, groups: out }));
      if (s % 38 === 0) log(`  ${ed.id}: surah ${s}/114`);
    }
    const w = ix.write(path.join(OUT, 'index', `tafsir-${ed.id}.idx`), { cs, cg, cp, ca, cn });
    editionsMeta.push({ id: ed.id, name: ed.name, short: ed.short, shortEn: ed.shortEn, shortUr: ed.shortUr, lang: ed.lang, weight: ed.weight, chunks: w.N, terms: w.terms, groups: groupsTotal, ayahsCovered, chars: keptChars });
    log(`${ed.id}: groups=${groupsTotal} chunks=${w.N} terms=${w.terms} ayahsCovered=${ayahsCovered}/${TOTAL} (raw ${(rawChars / 1e6).toFixed(1)}M → kept ${(keptChars / 1e6).toFixed(1)}M chars)`);
  }

  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({
    version: 3,
    builtAt: new Date().toISOString(),
    totalAyahs: TOTAL, counts, base,
    text: { arabic: 'Uthmani (The Noble Quran Encyclopedia via quran-json)', english: 'Saheeh International', urdu: 'Abul Ala Maududi (Tafheem)' },
    editions: editionsMeta,
  }));
  log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
main().catch((e) => { console.error(e); process.exit(1); });
