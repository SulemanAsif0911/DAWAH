#!/usr/bin/env node
/**
 * tools/download-audio.mjs — download recitation + translation audio for 100% offline playback.
 * ---------------------------------------------------------------------------------------------
 * Files land in  quran-data/audio/<id>/<SSSAAA>.mp3   (SSS = surah, AAA = ayah, e.g. 002255.mp3)
 * which is exactly where the app looks first. Resumable: run it again any time; finished files
 * are skipped and half-downloaded ones are re-fetched.
 *
 *   node tools/download-audio.mjs                       (interactive menu)
 *   node tools/download-audio.mjs --reciters=sudais,shuraim --translations=ur,en
 *   node tools/download-audio.mjs --reciters=all --translations=all
 *   node tools/download-audio.mjs --reciters=alafasy --surahs=1,36,67,112-114
 *   node tools/download-audio.mjs --verify              (check what is installed, download nothing)
 *
 * Source: everyayah.com (free, public per-ayah audio). Needs Node 18+ and internet *once*.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DATA = path.join(ROOT, 'quran-data');
const CFG = JSON.parse(fs.readFileSync(path.join(DATA, 'reciters.json'), 'utf8'));
const META = JSON.parse(fs.readFileSync(path.join(DATA, 'meta.json'), 'utf8'));
const arg = (n) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.split('=').slice(1).join('=') : ''; };
const flag = (n) => process.argv.includes(`--${n}`);
const pad = (n, w) => String(n).padStart(w, '0');
const fileName = (s, a) => `${pad(s, 3)}${pad(a, 3)}.mp3`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtMB = (b) => (b / 1048576).toFixed(1) + ' MB';

function parseSurahs(spec) {
  if (!spec) return Array.from({ length: 114 }, (_, i) => i + 1);
  const out = new Set();
  spec.split(',').forEach((p) => { const m = /^(\d+)-(\d+)$/.exec(p.trim()); if (m) for (let i = +m[1]; i <= +m[2]; i++) out.add(i); else if (+p) out.add(+p); });
  return [...out].filter((n) => n >= 1 && n <= 114).sort((a, b) => a - b);
}

async function probe(url) {
  try {
    const r = await fetch(url, { headers: { Range: 'bytes=0-1023' } });
    const ok = (r.status === 200 || r.status === 206) && !(r.headers.get('content-type') || '').includes('text/html');
    try { await r.body?.cancel(); } catch (_) {}
    return ok;
  } catch (_) { return false; }
}
async function resolveFolder(item) {
  for (const f of item.folders) if (await probe(`${CFG.onlineBase}${f}/001001.mp3`)) return f;
  // last resort: read everyayah's own catalogue and look for a similar subfolder name
  try {
    const txt = await (await fetch(CFG.onlineBase + 'recitations.js')).text();
    const subs = [...txt.matchAll(/"subfolder"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);
    const key = item.folders[0].toLowerCase().replace(/[^a-z]/g, '').slice(0, 8);
    for (const s of subs) if (s.toLowerCase().replace(/[^a-z]/g, '').startsWith(key) && await probe(`${CFG.onlineBase}${s}/001001.mp3`)) return s;
  } catch (_) {}
  return null;
}

async function downloadOne(url, dest) {
  for (let t = 0; t < 5; t++) {
    try {
      const r = await fetch(url);
      if (r.status === 404) return 'missing';
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      const exp = +r.headers.get('content-length') || 0;
      if (buf.length < 1500 || (exp && buf.length < exp)) throw new Error('truncated');
      fs.writeFileSync(dest + '.part', buf); fs.renameSync(dest + '.part', dest);
      return buf.length;
    } catch (e) { await sleep(500 * (t + 1) ** 2); }
  }
  return 'failed';
}

async function runPool(jobs, n, worker) {
  let i = 0; const run = async () => { while (i < jobs.length) { const j = jobs[i++]; await worker(j); } };
  await Promise.all(Array.from({ length: n }, run));
}

async function main() {
  const all = [...CFG.reciters.map((r) => ({ ...r, kind: 'recitation' })), ...CFG.translations.map((t) => ({ ...t, id: 'translation-' + t.id, kind: 'translation' }))];
  const surahs = parseSurahs(arg('surahs'));
  const totalFilesFor = () => surahs.reduce((a, s) => a + META.counts[s - 1], 0);

  if (flag('verify')) {
    console.log('\nInstalled audio (files present / needed):');
    for (const it of all) {
      const dir = path.join(DATA, 'audio', it.id); let have = 0;
      for (const s of surahs) for (let a = 1; a <= META.counts[s - 1]; a++) { try { if (fs.statSync(path.join(dir, fileName(s, a))).size > 1500) have++; } catch (_) {} }
      console.log(`  ${it.id.padEnd(22)} ${String(have).padStart(5)} / ${totalFilesFor()}  ${have === totalFilesFor() ? '✅ complete' : have ? '… partial' : '— not installed'}`);
    }
    return;
  }

  let pick = [];
  const rArg = arg('reciters'), tArg = arg('translations');
  if (rArg || tArg) {
    const ids = (rArg === 'all' ? CFG.reciters.map((r) => r.id) : rArg.split(',').filter(Boolean));
    const tids = (tArg === 'all' ? CFG.translations.map((t) => t.id) : tArg === 'none' ? [] : tArg.split(',').filter(Boolean));
    pick = all.filter((x) => (x.kind === 'recitation' && ids.includes(x.id)) || (x.kind === 'translation' && tids.includes(x.id.replace('translation-', ''))));
  } else {
    console.log('\nSakeenah offline audio downloader\n');
    all.forEach((x, i) => console.log(`  ${String(i + 1).padStart(2)}. ${x.name.padEnd(34)} ~${x.approxMB} MB`));
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ans = (await rl.question('\nType the numbers you want, separated by commas (or "all"): ')).trim(); rl.close();
    pick = ans === 'all' ? all : ans.split(',').map((n) => all[+n - 1]).filter(Boolean);
  }
  if (!pick.length) { console.log('Nothing selected. Examples: --reciters=sudais,shuraim --translations=ur'); return; }
  const approx = pick.reduce((a, x) => a + x.approxMB * (surahs.length / 114), 0);
  console.log(`\nSelected: ${pick.map((x) => x.id).join(', ')}  |  surahs: ${surahs.length}  |  ≈ ${(approx / 1024).toFixed(2)} GB in total\n`);

  const conc = Math.max(1, Math.min(12, +arg('concurrency') || 6));
  for (const it of pick) {
    process.stdout.write(`▶ ${it.name}: locating source … `);
    const folder = await resolveFolder(it);
    if (!folder) { console.log('✗ could not find this recitation on everyayah.com (check internet / spelling in quran-data/reciters.json)'); continue; }
    console.log('ok (' + folder + ')');
    const dir = path.join(DATA, 'audio', it.id); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, '_source.json'), JSON.stringify({ folder, base: CFG.onlineBase, fetchedAt: new Date().toISOString() }));
    const jobs = [];
    for (const s of surahs) for (let a = 1; a <= META.counts[s - 1]; a++) {
      const dest = path.join(dir, fileName(s, a));
      try { if (fs.statSync(dest).size > 1500) continue; } catch (_) {}
      jobs.push({ s, a, dest, url: `${CFG.onlineBase}${folder}/${fileName(s, a)}` });
    }
    const total = jobs.length; let done = 0, bytes = 0, failed = [], t0 = Date.now();
    if (!total) { console.log('   already complete ✅'); continue; }
    await runPool(jobs, conc, async (j) => {
      const r = await downloadOne(j.url, j.dest);
      if (typeof r === 'number') bytes += r; else failed.push(`${j.s}:${j.a}(${r})`);
      done++;
      if (done % 50 === 0 || done === total) {
        const sec = (Date.now() - t0) / 1000, eta = sec / done * (total - done);
        process.stdout.write(`\r   ${done}/${total} files · ${fmtMB(bytes)} · ETA ${Math.ceil(eta / 60)} min   `);
      }
    });
    console.log(`\n   ${failed.length ? '⚠ ' + failed.length + ' file(s) failed — just run the command again to retry them: ' + failed.slice(0, 8).join(' ') : '✅ complete'}`);
  }
  console.log('\nDone. Open Settings → Offline Qur\'an Data in the app to see what is installed.\n');
}
main().catch((e) => { console.error(e); process.exit(1); });
