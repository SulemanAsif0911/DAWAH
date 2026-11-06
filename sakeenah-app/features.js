/* ===========================================================================
 * features.js — Dawah extra features (all offline)
 *  bookmarks & notes · continue reading · khatm planner · hifz mode · share-as-image ·
 *  daily ayah · Hisn al-Muslim · 40 Hadith · 99 Names (+quiz) · zakat · Islamic events ·
 *  prayer stats & qada · reading settings (font/size) · adhan sound · silent-during-prayer
 * Loaded after the main script; talks to it through the global `SKX` object.
 * ======================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const NAT = () => (window.AndroidNative || null);
  const S = () => STATE.settings;
  const pad2 = (n) => String(n).padStart(2, '0');
  const sName = (n) => SURAHS[n - 1][2];
  const jcache = {};
  const jget = (u) => jcache[u] || (jcache[u] = fetch(u).then((r) => { if (!r.ok) throw new Error('missing ' + u); return r.json(); }).catch((e) => { delete jcache[u]; throw e; }));
  const vib = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
  const save = () => scheduleSave();
  const ayahOf = async (s, a) => { const t = await fetchLocalSurahText(s); return t && t.ayahs.find((x) => x.number === a); };
  const lang = () => (S().translationLang === 'ur' ? 'ur' : 'en');

  /* ------------------------------ lazy state ------------------------------ */
  const bm = () => (STATE.bm = STATE.bm || {});
  const dflt = (o, d) => { for (const k in d) if (o[k] === undefined) o[k] = d[k]; return o; };   // fill gaps in place — never replace the object
  const rd = () => dflt(S().read || (S().read = {}), { font: 'amiri', ar: 100, tr: 100 });
  const ad = () => dflt(S().adhan || (S().adhan = {}), { on: true, screen: true, reg: 'azan1', fajr: 'azan1', silent: false, silentMin: 15 });
  const aodS = () => dflt(S().aod || (S().aod = {}), { on: false, time: '07:30' });
  const evS = () => dflt(S().ev || (S().ev = {}), { on: true });

  /* ------------------------------ dialog / sheet helper ------------------------------ */
  function dialog(title, bodyHtml, buttons) {
    const bd = document.createElement('div');
    bd.className = 'sheet-backdrop open'; bd.style.zIndex = 95;
    bd.innerHTML = `<div class="sheet"><div class="sheet-handle"></div><div class="sk-h">${title}</div><div class="sk-body">${bodyHtml}</div><div class="sk-actions"></div></div>`;
    const close = () => bd.remove();
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    const act = $('.sk-actions', bd);
    (buttons || [{ label: 'Close' }]).forEach((b) => {
      const el = document.createElement('button'); el.className = 'btn' + (b.primary ? ' primary' : ''); el.textContent = b.label;
      el.onclick = () => { if (!b.fn || b.fn(bd, close) !== false) close(); };
      act.appendChild(el);
    });
    document.body.appendChild(bd);
    return { el: bd, close };
  }
  function makeTab(id, title) {
    let el = document.getElementById('tab-' + id);
    if (!el) { el = document.createElement('section'); el.className = 'section'; el.id = 'tab-' + id; $('.content').appendChild(el); }
    TAB_TITLES[id] = title; return el;
  }
  const back = (to) => `<button class="btn sk-back" onclick="SKX.back('${to || 'home'}')">‹ Back</button>`;

  /* ============================== 1) BOOKMARKS · NOTES · CONTINUE READING ============================== */
  const key = (s, a) => s + ':' + a;
  const isBm = (s, a) => !!bm()[key(s, a)];
  const noteOf = (s, a) => (bm()[key(s, a)] || {}).note || '';
  function toggleBm(s, a, btn) {
    const k = key(s, a);
    if (bm()[k]) { delete bm()[k]; if (btn) btn.textContent = '☆ Save'; showToast('Bookmark removed'); }
    else { bm()[k] = { t: Date.now(), note: '' }; if (btn) btn.textContent = '★ Saved'; showToast('Bookmarked ' + s + ':' + a); vib(10); }
    save();
  }
  function editNote(s, a) {
    const k = key(s, a);
    dialog(`Note · ${sName(s)} ${s}:${a}`, `<textarea id="skNote" rows="5" style="width:100%" placeholder="Write your reflection…">${esc(noteOf(s, a))}</textarea>`, [
      { label: 'Cancel' },
      { label: 'Save', primary: true, fn: (bd) => { const v = $('#skNote', bd).value.trim(); if (v || bm()[k]) { bm()[k] = Object.assign(bm()[k] || { t: Date.now() }, { note: v }); } save(); if (lastOpenedSurah && lastOpenedSurah.num === s) renderSurahAyahs(lastOpenedSurah.ayahs, s); renderBookmarks(); showToast('Note saved'); } },
    ]);
  }
  let io = null, vis = new Set(), saveT = null;
  function trackReading(num) {
    if (io) io.disconnect(); vis = new Set();
    if (!('IntersectionObserver' in window)) return;
    io = new IntersectionObserver((es) => {
      es.forEach((e) => { const n = +e.target.dataset.ayah; if (e.isIntersecting) vis.add(n); else vis.delete(n); });
      if (!vis.size) return; const top = Math.min(...vis);
      clearTimeout(saveT); saveT = setTimeout(() => { STATE.quranLastRead = Object.assign({}, STATE.quranLastRead, { surah: num, ayah: top, name: sName(num) }); save(); }, 900);
    }, { threshold: 0.55 });
    $$('#quranAyahs .azkar-item').forEach((n) => io.observe(n));
  }
  async function renderBookmarks() {
    const el = makeTab('bookmarks', 'Bookmarks'); const f = el.dataset.f || 'all';
    const items = Object.entries(bm()).map(([k, v]) => { const [s, a] = k.split(':').map(Number); return { s, a, t: v.t, note: v.note }; }).sort((x, y) => y.t - x.t).filter((x) => f === 'all' || x.note);
    let html = `${back('home')}<div class="subtabs"><button class="subtab ${f === 'all' ? 'active' : ''}" data-f="all">All (${Object.keys(bm()).length})</button><button class="subtab ${f === 'notes' ? 'active' : ''}" data-f="notes">With notes</button></div>`;
    if (!items.length) html += `<div class="card sk-empty">No bookmarks yet.<br><small>Open any surah and tap ☆ Save under an ayah.</small></div>`;
    const rows = await Promise.all(items.map(async (x) => ({ x, ay: await ayahOf(x.s, x.a) })));
    rows.forEach(({ x, ay }) => {
      if (!ay) return;
      html += `<div class="card bm-card"><div class="ref">${sName(x.s)} · ${x.s}:${x.a}</div><div class="ar-sm">${ay.ar}</div><div class="tr-sm ${lang() === 'ur' ? 'ur-text' : ''}">${esc(lang() === 'ur' ? ay.ur : ay.en)}</div>${x.note ? `<div class="ay-note">✎ ${esc(x.note)}</div>` : ''}
        <div class="row-btns"><button class="btn" data-o="${x.s}:${x.a}">Open</button><button class="btn" data-n="${x.s}:${x.a}">✎ Note</button><button class="btn" data-sh="${x.s}:${x.a}">⤴ Share</button><button class="btn" data-d="${x.s}:${x.a}">Delete</button></div></div>`;
    });
    el.innerHTML = html;
    $$('[data-f]', el).forEach((b) => (b.onclick = () => { el.dataset.f = b.dataset.f; renderBookmarks(); }));
    const ref = (b, a) => b.dataset[a].split(':').map(Number);
    $$('[data-o]', el).forEach((b) => (b.onclick = () => { const [s, a] = ref(b, 'o'); openSurahAt(s, a); }));
    $$('[data-n]', el).forEach((b) => (b.onclick = () => { const [s, a] = ref(b, 'n'); editNote(s, a); }));
    $$('[data-sh]', el).forEach((b) => (b.onclick = () => { const [s, a] = ref(b, 'sh'); share(s, a); }));
    $$('[data-d]', el).forEach((b) => (b.onclick = () => { const [s, a] = ref(b, 'd'); delete bm()[key(s, a)]; save(); renderBookmarks(); }));
  }

  /* ============================== 2) KHATM PLANNER ============================== */
  const TOTAL = 6236;
  const refOf = (g) => { let s = 114; while (AYAH_BASE[s - 1] >= g) s--; return [s, g - AYAH_BASE[s - 1]]; };      // g: 1..6236
  const fmtRef = (g) => { const [s, a] = refOf(g); return `${sName(s)} ${s}:${a}`; };
  const dayIdx = (k) => Math.max(0, Math.floor((new Date(dateKey(new Date()) + 'T00:00:00') - new Date(k.start + 'T00:00:00')) / 864e5));
  function khatmPlan() {
    const k = STATE.khatm; if (!k) return null;
    const di = dayIdx(k), per = Math.ceil(TOTAL / k.days);
    const endToday = Math.min(TOTAL, Math.ceil(TOTAL * Math.min(di + 1, k.days) / k.days));
    const from = Math.min(TOTAL, k.pos + 1);
    return { k, di, per, endToday, from, behind: Math.max(0, endToday - k.pos - per), done: k.pos >= TOTAL, todayDone: k.pos >= endToday };
  }
  function renderKhatm() {
    const el = makeTab('khatm', 'Khatm planner'); const p = khatmPlan();
    if (!p) {
      el.innerHTML = `${back('home')}<div class="card"><div class="sk-h">Complete the Qur'an</div><p class="sk-p">Choose how many days you want to finish in. You'll get a daily target and a reminder.</p>
        <div class="chips">${[7, 15, 20, 30, 60, 90].map((d) => `<button class="chip kh-d ${d === 30 ? 'active' : ''}" data-d="${d}">${d} days</button>`).join('')}</div>
        <label class="field">Or custom days</label><input type="number" id="khCustom" min="3" max="365" placeholder="e.g. 45">
        <label class="field">Daily reminder time</label><input type="time" id="khTime" value="20:00">
        <button class="btn primary" id="khStart" style="width:100%;margin-top:14px;">Start plan</button></div>`;
      let days = 30; $$('.kh-d', el).forEach((b) => (b.onclick = () => { days = +b.dataset.d; $$('.kh-d', el).forEach((x) => x.classList.toggle('active', x === b)); $('#khCustom').value = ''; }));
      $('#khStart').onclick = () => { const c = +$('#khCustom').value; if (c >= 3 && c <= 365) days = c; STATE.khatm = { days, start: dateKey(new Date()), pos: 0, time: $('#khTime').value || '20:00', on: true }; save(); syncNative(true); renderKhatm(); showToast(`Plan started: ${days} days`); };
      return;
    }
    const pct = Math.round(p.k.pos / TOTAL * 1000) / 10, left = TOTAL - p.k.pos;
    el.innerHTML = `${back('home')}<div class="card kh-card"><div class="kh-top"><div><div class="kh-big">${pct}%</div><div class="sk-p">${p.k.pos} / ${TOTAL} ayahs</div></div><div class="kh-ring"><b>Day ${Math.min(p.di + 1, p.k.days)}</b><small>of ${p.k.days}</small></div></div>
      <div class="az-prog" style="height:10px;margin:14px 0;"><i style="width:${pct}%"></i></div>
      ${p.done ? `<div class="kh-done">🎉 Alhamdulillah — you completed the Qur'an!</div>` : `
      <div class="sk-p"><b>Today's target</b></div><div class="kh-target">${fmtRef(p.from)} → ${fmtRef(Math.max(p.from, p.endToday))}</div>
      <div class="sk-p">≈ ${Math.max(0, p.endToday - p.k.pos)} ayahs ${p.todayDone ? '· ✅ today is complete' : ''}${p.behind > 0 ? ` · behind by ${p.behind}` : ''}</div>
      <div class="row-btns"><button class="btn primary" id="khRead">📖 Read now</button><button class="btn" id="khDone">✔ Mark today done</button></div>
      <div class="row-btns"><button class="btn" id="khAdd">+ Add ayahs I read</button></div>`}
      <div class="sk-p" style="margin-top:12px;">${left} ayahs left · reminder ${p.k.time || '20:00'} <button class="btn" id="khT" style="padding:4px 10px;font-size:12px;">change</button> <button class="btn" id="khReset" style="padding:4px 10px;font-size:12px;">reset plan</button></div></div>`;
    const go = () => { const [s, a] = refOf(Math.min(TOTAL, p.k.pos + 1)); openSurahAt(s, a); };
    if ($('#khRead')) $('#khRead').onclick = go;
    if ($('#khDone')) $('#khDone').onclick = () => { STATE.khatm.pos = Math.max(STATE.khatm.pos, p.endToday); save(); vib([20, 40, 20]); syncNative(true); renderKhatm(); };
    if ($('#khAdd')) $('#khAdd').onclick = () => dialog('Add ayahs read', `<input type="number" id="khN" min="1" placeholder="How many ayahs?">`, [{ label: 'Cancel' }, { label: 'Add', primary: true, fn: (bd) => { const n = +$('#khN', bd).value; if (n > 0) { STATE.khatm.pos = Math.min(TOTAL, STATE.khatm.pos + n); save(); syncNative(true); renderKhatm(); } } }]);
    $('#khReset').onclick = () => dialog('Reset plan?', 'Your progress on this plan will be cleared.', [{ label: 'Keep' }, { label: 'Reset', primary: true, fn: () => { STATE.khatm = null; save(); syncNative(true); renderKhatm(); } }]);
    $('#khT').onclick = () => dialog('Reminder time', `<input type="time" id="khT2" value="${p.k.time || '20:00'}">`, [{ label: 'Cancel' }, { label: 'Save', primary: true, fn: (bd) => { STATE.khatm.time = $('#khT2', bd).value || '20:00'; save(); syncNative(true); renderKhatm(); } }]);
  }

  /* ============================== 3) HIFZ MODE ============================== */
  function hifz(s, a) {
    const n = SURAHS[s - 1][4];
    const opts = (from, to, sel) => { let h = ''; for (let i = from; i <= to; i++) h += `<option value="${i}" ${i === sel ? 'selected' : ''}>${i}</option>`; return h; };
    dialog(`🧠 Memorize · ${sName(s)}`, `<div class="hz-grid">
        <label>From ayah<select id="hzFrom">${opts(1, n, a)}</select></label><label>To ayah<select id="hzTo">${opts(1, n, Math.min(n, a + 4))}</select></label>
        <label>Repeat each ayah<select id="hzEach"><option>1</option><option>3</option><option selected>5</option><option>10</option><option>20</option></select></label>
        <label>Repeat whole range<select id="hzAll"><option>1</option><option selected>2</option><option>3</option><option>5</option></select></label>
        <label>Speed<select id="hzSpeed"><option value="0.75">0.75× (slow)</option><option value="0.9">0.9×</option><option value="1" selected>1×</option></select></label>
        <label>Test yourself<select id="hzHide"><option value="0">Show text</option><option value="1">Hide text (tap to reveal)</option></select></label></div>`, [
      { label: 'Cancel' },
      { label: '▶ Start', primary: true, fn: (bd) => {
        let f = +$('#hzFrom', bd).value, t = +$('#hzTo', bd).value; if (t < f) [f, t] = [t, f];
        const each = +$('#hzEach', bd).value, all = +$('#hzAll', bd).value; const list = [];
        for (let r = 0; r < all; r++) for (let x = f; x <= t; x++) for (let e = 0; e < each; e++) list.push({ s, a: x });
        const prevRate = S().audioRate; S().audioRate = +$('#hzSpeed', bd).value;
        const box = $('#quranAyahs'); if (box) { box.classList.toggle('hifz-hide', $('#hzHide', bd).value === '1'); $$('.azkar-ar', box).forEach((x) => (x.onclick = () => x.classList.toggle('reveal'))); }
        Player.start(list, 0); showToast(`Hifz: ${list.length} recitations`);
        const mc = $('#tab-mushaf.active #mpCard'); if (mc) { mc.classList.toggle('hide-text', $('#hzHide', bd).value === '1'); }
        const iv = setInterval(() => { if (!Player.active) { clearInterval(iv); S().audioRate = prevRate; save(); if (box) box.classList.remove('hifz-hide'); const m2 = $('#mpCard'); if (m2) { m2.classList.remove('hide-text'); $$('.mp-ay.reveal', m2).forEach((x) => x.classList.remove('reveal')); } } }, 1500);
      } },
    ]);
  }

  /* ============================== 4) SHARE AS IMAGE ============================== */
  const wrapText = (g, text, maxW) => { const out = []; let cur = ''; text.split(/\s+/).forEach((w) => { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; };
  const arFamily = () => ({ amiri: 'Amiri', schehe: 'Scheherazade New', naskh: 'Noto Naskh Arabic', lateef: 'Lateef', nastaliq: 'Noto Nastaliq Urdu' }[rd().font] || 'Amiri');
  async function makeCard(s, a) {
    const ay = await ayahOf(s, a); const L = lang(), tr = L === 'ur' ? ay.ur : ay.en;
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const fam = arFamily();
    try { await Promise.all([document.fonts.load(`48px "${fam}"`, 'ابت'), document.fonts.load('30px "Noto Nastaliq Urdu"', 'ابت'), document.fonts.load('30px Onest', 'Ab')]); } catch (e) {}
    let gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0B0B0C'); gr.addColorStop(1, '#1A1A1D'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W / 2, 0, 0, W / 2, 0, 950); gr.addColorStop(0, 'rgba(238,69,40,.30)'); gr.addColorStop(1, 'rgba(238,69,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(238,69,40,.6)'; g.lineWidth = 3; g.strokeRect(44, 44, W - 88, H - 88); g.strokeStyle = 'rgba(238,69,40,.25)'; g.strokeRect(62, 62, W - 124, H - 124);
    try { const im = new Image(); im.src = './icons/logo.png'; await im.decode(); g.save(); g.beginPath(); g.arc(W / 2, 128, 60, 0, Math.PI * 2); g.clip(); g.drawImage(im, W / 2 - 60, 68, 120, 120); g.restore(); } catch (e) {}
    g.textAlign = 'center'; g.direction = 'ltr';
    // fit Arabic + translation together into the card (largest Arabic first, translation never below 24px)
    const A = 880, trFont = (z) => (L === 'ur' ? `${z}px "Noto Nastaliq Urdu", serif` : `${z}px Onest, sans-serif`);
    let best = null;
    for (let asz = 70; asz >= 20 && !best; asz -= 2) {
      g.direction = 'rtl'; g.font = `${asz}px "${fam}", serif`; const al = wrapText(g, ay.ar, W - 220), alh = asz * 1.75;
      for (let tsz = 36; tsz >= 20; tsz -= 2) {
        g.direction = L === 'ur' ? 'rtl' : 'ltr'; g.font = trFont(tsz); const tl = wrapText(g, tr, W - 240), tlh = L === 'ur' ? tsz * 2.1 : tsz * 1.45;
        if (al.length * alh + 80 + tl.length * tlh <= A) { best = { asz, al, alh, tsz, tl, tlh }; break; }
      }
    }
    if (!best) { g.direction = 'rtl'; g.font = `20px "${fam}", serif`; const al = wrapText(g, ay.ar, W - 220); g.direction = L === 'ur' ? 'rtl' : 'ltr'; g.font = trFont(20); let tl = wrapText(g, tr, W - 240); best = { asz: 20, al, alh: 35, tsz: 20, tl, tlh: L === 'ur' ? 42 : 29 }; }
    const blockH = best.al.length * best.alh + 80 + best.tl.length * best.tlh; let y = 240 + Math.max(0, (A - blockH) / 2);
    g.fillStyle = '#FFFFFF'; g.direction = 'rtl'; g.font = `${best.asz}px "${fam}", serif`; best.al.forEach((l) => { y += best.alh; g.fillText(l, W / 2, y - best.alh * 0.25); });
    y += 28; g.strokeStyle = 'rgba(238,69,40,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - 70, y); g.lineTo(W / 2 + 70, y); g.stroke(); y += 22;
    g.fillStyle = '#D9D8D4'; g.direction = L === 'ur' ? 'rtl' : 'ltr'; g.font = trFont(best.tsz); best.tl.forEach((l) => { y += best.tlh; g.fillText(l, W / 2, y - best.tlh * 0.2); });
    g.direction = 'ltr'; g.fillStyle = '#FF6A4A'; g.font = '600 34px Onest, sans-serif'; g.fillText(`— ${sName(s)}  ${s}:${a}`, W / 2, H - 110);
    return { dataUrl: c.toDataURL('image/png'), caption: `${ay.ar}\n\n${tr}\n\n— ${sName(s)} ${s}:${a}\nShared from Dawah app` };
  }
  async function share(s, a) {
    try {
      showToast('Preparing image…'); const { dataUrl, caption } = await makeCard(s, a); const b64 = dataUrl.split(',')[1]; const n = NAT();
      if (n && n.shareImage) { if (n.shareImage(b64, caption)) return; if (n.shareText) { n.shareText(caption); return; } }
      const blob = await (await fetch(dataUrl)).blob(); const file = new File([blob], `sakeenah-${s}-${a}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: caption }); return; }
      dialog('Share ayah', `<img src="${dataUrl}" style="width:100%;border-radius:14px"><a class="btn primary" style="display:block;text-align:center;margin-top:10px;" download="sakeenah-${s}-${a}.png" href="${dataUrl}">⬇ Download image</a>`, [{ label: 'Close' }]);
    } catch (e) { if (NAT() && NAT().shareText) { try { const ay = await ayahOf(s, a); NAT().shareText(`${ay.ar}\n\n${lang() === 'ur' ? ay.ur : ay.en}\n\n— ${sName(s)} ${s}:${a}`); } catch (x) {} } else showToast('Could not create the image'); }
  }

  /* ============================== 5) AYAH OF THE DAY ============================== */
  const AOD_LIST = [[2, 152], [2, 153], [2, 186], [2, 255], [2, 286], [3, 139], [3, 159], [3, 173], [4, 103], [5, 8], [6, 162], [7, 56], [9, 51], [10, 62], [11, 6], [12, 87], [13, 28], [14, 7], [15, 49], [16, 97], [17, 23], [17, 80], [18, 10], [20, 114], [21, 87], [24, 35], [25, 63], [29, 69], [31, 17], [33, 41], [39, 53], [40, 60], [42, 19], [49, 10], [49, 13], [51, 56], [55, 13], [57, 4], [59, 22], [64, 11], [65, 2], [65, 3], [93, 3], [94, 5], [94, 6], [103, 1], [112, 1], [2, 45], [2, 177], [3, 8], [3, 191], [8, 46], [13, 11], [20, 25], [23, 1], [28, 24], [35, 10], [48, 4], [67, 2], [76, 9]];
  const AOD = {};
  const dayOfYear = (d) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const aodRef = (d) => AOD_LIST[(dayOfYear(d) + d.getFullYear()) % AOD_LIST.length];
  async function aodFor(d) { const k = dateKey(d); if (AOD[k]) return AOD[k]; const [s, a] = aodRef(d); const ay = await ayahOf(s, a); if (!ay) return null; return (AOD[k] = { s, a, ar: ay.ar, en: ay.en, ur: ay.ur }); }
  async function prep() { if (!aodS().on) return; const jobs = []; for (let i = 0; i < 14; i++) { const d = new Date(); d.setDate(d.getDate() + i); jobs.push(aodFor(d)); } await Promise.all(jobs); }

  /* ============================== HOME EXTRAS ============================== */
  async function homeExtras() {
    applyReading(); const box = $('#homeExtras'); if (!box) return; const a = await aodFor(new Date()); let h = '';
    if (a) h += `<div class="card hx-card"><div class="hx-h">📖 Ayah of the day · ${sName(a.s)} ${a.s}:${a.a}</div><div class="ar-sm">${a.ar}</div><div class="tr-sm ${lang() === 'ur' ? 'ur-text' : ''}">${esc(lang() === 'ur' ? a.ur : a.en)}</div><div class="row-btns"><button class="btn" id="hxOpen">Read</button><button class="btn" id="hxPlay">▶ Play</button><button class="btn" id="hxShare">⤴ Share</button><button class="btn" id="hxSave">${isBm(a.s, a.a) ? '★ Saved' : '☆ Save'}</button></div></div>`;
    const p = khatmPlan();
    if (p && !p.done) h += `<div class="card hx-card" id="hxKh"><div class="hx-h">🌙 Khatm · Day ${Math.min(p.di + 1, p.k.days)} of ${p.k.days}</div><div class="az-prog"><i style="width:${p.k.pos / TOTAL * 100}%"></i></div><div class="sk-p" style="margin-top:8px;">Today: ${fmtRef(p.from)} → ${fmtRef(Math.max(p.from, p.endToday))} ${p.todayDone ? '✅' : ''}</div></div>`;
    box.innerHTML = h;
    if (a) { $('#hxOpen').onclick = () => openSurahAt(a.s, a.a); $('#hxPlay').onclick = () => playAyahAudio(a.s, a.a); $('#hxShare').onclick = () => share(a.s, a.a); $('#hxSave').onclick = (e) => { toggleBm(a.s, a.a, e.target); }; }
    if ($('#hxKh')) $('#hxKh').onclick = () => setTab('khatm');
  }

  /* ============================== 6) HISN AL-MUSLIM ============================== */
  async function renderHisn() {
    const el = makeTab('hisn', 'Hisn al-Muslim'); const data = await jget('./data/hisn.json'); const st = el.__st = el.__st || { q: '', open: 0 };
    if (st.open) {
      const c = data.find((x) => x.id === st.open);
      el.innerHTML = `<button class="btn sk-back" id="hsBack">‹ All chapters</button><div class="card"><div class="sk-h">${esc(c.en)}</div><div class="ar-sm" style="text-align:right">${c.ar}</div></div>` + c.items.map((it, i) => `<div class="azkar-card rip" data-i="${i}"><div class="azkar-ar">${it.ar}</div><div class="az-foot"><div class="az-prog"><i style="width:0"></i></div><button class="az-count" data-n="${it.n}">0 / ${it.n}</button><button class="btn hs-sh" style="padding:6px 10px;">⤴</button></div></div>`).join('');
      $('#hsBack').onclick = () => { st.open = 0; renderHisn(); window.scrollTo(0, 0); };
      $$('.azkar-card', el).forEach((card) => { let n = 0; const max = +$('.az-count', card).dataset.n; card.addEventListener('click', (e) => { if (e.target.closest('.hs-sh')) return; if (n >= max) return; n++; vib(n >= max ? [20, 40, 20] : 8); $('.az-count', card).textContent = n >= max ? '✓ Done' : `${n} / ${max}`; $('.az-prog i', card).style.width = (n / max * 100) + '%'; card.classList.toggle('done', n >= max); }); $('.hs-sh', card).onclick = () => { const t = card.querySelector('.azkar-ar').textContent + '\n\n— Hisn al-Muslim: ' + c.en; if (NAT() && NAT().shareText) NAT().shareText(t); else if (navigator.share) navigator.share({ text: t }); else navigator.clipboard && navigator.clipboard.writeText(t); }; });
      return;
    }
    const q = st.q.trim().toLowerCase(); const list = data.filter((c) => !q || c.en.toLowerCase().includes(q) || c.ar.includes(q) || String(c.id) === q);
    el.innerHTML = `${back('home')}<input type="search" id="hsQ" placeholder="Search duas — e.g. travel, food, sleep, سفر" value="${esc(st.q)}" style="margin-bottom:12px;"><div class="sk-p" style="margin:0 4px 10px;">${list.length} chapters · ${data.reduce((a, c) => a + c.items.length, 0)} supplications · Arabic text</div>` +
      list.map((c) => `<div class="card sk-row" data-id="${c.id}"><div class="sk-num">${c.id}</div><div class="sk-mid"><b>${esc(c.en)}</b><small>${c.items.length} ${c.items.length > 1 ? 'items' : 'item'}</small></div><div class="ar-name">${c.ar}</div></div>`).join('');
    const qi = $('#hsQ'); qi.oninput = () => { st.q = qi.value; const pos = qi.selectionStart; renderHisn().then(() => { const n = $('#hsQ'); n.focus(); n.setSelectionRange(pos, pos); }); };
    $$('.sk-row', el).forEach((r) => (r.onclick = () => { st.open = +r.dataset.id; renderHisn(); window.scrollTo(0, 0); }));
  }

  /* ============================== 7) 40 HADITH NAWAWI ============================== */
  async function renderNawawi() {
    const el = makeTab('nawawi', '40 Hadith Nawawi'); const data = await jget('./data/nawawi.json');
    el.innerHTML = `${back('home')}<div class="sk-p" style="margin:0 4px 12px;">Imam al-Nawawi's collection · Arabic &amp; English · source: sunnah.com dataset</div>` + data.map((h) => `<div class="card nw" data-n="${h.n}"><div class="nw-top"><div class="sk-num">${h.n}</div><div class="sk-mid"><small>${esc(h.narr || '')}</small><b>${esc(h.en.slice(0, 90))}${h.en.length > 90 ? '…' : ''}</b></div></div><div class="nw-body" style="display:none;"><div class="ar-sm" style="text-align:right">${h.ar}</div><div class="tr-sm" style="white-space:pre-line">${esc(h.en)}</div><div class="row-btns"><button class="btn nw-sh">⤴ Share</button></div></div></div>`).join('');
    $$('.nw', el).forEach((c) => { $('.nw-top', c).onclick = () => { const b = $('.nw-body', c); b.style.display = b.style.display === 'none' ? 'block' : 'none'; }; $('.nw-sh', c).onclick = () => { const h = data.find((x) => x.n === +c.dataset.n); const t = `${h.ar}\n\n${h.en}\n\n— Hadith ${h.n}, Forty Hadith of Imam Nawawi`; if (NAT() && NAT().shareText) NAT().shareText(t); else if (navigator.share) navigator.share({ text: t }); }; });
  }

  /* ============================== 8) 99 NAMES + QUIZ ============================== */
  const learned = () => (STATE.names = STATE.names || { l: {} });
  async function renderNames() {
    const el = makeTab('names', '99 Names of Allah'); const data = await jget('./data/names99.json'); const L = learned().l; const cnt = Object.keys(L).length;
    el.innerHTML = `${back('home')}<div class="card"><div class="kh-top"><div><div class="sk-h">Asma ul-Husna</div><div class="sk-p">${cnt} of 99 learned</div></div><button class="btn primary" id="nmQuiz">🎯 Quiz</button></div><div class="az-prog" style="margin-top:10px;"><i style="width:${cnt / 99 * 100}%"></i></div></div><div class="nm-grid">` +
      data.map((n) => `<div class="nm-card ${L[n.n] ? 'learned' : ''}" data-n="${n.n}"><span class="nm-i">${n.n}</span><div class="nm-ar">${n.ar}</div><div class="nm-tr">${esc(n.tr)}</div><div class="nm-m"><b>${esc(n.en)}</b><span class="ur-text">${esc(n.ur)}</span></div></div>`).join('') + '</div>';
    $$('.nm-card', el).forEach((c) => (c.onclick = () => { const o = c.classList.toggle('open'); if (o) { vib(8); } }));
    $$('.nm-card', el).forEach((c) => c.addEventListener('dblclick', () => { const n = c.dataset.n; if (L[n]) delete L[n]; else L[n] = 1; save(); renderNames(); }));
    const hint = document.createElement('div'); hint.className = 'sk-p'; hint.style.cssText = 'text-align:center;margin:10px 0;'; hint.textContent = 'Tap a card for the meaning · double-tap to mark as learned'; el.appendChild(hint);
    $('#nmQuiz').onclick = () => quiz(data);
  }
  function quiz(data) {
    let score = 0, q = 0; const N = 10; const order = [...data].sort(() => Math.random() - 0.5).slice(0, N); let dlg;
    const ask = () => {
      if (q >= N) { dlg.close(); dialog('Quiz complete', `<div class="kh-big" style="text-align:center">${score} / ${N}</div><p class="sk-p" style="text-align:center">${score >= 8 ? 'MashaAllah! Excellent.' : score >= 5 ? 'Good effort — keep revising.' : 'Keep going, practice makes perfect.'}</p>`, [{ label: 'Close' }, { label: 'Again', primary: true, fn: () => quiz(data) }]); return; }
      const t = order[q], wrong = data.filter((x) => x.n !== t.n).sort(() => Math.random() - 0.5).slice(0, 3), opts = [t, ...wrong].sort(() => Math.random() - 0.5);
      if (dlg) dlg.close();
      dlg = dialog(`Question ${q + 1} / ${N}`, `<div class="nm-ar" style="text-align:center;font-size:44px">${t.ar}</div><div class="nm-tr" style="text-align:center">${esc(t.tr)}</div><div class="qz-opts">${opts.map((o) => `<button class="btn qz" data-n="${o.n}">${esc(o.en)}</button>`).join('')}</div>`, [{ label: 'Quit' }]);
      $$('.qz', dlg.el).forEach((b) => (b.onclick = () => { const ok = +b.dataset.n === t.n; if (ok) { score++; learned().l[t.n] = 1; } b.classList.add(ok ? 'ok' : 'bad'); $$('.qz', dlg.el).forEach((x) => { if (+x.dataset.n === t.n) x.classList.add('ok'); x.disabled = true; }); vib(ok ? 10 : [30, 30]); q++; setTimeout(ask, 900); }));
    };
    ask(); save();
  }

  /* ============================== 9) ZAKAT + EVENTS ============================== */
  function renderZakat() {
    const el = makeTab('zakat', 'Zakat calculator'); const z = (STATE.zakat = STATE.zakat || { cur: 'PKR', gp: '', sp: '', basis: 'silver' });
    const f = (id, label, ph) => `<label class="field">${label}</label><input type="number" inputmode="decimal" id="${id}" value="${esc(z[id] || '')}" placeholder="${ph || '0'}">`;
    el.innerHTML = `${back('home')}<div class="card"><div class="sk-h">Zakat calculator</div><p class="sk-p">Enter today's prices yourself (works fully offline). Zakat is 2.5% of net wealth held for one lunar year, if it reaches the nisab.</p>
      <label class="field">Currency label</label><input type="text" id="cur" value="${esc(z.cur)}" maxlength="6">
      <div class="two"><div>${f('gp', 'Gold price per gram', '')}</div><div>${f('sp', 'Silver price per gram', '')}</div></div>
      ${f('cash', 'Cash, bank & savings')}${f('gold', 'Gold you own (grams)')}${f('silver', 'Silver you own (grams)')}${f('stock', 'Business stock / trade goods')}${f('inv', 'Investments & shares')}${f('rec', 'Money owed to you (sure to be repaid)')}${f('debt', 'Debts you must pay now')}
      <label class="field">Nisab based on</label><select id="basis"><option value="silver" ${z.basis === 'silver' ? 'selected' : ''}>Silver (612.36 g) — lower, safer</option><option value="gold" ${z.basis === 'gold' ? 'selected' : ''}>Gold (87.48 g)</option></select></div>
      <div class="card" id="zOut"></div><p class="sk-p" style="text-align:center">Scholars differ on details (e.g. jewellery, shares). Please consult a scholar for your situation.</p>`;
    const calc = () => {
      $$('input,select', el).forEach((i) => (z[i.id] = i.value)); save();
      const n = (k) => parseFloat(z[k]) || 0, gp = n('gp'), sp = n('sp');
      const assets = n('cash') + n('gold') * gp + n('silver') * sp + n('stock') + n('inv') + n('rec'), net = Math.max(0, assets - n('debt'));
      const nisab = z.basis === 'gold' ? 87.48 * gp : 612.36 * sp, due = nisab > 0 && net >= nisab, zk = due ? net * 0.025 : 0, fm = (x) => (z.cur || '') + ' ' + x.toLocaleString(undefined, { maximumFractionDigits: 2 });
      $('#zOut').innerHTML = `<div class="zk-row"><span>Total assets</span><b>${fm(assets)}</b></div><div class="zk-row"><span>Net wealth</span><b>${fm(net)}</b></div><div class="zk-row"><span>Nisab (${z.basis})</span><b>${nisab ? fm(nisab) : 'enter metal price'}</b></div><div class="zk-total ${due ? 'due' : ''}">${nisab ? (due ? `Zakat due: ${fm(zk)}` : 'Below nisab — no zakat due') : 'Enter gold/silver price to see nisab'}</div>`;
    };
    $$('input,select', el).forEach((i) => i.addEventListener('input', calc)); calc();
  }
  const EVENTS = [[1, 1, 'Islamic New Year', '🌙'], [1, 10, 'Day of Ashura (fast 9th & 10th)', '🕊️'], [3, 12, 'Mawlid an-Nabi (observed by many)', '🌟'], [7, 27, 'Isra & Mi\u2019raj (observed by many)', '✨'], [8, 15, 'Mid-Sha\u2019ban (observed by many)', '🌕'], [9, 1, 'First day of Ramadan', '🌙'], [9, 27, 'Laylat al-Qadr (likely night — seek in last 10 odd nights)', '⭐'], [10, 1, 'Eid al-Fitr', '🎉'], [12, 9, 'Day of Arafah (fasting recommended)', '🤲'], [12, 10, 'Eid al-Adha', '🐑']];
  function upcomingEvents(days) {
    const out = [], adj = S().hijriAdj; let lastWhite = '';
    for (let i = 0; i <= days; i++) {
      const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); const h = greg2hijri(d, adj);
      EVENTS.forEach(([m, dd, name, ic]) => { if (h.month === m && h.day === dd) out.push({ d: new Date(d), name, ic, i }); });
      if (h.day === 13 && lastWhite !== h.year + '-' + h.month) { lastWhite = h.year + '-' + h.month; out.push({ d: new Date(d), name: 'White Days begin (13–15) — recommended fasting', ic: '🌕', i }); }
    }
    return out;
  }
  function renderEvents() {
    const el = makeTab('events', 'Islamic events'); const ev = upcomingEvents(400);
    el.innerHTML = `${back('home')}<div class="card"><div class="row"><span>Remind me the evening before</span><div class="toggle"><input type="checkbox" id="evOn" ${evS().on ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div><p class="sk-p" style="margin-top:8px;">Dates follow the calculated Hijri calendar and may differ by a day from local moon sighting (adjust in Settings).</p></div>` +
      ev.slice(0, 16).map((e) => `<div class="card sk-row"><div class="sk-num" style="font-size:20px">${e.ic}</div><div class="sk-mid"><b>${esc(e.name)}</b><small>${e.d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small></div><div class="ev-in">${e.i === 0 ? 'Today' : e.i === 1 ? 'Tomorrow' : 'in ' + e.i + ' d'}</div></div>`).join('');
    $('#evOn').onchange = (e) => { evS().on = e.target.checked; save(); syncNative(true); };
  }

  /* ============================== 10) PRAYER STATS + QADA ============================== */
  function renderStats() {
    const host = $('#tab-progress'); if (!host) return; let box = $('#skStats'); if (!box) { box = document.createElement('div'); box.id = 'skStats'; host.appendChild(box); }
    const today = new Date(), days = []; for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const rec = STATE.tracker[dateKey(d)] || {}; days.push({ d, n: PRAYER_ORDER.filter((p) => rec[p]).length, rec }); }
    const week = days.slice(-7), max = 5, tot30 = days.reduce((a, x) => a + x.n, 0), pct = Math.round(tot30 / (30 * 5) * 100);
    const bars = week.map((x, i) => { const h = Math.round(x.n / max * 90); return `<g><rect x="${i * 44 + 8}" y="${100 - h}" width="28" height="${h}" rx="8" class="${x.n === 5 ? 'bar full' : 'bar'}"/><text x="${i * 44 + 22}" y="118" text-anchor="middle">${x.d.toLocaleDateString(undefined, { weekday: 'narrow' })}</text><text x="${i * 44 + 22}" y="${94 - h}" text-anchor="middle" class="bn">${x.n || ''}</text></g>`; }).join('');
    const per = PRAYER_ORDER.map((p) => ({ p, v: Math.round(days.filter((x) => x.rec[p]).length / 30 * 100) }));
    const keys = Object.keys(STATE.tracker).sort(); let missedAll = 0;
    if (keys.length) { const start = new Date(keys[0] + 'T12:00:00'); for (let d = new Date(start); dateKey(d) < dateKey(today); d.setDate(d.getDate() + 1)) { const r = STATE.tracker[dateKey(d)] || {}; missedAll += 5 - PRAYER_ORDER.filter((p) => r[p]).length; } }
    const q = (STATE.qada = STATE.qada || { made: 0 }), left = Math.max(0, missedAll - q.made);
    box.innerHTML = `<div class="card"><div class="sk-h">Last 7 days</div><svg viewBox="0 0 316 126" class="wk-chart">${bars}</svg><div class="sk-p">30-day consistency: <b>${pct}%</b></div></div>
      <div class="card"><div class="sk-h">By prayer · last 30 days</div>${per.map((x) => `<div class="pp-row"><span>${PRAYER_LABELS[x.p]}</span><div class="az-prog"><i style="width:${x.v}%"></i></div><b>${x.v}%</b></div>`).join('')}</div>
      <div class="card"><div class="sk-h">Qada (made-up prayers)</div><p class="sk-p">Missed since you started tracking: <b>${missedAll}</b> · made up: <b>${q.made}</b> · remaining: <b>${left}</b></p><div class="row-btns"><button class="btn primary" id="qdAdd">+ I made up a prayer</button><button class="btn" id="qdUndo">Undo</button></div></div>`;
    $('#qdAdd').onclick = () => { if (q.made < missedAll) { q.made++; save(); vib(10); renderStats(); } else showToast('No missed prayers recorded'); };
    $('#qdUndo').onclick = () => { if (q.made > 0) { q.made--; save(); renderStats(); } };
  }

  /* ============================== 11) READING SETTINGS (font / size) ============================== */
  const FONTS = { amiri: ['Amiri', 'Amiri (default)'], schehe: ['Scheherazade New', 'Scheherazade New'], naskh: ['Noto Naskh Arabic', 'Naskh'], lateef: ['Lateef', 'Lateef'], nastaliq: ['Noto Nastaliq Urdu', 'Nastaliq style'] };
  function applyReading() {
    const r = rd(); const root = document.documentElement.style;
    root.setProperty('--ar-font', `"${FONTS[r.font] ? FONTS[r.font][0] : 'Amiri'}", "Amiri", serif`); root.setProperty('--ar-scale', r.ar / 100); root.setProperty('--tr-scale', r.tr / 100);
  }

  /* ============================== 12) ADHAN + SILENT SETTINGS ============================== */
  const AZAN_URL = (id) => `https://www.islamcan.com/audio/adhan/${id}.mp3`;
  let prev = null;
  function azanOptions(sel) { let h = ''; for (let i = 1; i <= 21; i++) h += `<option value="azan${i}" ${sel === 'azan' + i ? 'selected' : ''}>Azan ${i}</option>`; return h; }
  function adhanState(file) { try { return NAT() && NAT().adhanState ? String(NAT().adhanState(file)) : 'none'; } catch (e) { return 'none'; } }
  function hasAdhan(file) { try { return !!(NAT() && NAT().hasAdhan && NAT().hasAdhan(file)); } catch (e) { return false; } }
  function adhanStatusHtml(file, id) { if (!NAT()) return 'Saving the adhan works in the Android app.'; const st = adhanState(file); if (st === 'busy') return '⏳ Downloading…'; if (st === 'err') return '❌ Download failed — check internet and try again'; return hasAdhan(file) ? `✅ Saved on this phone${id ? ' (' + id.replace('azan', 'Azan ') + ')' : ''}` : 'Not downloaded yet — a normal notification sound is used'; }
  function renderAdhanSettings() {
    const a = ad(), box = $('#skAdhan'); if (!box) return;
    const row = (lab, sel, file, cur) => `<label class="field">${lab}</label><div class="ad-row"><select id="${sel}">${azanOptions(a[cur])}</select><button class="btn" data-pv="${sel}">▶</button><button class="btn primary" data-dl="${sel}">⬇ Use</button></div><div class="sk-p" id="${sel}St">${adhanStatusHtml(file, a[cur + 'Dl'])}</div>`;
    box.innerHTML = `<div class="row"><span style="font-size:13px;">Play adhan sound at prayer time</span><div class="toggle"><input type="checkbox" id="adOn" ${a.on ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div>
      ${row('Adhan for Dhuhr, Asr, Maghrib, Isha', 'adReg', 'adhan.mp3', 'reg')}${row('Adhan for Fajr (optional)', 'adFajr', 'adhan_fajr.mp3', 'fajr')}
      <div class="row" style="margin-top:12px;"><span style="font-size:13px;">Full-screen prayer alert (swipe up to stop)</span><div class="toggle"><input type="checkbox" id="adScr" ${a.screen !== false ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div>
      <div class="row-btns"><button class="btn primary" id="adPrev">👁 Preview prayer alert</button><button class="btn" id="adPerm">Allow full-screen alerts</button></div>
      <div class="sk-p">When it is prayer time the alert opens over the lock screen with the adhan playing. Swipe up to stop the adhan. On some phones you must allow “full-screen notifications” for this app.</div>
      <div class="row-btns"><button class="btn" id="adStop">⏹ Stop adhan</button><button class="btn" id="adTest">▶ Play saved adhan</button></div>
      <div class="sk-p">The 21 recordings come from IslamCan.com and are listed without reciter names — tap ▶ to preview, then ⬇ Use to save it on your phone for offline use.</div>
      <div class="row" style="margin-top:12px;"><span style="font-size:13px;">Switch phone to vibrate during prayer</span><div class="toggle"><input type="checkbox" id="slOn" ${a.silent ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div>
      <label class="field">Vibrate for (after adhan + 2 min)</label><select id="slMin">${[10, 15, 20, 30].map((m) => `<option value="${m}" ${a.silentMin === m ? 'selected' : ''}>${m} minutes</option>`).join('')}</select>`;
    $('#adOn').onchange = (e) => { a.on = e.target.checked; save(); syncNative(true); };
    $('#adScr').onchange = (e) => { a.screen = e.target.checked; save(); syncNative(true); };
    $('#adPrev').onclick = () => { const n = NAT(); if (!n || !n.previewAlert) { showToast('The prayer alert screen is part of the Android app'); return; } try { if (hasAdhan('adhan.mp3') && n.previewAdhan) n.previewAdhan('adhan.mp3'); n.previewAlert(); } catch (e) {} };
    $('#adPerm').onclick = () => { const n = NAT(); if (n && n.openFullScreenSettings) n.openFullScreenSettings(); else showToast('Only needed in the Android app'); };
    $('#slOn').onchange = (e) => { a.silent = e.target.checked; save(); syncNative(true); };
    $('#slMin').onchange = (e) => { a.silentMin = +e.target.value; save(); syncNative(true); };
    $$('[data-pv]', box).forEach((b) => (b.onclick = () => { const id = $('#' + b.dataset.pv).value; if (prev) { prev.pause(); prev = null; } prev = new Audio(AZAN_URL(id)); prev.play().catch(() => showToast('Needs internet to preview')); }));
    $$('[data-dl]', box).forEach((b) => (b.onclick = () => {
      const sel = b.dataset.dl, id = $('#' + sel).value, file = sel === 'adReg' ? 'adhan.mp3' : 'adhan_fajr.mp3', n = NAT();
      if (!n || !n.downloadAdhan) { showToast('Open the Android app to save the adhan'); return; }
      a[sel === 'adReg' ? 'reg' : 'fajr'] = id; n.downloadAdhan(AZAN_URL(id), file); $('#' + sel + 'St').textContent = '⏳ Downloading…';
      const t = setInterval(() => { const st = adhanState(file); if (st === 'busy') return; clearInterval(t); if (st === 'ok') { a[sel === 'adReg' ? 'regDl' : 'fajrDl'] = id; save(); syncNative(true); } $('#' + sel + 'St').textContent = adhanStatusHtml(file, st === 'ok' ? id : ''); }, 1000);
    }));
    $('#adStop').onclick = () => { try { if (prev) { prev.pause(); prev = null; } NAT() && NAT().stopAdhan && NAT().stopAdhan(); } catch (e) {} };
    $('#adTest').onclick = () => { try { const f = hasAdhan('adhan.mp3') ? 'adhan.mp3' : ''; if (f && NAT().previewAdhan) NAT().previewAdhan(f); else showToast('Save an adhan first (⬇ Use)'); } catch (e) {} };
  }
  function renderReadingSettings() {
    const r = rd(), box = $('#skReading'); if (!box) return;
    box.innerHTML = `<label class="field" style="margin-top:0;">Arabic style</label><select id="rdFont">${Object.entries(FONTS).map(([k, v]) => `<option value="${k}" ${r.font === k ? 'selected' : ''}>${v[1]}</option>`).join('')}</select>
      <label class="field">Arabic size <b id="rdArV">${r.ar}%</b></label><input type="range" id="rdAr" min="80" max="190" step="5" value="${r.ar}">
      <label class="field">Translation size <b id="rdTrV">${r.tr}%</b></label><input type="range" id="rdTr" min="80" max="170" step="5" value="${r.tr}">
      <div class="rd-prev"><div class="azkar-ar">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><div class="azkar-tr">In the name of Allah, the Most Gracious, the Most Merciful.</div></div>
      <div class="sk-p">“Nastaliq style” changes the letter shapes only — it is not the Indo-Pak mushaf spelling.</div>`;
    $('#rdFont').onchange = (e) => { r.font = e.target.value; save(); applyReading(); };
    $('#rdAr').oninput = (e) => { r.ar = +e.target.value; $('#rdArV').textContent = r.ar + '%'; applyReading(); }; $('#rdAr').onchange = save;
    $('#rdTr').oninput = (e) => { r.tr = +e.target.value; $('#rdTrV').textContent = r.tr + '%'; applyReading(); }; $('#rdTr').onchange = save;
  }
  function injectSettings() {
    const anchor = $$('#settingsModal label.field').find((l) => l.textContent.trim() === 'Qur\u2019an Audio' || l.textContent.trim() === "Qur'an Audio"); if (!anchor || $('#skReading')) return;
    const frag = document.createElement('div');
    frag.innerHTML = `<label class="field" style="margin-top:0;">Reading</label><div class="card" id="skReading" style="margin-bottom:12px;"></div><label class="field">Adhan &amp; prayer silence</label><div class="card" id="skAdhan" style="margin-bottom:12px;"></div><label class="field">Daily ayah notification</label><div class="card" id="skAod" style="margin-bottom:12px;"></div>`;
    while (frag.firstChild) anchor.parentNode.insertBefore(frag.firstChild, anchor);
    renderReadingSettings(); renderAdhanSettings();
    const a = aodS(); $('#skAod').innerHTML = `<div class="row"><span style="font-size:13px;">Send an ayah every morning</span><div class="toggle"><input type="checkbox" id="aodOn" ${a.on ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div><label class="field">Time</label><input type="time" id="aodTime" value="${a.time}">`;
    $('#aodOn').onchange = (e) => { a.on = e.target.checked; save(); syncNative(true); }; $('#aodTime').onchange = (e) => { a.time = e.target.value || '07:30'; save(); syncNative(true); };
  }

  /* ============================== PLAYER BAR EXTRAS ============================== */
  function initPlayerExtras() {
    const r = $('#plRepeat'), z = $('#plSleep'); if (!r || r.__x) return; r.__x = 1;
    const modes = ['off', 'surah', 'ayah'], lab = { off: '↻', surah: '↻S', ayah: '↻1' }, ttl = { off: 'Repeat: off', surah: 'Repeat: whole surah / range', ayah: 'Repeat: this ayah' };
    r.onclick = () => { const m = modes[(modes.indexOf(Player.repeat) + 1) % 3]; Player.setRepeat(m); r.textContent = lab[m]; r.title = ttl[m]; r.classList.toggle('on', m !== 'off'); showToast(ttl[m]); };
    z.onclick = () => {
      const d = dialog('Sleep timer', `<div class="chips">${[0, 10, 15, 30, 45, 60].map((m) => `<button class="chip" data-m="${m}">${m ? m + ' min' : 'Off'}</button>`).join('')}</div>`, [{ label: 'Close' }]);
      $$('.chip', d.el).forEach((c) => (c.onclick = () => { const m = +c.dataset.m; Player.setSleep(m); z.classList.toggle('on', m > 0); showToast(m ? `Audio will stop in ${m} min` : 'Sleep timer off'); d.close(); }));
    };
  }

  /* ============================== NOTIFICATION EXTRAS ============================== */
  function extra(out, now) {
    const s = S(), a = ad(); const T = (d, hm) => { const [h, m] = hm.split(':').map(Number); const t = new Date(d); t.setHours(h, m, 0, 0); return +t; };
    // silent windows after each adhan
    if (a.silent) out.filter((x) => x.k === 'adhan').forEach((x) => { out.push({ t: x.t + 120000, title: '', body: '', k: 'silent_on' }); out.push({ t: x.t + 120000 + a.silentMin * 60000, title: '', body: '', k: 'silent_off' }); });
    for (let i = 0; i < 14; i++) {
      const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
      const aod = aodS(); if (aod.on) { const x = AOD[dateKey(d)]; if (x) { const tr = (lang() === 'ur' ? x.ur : x.en) || ''; out.push({ t: T(d, aod.time), title: `📖 Ayah of the day · ${sName(x.s)} ${x.s}:${x.a}`, body: tr.length > 220 ? tr.slice(0, 217) + '…' : tr, k: 'note' }); } }
      const k = STATE.khatm; if (k && k.on !== false) { const di = Math.floor((new Date(dateKey(d) + 'T00:00:00') - new Date(k.start + 'T00:00:00')) / 864e5); if (di >= 0 && di < k.days) { const to = Math.min(TOTAL, Math.ceil(TOTAL * (di + 1) / k.days)), fr = Math.min(TOTAL, Math.ceil(TOTAL * di / k.days) + 1); out.push({ t: T(d, k.time || '20:00'), title: `🌙 Khatm · Day ${di + 1} of ${k.days}`, body: `Today: ${fmtRef(fr)} → ${fmtRef(to)}`, k: 'note' }); } }
    }
    if (evS().on) upcomingEvents(15).forEach((e) => { if (e.i >= 1) { const d = new Date(e.d); d.setDate(d.getDate() - 1); out.push({ t: T(d, '20:00'), title: `${e.ic} Tomorrow: ${e.name.split(' (')[0]}`, body: 'Dates follow the calculated Hijri calendar and may differ by a day.', k: 'note' }); } });
  }
  const alertOn = () => (ad().on || ad().screen) && ad().screen !== false ? '1' : '';
  const sig = () => JSON.stringify([S().adhan, S().aod, S().ev, STATE.khatm && [STATE.khatm.days, STATE.khatm.start, STATE.khatm.time, Math.floor(STATE.khatm.pos / 50)], S().translationLang]);
  function adhanFile(p) { const a = ad(); if (!a.on || !NAT() || !NAT().hasAdhan) return ''; try { if (p === 'fajr' && NAT().hasAdhan('adhan_fajr.mp3')) return 'adhan_fajr.mp3'; if (NAT().hasAdhan('adhan.mp3')) return 'adhan.mp3'; } catch (e) {} return ''; }

  /* ============================== MORE SHEET + ROUTING + CSS ============================== */
  const ROUTES = { bookmarks: renderBookmarks, khatm: renderKhatm, hisn: renderHisn, nawawi: renderNawawi, names: renderNames, zakat: renderZakat, events: renderEvents, progress: renderStats };
  function addTiles() {
    const grid = $('#moreSheet .sheet-grid'); if (!grid || grid.__x) return; grid.__x = 1;
    const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    [['bookmarks', 'Bookmarks', '<path d="M6 3h12v18l-6-4-6 4z"/>'], ['khatm', 'Khatm', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'], ['hisn', 'Hisn Duas', '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>'], ['nawawi', '40 Hadith', '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 8h6M9 12h6"/>'], ['names', '99 Names', '<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8z"/>'], ['zakat', 'Zakat', '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'], ['events', 'Events', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15h6"/>']].forEach(([go, label, p]) => {
      const b = document.createElement('button'); b.className = 'tile'; b.dataset.go = go; b.innerHTML = ic(p) + label;
      b.onclick = () => { $('#moreSheet').classList.remove('open'); setTab(go); }; grid.appendChild(b);
    });
  }
  const CSS = `
  .sheet{ max-height:84vh; overflow:auto; }
  .sk-h{ font:800 17px 'Onest',sans-serif; margin:2px 0 10px; } .sk-body{ margin-bottom:12px; } .sk-actions{ display:flex; gap:8px; justify-content:flex-end; } .sk-actions .btn{ flex:1; }
  .sk-p{ font-size:12.5px; color:var(--text-dim); line-height:1.55; } .sk-empty{ text-align:center; padding:30px 16px; color:var(--text-dim); } .sk-back{ margin:2px 0 12px; }
  .sk-body textarea,.sk-body input,.sk-body select{ width:100%; } .hz-grid{ display:grid; grid-template-columns:1fr 1fr; gap:10px; } .hz-grid label{ font-size:12px; color:var(--text-dim); display:flex; flex-direction:column; gap:4px; }
  .ay-note{ margin-top:8px; padding:8px 12px; border-radius:12px; background:rgba(238,69,40,.12); border-left:3px solid var(--accent); font-size:13px; white-space:pre-wrap; }
  .ar-sm{ font-family:var(--ar-font); font-size:calc(24px * var(--ar-scale,1)); line-height:2; margin:6px 0; } .tr-sm{ font-size:calc(14px * var(--tr-scale,1)); color:var(--text-dim); line-height:1.6; }
  body .azkar-ar, body .ayah-card .ar, body .azkar-card .azkar-ar{ font-family:var(--ar-font, 'Amiri'), serif !important; font-size:calc(28px * var(--ar-scale,1)) !important; line-height:2 !important; }
  body .azkar-tr, body .ayah-card .tr{ font-size:calc(14.5px * var(--tr-scale,1)); } body .ur-text{ font-size:calc(16px * var(--tr-scale,1)); }
  #quranAyahs.hifz-hide .azkar-ar:not(.reveal){ filter:blur(10px); transition:filter .25s; cursor:pointer; }
  .hx-card{ margin-bottom:14px; } .hx-h{ font:700 13px 'Onest',sans-serif; color:var(--accent-bright); margin-bottom:6px; letter-spacing:.02em; }
  .sk-row{ display:flex; align-items:center; gap:12px; padding:12px 14px; margin-bottom:8px; cursor:pointer; } .sk-mid{ flex:1; min-width:0; display:flex; flex-direction:column; } .sk-mid small{ color:var(--text-dim); font-size:12px; }
  .sk-num{ width:42px; height:42px; display:grid; place-items:center; flex-shrink:0; border-radius:14px; background:linear-gradient(135deg,var(--accent),var(--accent-bright)); color:var(--on-accent); font:700 14px 'IBM Plex Mono',monospace; }
  .ar-name{ font-family:var(--ar-font); font-size:19px; color:var(--accent-bright); max-width:46%; text-align:right; } .ev-in{ font:700 12px 'IBM Plex Mono',monospace; color:var(--accent-bright); white-space:nowrap; }
  .nw .nw-top{ display:flex; gap:12px; align-items:flex-start; cursor:pointer; } .nw-body{ margin-top:12px; }
  .nm-grid{ display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin-top:12px; } .nm-card{ position:relative; padding:16px 10px 12px; text-align:center; border-radius:20px; border:1px solid var(--border); background:linear-gradient(165deg,var(--card),var(--bg-elevated)); cursor:pointer; overflow:hidden; }
  .nm-card.learned{ border-color:var(--accent); } .nm-i{ position:absolute; top:8px; left:12px; font:600 12px 'IBM Plex Mono',monospace; color:var(--text-dim); } .nm-ar{ font-family:var(--ar-font); font-size:30px; color:var(--accent-bright); line-height:1.7; } .nm-tr{ font-size:12px; color:var(--text-dim); }
  .nm-m{ display:none; margin-top:8px; flex-direction:column; gap:4px; font-size:12.5px; } .nm-card.open .nm-m{ display:flex; } .qz-opts{ display:grid; gap:8px; margin-top:14px; } .qz.ok{ background:#2e7d57; color:#fff; border-color:#2e7d57; } .qz.bad{ background:#a33; color:#fff; border-color:#a33; }
  .kh-top{ display:flex; justify-content:space-between; align-items:center; gap:12px; } .kh-big{ font:800 40px 'Onest',sans-serif; color:var(--accent-bright); } .kh-ring{ width:84px; height:84px; border-radius:50%; border:4px solid var(--accent); display:flex; flex-direction:column; align-items:center; justify-content:center; } .kh-ring b{ font-size:15px; } .kh-ring small{ color:var(--text-dim); font-size:12px; }
  .kh-target{ font:700 16px 'Onest',sans-serif; margin:4px 0; } .kh-done{ font:700 17px 'Onest',sans-serif; color:var(--accent-bright); padding:14px 0; } .two{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .zk-row{ display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border); font-size:14px; } .zk-total{ margin-top:12px; padding:14px; text-align:center; border-radius:16px; background:var(--card); font:700 16px 'Onest',sans-serif; } .zk-total.due{ background:linear-gradient(135deg,var(--accent),var(--accent-bright)); color:var(--on-accent); }
  .wk-chart{ width:100%; } .wk-chart .bar{ fill:var(--border); } .wk-chart .bar.full{ fill:var(--accent); } .wk-chart text{ fill:var(--text-dim); font-size:12px; } .wk-chart .bn{ fill:var(--text); font-weight:700; }
  .pp-row{ display:grid; grid-template-columns:70px 1fr 42px; gap:10px; align-items:center; margin:8px 0; font-size:13px; } .pp-row b{ text-align:right; font-size:12px; }
  .ad-row{ display:grid; grid-template-columns:1fr auto auto; gap:8px; align-items:center; } .rd-prev{ margin:12px 0; padding:12px; border-radius:16px; background:var(--bg); border:1px solid var(--border); }
  .card .chips,.sk-body .chips{ display:flex; flex-wrap:wrap; gap:8px; margin:12px 0; }
  .card .chip,.sk-body .chip{ padding:9px 16px; border-radius:20px; border:1px solid var(--border); background:var(--bg); color:var(--text); font:600 13px 'Onest',sans-serif; }
  .card .chip.active,.sk-body .chip.active{ background:linear-gradient(135deg,var(--accent),var(--accent-bright)); color:var(--on-accent); border-color:var(--accent); }
  input[type=time],input[type=number],input[type=search],input[type=text]{ width:100%; padding:12px 14px; border-radius:14px; border:1px solid var(--border); background:var(--bg); color:var(--text); font:500 15px 'Onest',sans-serif; color-scheme:dark; }
  [data-theme="light"] input[type=time]{ color-scheme:light; }
  #playerBar .pl-top{ flex-wrap:wrap; row-gap:8px; }
  #playerBar .pl-title{ order:-1; flex:0 0 100%; }
  #playerBar .pl-top{ gap:6px; } #playerBar .iconbtn{ width:34px; height:34px; flex:0 0 auto; font-size:15px; } #playerBar select{ flex:0 0 auto; width:64px; padding:5px 4px; font-size:12px; }
  #playerBar .pl-top > *:not(.pl-title){ margin-right:0; }
  #plRepeat.on,#plSleep.on{ color:var(--accent-bright); border:1px solid var(--accent); }
  `;

  /* ============================== init ============================== */
  function init() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const origSetTab = window.setTab;
    window.setTab = function (t) { try { if (!document.getElementById('tab-' + t) && ROUTES[t]) makeTab(t, TAB_TITLES[t] || t); } catch (e) {} origSetTab(t); try { if (ROUTES[t]) ROUTES[t](); } catch (e) { console.error(e); } };
    addTiles(); initPlayerExtras(); applyReading();
    const sb = $('#settingsBtn'); if (sb) sb.addEventListener('click', () => setTimeout(() => { injectSettings(); renderAdhanSettings(); }, 50));
    const tryInject = setInterval(() => { if ($('#settingsModal')) { injectSettings(); clearInterval(tryInject); } }, 400); setTimeout(() => clearInterval(tryInject), 6000);
    Object.assign(TAB_TITLES, { bookmarks: 'Bookmarks', khatm: 'Khatm planner', hisn: 'Hisn al-Muslim', nawawi: '40 Hadith Nawawi', names: '99 Names', zakat: 'Zakat', events: 'Islamic events' });
  }
  window.SKX = { alertOn, isBm, toggleBm, noteOf, editNote, hifz, share, trackReading, homeExtras, extra, prep, sig, adhanFile, applyReading, dialog, makeCard, upcomingEvents, khatmPlan, renderStats, renderAdhanSettings };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
