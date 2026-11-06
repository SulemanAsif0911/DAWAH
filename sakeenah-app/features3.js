/* ===========================================================================
 * features3.js — Dawah: Ramadan mode · iqama & time adjustments · backup/restore ·
 *                PIN lock · invite card (QR) · New-to-Islam guide & questions · extra settings
 * ======================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const NAT = () => window.AndroidNative || null;
  const S = () => STATE.settings;
  const save = () => scheduleSave();
  const vib = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const jc = {}; const jget = (u) => jc[u] || (jc[u] = fetch(u).then((r) => { if (!r.ok) throw new Error('missing ' + u); return r.json(); }).catch((e) => { delete jc[u]; throw e; }));
  const dflt = (o, d) => { for (const k in d) if (o[k] === undefined) o[k] = d[k]; return o; };
  const adj = () => dflt(S().adj || (S().adj = {}), { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 });
  const iq = () => dflt(S().iq || (S().iq = {}), { on: false, fajr: 20, dhuhr: 15, asr: 15, maghrib: 5, isha: 15 });
  const rm = () => dflt(S().ram || (S().ram = {}), { on: true });
  const adh = () => (S().adhan = S().adhan || {});
  const sName = (n) => SURAHS[n - 1][2];
  function makeTab(id, title) { let el = document.getElementById('tab-' + id); if (!el) { el = document.createElement('section'); el.className = 'section'; el.id = 'tab-' + id; $('.content').appendChild(el); } TAB_TITLES[id] = title; return el; }
  const back = (to) => `<button class="btn sk-back" onclick="SKX.back('${to || 'home'}')">‹ Back</button>`;
  const hijri = (d) => greg2hijri(d, S().hijriAdj);

  /* ============================== PRAYER-TIME ADJUSTMENTS + IQAMA ============================== */
  const origTimes = window.getTodayTimes;
  window.getTodayTimes = function (d) {
    const T = Object.assign({}, origTimes(d)), a = adj();
    Object.keys(a).forEach((k) => { if (T[k] && a[k]) T[k] = new Date(T[k].getTime() + a[k] * 60000); });
    return T;
  };
  function annotateIqama() {
    if (!iq().on) { $$('.ptime-row .iq').forEach((n) => n.remove()); return; }
    const T = getTodayTimes(new Date());
    $$('.ptime-row').forEach((row) => {
      const nm = (($('.name', row) || {}).textContent || '').replace(/Next|✓/g, '').trim();
      const key = PRAYER_ORDER.find((p) => PRAYER_LABELS[p] === nm); if (!key || !iq()[key]) return;
      const t = $('.time', row); if (!t || $('.iq', t)) return;
      const d = new Date(T[key].getTime() + iq()[key] * 60000), sp = document.createElement('small'); sp.className = 'iq'; sp.textContent = 'Iqama ' + fmtTime(d, S().use24h); t.appendChild(sp);
    });
  }
  const origHome = window.renderHome; window.renderHome = function () { const r = origHome.apply(this, arguments); try { annotateIqama(); } catch (e) {} return r; };

  /* ============================== RAMADAN ============================== */
  const fmtD = (ms) => { ms = Math.max(0, ms); const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };
  let ramTimer = null;
  function ramState() {
    const now = new Date(), h = hijri(now); if (h.month !== 9) return null;
    const T = getTodayTimes(now), tm = new Date(now); tm.setDate(tm.getDate() + 1); const T2 = getTodayTimes(tm);
    let label, target;
    if (now < T.fajr) { label = 'Suhoor ends (Fajr) in'; target = T.fajr; } else if (now < T.maghrib) { label = 'Iftar (Maghrib) in'; target = T.maghrib; } else { label = 'Suhoor ends (Fajr) in'; target = T2.fajr; }
    return { day: h.day, T, label, target, now, post: now >= T.maghrib };
  }
  function renderRamadan() {
    const el = makeTab('ramadan', 'Ramadan'); clearInterval(ramTimer); const r = ramState(), key = dateKey(new Date());
    let html = back('home');
    if (r) {
      html += `<div class="card kh-card"><div class="kh-top"><div><div class="sk-p">Ramadan · day</div><div class="kh-big">${r.day}</div></div><div class="kh-ring" style="width:auto;min-width:120px;padding:8px 14px;border-radius:24px"><small id="rmLabel">${r.label}</small><b id="rmCd" style="font:700 22px 'IBM Plex Mono',monospace">--:--:--</b></div></div>
        <div class="two" style="margin-top:12px"><div class="sk-row" style="margin:0;padding:10px"><div class="sk-mid"><small>Suhoor ends · Fajr</small><b>${fmtTime(r.T.fajr, S().use24h)}</b></div></div><div class="sk-row" style="margin:0;padding:10px"><div class="sk-mid"><small>Iftar · Maghrib</small><b>${fmtTime(r.T.maghrib, S().use24h)}</b></div></div></div></div>
        <div class="card"><div class="row"><span>I am fasting today</span><div class="toggle"><input type="checkbox" id="rmFast" ${STATE.fasting[key] ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div><div class="az-prog" style="margin-top:10px"><i style="width:${Math.min(100, Object.keys(STATE.fasting).filter((k) => STATE.fasting[k] && k >= dateKey(new Date(Date.now() - 30 * 864e5))).length / 30 * 100)}%"></i></div><p class="sk-p">Fasting days logged in the last 30 days.</p></div>
        <div class="card"><div class="sk-h">🤲 Duas</div><div class="ar-sm" style="text-align:right">ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ</div><p class="sk-p">Said when breaking the fast: “The thirst has gone, the veins are moistened and the reward is confirmed, if Allah wills.”</p>
        ${r.day >= 20 ? `<div class="ar-sm" style="text-align:right">اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي</div><p class="sk-p">For the last ten nights: “O Allah, You are Pardoning and love to pardon, so pardon me.”</p>` : ''}</div>
        ${r.day >= 20 ? '<div class="card hx-card"><div class="hx-h">🌙 Last ten nights</div><p class="sk-p">Seek Laylat al-Qadr in the odd nights (21, 23, 25, 27, 29). Reminders are sent on the evenings that may begin those nights (dates follow the calculated Hijri calendar).</p></div>' : ''}`;
    } else {
      const ev = SKX.upcomingEvents(400).find((e) => /First day of Ramadan/.test(e.name));
      html += `<div class="card"><div class="sk-h">🌙 Ramadan</div><p class="sk-p">${ev ? `Ramadan is expected to begin on <b>${ev.d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</b> — in ${ev.i} days.` : 'Ramadan mode turns on automatically during the month.'} During Ramadan you get a suhoor and iftar countdown, daily reminders, a fasting log and last-ten-nights reminders.</p></div>`;
    }
    html += `<div class="card"><div class="row"><span>Ramadan reminders</span><div class="toggle"><input type="checkbox" id="rmOn" ${rm().on ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div><p class="sk-p">Suhoor (45 min before Fajr), iftar (10 min before Maghrib), Taraweeh and last-ten-nights alerts.</p></div>`;
    el.innerHTML = html;
    if ($('#rmFast')) $('#rmFast').onchange = (e) => { STATE.fasting[key] = e.target.checked; save(); };
    $('#rmOn').onchange = (e) => { rm().on = e.target.checked; save(); syncNative(true); };
    if (r) { const tick = () => { const rr = ramState(); if (!$('#rmCd') || !rr) return clearInterval(ramTimer); $('#rmLabel').textContent = rr.label; $('#rmCd').textContent = fmtD(rr.target - new Date()); }; tick(); ramTimer = setInterval(tick, 1000); }
  }

  /* ============================== EXTRA NOTIFICATIONS ============================== */
  function extra3(out) {
    const T0 = (d, t) => new Date(d.getTime() + t * 60000).getTime();
    if (iq().on) out.filter((x) => x.k === 'adhan').forEach((x) => { const key = PRAYER_ORDER.find((p) => PRAYER_LABELS[p] === x.wn), m = key && iq()[key]; if (m > 0) out.push({ t: x.t + m * 60000, title: `🕌 Iqama — ${x.wn}`, body: `It is time for the iqama of ${x.wn}.`, k: 'note' }); });
    const lim = +adh().lim || 0; if (lim) out.filter((x) => x.k === 'adhan').forEach((x) => { x.lim = String(lim); });
    if (rm().on) for (let i = 0; i < 14; i++) {
      const day = new Date(); day.setHours(12, 0, 0, 0); day.setDate(day.getDate() + i); const h = hijri(day); if (h.month !== 9) continue; const T = getTodayTimes(day);
      out.push({ t: T0(T.fajr, -45), title: '🌙 Suhoor time', body: `The fast begins at Fajr (${fmtTime(T.fajr, S().use24h)}). Make your intention and eat something.`, k: 'note' });
      out.push({ t: T0(T.maghrib, -10), title: '🌅 Iftar soon', body: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ', k: 'note' });
      out.push({ t: T0(T.isha, 20), title: '🕌 Taraweeh', body: 'Time for Taraweeh prayer.', k: 'note' });
      if ([20, 22, 24, 26, 28].includes(h.day)) out.push({ t: T0(T.isha, 40), title: '⭐ Seek Laylat al-Qadr', body: 'This night may be one of the odd nights. Recite: اللهم إنك عفو تحب العفو فاعف عني', k: 'note' });
    }
  }

  /* ============================== BACKUP & RESTORE ============================== */
  function backupJson() { const extra = {}; ['skAzkar', 'skAudioBR'].forEach((k) => { const v = localStorage.getItem(k); if (v) extra[k] = v; }); return JSON.stringify({ app: 'dawah', v: 1, t: new Date().toISOString(), state: STATE, extra }); }
  function doBackup() {
    const json = backupJson(), name = `dawah-backup-${dateKey(new Date())}.json`, n = NAT();
    SKX.dialog('Back up your data', `<p class="sk-p">Saves your settings, bookmarks, notes, prayer tracker, Khatm, Hifz and tasbih. ${n ? 'Send it to yourself (WhatsApp, Telegram “Saved Messages”, email, Drive…) so you can restore it on a new phone.' : ''}</p><textarea id="bkTxt" rows="4" readonly style="width:100%;font-size:12px">${esc(json.slice(0, 600))}…</textarea><p class="sk-p">${(json.length / 1024).toFixed(0)} KB</p>`, [
      { label: 'Close' },
      { label: n ? 'Share backup' : 'Download', primary: true, fn: () => { if (n && n.shareText) n.shareText(json); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; a.click(); } S().lastBackup = Date.now(); save(); } }]);
  }
  function doRestore() {
    SKX.dialog('Restore from backup', `<p class="sk-p">Paste the backup text you saved. <b>This replaces the data currently on this phone.</b></p><textarea id="rsTxt" rows="6" style="width:100%" placeholder='{"app":"dawah", …}'></textarea>`, [
      { label: 'Cancel' },
      { label: 'Restore', primary: true, fn: (bd) => {
        let o; try { o = JSON.parse($('#rsTxt', bd).value.trim()); if (o.app !== 'dawah' || !o.state) throw 0; } catch (e) { showToast('That is not a valid Dawah backup'); return false; }
        try { clearTimeout(saveTimer); } catch (e) {}
        window.storage.set('sakeenah-app-data', JSON.stringify(o.state)).then(() => { Object.entries(o.extra || {}).forEach(([k, v]) => localStorage.setItem(k, v)); showToast('Restored — reloading…'); setTimeout(() => location.reload(), 600); });
      } }]);
  }

  /* ============================== PIN LOCK ============================== */
  const sha = async (p) => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dawah:' + p)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); } catch (e) { let h = 5381; for (const c of 'dawah:' + p) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h; } };
  const pinHash = () => localStorage.getItem('skPinH');
  let lockEl = null, hiddenAt = 0;
  function showLock() {
    if (!pinHash() || lockEl) return; let pin = '';
    lockEl = document.createElement('div'); lockEl.id = 'skLock';
    lockEl.innerHTML = `<img src="./icons/logo.png" width="96" height="96" alt=""><div class="lk-t">Enter your PIN</div><div class="lk-dots" id="lkDots"></div><div class="lk-err" id="lkErr"></div><div class="lk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div><button class="lk-forgot" id="lkForgot">Forgot PIN?</button>`;
    document.body.appendChild(lockEl);
    const dots = () => { $('#lkDots').innerHTML = Array.from({ length: Math.max(4, pin.length) }, (_, i) => `<i class="${i < pin.length ? 'f' : ''}"></i>`).join(''); }; dots();
    const tryPin = async () => { if (!pin) return; if (await sha(pin) === pinHash()) { lockEl.remove(); lockEl = null; vib(10); } else { $('#lkErr').textContent = 'Wrong PIN'; pin = ''; dots(); vib([40, 40, 40]); } };
    $$('.lk-pad button', lockEl).forEach((b) => (b.onclick = () => { const k = b.dataset.k; $('#lkErr').textContent = ''; if (k === '⌫') pin = pin.slice(0, -1); else if (k === '✓') return tryPin(); else if (pin.length < 8) pin += k; dots(); if (k !== '⌫' && k !== '✓' && pin.length >= 4) { clearTimeout(lockEl.__t); lockEl.__t = setTimeout(tryPin, 450); } }));
    $('#lkForgot').onclick = () => SKX.dialog('Forgot your PIN?', '<p class="sk-p">The only way to remove the PIN is to <b>erase all data</b> in this app (bookmarks, notes, tracker, settings). Make sure you have a backup.</p>', [{ label: 'Cancel' }, { label: 'Erase & reset', primary: true, fn: () => { try { localStorage.clear(); } catch (e) {} location.reload(); } }]);
  }
  function setPin() {
    const dlg = SKX.dialog(pinHash() ? 'Change PIN' : 'Set a PIN', '<input type="password" inputmode="numeric" id="pn1" maxlength="8" placeholder="New PIN (4–8 digits)"><input type="password" inputmode="numeric" id="pn2" maxlength="8" placeholder="Repeat PIN" style="margin-top:8px"><p class="sk-p">The app asks for this PIN when opened and after being in the background for a minute.</p>', [
      { label: 'Cancel' },
      { label: 'Save', primary: true, fn: async (bd) => { const a = $('#pn1', bd).value, b = $('#pn2', bd).value; if (!/^\d{4,8}$/.test(a) || a !== b) { showToast('Use 4–8 digits and repeat the same PIN'); return false; } localStorage.setItem('skPinH', await sha(a)); showToast('PIN set'); renderSecurityRow(); dlg.close(); return true; } }]);
  }
  function removePin() { SKX.dialog('Remove PIN?', '<p class="sk-p">The app will open without a PIN.</p>', [{ label: 'Keep' }, { label: 'Remove', primary: true, fn: () => { localStorage.removeItem('skPinH'); renderSecurityRow(); showToast('PIN removed'); } }]); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (pinHash() && hiddenAt && Date.now() - hiddenAt > 60000) showLock(); });
  if (pinHash()) { if (document.body) showLock(); else document.addEventListener('DOMContentLoaded', showLock); }

  /* ============================== INVITE CARD (QR) ============================== */
  async function makeInvite(link) {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    try { await Promise.all([document.fonts.load('800 80px Onest', 'Ab'), document.fonts.load('60px Amiri', 'دعوة')]); } catch (e) {}
    let gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0B0B0C'); gr.addColorStop(1, '#1A1A1D'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W / 2, 200, 0, W / 2, 200, 800); gr.addColorStop(0, 'rgba(238,69,40,.35)'); gr.addColorStop(1, 'rgba(238,69,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(238,69,40,.6)'; g.lineWidth = 3; g.strokeRect(44, 44, W - 88, H - 88);
    try { const im = new Image(); im.src = './icons/logo.png'; await im.decode(); g.save(); g.beginPath(); g.arc(W / 2, 220, 130, 0, 7); g.clip(); g.drawImage(im, W / 2 - 130, 90, 260, 260); g.restore(); } catch (e) {}
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 92px Onest, sans-serif'; g.fillText('Dawah', W / 2, 470); g.fillStyle = '#FF6A4A'; g.font = '70px Amiri, serif'; g.fillText('دعوة', W / 2, 545);
    g.fillStyle = '#D9D8D4'; g.font = '34px Onest, sans-serif'; g.fillText('Prayer times · Adhan · Qur’an · Tafsir · Azkar', W / 2, 615);
    const q = qrcode(0, 'M'); q.addData(link); q.make(); const n = q.getModuleCount(), P = 560, cell = Math.floor(P / (n + 2)), size = cell * (n + 2), x0 = (W - size) / 2, y0 = 670;
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x0 - 20, y0 - 20, size + 40, size + 40, 30) : g.rect(x0 - 20, y0 - 20, size + 40, size + 40); g.fill();
    g.fillStyle = '#0B0B0C'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x0 + (k + 1) * cell, y0 + (r + 1) * cell, cell, cell);
    g.fillStyle = '#FF6A4A'; g.font = '700 36px Onest, sans-serif'; g.fillText('Scan to get the app', W / 2, y0 + size + 90);
    g.fillStyle = '#9B9A97'; g.font = '28px Onest, sans-serif'; let l = link.replace(/^https?:\/\//, ''); if (l.length > 48) l = l.slice(0, 45) + '…'; g.fillText(l, W / 2, y0 + size + 140);
    return c.toDataURL('image/png');
  }
  async function shareDataUrl(url, caption, name) {
    const n = NAT(); if (n && n.shareImage) { if (n.shareImage(url.split(',')[1], caption)) return; if (n.shareText) { n.shareText(caption); return; } }
    const blob = await (await fetch(url)).blob(), file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: caption }); return; }
    SKX.dialog('Share', `<img src="${url}" style="width:100%;border-radius:14px"><a class="btn primary" style="display:block;text-align:center;margin-top:10px" download="${name}" href="${url}">⬇ Download image</a>`, [{ label: 'Close' }]);
  }
  function inviteFlow() {
    const link = (S().appLink || '').trim();
    if (!/^https?:\/\/\S+/i.test(link)) {
      const d = SKX.dialog('Invite friends', '<p class="sk-p">Paste the link where people can download the app (for example your website page). A QR code will be added to the invitation card.</p><input type="url" id="ivLink" placeholder="https://…" style="width:100%">', [{ label: 'Cancel' }, { label: 'Create card', primary: true, fn: (bd) => { const v = $('#ivLink', bd).value.trim(); if (!/^https?:\/\/\S+/i.test(v)) { showToast('Enter a full link starting with https://'); return false; } S().appLink = v; save(); setTimeout(inviteFlow, 100); } }]);
      return;
    }
    showToast('Preparing card…'); makeInvite(link).then((url) => shareDataUrl(url, `Get the Dawah app: ${link}`, 'dawah-invite.png')).catch(() => showToast('Could not create the card'));
  }

  /* ============================== NEW TO ISLAM · QUESTIONS ============================== */
  const lr = { tab: 'guide', lang: null };
  async function makeTextCard(title, body, foot, isUr) {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    try { await Promise.all([document.fonts.load('700 40px Onest', 'Ab'), document.fonts.load('30px "Noto Nastaliq Urdu"', 'ابت')]); } catch (e) {}
    let gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0B0B0C'); gr.addColorStop(1, '#1A1A1D'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W / 2, 0, 0, W / 2, 0, 900); gr.addColorStop(0, 'rgba(238,69,40,.30)'); gr.addColorStop(1, 'rgba(238,69,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(238,69,40,.6)'; g.lineWidth = 3; g.strokeRect(44, 44, W - 88, H - 88);
    try { const im = new Image(); im.src = './icons/logo.png'; await im.decode(); g.save(); g.beginPath(); g.arc(W / 2, 128, 60, 0, 7); g.clip(); g.drawImage(im, W / 2 - 60, 68, 120, 120); g.restore(); } catch (e) {}
    g.textAlign = 'center'; g.direction = isUr ? 'rtl' : 'ltr';
    const fam = isUr ? '"Noto Nastaliq Urdu", serif' : 'Onest, sans-serif', wrap = (t, mw) => { const o = []; let cur = ''; t.split(/\s+/).forEach((w) => { const x = cur ? cur + ' ' + w : w; if (g.measureText(x).width > mw && cur) { o.push(cur); cur = w; } else cur = x; }); if (cur) o.push(cur); return o; };
    let best = null; for (let ts = 56; ts >= 34 && !best; ts -= 2) { g.font = `800 ${ts}px ${fam}`; const tl = wrap(title, W - 200), tlh = ts * (isUr ? 1.9 : 1.25);
      for (let bs = 40; bs >= 22; bs -= 2) { g.font = `${bs}px ${fam}`; const bl = body.split('\n').flatMap((p) => wrap(p, W - 220)), blh = bs * (isUr ? 2.1 : 1.5); if (tl.length * tlh + 50 + bl.length * blh <= 800) { best = { ts, tl, tlh, bs, bl, blh }; break; } } }
    if (!best) { g.font = '800 34px ' + fam; const tl = wrap(title, W - 200); g.font = '22px ' + fam; best = { ts: 34, tl, tlh: 50, bs: 22, bl: body.split('\n').flatMap((p) => wrap(p, W - 220)), blh: 34 }; }
    let y = 250; g.fillStyle = '#FF6A4A'; g.font = `800 ${best.ts}px ${fam}`; best.tl.forEach((l) => { y += best.tlh; g.fillText(l, W / 2, y); }); y += 24;
    g.strokeStyle = 'rgba(238,69,40,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - 70, y); g.lineTo(W / 2 + 70, y); g.stroke(); y += 20;
    g.fillStyle = '#F2F1EE'; g.font = `${best.bs}px ${fam}`; best.bl.forEach((l) => { y += best.blh; g.fillText(l, W / 2, y); });
    if (foot) { g.direction = 'ltr'; g.fillStyle = '#FF6A4A'; g.font = '600 32px Onest, sans-serif'; g.fillText(foot, W / 2, H - 110); }
    return c.toDataURL('image/png');
  }
  async function renderLearn() {
    const el = makeTab('learn', 'New to Islam'); const d = await jget('./data/learn.json'); const L = lr.lang || (S().ui === 'ur' || S().translationLang === 'ur' ? 'ur' : 'en'), ur = L === 'ur';
    let html = `${back('home')}<div class="subtabs"><button class="subtab ${lr.tab === 'guide' ? 'active' : ''}" data-t="guide">${ur ? 'اسلام سیکھیں' : 'Learn the basics'}</button><button class="subtab ${lr.tab === 'qa' ? 'active' : ''}" data-t="qa">${ur ? 'عام سوالات' : 'Common questions'}</button><span style="flex:1"></span><button class="chip ${!ur ? 'active' : ''}" data-l="en">EN</button><button class="chip ${ur ? 'active' : ''}" data-l="ur">اردو</button></div>`;
    if (lr.tab === 'guide') html += d.guide.map((g, i) => { const t = g[L]; return `<div class="card ln" data-i="${i}"><div class="ln-h"><b ${ur ? 'dir="rtl"' : ''}>${esc(t.t)}</b><span>⌄</span></div><div class="ln-b ${ur ? 'ur-text' : ''}" ${ur ? 'dir="rtl"' : ''} style="display:none;white-space:pre-line">${g.ar ? `<div class="ar-sm" style="text-align:center;direction:rtl;white-space:normal">${g.ar}</div>` : ''}${esc(t.b)}</div></div>`; }).join('');
    else html += d.qa.map((q, i) => { const t = ur ? q.ur : q; return `<div class="card ln" data-i="${i}"><div class="ln-h"><b ${ur ? 'dir="rtl"' : ''}>${esc(t.q)}</b><span>⌄</span></div><div class="ln-b" style="display:none"><div class="${ur ? 'ur-text' : ''}" ${ur ? 'dir="rtl"' : ''}>${esc(t.a)}</div><div class="chips" style="margin:10px 0 4px">${q.ref.map(([s, a]) => `<button class="chip" data-r="${s}:${a}">${s}:${a}</button>`).join('')}</div><div class="row-btns"><button class="btn" data-sh="${i}">⤴ Share as card</button></div></div></div>`; }).join('');
    html += `<p class="sk-p" style="text-align:center;margin:12px">${esc(d.review)}</p>`; el.innerHTML = html;
    $$('[data-t]', el).forEach((b) => (b.onclick = () => { lr.tab = b.dataset.t; renderLearn(); })); $$('[data-l]', el).forEach((b) => (b.onclick = () => { lr.lang = b.dataset.l; renderLearn(); }));
    $$('.ln-h', el).forEach((h) => (h.onclick = () => { const b = h.nextElementSibling; b.style.display = b.style.display === 'none' ? 'block' : 'none'; }));
    $$('[data-r]', el).forEach((b) => (b.onclick = () => { const [s, a] = b.dataset.r.split(':').map(Number); openSurahAt(s, a); }));
    $$('[data-sh]', el).forEach((b) => (b.onclick = async (e) => { e.stopPropagation(); const q = d.qa[+b.dataset.sh], t = ur ? q.ur : q; const refs = q.ref.length ? q.ref.map(([s, a]) => `${sName(s)} ${s}:${a}`).join(' · ') : ''; try { const url = await makeTextCard(t.q, t.a, refs, ur); await shareDataUrl(url, `${t.q}\n\n${t.a}`, 'dawah-qa.png'); } catch (x) { NAT() && NAT().shareText && NAT().shareText(`${t.q}\n\n${t.a}`); } }));
  }

  /* ============================== SETTINGS ============================== */
  function renderSecurityRow() { const b = $('#skPinBtns'); if (!b) return; b.innerHTML = pinHash() ? '<button class="btn" id="pnChg">Change PIN</button><button class="btn" id="pnRm">Remove PIN</button>' : '<button class="btn primary" id="pnSet">Set a PIN</button>'; if ($('#pnSet')) $('#pnSet').onclick = setPin; if ($('#pnChg')) $('#pnChg').onclick = setPin; if ($('#pnRm')) $('#pnRm').onclick = removePin; $('#pnSt').textContent = pinHash() ? '🔒 App lock is on' : 'App lock is off'; }
  function injectSettings() {
    const anchor = $$('#settingsModal label.field').find((l) => /^Reading$/.test(l.textContent.trim())); if (!anchor || $('#skGeneral')) return;
    const names = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
    const stp = (grp, k, v, min, max) => `<div class="stp" data-g="${grp}" data-k="${k}" data-min="${min}" data-max="${max}"><button data-d="-1">−</button><b>${v}</b><button data-d="1">+</button></div>`;
    const wrap = document.createElement('div');
    wrap.innerHTML = `<label class="field" style="margin-top:0;">Language &amp; privacy</label><div class="card" id="skGeneral" style="margin-bottom:12px;"><label class="field" style="margin-top:0;">App language</label><select id="uiLang"><option value="en">English</option><option value="ur">اردو (Urdu)</option></select>
        <div class="row" style="margin-top:14px;"><span style="font-size:13px;" id="pnSt"></span></div><div class="row-btns" id="skPinBtns"></div></div>
      <label class="field">Prayer times — adjust &amp; iqama</label><div class="card" id="skAdj" style="margin-bottom:12px;"><p class="sk-p" style="margin-bottom:8px">Match your local masjid: shift each prayer by minutes (−30 to +30).</p>
        ${Object.keys(names).map((k) => `<div class="adj-row"><span>${names[k]}</span>${stp('adj', k, adj()[k], -30, 30)}</div>`).join('')}
        <div class="row" style="margin-top:14px;"><span style="font-size:13px;">Show iqama time &amp; remind me</span><div class="toggle"><input type="checkbox" id="iqOn" ${iq().on ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div>
        <p class="sk-p">Minutes after the adhan:</p>${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => `<div class="adj-row"><span>${names[k]}</span>${stp('iq', k, iq()[k], 0, 60)}</div>`).join('')}</div>
      <label class="field">Adhan length</label><div class="card" style="margin-bottom:12px;"><select id="adLim"><option value="0">Play the full adhan</option><option value="30">First 30 seconds</option><option value="60">First 60 seconds</option><option value="90">First 90 seconds</option></select></div>
      <label class="field">Ramadan</label><div class="card" style="margin-bottom:12px;"><div class="row"><span style="font-size:13px;">Suhoor, iftar &amp; Taraweeh reminders</span><div class="toggle"><input type="checkbox" id="rmOn2" ${rm().on ? 'checked' : ''}><span class="track"></span><span class="knob"></span></div></div></div>
      <label class="field">Backup &amp; share</label><div class="card" style="margin-bottom:12px;"><div class="row-btns"><button class="btn primary" id="bkNow">Back up</button><button class="btn" id="bkRestore">Restore</button></div><p class="sk-p">${S().lastBackup ? 'Last backup: ' + new Date(S().lastBackup).toLocaleDateString() : 'No backup yet — your data is only on this phone.'}</p>
        <label class="field">App link (for the invite card &amp; QR code)</label><input type="url" id="appLink" placeholder="https://…" value="${esc(S().appLink || '')}"><div class="row-btns"><button class="btn" id="ivNow">Create invite card</button></div></div>`;
    while (wrap.firstChild) anchor.parentNode.insertBefore(wrap.firstChild, anchor);
    renderSecurityRow(); $('#uiLang').value = S().ui || 'en'; $('#adLim').value = String(adh().lim || 0);
    $('#uiLang').onchange = (e) => { S().ui = e.target.value; save(); window.SKI18N && SKI18N.set(S().ui); };
    $('#adLim').onchange = (e) => { adh().lim = +e.target.value; save(); syncNative(true); };
    $('#iqOn').onchange = (e) => { iq().on = e.target.checked; save(); renderHome(); syncNative(true); };
    $('#rmOn2').onchange = (e) => { rm().on = e.target.checked; save(); syncNative(true); };
    $('#bkNow').onclick = doBackup; $('#bkRestore').onclick = doRestore; $('#ivNow').onclick = () => { const v = $('#appLink').value.trim(); if (v) { S().appLink = v; save(); } inviteFlow(); };
    $('#appLink').onchange = (e) => { S().appLink = e.target.value.trim(); save(); };
    $$('.stp').forEach((s) => $$('button', s).forEach((b) => (b.onclick = () => { const g = s.dataset.g, k = s.dataset.k, cur = (g === 'adj' ? adj() : iq())[k], nv = Math.max(+s.dataset.min, Math.min(+s.dataset.max, cur + (+b.dataset.d))); (g === 'adj' ? adj() : iq())[k] = nv; $('b', s).textContent = nv; save(); renderHome(); syncNative(true); })));
    window.SKI18N && SKI18N.refresh();
  }

  /* ============================== ENTRY POINTS + STYLE ============================== */
  const R3 = { ramadan: renderRamadan, learn: renderLearn };
  const TITLES = { ramadan: 'Ramadan', learn: 'New to Islam' };
  function addTiles() {
    const grid = $('#moreSheet .sheet-grid'); if (!grid || grid.__f3) return; grid.__f3 = 1; const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    [['ramadan', 'Ramadan', '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'], ['learn', 'New to Islam', '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>'], ['invite', 'Invite friends', '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M8 7l4-4 4 4"/>'], ['backup', 'Backup', '<path d="M12 3v12M8 11l4 4 4-4M5 21h14"/>']].forEach(([go, label, p]) => {
      const b = document.createElement('button'); b.className = 'tile'; b.dataset.go = go; b.innerHTML = ic(p) + label;
      b.onclick = () => { $('#moreSheet').classList.remove('open'); if (go === 'invite') inviteFlow(); else if (go === 'backup') doBackup(); else setTab(go); }; grid.appendChild(b);
    });
  }
  const CSS = `
  .ln-h{ display:flex; justify-content:space-between; align-items:center; gap:10px; cursor:pointer; } .ln-h b{ font:700 15px 'Onest',sans-serif; } .ln-h span{ color:var(--accent-bright); } .ln-b{ margin-top:10px; font-size:14.5px; line-height:1.7; color:var(--text-dim); }
  .stp{ display:flex; align-items:center; gap:10px; } .stp button{ width:34px; height:34px; border-radius:50%; border:1px solid var(--border); background:var(--bg); color:var(--text); font-size:18px; padding:0; } .stp b{ min-width:34px; text-align:center; font:600 14px 'IBM Plex Mono',monospace; } .adj-row{ display:flex; justify-content:space-between; align-items:center; padding:7px 0; border-bottom:1px solid var(--border); font-size:14px; } .adj-row:last-child{ border-bottom:none; }
  .ptime-row .iq{ display:block; font:500 12px 'Onest',sans-serif; color:var(--text-dim); margin-top:2px; text-align:right; }
  #skLock{ position:fixed; inset:0; z-index:500; background:#000; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; padding:24px; } #skLock img{ border-radius:50%; box-shadow:0 0 50px rgba(238,69,40,.4); } .lk-t{ font:800 20px 'Onest',sans-serif; color:#fff; }
  .lk-dots{ display:flex; gap:12px; height:16px; } .lk-dots i{ width:14px; height:14px; border-radius:50%; border:2px solid #FF6A4A; } .lk-dots i.f{ background:#FF6A4A; } .lk-err{ color:#ff5a4a; height:18px; font-size:13px; }
  .lk-pad{ display:grid; grid-template-columns:repeat(3,76px); gap:12px; } .lk-pad button{ height:62px; border-radius:20px; border:1px solid #2B2C2E; background:#141416; color:#fff; font:700 22px 'Onest',sans-serif; } .lk-pad button:active{ background:#EE4528; } .lk-forgot{ background:none; border:none; color:#9B9A97; font-size:13px; text-decoration:underline; }
  `;
  function init() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const prev = window.setTab; window.setTab = function (t) { if (!document.getElementById('tab-' + t) && R3[t]) makeTab(t, TITLES[t]); prev(t); if (R3[t]) { try { R3[t](); } catch (e) { console.error(e); } } };
    Object.assign(TAB_TITLES, TITLES);
    addTiles(); setTimeout(addTiles, 1200);
    const oe = SKX.extra; SKX.extra = function (out, now) { oe(out, now); extra3(out, now); };
    const os = SKX.sig; SKX.sig = () => os() + JSON.stringify([S().adj, S().iq, S().ram, (S().adhan || {}).lim]);
    const oh = SKX.homeExtras; SKX.homeExtras = async function () { await oh(); const box = $('#homeExtras'), r = ramState(); if (box && r) { const d = document.createElement('div'); d.className = 'card hx-card'; d.style.cursor = 'pointer'; d.innerHTML = `<div class="hx-h">🌙 Ramadan · day ${r.day}</div><div class="sk-p">${r.label} <b style="color:var(--accent-bright)">${fmtD(r.target - new Date())}</b></div>`; d.onclick = () => setTab('ramadan'); box.insertBefore(d, box.firstChild); } annotateIqama(); };
    const sb = $('#settingsBtn'); if (sb) sb.addEventListener('click', () => setTimeout(injectSettings, 120));
    const t = setInterval(() => { if ($$('#settingsModal label.field').some((l) => /^Reading$/.test(l.textContent.trim()))) { injectSettings(); clearInterval(t); } }, 400); setTimeout(() => clearInterval(t), 8000);
  }
  Object.assign(window.SKX, { makeInvite, makeTextCard, inviteFlow, doBackup, backupJson, showLock, ramState });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
