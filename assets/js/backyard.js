/* Backyard: one wall of every picture from every project (after Simon Wheatley),
   drifting with the pointer. Hover a picture: its project's pictures stay, the
   rest step back, and one line along the bottom says what it was:
   "Identity system • [MAHE logo] • 2024". Click: that picture opens on its own in
   a lightbox, a carousel through every picture, with the same line under it. */
(function () {
  'use strict';
  // brand: what shows in the line (a logo where we have one); kept anonymous where the case studies are
  var PROJECTS = [
    { k: 'annual-report', n: 5, brand: 'Annual benchmark report', role: 'Report, landing page, socials', yr: '2025' },
    { k: 'g20', n: 3, brand: 'G20', logo: 'g20', role: 'Reports and collateral', yr: '2023' },
    { k: 'tedx', n: 6, brand: 'TEDx', role: 'Event identity', yr: '2024' },
    { k: 'mahe', n: 4, brand: 'MAHE Bengaluru', logo: 'mahe', role: 'Identity system', yr: '2024' },
    { k: 'gox', n: 5, brand: 'GOx', role: 'Brand work', yr: '2024' },
    { k: 'ledure', n: 3, brand: 'Ledure', logo: 'ledure', role: 'Lighting packaging', yr: '2023' },
    { k: 'arcade', n: 6, brand: 'Arcade brand', role: 'Brand identity', yr: '2023' },
    { k: 'beverage', n: 4, brand: 'Beverage brand', role: '3D product models', yr: '' }
  ];
  var IMG = function (k, n) { return 'assets/img/backyard/' + k + (n ? '-' + n : '') + '.jpg'; };

  // one line: role • brand (logo if we have it) • year
  function line(el, p) {
    el.textContent = '';
    var parts = [document.createTextNode(p.role)];
    if (p.logo) { var im = document.createElement('img'); im.className = 'by-logo'; im.src = 'assets/img/logos/' + p.logo + '.png'; im.alt = p.brand; parts.push(im); }
    else parts.push(document.createTextNode(p.brand));
    if (p.yr) parts.push(document.createTextNode(p.yr));
    parts.forEach(function (n, i) {
      if (i) { var d = document.createElement('span'); d.className = 'by-dot'; d.textContent = '•'; d.setAttribute('aria-hidden', 'true'); el.appendChild(d); }
      var w = document.createElement('span'); w.appendChild(n); el.appendChild(w);
    });
  }

  /* The wall: every picture of every project, scattered at different sizes on a
     field larger than the screen. The field drifts towards wherever the pointer
     is (on touch: drag, and it drifts slowly by itself). Pictures sit at slightly
     different depths, so they slide past each other a little. */
  function wall(L) {
    var sec = document.querySelector('[data-wall]'); if (!sec) return [];
    var field = sec.querySelector('.wall-field'), cap = sec.querySelector('.wall-line');
    var dflt = cap.innerHTML;
    var rnd = (function (a) { return function () { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; })(20261202);
    var SHAPES = [1, .8, 1.33, .75, 1];
    var all = [];
    PROJECTS.forEach(function (p, i) { for (var k = 0; k < p.n; k++) all.push({ i: i, k: k }); });
    for (var a = all.length - 1; a > 0; a--) { var b = Math.floor(rnd() * (a + 1)), t = all[a]; all[a] = all[b]; all[b] = t; }
    var figs = all.map(function (it, n) {
      var p = PROJECTS[it.i], f = document.createElement('button'), im = document.createElement('img');
      f.type = 'button'; f.className = 'wall-f';
      f.setAttribute('data-cursor', 'work'); f.setAttribute('data-cursor-text', 'More');
      f.setAttribute('aria-label', 'Open ' + p.brand);
      im.src = IMG(p.k, it.k); im.alt = ''; im.loading = n < 18 ? 'eager' : 'lazy'; im.decoding = 'async';
      f.appendChild(im); field.appendChild(f);
      return { el: f, i: it.i, k: it.k, src: im.src, shape: it.k === 0 ? .8 : SHAPES[Math.floor(rnd() * SHAPES.length)], s: .55 + rnd() * .75, d: .82 + rnd() * .36 };
    });
    var FW = 0, FH = 0, vw = 0, vh = 0;
    function layout() {                     // scatter without overlaps, sparse like a pinboard
      vw = sec.clientWidth; vh = sec.clientHeight;
      var small = vw < 700, k = small ? Math.min(vw / 390, 1) * .95 : Math.min(Math.max(Math.min(vw / 1440, vh / 900), .6), 1.3);
      FW = Math.max(vw * (small ? 2.4 : 1.75), 900); FH = vh * (small ? 1.7 : 1.6);
      var placed = [], pad = (small ? 14 : 26) * k;
      figs.forEach(function (g) {
        var area = 150 * 150 * k * k * g.s * g.s * (small ? .9 : 1);
        var w = Math.sqrt(area * g.shape), h = w / g.shape, x = 0, y = 0;
        for (var tries = 0; tries < 400; tries++) {
          x = pad + rnd() * (FW - w - pad * 2); y = pad + rnd() * (FH - h - pad * 2);
          var hit = false;
          for (var j = 0; j < placed.length; j++) { var q = placed[j]; if (x < q.x + q.w + pad && x + w + pad > q.x && y < q.y + q.h + pad && y + h + pad > q.y) { hit = true; break; } }
          if (!hit) break;
          if (tries === 399) { w *= .8; h *= .8; tries = 300; }
        }
        placed.push({ x: x, y: y, w: w, h: h });
        var st = g.el.style; st.width = w.toFixed(1) + 'px'; st.height = h.toFixed(1) + 'px'; st.left = x.toFixed(1) + 'px'; st.top = y.toFixed(1) + 'px';
      });
    }
    layout();
    var tx = .5, ty = .5, cx = .5, cy = .5, drag = null, touch = matchMedia('(hover: none)').matches, reduced = window.SJ.reduced, raf = 0, t0 = performance.now();
    L.on(sec, 'pointermove', function (e) {
      if (e.pointerType === 'mouse') { var r = sec.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; }
      else if (drag) { tx = Math.min(1, Math.max(0, drag.tx - (e.clientX - drag.x) / (FW - vw))); ty = Math.min(1, Math.max(0, drag.ty - (e.clientY - drag.y) / (FH - vh) * .5)); }
    });
    L.on(sec, 'pointerdown', function (e) { if (e.pointerType !== 'mouse') drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty }; });
    L.on(window, 'pointerup', function () { drag = null; });
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (touch && !drag && !reduced) { tx = .5 + .42 * Math.sin((now - t0) / 14000); ty = .5 + .3 * Math.sin((now - t0) / 19000); }
      var e = reduced ? 1 : .055;
      cx += (tx - cx) * e; cy += (ty - cy) * e;
      var ox = -(FW - vw) * cx, oy = -(FH - vh) * cy;
      for (var n = 0; n < figs.length; n++) {
        var g = figs[n], px = ox * g.d + (vw - FW) * .5 * (1 - g.d), py = oy * g.d + (vh - FH) * .5 * (1 - g.d);
        g.el.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0)';
      }
    }
    raf = requestAnimationFrame(frame);
    L.add(function () { cancelAnimationFrame(raf); });
    L.on(window, 'resize', layout);
    function show(g) {
      if (!g) { sec.classList.remove('has-on'); figs.forEach(function (o) { o.el.classList.remove('is-kin', 'is-on'); }); cap.innerHTML = dflt; return; }
      sec.classList.add('has-on');
      figs.forEach(function (o) { o.el.classList.toggle('is-kin', o.i === g.i); o.el.classList.toggle('is-on', o === g); });
      line(cap, PROJECTS[g.i]);
    }
    figs.forEach(function (g) {
      g.el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(g); });
      g.el.addEventListener('focus', function () { show(g); });
      g.el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') show(null); });
      g.el.addEventListener('blur', function () { show(null); });
      g.el.style.setProperty('--in', (rnd() * .9).toFixed(2) + 's');
    });
    requestAnimationFrame(function () { sec.classList.add('is-in'); });
    setTimeout(function () { sec.classList.add('is-ready'); }, 1700);
    return figs;
  }

  /* Lightbox: one picture at a time, large, on the page's own white, with the
     same line under it. Arrows, keys, the wheel or a swipe go through every
     picture (project by project); Esc or Close shuts it. Quick plain fades. */
  function setup(L) {
    var lb = document.querySelector('.lb'); if (!lb) return;
    document.body.appendChild(lb);
    L.add(function () { lb.remove(); document.body.style.overflow = ''; });
    var img = lb.querySelector('.lb-img img'), cap = lb.querySelector('.lb-line'), count = lb.querySelector('.lb-count');
    var gs = window.gsap, reduced = window.SJ.reduced;
    var figs = wall(L);
    var seq = figs.slice().sort(function (a, b) { return a.i - b.i || a.k - b.k; });   // project by project
    var cur = -1, busy = false, from = null, byKey = false;
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 800); };
    idle(function () { seq.forEach(function (g, n) { setTimeout(function () { if (!L.dead) { var im = new Image(); im.src = g.src; } }, n * 60); }); });

    function fill(n) {
      var g = seq[n]; cur = n;
      img.src = g.src; img.alt = PROJECTS[g.i].brand;
      line(cap, PROJECTS[g.i]);
      count.textContent = ('0' + (n + 1)).slice(-2) + ' / ' + seq.length;
    }
    function ready(src, fn) { var im = new Image(), done = false, go = function () { if (!done && !L.dead) { done = true; fn(); } }; im.onload = go; im.onerror = go; im.src = src; if (im.complete) go(); setTimeout(go, 500); }
    function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; if (window.SJ.lenis) window.SJ.lenis[on ? 'stop' : 'start'](); }
    function open(g) {
      if (busy) return; busy = true; from = g.el;
      if (window.SJ.sound) window.SJ.sound.tick(true);
      ready(g.src, function () {
        fill(seq.indexOf(g)); lb.hidden = false; lock(true);
        lb.querySelector('.lb-close').focus({ preventScroll: true });
        if (!gs || reduced) { busy = false; return; }
        gs.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .28, ease: 'power1.out', onComplete: function () { busy = false; } });
      });
    }
    function close() {
      if (busy || lb.hidden) return;
      function done() { lb.hidden = true; gs && gs.set(lb, { clearProps: 'opacity' }); lock(false); busy = false; if (byKey && from) from.focus({ preventScroll: true }); }
      if (!gs || reduced) { done(); return; }
      busy = true; gs.to(lb, { opacity: 0, duration: .2, ease: 'power1.in', onComplete: done });
    }
    function step(d) {
      if (busy || lb.hidden) return;
      var n = (cur + d + seq.length) % seq.length;
      if (!gs || reduced) { fill(n); return; }
      busy = true;
      var parts = [img, cap];
      gs.to(parts, { opacity: 0, duration: .14, ease: 'power1.in', onComplete: function () {
        ready(seq[n].src, function () { fill(n); gs.to(parts, { opacity: 1, duration: .22, ease: 'power1.out', onComplete: function () { busy = false; } }); });
      } });
    }
    figs.forEach(function (g) { g.el.addEventListener('click', function (e) { byKey = e.detail === 0; open(g); }); });
    lb.querySelectorAll('[data-close]').forEach(function (el) { el.addEventListener('click', close); });
    lb.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
    lb.querySelector('[data-next]').addEventListener('click', function () { step(1); });
    L.on(window, 'keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
    });
    var lastWheel = 0;
    lb.addEventListener('wheel', function (e) {
      e.preventDefault(); var now = performance.now(), dv = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dv) < 8 || now - lastWheel < 450) { lastWheel = now; return; }
      lastWheel = now; step(dv > 0 ? 1 : -1);
    }, { passive: false });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });
  }
  (window.SJQ = window.SJQ || []).push(['backyard', setup]);
})();
