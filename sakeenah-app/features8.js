/* features8.js — professional shell: reader-first home, hamburger drawer with Dashboard + every tool */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const P = {
    dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    mushaf: '<path d="M4 5c3-1.5 6-1.5 8 0v14c-2-1.5-5-1.5-8 0V5z"/><path d="M20 5c-3-1.5-6-1.5-8 0v14c2-1.5 5-1.5 8 0V5z"/>',
    surahs: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    finder: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    recite: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    hifz: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M7 11v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5"/>',
    bookmarks: '<path d="M6 3h12v18l-6-4-6 4z"/>', khatm: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    prayer: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', qibla: '<circle cx="12" cy="12" r="9"/><path d="M12 12l4-6-6 2z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', ramadan: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15h6"/>',
    azkar: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>', tasbih: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
    hisn: '<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/>', nawawi: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 8h6M9 12h6"/>',
    names: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3"/>',
    learn: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 12v4c0 1.5 2.2 3 5 3s5-1.5 5-3v-4"/>', zakat: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    progress: '<path d="M4 19V10M11 19V4M18 19v-7"/>', backup: '<path d="M12 3v12M8 11l4 4 4-4M5 21h14"/>', invite: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M8 7l4-4 4 4"/>',
    theme: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
  };
  const GROUPS = [
    ['Qur’an', [['mushaf', 'Mushaf reader'], ['surahs', 'Surahs & Juz'], ['finder', 'Ayah Finder'], ['recite', 'Recite & check'], ['hifz', 'Hifz tracker'], ['bookmarks', 'Bookmarks & notes'], ['khatm', 'Khatm planner']]],
    ['Prayer & time', [['prayer', 'Prayer times'], ['qibla', 'Qibla'], ['calendar', 'Calendar'], ['ramadan', 'Ramadan'], ['events', 'Islamic events']]],
    ['Remembrance', [['azkar', 'Azkar'], ['tasbih', 'Tasbih'], ['hisn', 'Hisn duas'], ['nawawi', '40 Hadith'], ['names', '99 Names']]],
    ['Learn & tools', [['learn', 'New to Islam'], ['zakat', 'Zakat calculator'], ['progress', 'Progress & stats']]],
    ['App', [['backup', 'Backup'], ['invite', 'Invite friends'], ['theme', 'Dark / Light'], ['settings', 'Settings']]]
  ];
  let drawer, cur = 'mushaf';

  function go(k) {
    close();
    setTimeout(() => {
      if (k === 'settings') return $('#settingsBtn').click();
      if (k === 'invite') return window.SKX && SKX.inviteFlow && SKX.inviteFlow();
      if (k === 'backup') return window.SKX && SKX.doBackup && SKX.doBackup();
      if (k === 'theme') return $('#themeToggleBtn').click();
      if (k === 'dash') return setTab('home');
      if (k === 'surahs') { setTab('quran'); const b = $('.subtab[data-sub="quran-surahs"]'); if (b) b.click(); return; }
      if (k === 'finder') { setTab('quran'); const b = $('.subtab[data-sub="quran-ayahbot"]'); if (b) b.click(); return; }
      setTab(k);
    }, 120);
  }
  function build() {
    drawer = document.createElement('div'); drawer.id = 'skDrawer'; drawer.className = 'sheet-backdrop';
    drawer.innerHTML = `<aside class="dr-panel" role="dialog" aria-label="Menu">
      <div class="dr-head"><img src="./icons/logo.png" alt=""><div><b>Dawah</b><small id="drDate">—</small></div></div>
      <div class="dr-scroll">
        <button class="dr-dash" data-k="dash">${ic(P.dash)}<span><b>Dashboard</b><small>Today, prayer times &amp; progress</small></span></button>
        ${GROUPS.map(([h, it]) => `<div class="dr-h">${h}</div>${it.map(([k, l]) => `<button class="dr-it" data-k="${k}">${ic(P[k])}<span>${l}</span></button>`).join('')}`).join('')}
      </div></aside>`;
    document.body.appendChild(drawer);
    drawer.addEventListener('click', (e) => { if (e.target === drawer) close(); const b = e.target.closest('[data-k]'); if (b) go(b.dataset.k); });
    let x0 = null; drawer.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    drawer.addEventListener('touchend', (e) => { if (x0 != null && e.changedTouches[0].clientX - x0 < -60) close(); x0 = null; }, { passive: true });
  }
  function open() { const d = $('#hijriDateTop'); if ($('#drDate') && d) $('#drDate').textContent = d.textContent; drawer.classList.add('open'); requestAnimationFrame(() => drawer.classList.add('in')); }
  function close() { drawer.classList.remove('in'); drawer.classList.remove('open'); }

  function shell() {
    const left = $('.ab-left'); if (!left || $('#hamBtn')) return;
    const ham = document.createElement('button'); ham.id = 'hamBtn'; ham.className = 'iconbtn'; ham.setAttribute('aria-label', 'Menu');
    ham.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    left.prepend(ham); ham.onclick = (e) => { e.stopPropagation(); open(); };
    const logo = $('.ab-logo'); if (logo) logo.remove();
    const acts = $('.ab-actions'), th = $('#themeToggleBtn'); if (th) th.style.display = 'none';
    document.body.classList.add('sk-pro');
  }
  function homeIsReader() {
    // open on the reader (last page) instead of the dashboard; dashboard lives in the menu
    const fr = window.SKX && SKX.hm; setTimeout(() => { try { if (STATE && !window.__skOpened) { window.__skOpened = 1; setTab('mushaf'); } } catch (e) {} }, 60);
  }
  function mic() {
    // quick access: mic on the Surah/Quran screens opens the reader and starts listening
    const f = document.getElementById('micFab'); if (!f) return;
  }
  function init() {
    build(); shell(); homeIsReader();
    const sp = window.setTab; window.setTab = function (t) { cur = t; document.body.dataset.tab = t; const r = sp.apply(this, arguments); return r; };
    $$('.sidenav,.bottomnav').forEach((n) => n.remove());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
  window.SKX = window.SKX || {}; SKX.openMenu = open;
})();
