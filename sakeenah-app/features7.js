/* ===========================================================================
 * features7.js — Dawah: navigation shell (Home · Qur'an · Prayer · Hifz · More), real Back handling,
 * regrouped More menu, Home order, Prayer hub, Hifz hub (Sabaq / Sabqi / Manzil, Para progress)
 * ======================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const S = () => STATE.settings;
  const save = () => scheduleSave();
  const sName = (n) => SURAHS[n - 1][2], sCount = (n) => SURAHS[n - 1][4];
  const gid = (s, a) => AYAH_BASE[s - 1] + a;
  const refOfG = (g) => { let s = 114; while (AYAH_BASE[s - 1] >= g) s--; return [s, g - AYAH_BASE[s - 1]]; };
  const dayNum = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
  const jc = {}; const jget = (u) => jc[u] || (jc[u] = fetch(u).then((r) => r.json()));
  const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  function makeTab(id, title) { let el = document.getElementById('tab-' + id); if (!el) { el = document.createElement('section'); el.className = 'section'; el.id = 'tab-' + id; $('.content').appendChild(el); } TAB_TITLES[id] = title; return el; }
  const TITLES = { prayer: 'Prayer', hifz: 'Hifz' };

  /* ============================== BACK STACK + ROOT HIGHLIGHT ============================== */
  const ROOT = { home: 'home', quran: 'quran', mushaf: 'quran', recite: 'quran', khatm: 'quran', bookmarks: 'quran', prayer: 'prayer', qibla: 'prayer', calendar: 'prayer', progress: 'prayer', ramadan: 'prayer', events: 'prayer', hifz: 'hifz' };
  const stack = []; let cur = 'home';
  function markRoot(t) { const r = ROOT[t] || 'more'; $$('.bottomnav .navitem').forEach((b) => b.classList.toggle('active', (b.dataset.root || 'more') === r)); }
  function closeTopOverlay() {
    const open = $$('.sheet-backdrop.open,.modal-backdrop.open'); if (!open.length) return false; const el = open[open.length - 1];
    if (el.id === 'quranModal') closeModal('quranModal'); else if (el.id) el.classList.remove('open'); else el.remove(); return true;
  }
  function installSetTab() {
    const prevSetTab = window.setTab;
    window.setTab = function (t, o) {
    o = o || {}; const fresh = !document.getElementById('tab-' + t); if (fresh && TITLES[t]) makeTab(t, TITLES[t]);
    if (!o.back && t !== cur) { stack.push(cur); if (stack.length > 40) stack.shift(); } cur = t;
    prevSetTab(t); markRoot(t);
    if (t !== 'mushaf' && t !== 'recite' && window.SKX && SKX.setAb) { SKX.setAb(TAB_TITLES[t] || 'Dawah', null); try { renderHeaderDates(); } catch (e) {} }
    if (t === 'prayer') { try { renderPrayer(); } catch (e) { console.error(e); } }
    labelIcons();
  };
  }
  function handleBack() {
    if (closeTopOverlay()) return true;
    if (stack.length) { window.setTab(stack.pop(), { back: true }); return true; }
    if (cur !== 'home') { window.setTab('home', { back: true }); return true; }
    return false;
  }
  function goBack(fb) { if (closeTopOverlay()) return; if (stack.length) window.setTab(stack.pop(), { back: true }); else window.setTab(fb || 'home', { back: true }); }
  try { history.replaceState({ sk: 0 }, ''); history.pushState({ sk: 1 }, ''); } catch (e) {}
  window.addEventListener('popstate', () => { if (handleBack()) { try { history.pushState({ sk: 1 }, ''); } catch (e) {} } });
  function labelIcons() { $$('button:not([aria-label])').forEach((b) => { const t = b.textContent.replace(/[\s\u2000-\u2BFF\u{1F300}-\u{1FAFF}‹›⋮✕×←→]/gu, ''); if (!t) b.setAttribute('aria-label', b.title || b.id || 'Button'); }); }

  /* ============================== MORE MENU (grouped) ============================== */
  const P = { azkar: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>', tasbih: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', hisn: '<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/>', hadith: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 8h6M9 12h6"/>', names: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3"/>', learn: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 12v4c0 1.5 2.2 3 5 3s5-1.5 5-3v-4"/>', zakat: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>', bookmarks: '<path d="M6 3h12v18l-6-4-6 4z"/>', khatm: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', recite: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', backup: '<path d="M12 3v12M8 11l4 4 4-4M5 21h14"/>', invite: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M8 7l4-4 4 4"/>', theme: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>', qibla: '<circle cx="12" cy="12" r="9"/><path d="M12 12l4-6-6 2z"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', progress: '<path d="M4 19V10M11 19V4M18 19v-7"/>', ramadan: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15h6"/>', finder: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>' };
  const MORE = [['Remembrance', [['azkar', 'Azkar'], ['tasbih', 'Tasbih'], ['hisn', 'Hisn Duas'], ['nawawi', '40 Hadith'], ['names', '99 Names']]], ['Learn', [['learn', 'New to Islam']]], ['Tools', [['zakat', 'Zakat'], ['bookmarks', 'Bookmarks & notes'], ['khatm', 'Khatm planner'], ['recite', 'Recite & check']]], ['App', [['backup', 'Backup'], ['invite', 'Invite friends'], ['theme', 'Dark / Light'], ['settings', 'Settings']]]];
  function buildMore() {
    const sh = $('#moreSheet .sheet'); if (!sh || sh.__v7) return; sh.__v7 = 1;
    sh.innerHTML = '<div class="sheet-handle"></div>' + MORE.map(([h, it]) => `<div class="mr-h">${h}</div><div class="sheet-grid">${it.map(([k, l]) => `<button class="tile" data-go="${k}">${ic(P[k === 'nawawi' ? 'hadith' : k])}<span>${l}</span></button>`).join('')}</div>`).join('');
    $$('.tile', sh).forEach((t) => (t.onclick = () => { $('#moreSheet').classList.remove('open'); const g = t.dataset.go; if (g === 'settings') $('#settingsBtn').click(); else if (g === 'invite') SKX.inviteFlow(); else if (g === 'backup') SKX.doBackup(); else if (g === 'theme') $('#themeToggleBtn').click(); else setTab(g); }));
  }

  /* ============================== HOME ORDER ============================== */
  function renderContinue() {
    const el = $('#homeContinue'); if (!el) return; const l = STATE.quranLastRead, has = l && l.surah;
    const s = has ? l.surah : 1, a = has ? l.ayah || 1 : 1, pct = has ? Math.min(100, gid(s, a) / 6236 * 100) : 0;
    const html = `<div class="hc-top"><div class="hc-txt"><small>${has ? 'Continue reading' : 'Start reading'}</small><b>${esc(sName(s))}</b><span>${has ? 'Ayah ' + a + ' of ' + sCount(s) : 'Begin with Al-Fatiha'}</span></div><button class="btn primary" id="hcGo">${has ? 'Resume' : 'Start'}</button></div><div class="az-prog"><i style="width:${pct.toFixed(1)}%"></i></div>`;
    if (el.__h !== html) { el.__h = html; el.innerHTML = html; $('#hcGo').onclick = () => { setTab('quran'); openSurahAt(s, a); }; }
  }
  function reorderHome() {
    const home = $('#tab-home'); if (!home || home.__r7) return; home.__r7 = 1;
    const hero = $('.arch-card', home), extras = $('#homeExtras'), banner = $('#specialBanner'), pl = $('#prayerList').closest('.card'), sal = $('#homeQuickCheck') && $('#homeQuickCheck').closest('.card'), grid = $('#homeGrid');
    if ($('#heroDate')) $('#heroDate').style.display = 'none'; if (sal) sal.style.display = 'none';
    const cont = document.createElement('div'); cont.id = 'homeContinue'; cont.className = 'card hc-card';
    const sc = document.createElement('div'); sc.id = 'homeShortcuts';
    sc.innerHTML = [['qibla', 'Qibla', 'qibla'], ['azkar', 'Azkar', 'azkar'], ['tasbih', 'Tasbih', 'tasbih'], ['finder', 'Ayah Finder', 'finder'], ['zakat', 'Zakat', 'zakat']].map(([k, l, p]) => `<button data-s="${k}"><span>${ic(P[p])}</span><small>${l}</small></button>`).join('');
    hero.after(cont); cont.after(pl); pl.after(extras); extras.after(banner); banner.after(sc);
    if (grid) { const h = document.createElement('div'); h.className = 'hg-h'; h.id = 'allFeat'; h.textContent = 'All features'; h.style.marginTop = '22px'; sc.after(h); h.after(grid); }
    $$('button', sc).forEach((b) => (b.onclick = () => { const k = b.dataset.s; if (k === 'finder') { setTab('quran'); const s = $('.subtab[data-sub="quran-ayahbot"]'); if (s) s.click(); } else setTab(k); }));
    renderContinue();
  }

  /* ============================== PRAYER HUB ============================== */
  function renderPrayer() {
    const el = makeTab('prayer', 'Prayer'), now = new Date(), T = getTodayTimes(now), order = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'], names = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
    const next = order.find((k) => T[k] && T[k] > now);
    const links = [['qibla', 'Qibla'], ['calendar', 'Calendar'], ['progress', 'Salah tracker'], ['ramadan', 'Ramadan'], ['events', 'Islamic events'], ['settings', 'Prayer settings']];
    el.innerHTML = `<div class="card"><div class="sk-h">Today's prayer times</div>${order.map((k) => `<div class="pp-row ${k === next ? 'next' : ''}"><span>${names[k]}${k === next ? ' <i class="nx">Next</i>' : ''}</span><b>${T[k] ? fmtTime(T[k], S().use24h) : '—'}</b></div>`).join('')}</div>
      <div class="pr-grid">${links.map(([k, l]) => `<button class="tile" data-k="${k}">${ic(P[k])}<span>${l}</span></button>`).join('')}</div>`;
    $$('.tile', el).forEach((t) => (t.onclick = () => { const k = t.dataset.k; if (k === 'settings') $('#settingsBtn').click(); else setTab(k); }));
  }

  /* ============================== HIFZ HUB ============================== */
  const HM = () => ((STATE.hifz = STATE.hifz || { m: {} }).m || (STATE.hifz.m = {}));
  const LEV = [1, 3, 7, 14, 30, 60, 120];
  const ageOf = (it) => dayNum() - (it.a != null ? it.a : it.d);
  const kindOf = (it) => { const a = ageOf(it); return a <= 7 ? 'sabaq' : a <= 30 ? 'sabqi' : 'manzil'; };
  const dueOf = (it) => it.d + LEV[it.v || 0] <= dayNum();
  function segsOf(keys) { const arr = keys.map((k) => { const [s, a] = k.split(':').map(Number); return { s, a }; }).sort((x, y) => x.s - y.s || x.a - y.a), segs = []; arr.forEach((x) => { const l = segs[segs.length - 1]; if (l && l.s === x.s && x.a === l.to + 1 && x.a - l.from < 15) l.to = x.a; else segs.push({ s: x.s, from: x.a, to: x.a }); }); return segs; }
  const hub = { open: {}, undo: null, ps: 0, pf: 1, pt: 5, para: 1, page: 1, surah: 1 };
  let MD = null;
  const keysRange = (g0, g1) => { const k = []; for (let g = g0; g <= g1; g++) { const [s, a] = refOfG(g); k.push(s + ':' + a); } return k; };
  const keysPage = (p) => { const st = MD.pages[p - 1], nx = MD.pages[p]; return keysRange(gid(st[0], st[1]), nx ? gid(nx[0], nx[1]) - 1 : 6236); };
  const keysPara = (j) => { const st = MD.juz[j - 1], nx = MD.juz[j]; return keysRange(gid(st[0], st[1]), nx ? gid(nx[0], nx[1]) - 1 : 6236); };
  function mark(keys, label) {
    const m = HM(), prev = {}; keys.forEach((k) => { prev[k] = m[k] ? Object.assign({}, m[k]) : null; if (!m[k]) m[k] = { v: 0, d: dayNum(), a: dayNum() }; });
    hub.undo = { prev, label, n: keys.length }; save(); renderHifzHub(); showToast(`${label} · ${keys.length} ayahs marked`);
  }
  function undo() { if (!hub.undo) return; const m = HM(); Object.entries(hub.undo.prev).forEach(([k, v]) => { if (v === null) delete m[k]; else m[k] = v; }); hub.undo = null; save(); renderHifzHub(); showToast('Undone'); }
  const PRE = { learn: { each: 5, all: 2, rate: 0.75, hide: false, name: 'Learn' }, connect: { each: 1, all: 3, rate: 0.9, hide: true, name: 'Connect' }, test: { each: 1, all: 1, rate: 1, hide: true, name: 'Test' } };
  function practice(s, f, t, key) {
    const p = PRE[key], list = []; for (let r = 0; r < p.all; r++) for (let x = f; x <= t; x++) for (let e = 0; e < p.each; e++) list.push({ s, a: x });
    const prev = S().audioRate; S().audioRate = p.rate;
    const go = () => { const box = $('#quranAyahs'); if (box) { box.classList.toggle('hifz-hide', p.hide); $$('.azkar-ar', box).forEach((x) => (x.onclick = () => x.classList.toggle('reveal'))); } Player.start(list, 0); showToast(`${p.name}: ${list.length} recitations${p.hide ? ' — tap a hidden ayah to reveal' : ''}`);
      const iv = setInterval(() => { if (!Player.active) { clearInterval(iv); S().audioRate = prev; save(); if (box) box.classList.remove('hifz-hide'); } }, 1500); };
    Promise.resolve(openSurahAt(s, f)).then(() => setTimeout(go, 550));
  }
  function secHTML(key, title, sub, segs, dueText) {
    const open = hub.open[key], shown = open ? segs : segs.slice(0, 5);
    return `<div class="card"><div class="hb-h"><div><div class="sk-h" style="margin:0">${title}</div><small>${sub}</small></div><span class="hb-n">${segs.length}</span></div>
      ${segs.length ? shown.map((g, i) => `<div class="hb-row"><div class="hb-mid"><b>${esc(sName(g.s))} ${g.s}:${g.from}${g.to > g.from ? '–' + g.to : ''}</b><small>${dueText(g)}</small></div><button class="btn" data-k="${key}" data-i="${i}">Revise</button></div>`).join('') + (segs.length > 5 ? `<button class="btn hb-more" data-more="${key}">${open ? 'Show less' : 'Show all (' + segs.length + ')'}</button>` : '') : '<p class="sk-p" style="margin:6px 0 0">Nothing here right now.</p>'}</div>`;
  }
  async function renderHifzHub() {
    const el = makeTab('hifz', 'Hifz'); if (!MD) MD = await jget('./data/mushaf.json'); SKX.setAb('Hifz', null);
    const m = HM(), keys = Object.keys(m), total = keys.length, today = dayNum();
    const groups = { sabaq: [], sabqi: [], manzil: [] }; keys.forEach((k) => { const it = m[k], kd = kindOf(it); if (kd === 'sabaq' || dueOf(it)) groups[kd].push(k); });
    const sab = segsOf(groups.sabaq), sbq = segsOf(groups.sabqi), man = segsOf(groups.manzil);
    const paraCount = new Array(31).fill(0); keys.forEach((k) => { const [s, a] = k.split(':').map(Number), g = gid(s, a); let lo = 0, hi = 29; while (lo < hi) { const mid = (lo + hi + 1) >> 1, st = MD.juz[mid]; if (gid(st[0], st[1]) <= g) lo = mid; else hi = mid - 1; } paraCount[lo + 1]++; });
    const paraSize = (j) => { const st = MD.juz[j - 1], nx = MD.juz[j]; return (nx ? gid(nx[0], nx[1]) : 6237) - gid(st[0], st[1]); };
    const first = (sbq[0] || man[0] || sab[0]); if (first && !hub.init) { hub.ps = first.s; hub.pf = first.from; hub.pt = Math.min(first.to, first.from + 9); hub.init = 1; } else if (!hub.init) { const l = STATE.quranLastRead; hub.ps = (l && l.surah) || 1; hub.pf = 1; hub.pt = Math.min(sCount(hub.ps), 5); hub.init = 1; }
    const opts = (n, sel) => Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${i + 1 === sel ? 'selected' : ''}>${i + 1}</option>`).join('');
    const sOpts = (sel) => Array.from({ length: 114 }, (_, i) => `<option value="${i + 1}" ${i + 1 === sel ? 'selected' : ''}>${i + 1}. ${esc(sName(i + 1))}</option>`).join('');
    const ageTxt = (g) => { const k = `${g.s}:${g.from}`, it = m[k]; return it ? `added ${Math.max(0, ageOf(it))} day(s) ago` : ''; };
    const dueTxt = (g) => { const it = m[`${g.s}:${g.from}`]; if (!it) return ''; const over = today - (it.d + LEV[it.v || 0]); return over > 0 ? `${over} day(s) overdue` : 'due today'; };
    el.innerHTML = `<div class="card"><div class="hb-sum"><div><b>${total}</b><small>ayahs memorized · ${(total / 6236 * 100).toFixed(1)}% of the Qur’an</small></div>${hub.undo ? `<button class="btn" id="hbUndo">Undo “${esc(hub.undo.label)}”</button>` : ''}</div>
      <div class="hb-paras">${Array.from({ length: 30 }, (_, i) => { const j = i + 1, f = paraCount[j] / paraSize(j); return `<button class="hb-p" data-p="${j}" style="--f:${f.toFixed(2)}" aria-label="Para ${j}">${j}</button>`; }).join('')}</div><small class="hb-cap">Para progress — tap a para to select it below</small></div>
      <div class="card"><div class="sk-h">Practice</div><div class="hz-grid"><label>Surah<select id="hbS">${sOpts(hub.ps)}</select></label><label>From<select id="hbF">${opts(sCount(hub.ps), hub.pf)}</select></label><label>To<select id="hbT">${opts(sCount(hub.ps), Math.min(hub.pt, sCount(hub.ps)))}</select></label></div>
        <div class="hb-pre"><button class="btn primary" data-pre="learn">Learn<small>5× each · 0.75×</small></button><button class="btn primary" data-pre="connect">Connect<small>3× range · hidden</small></button><button class="btn primary" data-pre="test">Test<small>1× · hidden</small></button></div><button class="btn" id="hbCustom" style="width:100%;margin-top:8px">Custom…</button></div>
      ${secHTML('sabaq', 'Sabaq', 'New lessons — last 7 days', sab, ageTxt)}${secHTML('sabqi', 'Sabqi', 'Recent revision — due now', sbq, dueTxt)}${secHTML('manzil', 'Manzil', 'Older revision — due now', man, dueTxt)}
      <div class="card"><div class="sk-h">Mark as memorized</div><div class="hb-add"><label>Page (1–604)<div class="hb-ln"><input type="number" id="hbPg" min="1" max="604" value="${hub.page}"><button class="btn" id="hbPgGo">Mark</button></div></label><label>Para (1–30)<div class="hb-ln"><select id="hbPa">${opts(30, hub.para)}</select><button class="btn" id="hbPaGo">Mark</button></div></label><label>Surah<div class="hb-ln"><select id="hbSu">${sOpts(hub.surah)}</select><button class="btn" id="hbSuGo">Mark</button></div></label></div>
        <details class="rd-tools" style="margin:10px 0 0"><summary>Custom range</summary><div><div class="hz-grid"><label>Surah<select id="hcS">${sOpts(hub.surah)}</select></label><label>From<select id="hcF">${opts(sCount(hub.surah), 1)}</select></label><label>To<select id="hcT">${opts(sCount(hub.surah), Math.min(7, sCount(hub.surah)))}</select></label></div><div class="row-btns"><button class="btn primary" id="hcAdd">Mark range</button><button class="btn" id="hcDel">Remove range</button></div></div></details></div>`;
    const segOf = { sabaq: sab, sabqi: sbq, manzil: man };
    $$('[data-k]', el).forEach((b) => (b.onclick = () => { const g = segOf[b.dataset.k][+b.dataset.i], rc = SKX.rcState; rc.s = g.s; rc.from = g.from; rc.to = g.to; rc.list = null; rc.mode = 'memorize'; setTab('recite'); }));
    $$('[data-more]', el).forEach((b) => (b.onclick = () => { hub.open[b.dataset.more] = !hub.open[b.dataset.more]; renderHifzHub(); }));
    $$('.hb-p', el).forEach((b) => (b.onclick = () => { hub.para = +b.dataset.p; $('#hbPa').value = hub.para; $('#hbPa').scrollIntoView({ block: 'center' }); }));
    const sel = () => { const s = +$('#hbS').value, f = +$('#hbF').value, t = +$('#hbT').value; hub.ps = s; hub.pf = f; hub.pt = t; return [s, Math.min(f, t), Math.max(f, t)]; };
    $('#hbS').onchange = (e) => { hub.ps = +e.target.value; hub.pf = 1; hub.pt = Math.min(sCount(hub.ps), 5); renderHifzHub(); };
    $('#hbF').onchange = sel; $('#hbT').onchange = sel;
    $$('[data-pre]', el).forEach((b) => (b.onclick = () => { const [s, f, t] = sel(); practice(s, f, t, b.dataset.pre); }));
    $('#hbCustom').onclick = () => { const [s, f] = sel(); SKX.hifz(s, f); };
    if ($('#hbUndo')) $('#hbUndo').onclick = undo;
    $('#hbPgGo').onclick = () => { const p = Math.max(1, Math.min(604, +$('#hbPg').value || 1)); hub.page = p; mark(keysPage(p), `Page ${p}`); };
    $('#hbPaGo').onclick = () => { const j = +$('#hbPa').value; hub.para = j; mark(keysPara(j), `Para ${j}`); };
    $('#hbSuGo').onclick = () => { const s = +$('#hbSu').value; hub.surah = s; const k = []; for (let a = 1; a <= sCount(s); a++) k.push(s + ':' + a); mark(k, sName(s)); };
    $('#hcS').onchange = (e) => { const n = sCount(+e.target.value); $('#hcF').innerHTML = opts(n, 1); $('#hcT').innerHTML = opts(n, Math.min(7, n)); };
    const rng = () => { const s = +$('#hcS').value, f = +$('#hcF').value, t = +$('#hcT').value, k = []; for (let a = Math.min(f, t); a <= Math.max(f, t); a++) k.push(s + ':' + a); return [s, k]; };
    $('#hcAdd').onclick = () => { const [s, k] = rng(); mark(k, `${sName(s)} range`); };
    $('#hcDel').onclick = () => { const [, k] = rng(), mm = HM(), prev = {}; k.forEach((x) => { prev[x] = mm[x] ? Object.assign({}, mm[x]) : null; delete mm[x]; }); hub.undo = { prev, label: 'removal', n: k.length }; save(); renderHifzHub(); };
  }
  window.renderHifzHub = renderHifzHub;

  /* ============================== STYLE ============================== */
  const CSS = `
  :root{ --accent-strong:#D63A22; --success:#2FB36D; --warning:#F0A020; --danger:#E5533D; }
  .appbar .iconbtn,.rd-bar button,.ay-menu,.stp button,.mp-tools button,.mp-pager button,#recBar button{ min-width:44px; min-height:44px; } .ay-menu{ width:44px !important; height:44px !important; }
  .bottomnav{ display:flex; } .bottomnav .navitem{ flex:1; min-width:0; } .bottomnav .navitem span{ font-size:12px; } .navitem[data-root]{ min-height:48px; }
  .mr-h{ font:800 12px 'Onest',sans-serif; letter-spacing:.07em; text-transform:uppercase; color:var(--text-dim); margin:14px 4px 8px; }
  #moreSheet .sheet{ max-height:84vh; overflow-y:auto; } #moreSheet .sheet-grid{ grid-template-columns:repeat(3,1fr); gap:8px; } #moreSheet .tile{ min-height:78px; font-size:12px; }
  .hc-card{ padding:16px !important; } .hc-top{ display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px; } .hc-txt small{ display:block; color:var(--text-dim); font-size:12px; } .hc-txt b{ display:block; font:800 19px 'Onest',sans-serif; margin:2px 0; } .hc-txt span{ color:var(--text-dim); font-size:13px; }
  #homeExtras > .card:nth-child(n+4){ display:none; }
  #tab-home .arch-card{ padding-top:16px !important; padding-bottom:12px !important; } #tab-home .ring-wrap{ width:112px !important; height:112px !important; margin-bottom:0 !important; } #tab-home .ring-label .cd{ font-size:17px !important; } #tab-home .arch-card .pill{ margin:4px 0 !important; }
  #homeContinue{ margin-top:12px !important; }
  #homeShortcuts{ display:grid; grid-template-columns:repeat(5,1fr); gap:6px; margin:14px 0 4px; } #homeShortcuts button{ background:none; border:none; color:var(--text); display:flex; flex-direction:column; align-items:center; gap:6px; min-height:64px; }
  #homeShortcuts span{ width:50px; height:50px; border-radius:50%; display:grid; place-items:center; background:var(--card); border:1px solid var(--border); color:var(--accent-bright); } #homeShortcuts svg{ width:24px; height:24px; } #homeShortcuts small{ font-size:12px; font-weight:600; }
  .pp-row{ display:flex; justify-content:space-between; align-items:center; padding:12px 4px; border-bottom:1px solid var(--border); font-size:15px; } .pp-row:last-child{ border-bottom:none; } .pp-row.next{ color:var(--accent-bright); font-weight:700; } .pp-row .nx{ font-style:normal; font-size:12px; background:var(--accent); color:#fff; border-radius:8px; padding:1px 7px; margin-left:6px; }
  .pr-grid{ display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:12px; } .pr-grid .tile{ min-height:84px; }
  .hb-sum{ display:flex; justify-content:space-between; align-items:center; gap:10px; } .hb-sum b{ display:block; font:800 34px 'Onest',sans-serif; } .hb-sum small{ color:var(--text-dim); font-size:12px; }
  .hb-paras{ display:grid; grid-template-columns:repeat(10,1fr); gap:5px; margin-top:12px; } .hb-p{ aspect-ratio:1; border-radius:8px; border:1px solid var(--border); color:var(--text); font:600 12px 'IBM Plex Mono',monospace; padding:0; min-width:0; background:linear-gradient(0deg, rgba(238,69,40,calc(.18 + var(--f)*.75)) calc(var(--f)*100%), var(--card) calc(var(--f)*100%)); }
  .hb-cap{ display:block; margin-top:8px; color:var(--text-dim); font-size:12px; } .hb-h{ display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px; } .hb-h small{ color:var(--text-dim); font-size:12px; } .hb-n{ font:800 20px 'Onest',sans-serif; color:var(--accent-bright); }
  .hb-row{ display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 0; border-bottom:1px solid var(--border); } .hb-row:last-of-type{ border-bottom:none; } .hb-mid b{ display:block; font-size:14.5px; } .hb-mid small{ color:var(--text-dim); font-size:12px; } .hb-more{ width:100%; margin-top:8px; }
  .hb-pre{ display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:12px; } .hb-pre .btn{ display:flex; flex-direction:column; align-items:center; gap:2px; padding:10px 4px; } .hb-pre small{ font-size:11px; font-weight:500; opacity:.85; }
  #tab-hifz .hz-grid{ grid-template-columns:1fr 1fr; } #tab-hifz .hz-grid label:has(#hbS),#tab-hifz .hz-grid label:has(#hcS){ grid-column:1 / -1; }
  .hb-add{ display:grid; gap:12px; } .hb-add label{ font-size:13px; color:var(--text-dim); } .hb-ln{ display:flex; gap:8px; margin-top:6px; } .hb-ln input,.hb-ln select{ flex:1; min-width:0; } .hb-ln .btn{ flex:0 0 auto; }
  .mp-wrap.hide-text .mp-ay:not(.reveal) .rw{ color:transparent !important; border-bottom:2px dotted var(--border); } .mp-wrap.hide-text .mp-ay:not(.reveal) .mp-n{ opacity:.7; }
  `;
  function init() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    Object.assign(TAB_TITLES, TITLES); window.SKX = window.SKX || {}; SKX.back = goBack; SKX.renderHifzHub = renderHifzHub; SKX._nav = () => ({ stack: stack.slice(), cur });
    installSetTab(); buildMore(); reorderHome(); labelIcons(); markRoot('home');
    const oh = SKX.homeExtras; SKX.homeExtras = async function () { await oh(); renderContinue(); };
    const oe = window.renderHome; if (oe) window.renderHome = function () { const r = oe.apply(this, arguments); try { renderContinue(); } catch (e) {} return r; };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
