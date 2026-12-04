// LiUNA Local 5251: menus, search, photo slider, calendar, photo viewer, archive filter, forms. No framework.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement, mm = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SVG = function (d) { return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + d + '</svg>'; };
  var PLAY = SVG('<path d="M7 4.5v15l12.5-7.5z"/>'), PAUSE = SVG('<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>');
  function face(b, icon, word) { $('.ico', b).innerHTML = icon; b.title = word; b.setAttribute('aria-label', word); }

  // ---------------------------------------------------------------- menus
  var nav = $('.nav'), row = $('.nav-row'), openW = null;
  var touch = function () { return mm('(hover: none)') || mm('(max-width: 900px)'); };
  function closeMenu() { if (!openW) return; openW.classList.remove('open'); $('.nv', openW).setAttribute('aria-expanded', 'false'); openW = null; }
  function openMenu(w) {
    if (openW === w) return; closeMenu(); hideFind(false); openW = w;
    var a = $('.nv', w), d = $('.drop', w); w.classList.add('open'); a.setAttribute('aria-expanded', 'true');
    var r = a.getBoundingClientRect(), n = nav.getBoundingClientRect(), vw = root.clientWidth;
    d.style.top = Math.floor(n.bottom) - 1 + 'px';
    if (vw <= 640) { d.style.left = '0px'; d.style.width = vw + 'px'; } else { d.style.width = ''; d.style.left = Math.max(8, Math.min(r.left - 14, vw - d.offsetWidth - 8)) + 'px'; }
    d.style.maxHeight = Math.max(160, window.innerHeight - n.bottom - 12) + 'px';
  }
  $$('.nv-wrap').forEach(function (w) {
    if (!$('.drop', w)) return;
    var a = $('.nv', w), t = 0;
    w.addEventListener('mouseenter', function () { if (touch()) return; clearTimeout(t); openMenu(w); });
    w.addEventListener('mouseleave', function () { if (touch()) return; t = setTimeout(function () { if (openW === w) closeMenu(); }, 140); });
    a.addEventListener('click', function (e) { if (!touch()) return; e.preventDefault(); if (openW === w) closeMenu(); else openMenu(w); });
    a.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); openMenu(w); $('.drop a', w).focus(); } });
    w.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); a.focus(); } });
    w.addEventListener('focusout', function (e) { if (!touch() && e.relatedTarget && !w.contains(e.relatedTarget)) closeMenu(); });
  });
  document.addEventListener('click', function (e) { if (openW && !e.target.closest('.nv-wrap')) closeMenu(); });
  window.addEventListener('scroll', closeMenu, { passive: true });
  function fade() { nav.classList.toggle('more-r', row.scrollLeft + row.clientWidth < row.scrollWidth - 4); }
  row.addEventListener('scroll', function () { closeMenu(); fade(); }, { passive: true });
  var here = $('.nv[aria-current]'); if (here && row.scrollWidth > row.clientWidth) row.scrollLeft = Math.max(0, here.offsetLeft - 24);
  fade(); window.addEventListener('resize', fade);

  // ---------------------------------------------------------------- search: a folder tab under the magnifying glass
  var finder = $('#find'), openB = $('.nav-find'), input = $('input', finder), outB = $('.find-out', finder), IDX = null, cur = -1, tm = 0;
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
  var LABEL = { p: 'Pages', o: 'Officers and Stewards', d: 'Downloads', n: 'News' };
  function load() { return IDX ? Promise.resolve() : fetch('/data/search.json').then(function (r) { return r.json(); }).then(function (d) { IDX = d.map(function (e) { return { e: e, T: ' ' + norm(e.t) + ' ', D: ' ' + norm(e.d + ' ' + (e.x || '')) + ' ' }; }); }); }
  function render() {
    var q = norm(input.value); cur = -1;
    if (!q || !IDX) { outB.innerHTML = ''; return; }
    var words = q.split(' ');
    var list = IDX.map(function (o) { var s = 0, ok = words.every(function (w) { var v = o.T.indexOf(' ' + w) >= 0 ? 10 : o.D.indexOf(' ' + w) >= 0 ? 3 : 0; s += v; return v; }); return { e: o.e, s: ok ? s + (o.e.k === 'p' ? 2 : 0) : 0 }; }).filter(function (r) { return r.s; }).sort(function (a, b) { return b.s - a.s; });
    if (!list.length) { outB.innerHTML = '<p class="find-none">Nothing found for &ldquo;' + esc(input.value) + '&rdquo;.</p>'; return; }
    var by = {}, order = [];
    list.forEach(function (r) { var k = r.e.k; if (!by[k]) { by[k] = []; order.push(k); } if (by[k].length < 6) by[k].push(r.e); });
    outB.innerHTML = order.map(function (k) { return '<div class="find-g">' + LABEL[k] + '</div>' + by[k].map(function (e) { return '<a class="find-r" href="' + esc(e.u) + '"><b>' + esc(e.t) + '</b><span>' + esc(e.d) + '</span></a>'; }).join(''); }).join('');
  }
  function place() {
    var n = nav.getBoundingClientRect(), g = openB.getBoundingClientRect(), vw = root.clientWidth;
    finder.style.top = Math.floor(n.bottom) - 2 + 'px';
    if (vw <= 640) { finder.style.left = '0px'; finder.style.width = vw + 'px'; return; }
    var links = $$('.nv', nav), end = links[links.length - 1].getBoundingClientRect().right, w = Math.min(520, Math.max(320, g.right - end - 24));
    finder.style.left = Math.max(8, g.right - w) + 'px'; finder.style.width = w + 'px';
  }
  function showFind() { closeMenu(); finder.hidden = false; openB.setAttribute('aria-expanded', 'true'); place(); input.focus(); input.select(); load().then(render); }
  function hideFind(back) { if (finder.hidden) return; finder.hidden = true; openB.setAttribute('aria-expanded', 'false'); if (back) openB.focus(); }
  openB.addEventListener('click', function () { if (finder.hidden) showFind(); else hideFind(true); });
  $('.find-x', finder).addEventListener('click', function () { hideFind(true); });
  input.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(render, 80); });
  finder.addEventListener('keydown', function (e) {
    var rows = $$('.find-r', outB);
    if (e.key === 'Escape') { hideFind(true); return; }
    if (e.key === 'Enter') { var a = rows[Math.max(0, cur)]; if (a) { e.preventDefault(); a.click(); } return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !rows.length) return;
    e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    rows.forEach(function (r, i) { r.classList.toggle('on', i === cur); }); rows[cur].scrollIntoView({ block: 'nearest' });
  });
  document.addEventListener('click', function (e) { if (!finder.hidden && !finder.contains(e.target) && !openB.contains(e.target)) hideFind(false); });
  ['scroll', 'resize'].forEach(function (v) { window.addEventListener(v, function () { if (!finder.hidden) place(); }, { passive: true }); });

  // ---------------------------------------------------------------- the home photo
  var photo = $('.photo');
  if (photo) {
    var pics = $$('.pics img', photo), hold = $('.hold', photo), k = 0, run = 0;
    var go = function (n) { pics[k].classList.remove('on'); k = (k + (n === -1 ? -1 : 1) + pics.length) % pics.length; pics[k].classList.add('on'); };
    var stop = function () { clearInterval(run); run = 0; face(hold, PLAY, 'Play'); }, play = function () { run = setInterval(go, 5000); face(hold, PAUSE, 'Pause'); };
    if (mm('(prefers-reduced-motion: reduce)')) stop(); else play();
    hold.addEventListener('click', function () { if (run) stop(); else play(); });
    var px = null, pane0 = $('.pics', photo);
    pane0.addEventListener('touchstart', function (e) { px = e.touches[0].clientX; }, { passive: true });
    pane0.addEventListener('touchend', function (e) { if (px === null) return; var d = e.changedTouches[0].clientX - px; px = null; if (Math.abs(d) > 40) { go(d < 0 ? 1 : -1); if (run) { clearInterval(run); run = setInterval(go, 5000); } } });
    $$('[data-ph]', photo).forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.ph); if (run) { clearInterval(run); run = setInterval(go, 5000); } }); });
  }

  // ---------------------------------------------------------------- the calendar (today is marked; arrows change the month)
  $$('[data-cal]').forEach(function (box) {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth(), M = 'January February March April May June July August September October November December'.split(' ');
    function draw() {
      var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), h = '', c = 0;
      $('[data-month]', box).textContent = M[m] + ' ' + y;
      for (var r = 0; r < 6; r++) { h += '<tr>'; for (var w = 0; w < 7; w++, c++) { var d = c - first + 1, on = d > 0 && d <= days, t = on && d === now.getDate() && m === now.getMonth() && y === now.getFullYear(); h += '<td class="' + (on ? (w === 0 || w === 6 ? 'we' : '') + (t ? ' today' : '') : 'no') + '"' + (t ? ' aria-current="date"' : '') + '>' + (on ? d : '') + '</td>'; } h += '</tr>'; }
      $('tbody', box).innerHTML = h;
    }
    $$('[data-step]', box).forEach(function (b) { b.addEventListener('click', function () { m += +b.dataset.step; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } draw(); }); });
    draw();
  });

  // ---------------------------------------------------------------- photo viewer (and its slideshow)
  var set = $$('[data-full]'), lb = $('#lb');
  if (set.length && lb) {
    var at = 0, timer = 0, back = null, show = function (i) { at = (i + set.length) % set.length; var b = set[at], im = $('.lb-pic img', lb); im.src = b.dataset.full; im.alt = b.dataset.cap; $('h2 span', lb).textContent = b.dataset.cap; $('.n', lb).textContent = (at + 1) + ' of ' + set.length; };
    var halt = function () { clearInterval(timer); timer = 0; face($('[data-lb=play]', lb), PLAY, 'Slideshow'); };
    var begin = function () { timer = setInterval(function () { show(at + 1); }, 4000); face($('[data-lb=play]', lb), PAUSE, 'Pause'); };
    var open = function (i) { back = document.activeElement; show(i); lb.hidden = false; root.style.overflow = 'hidden'; $('[data-lb=close]', lb).focus(); }, shut = function () { halt(); lb.hidden = true; root.style.overflow = ''; if (back) back.focus(); };
    set.forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); });
    var ss = $('[data-slideshow]'); if (ss) ss.addEventListener('click', function () { open(0); begin(); });
    lb.addEventListener('click', function (e) { var b = e.target.closest('[data-lb]'); if (e.target === lb) return shut(); if (!b) return; var a = b.dataset.lb; if (a === 'close') shut(); else if (a === 'play') { if (timer) halt(); else begin(); } else { halt(); show(at + (a === 'next' ? 1 : -1)); } });
    document.addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape') shut(); else if (e.key === 'ArrowRight') { halt(); show(at + 1); } else if (e.key === 'ArrowLeft') { halt(); show(at - 1); } });
    var x0 = null, pane = $('.lb-pic', lb);
    pane.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    pane.addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 40) { halt(); show(at + (d < 0 ? 1 : -1)); } });
  }

  // ---------------------------------------------------------------- news archive: one year at a time
  var yrs = $$('.yr');
  if (yrs.length) yrs.forEach(function (b) { b.addEventListener('click', function () { yrs.forEach(function (o) { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); }); $$('[data-year]').forEach(function (li) { li.hidden = !!b.dataset.y && li.dataset.year !== b.dataset.y; }); }); });

  // ---------------------------------------------------------------- forms: checked here; this draft sends nothing
  $$('textarea').forEach(function (t) { var fit = function () { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }; t.addEventListener('input', fit); });
  $$('form[data-draft]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var msg = $('.f-msg', f), bad = null;
      $$('input,select,textarea', f).forEach(function (i) { var ok = i.checkValidity(); i.classList.toggle('bad', !ok); if (!ok && !bad) bad = i; });
      var mail = $('[name=email]', f), again = $('[name=email2]', f);
      if (!bad && again && mail.value.trim().toLowerCase() !== again.value.trim().toLowerCase()) { again.classList.add('bad'); bad = again; msg.textContent = 'The email addresses do not match.'; msg.className = 'f-msg err'; bad.focus(); return; }
      if (bad) { msg.textContent = bad.type === 'email' && bad.value ? 'Enter a valid email address.' : 'Fill in the outlined boxes.'; msg.className = 'f-msg err'; bad.focus(); return; }
      msg.textContent = 'Draft: nothing was sent.'; msg.className = 'f-msg';
    });
  });
  var up = $('[data-up]'); if (up) up.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: mm('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth' }); });
})();
