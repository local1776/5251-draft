// Office Locations: our own map of Arizona with the Local 5251 office in Phoenix (Ben, Dec 4 2026: "don't do the Google Map
// snapshot… Do the same type of map that we've been doing for other concepts, which is our own map").
// The drawing is the PSW / LIUNA concept map (c:\dev\psw\site\js\locals.js): the neighbors pale, Arizona white with a navy
// edge, highways, interstate shields and towns from /geo/AZ.json, names that never overlap. Zoom with +/−, double-click,
// pinch or Ctrl/⌘ + scroll, and drag to move; smaller roads and more towns show as you zoom in. The pin zooms to Phoenix.
(function () {
  'use strict';
  var box = document.querySelector('[data-omap]');
  if (!box) return;
  var svg = box.querySelector('svg'), NS = 'http://www.w3.org/2000/svg', ST = JSON.parse(svg.getAttribute('data-box')).map(Number);
  var pin = svg.querySelector('.pin'), PX = +pin.getAttribute('data-x'), PY = +pin.getAttribute('data-y');
  var roadsG = svg.querySelector('.roads'), labelsG = svg.querySelector('.labels'), waterG = svg.querySelector('.water'), zmCtl = box.querySelector('.zm-ctl');
  var mk = function (tag, attrs, parent) { var el = document.createElementNS(NS, tag); for (var k in attrs) el.setAttribute(k, attrs[k]); if (parent) parent.appendChild(el); return el; };

  // ---------- the view: Arizona fills the box (whatever its shape); you can zoom in but never out past the state or drag it away
  var vb, home, anim = null, aspect = function () { var r = svg.getBoundingClientRect(); return (r.width || 600) / (r.height || 400); };
  var fitHome = function () {
    var w = ST[2] - ST[0], h = ST[3] - ST[1], pad = Math.max(w, h) * 0.06 + 3; w += pad * 2; h += pad * 2;
    var a = aspect(); if (w / h > a) h = w / a; else w = h * a;
    return [(ST[0] + ST[2]) / 2 - w / 2, (ST[1] + ST[3]) / 2 - h / 2, w, h];
  };
  var zoomLevel = function () { return home[2] / vb[2]; };
  var clampVB = function (v) {
    var w = Math.max(Math.min(4, home[2]), Math.min(home[2], v[2])), h = w * home[3] / home[2];
    return [Math.max(home[0], Math.min(home[0] + home[2] - w, v[0])), Math.max(home[1], Math.min(home[1] + home[3] - h, v[1])), w, h];
  };
  var setVB = function (v) { vb = v; svg.setAttribute('viewBox', v.map(function (n) { return Math.round(n * 1000) / 1000; }).join(' ')); redraw(); };
  var redraw = function () {
    var r = svg.getBoundingClientRect(), k = vb[2] / (r.width || 600), z = zoomLevel(), q = (r.width < 520 ? 0.85 : 1);
    svg.classList.toggle('in', z > 1.01); svg.classList.toggle('z2', z >= 1.8); svg.classList.toggle('z3', z >= 3.2); svg.classList.toggle('z5', z >= 5);
    if (z >= 1.8) roadsG.removeAttribute('clip-path'); else roadsG.setAttribute('clip-path', 'url(#az-clip)');
    svg.querySelectorAll('.scl').forEach(function (g) { g.setAttribute('transform', 'translate(' + g.getAttribute('data-x') + ',' + g.getAttribute('data-y') + ') scale(' + (g.classList.contains('pin') ? k * q * 1.25 : k) + ')'); });
    zmCtl.querySelector('[data-zm="1"]').disabled = vb[2] <= Math.min(4, home[2]) + 0.01;
    zmCtl.querySelector('[data-zm="-1"]').disabled = vb[2] >= home[2] - 0.01;
    place(q);
  };
  var animateTo = function (target) {
    cancelAnimationFrame(anim);
    var from = vb.slice(), t0 = null;
    if (document.hidden || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { setVB(target); return; }
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / 450), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setVB(from.map(function (f, i) { return f + (target[i] - f) * e; }));
      if (p < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };
  var zoomAt = function (f, cx, cy, animate) {
    var t = clampVB([cx - (cx - vb[0]) / f, cy - (cy - vb[1]) / f, vb[2] / f, vb[3] / f]);
    if (animate) animateTo(t); else setVB(t);
  };
  var toMap = function (x, y) { var r = svg.getBoundingClientRect(); return [vb[0] + (x - r.left) / r.width * vb[2], vb[1] + (y - r.top) / r.height * vb[3]]; };

  // ---------- no overlapping names: every town takes a free spot beside its dot, or waits until zooming in makes room
  var ctx = document.createElement('canvas').getContext('2d'), SANS = getComputedStyle(document.body).fontFamily;
  var place = function (q) {
    if (!labelsG.childNodes.length) return;
    var R = svg.getBoundingClientRect(), W = R.width, H = R.height, kx = W / vb[2], ky = H / vb[3], taken = [], pinBoxes = [];
    var shown = function (g) { return getComputedStyle(g).display !== 'none'; };
    var at = function (g) { return [(g.getAttribute('data-x') - vb[0]) * kx, (g.getAttribute('data-y') - vb[1]) * ky]; };
    var near = function (p) { return p[0] > -90 && p[0] < W + 90 && p[1] > -30 && p[1] < H + 30; };
    var hits = function (b, list, m) { return list.some(function (c) { return b[0] < c[2] + m && b[2] > c[0] - m && b[1] < c[3] + m && b[3] > c[1] - m; }); };
    var c0 = zmCtl.getBoundingClientRect(); taken.push([c0.left - R.left, c0.top - R.top, c0.right - R.left, c0.bottom - R.top]);
    var s = 1.25 * q, pp = at(pin); pinBoxes.push([pp[0] - 9 * s, pp[1] - 23 * s, pp[0] + 9 * s, pp[1]]);
    labelsG.querySelectorAll('.shield').forEach(function (g) {
      g.style.visibility = ''; var p = at(g); if (!near(p) || !shown(g)) return;
      var w = g.classList.contains('sh3') ? 13.5 : 11, b = [p[0] - w, p[1] - 11, p[0] + w, p[1] + 13];
      if (hits(b, taken, 1) || hits(b, pinBoxes, -2)) { g.style.visibility = 'hidden'; return; }
      taken.push(b);
    });
    var list = [];
    labelsG.querySelectorAll('.city').forEach(function (g) {
      var p = at(g); if (!near(p) || !shown(g)) return;
      if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) { g.style.visibility = 'hidden'; return; }
      list.push({ g: g, p: p, i: list.length, tier: g.classList.contains('t1') ? 0 : g.classList.contains('t2') ? 1 : 2, out: g.classList.contains('out') ? 1 : 0 });
    });
    list.sort(function (a, b) { return a.tier - b.tier || a.out - b.out || a.i - b.i; });
    list.forEach(function (c) {
      var t = c.g.lastChild, w = t.__w;
      if (!w) { ctx.font = (c.tier ? '500 11px ' : '700 12px ') + SANS; w = t.__w = ctx.measureText(t.textContent).width + 1; }
      var x = c.p[0], y = c.p[1], dot = [x - 3, y - 3, x + 3, y + 3];
      var spots = [['start', 5, 4], ['end', -5, 4], ['middle', 0, -7], ['middle', 0, 15], ['start', 4, -5], ['start', 4, 13], ['end', -4, -5], ['end', -4, 13], ['middle', 0, -19], ['middle', 0, 26], ['start', 14, 4], ['end', -14, 4]].map(function (o) {
        var l = x + o[1] - (o[0] === 'end' ? w : o[0] === 'middle' ? w / 2 : 0), b = [l, y + o[2] - 10, l + w, y + o[2] + 3];
        return { o: o, b: b, was: t.__o === o.join(), inside: b[0] >= 1 && b[2] <= W - 1 && b[1] >= 1 && b[3] <= H - 1 };
      }).filter(function (s) { return s.inside && !hits(s.b, taken, 1); }).sort(function (a, b) { return b.was - a.was; });
      var best = spots.filter(function (s) { return !hits(s.b, pinBoxes, 0); })[0];
      c.g.style.visibility = best && !hits(dot, taken, 0) ? '' : 'hidden';
      if (c.g.style.visibility) return;
      t.__o = best.o.join(); t.setAttribute('text-anchor', best.o[0]); t.setAttribute('x', best.o[1]); t.setAttribute('y', best.o[2]);
      taken.push(best.b, dot);
    });
  };

  // ---------- roads, lakes, towns and interstate shields (the detailed shorelines replace the light outlines)
  var drawLayer = function (L) {
    if (L.h) Object.keys(L.h).forEach(function (c) { svg.querySelectorAll('[data-place="' + c + '"]').forEach(function (p) { p.setAttribute('d', L.h[c]); }); });
    if (L.w) mk('path', { d: L.w, 'class': 'lake' }, waterG);
    [['st', 'st-hwy'], ['us', 'us-hwy'], ['i', 'inter']].forEach(function (c) { if (L[c[0]]) mk('path', { d: L[c[0]], 'class': 'rd ' + c[1] }, roadsG); });
    L.cities.forEach(function (c) {
      var g = mk('g', { 'class': 'scl city ' + (c[3] <= 5 ? 't1' : c[3] <= 7 ? 't2' : 't3') + (c[4] ? ' out' : ''), 'data-x': c[0], 'data-y': c[1] }, labelsG);
      mk('circle', { r: 2.6 }, g); mk('text', { x: 5, y: 4 }, g).textContent = c[2];
    });
    L.shields.forEach(function (s) {
      var big = s[2].length >= 3, w = big ? 13.5 : 11, g = mk('g', { 'class': 'scl shield ' + (big ? 'sh3' : 'sh2') + (s[3] ? ' out' : ''), 'data-x': s[0], 'data-y': s[1] }, labelsG);
      var crown = 'M' + (-w) + ',-9 C' + (-w * .6) + ',-11.5 ' + (-w * .25) + ',-11.5 0,-9.2 C' + (w * .25) + ',-11.5 ' + (w * .6) + ',-11.5 ' + w + ',-9';
      mk('path', { 'class': 'sh-body', d: crown + ' L' + w + ',-1 C' + w + ',6 ' + (w * .55) + ',10 0,13 C' + (-w * .55) + ',10 ' + (-w) + ',6 ' + (-w) + ',-1 Z' }, g);
      mk('path', { 'class': 'sh-band', d: crown + ' L' + w + ',-4.2 L' + (-w) + ',-4.2 Z' }, g);
      mk('text', { x: 0, y: 6.2 }, g).textContent = s[2];
    });
    redraw();
  };

  // ---------- start: the whole state, then the layer
  home = fitHome(); setVB(home);
  fetch('/geo/AZ.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (L) { if (L) drawLayer(L); }).catch(function () {});
  // a new window size: keep the same middle and zoom, fitted to the new shape
  var lastA = aspect();
  window.addEventListener('resize', function () {
    var a = aspect(); if (Math.abs(a - lastA) < 0.001) { redraw(); return; } lastA = a;
    var z = zoomLevel(), cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2; home = fitHome();
    var w = home[2] / z, h = home[3] / z; setVB(clampVB([cx - w / 2, cy - h / 2, w, h]));
  });

  // ---------- buttons, the pin, keys
  zmCtl.addEventListener('click', function (e) { var b = e.target.closest('[data-zm]'); if (!b) return; var f = +b.getAttribute('data-zm') > 0 ? 2 : 0.5; zoomAt(f, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2, true); });
  var toOffice = function () { var w = Math.max(Math.min(4, home[2]), home[2] / 6), h = w * home[3] / home[2]; animateTo(clampVB([PX - w / 2, PY - h / 2, w, h])); };
  pin.addEventListener('click', function () { if (!moved) toOffice(); });
  pin.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toOffice(); } });

  // ---------- pointer: drag to move, two fingers to pinch, taps still work
  var pointers = {}, drag = null, moved = false;
  svg.addEventListener('pointerdown', function (e) {
    pointers[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(pointers);
    if (ids.length === 1) { drag = { x: e.clientX, y: e.clientY, vb: vb.slice() }; moved = false; }
    else if (ids.length === 2) { var a = pointers[ids[0]], b = pointers[ids[1]]; drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: vb.slice(), mid: toMap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; moved = true; }
  });
  svg.addEventListener('pointermove', function (e) {
    if (!drag || !pointers[e.pointerId]) return; pointers[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(pointers), r = svg.getBoundingClientRect();
    if (drag.pinch && ids.length === 2) { var a = pointers[ids[0]], b = pointers[ids[1]], f = Math.hypot(a[0] - b[0], a[1] - b[1]) / drag.pinch, m = drag.mid; setVB(clampVB([m[0] - (m[0] - drag.vb[0]) / f, m[1] - (m[1] - drag.vb[1]) / f, drag.vb[2] / f, drag.vb[3] / f])); }
    else if (!drag.pinch) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) { moved = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} }
      setVB(clampVB([drag.vb[0] - dx / r.width * drag.vb[2], drag.vb[1] - dy / r.height * drag.vb[3], drag.vb[2], drag.vb[3]]));
    }
  });
  var lift = function (e) { delete pointers[e.pointerId]; if (!Object.keys(pointers).length || (drag && drag.pinch)) drag = null; };
  svg.addEventListener('pointerup', lift); svg.addEventListener('pointercancel', lift);
  svg.addEventListener('wheel', function (e) { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); var p = toMap(e.clientX, e.clientY); zoomAt(Math.exp(-e.deltaY * 0.0025), p[0], p[1], false); }, { passive: false });
  svg.addEventListener('dblclick', function (e) { e.preventDefault(); var p = toMap(e.clientX, e.clientY); zoomAt(e.shiftKey ? 0.5 : 2, p[0], p[1], true); });
})();
