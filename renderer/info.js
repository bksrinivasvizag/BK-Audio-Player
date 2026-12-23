// ⓘ help. Two kinds:
//   a small ⓘ beside a title, a tick box or a list — the long words that used to stand on the page are behind it;
//   an ⓘ in the corner of every sub-window — what can be done in that window, and what its options do
//     (the words: help/window-help.js).
// It works in the player's own page and in the windows of their own (Settings, YouTube, Timeline, Recorder, mini
// player): a dialog moves from one document to another, so everything is made in, and listens on, the document the
// icon is in at that moment.
(function () {
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5" stroke-width="2.2"/><circle cx="12" cy="7.6" r="1.4" fill="currentColor" stroke="none"/></svg>';
  const CORNER_TIP = 'What you can do in this window, and how its options work';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let open = null;                       // the box on screen: { box, btn, win, pinned, undo: [] }

  // one line each: "# Heading", "**Name** — what it does.", or a paragraph. (Text only: never read as HTML.)
  function fill(box, text, doc) {
    for (const raw of String(text).split('\n')) {
      const line = raw.trim(); if (!line) continue;
      const el = doc.createElement('div'), opt = /^\*\*(.+?)\*\*\s*(.*)$/.exec(line);
      if (line.startsWith('# ')) { el.className = 'info-h'; el.textContent = line.slice(2); }
      else {
        el.className = 'info-line';
        if (opt) { const b = doc.createElement('b'); b.textContent = opt[1]; el.append(b, ' ' + opt[2]); }
        else el.textContent = line;
      }
      box.append(el);
    }
  }

  function close() {
    const p = open; if (!p) return;
    open = null;
    for (const f of p.undo) { try { f(); } catch {} }        // (the window may be gone)
    try { p.box.remove(); p.btn.classList.remove('on'); p.btn.setAttribute('aria-expanded', 'false'); } catch {}
    if (p.grown) { try { window.api.miniTall(false); setTimeout(() => { p.win.infoGrown = false; }, 600); } catch {} }
  }

  function place(btn, box, win, corner) {
    const W = win.innerWidth, H = win.innerHeight, edge = 8, gap = 4, r = btn.getBoundingClientRect();
    if (corner) {
      // at most 70 % of the screen (240 to 640 px), and never past the window: it scrolls inside
      const want = clamp(Math.round(0.7 * win.screen.availHeight), 240, 640);
      box.style.width = Math.min(470, W - 2 * edge) + 'px';
      let top = r.bottom + gap;
      const covers = H - top - edge < 200;                   // a low window: over the whole of it, with its own ✕
      if (covers) top = 4;
      box.classList.toggle('covers', covers);
      box.style.maxHeight = Math.min(want, H - top - (covers ? 4 : edge)) + 'px';
      box.style.left = clamp(r.right - box.offsetWidth, edge, Math.max(edge, W - box.offsetWidth - edge)) + 'px';
      box.style.top = top + 'px';
    } else {
      box.style.maxWidth = Math.min(426, W - 2 * edge) + 'px';      // (400 px of words)
      box.style.maxHeight = (H - 2 * edge) + 'px';
      const w = box.offsetWidth, h = box.offsetHeight;
      let top = r.bottom + gap;
      if (top + h > H - edge) top = Math.max(edge, r.top - gap - h);
      box.style.left = clamp(r.left, edge, Math.max(edge, W - w - edge)) + 'px';
      box.style.top = top + 'px';
    }
  }

  function show(btn, { title, text, corner, pinned }) {
    close();
    const doc = btn.ownerDocument, win = doc.defaultView;
    const box = doc.createElement('div');
    box.className = corner ? 'info-pop info-page' : 'info-pop';
    box.setAttribute('role', corner ? 'dialog' : 'tooltip');
    if (corner) {
      box.setAttribute('aria-label', `Help: ${title}`);
      const x = doc.createElement('button'); x.type = 'button'; x.className = 'info-x'; x.title = 'Close the help'; x.textContent = '✕'; x.onclick = close;
      const h = doc.createElement('div'); h.className = 'info-title'; h.textContent = title;
      box.append(x, h);
    }
    fill(box, text, doc);
    (doc.getElementById('app') || doc.body).append(box);     // (inside #app: the theme's colours and the text size)
    const p = open = { box, btn, win, pinned, undo: [] };
    btn.classList.add('on'); btn.setAttribute('aria-expanded', 'true');
    const on = (target, type, fn) => { target.addEventListener(type, fn, true); p.undo.push(() => target.removeEventListener(type, fn, true)); };
    const inside = (t) => !!t && (box.contains(t) || btn.contains(t));
    on(win, 'pointerdown', (e) => {
      if (inside(e.target) || !open || !open.pinned) return;
      close();
      // a click on the dark surround of a dialog closes the help only, not the dialog under it
      if (e.target.classList && e.target.classList.contains('modal')) {
        const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        win.addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => win.removeEventListener('click', eat, true), 800);
      }
    });
    on(win, 'keydown', (e) => {                              // Esc closes the help first; a second Esc the window
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopImmediatePropagation(); close();
    });
    on(win, 'resize', () => place(btn, box, win, corner));
    if (!corner) on(win, 'wheel', (e) => { if (!inside(e.target)) close(); });
    // the dialog was closed, moved to another window, or the view changed: the help goes with it
    const watch = setInterval(() => { if (win.closed || !btn.isConnected || btn.ownerDocument !== doc || !btn.getClientRects().length) close(); }, 150);
    p.undo.push(() => clearInterval(watch));
    // a very low window (the mini player) is made taller while its help is open (the main process does it: it knows
    // the window's real size and place)
    if (corner && win.innerHeight < 160 && window.api && window.api.miniTall) { p.grown = win.infoGrown = true; window.api.miniTall(true); }
    place(btn, box, win, corner);
  }

  function button(doc, cls) {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = `icon-btn ${cls}`; b.innerHTML = ICON;
    b.setAttribute('aria-expanded', 'false');
    return b;
  }

  // the small ⓘ. words(): what it says now
  function small(doc, words) {
    const b = button(doc, 'info-i'); b.setAttribute('aria-label', 'What this does');
    b.title = '';                                            // (not the tooltip of the row it stands on)
    let soon = 0, gone = 0;
    const stop = () => { clearTimeout(soon); clearTimeout(gone); };
    b.addEventListener('mouseenter', () => {
      if (open && open.btn === b) return;
      stop();
      soon = setTimeout(() => {
        if (open && open.pinned) return;                     // (another box is kept open: leave it)
        show(b, { text: words(), pinned: false });
        gone = setTimeout(() => { if (open && open.btn === b && !open.pinned) close(); }, 60000);
      }, 250);
    });
    b.addEventListener('mouseleave', () => { stop(); if (open && open.btn === b && !open.pinned) close(); });
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation(); stop();
      if (open && open.btn === b && open.pinned) close();
      else show(b, { text: words(), pinned: true });
    });
    return b;
  }

  // the ⓘ in the corner of a window. get() → { title, text } (a window with several views says which one is up)
  function corner(doc, get) {
    const b = button(doc, 'info-corner');
    b.tabIndex = -1; b.title = CORNER_TIP; b.setAttribute('aria-label', 'Help for this window');
    b.addEventListener('pointerdown', (e) => e.preventDefault());       // (the box being typed in keeps the focus)
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (open && open.btn === b) { close(); return; }
      const w = get();
      if (w) show(b, { title: w.title, text: w.text, corner: true, pinned: true });
    });
    return b;
  }

  const help = (key, title) => { const h = (window.WINDOW_HELP || {})[key]; return h ? { title: title || h.title, text: h.text } : null; };

  // ---- the dialogs inside the player's page ----
  const textOf = (el) => (el ? [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '');
  const schedView = () => (!document.getElementById('schedModal') ? null
    : [['#schedLogView', 'schedLog'], ['#schedEditView', 'schedEdit'], ['#recSchedEditView', 'recSchedEdit']]);
  function addToDialogs() {
    const keys = { settingsModal: 'settings', playlistModal: 'playlists', cueCardModal: 'cueCard', plPickModal: 'plPick', ytModal: 'youtube',
      folderModal: 'folder', timingModal: 'timing', stopAtModal: 'stopAt', pinModal: 'pin', atModal: 'at', schedModal: 'sched' };
    for (const [id, key] of Object.entries(keys)) {
      const modal = document.getElementById(id); if (!modal) continue;
      const dialog = modal.querySelector('.dialog'), hdr = dialog.querySelector('.dlg-hdr'), x = hdr && hdr.querySelector('[data-close]');
      if (!x) continue;
      let k = () => key;
      if (id === 'schedModal') {
        const views = schedView().map(([sel, name]) => [dialog.querySelector(sel), name]);
        k = () => (views.find(([el]) => el && !el.hidden) || [null, 'sched'])[1];
      }
      const get = () => help(k(), textOf(hdr.querySelector(':scope > span')));
      const end = document.createElement('span'); end.className = 'hdr-end';
      x.before(end); end.append(corner(document, get), x);
      // Settings and YouTube open as windows of their own, where the dialog's title bar is not shown
      const row = id === 'settingsModal' ? dialog.querySelector('#setFind') : id === 'ytModal' ? dialog.querySelector('.yt-add-row') : null;
      if (row) { const c = corner(document, get); c.classList.add('own-window'); row.append(c); }
    }
  }

  // ---- long lines behind a small ⓘ ----
  // <div class="set-note" data-info="where">words</div>: the line is not shown; an ⓘ at "where" says it. "where" is a
  // selector, or "sec:Name" for a section of Settings. Several lines may share one ⓘ.
  function addSmall() {
    const groups = new Map();
    for (const note of document.querySelectorAll('[data-info]')) {
      const where = note.dataset.info;
      if (!groups.has(where)) groups.set(where, []);
      groups.get(where).push(note);
    }
    for (const [where, notes] of groups) {
      const at = where.startsWith('sec:')
        ? document.querySelector(`.set-sec[data-sec="${where.slice(4)}"] .set-sec-head > span`)
        : document.querySelector(where);
      if (!at) continue;                                     // (no place for the ⓘ: the line stays on the page)
      const shown = () => notes.filter(n => !n.hidden && n.textContent.trim());
      const line = (n) => {
        const t = n.textContent.replace(/\s+/g, ' ').trim(), lead = n.firstChild;
        return lead && lead.nodeName === 'B' ? `**${lead.textContent}** ${t.slice(lead.textContent.length).trim()}` : t;
      };
      const b = small(at.ownerDocument, () => shown().map(line).join('\n'));
      at.append(b);
      for (const n of notes) { n.classList.add('info-gone'); n.infoBtn = b; }
      // a line the app fills in later, shows or hides (the log's legend): its ⓘ follows
      const sync = () => { b.hidden = !shown().length; };
      for (const n of notes) new MutationObserver(sync).observe(n, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
      sync();
    }
  }

  addToDialogs();
  addSmall();
  window.InfoHelp = { close, corner: (doc, key) => corner(doc, () => help(typeof key === 'function' ? key() : key)) };
})();
