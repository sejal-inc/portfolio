/* Backyard: an even grid of projects. Click one and it opens a lightbox after
   Clay Boan's Boanyard: the project's name large and centred at the bottom, its
   pictures floating above it on a soft colour that suits the brand. Arrows, the
   wheel, a swipe or the keyboard move between projects; Esc or Close shuts it.
   Opening, closing and stepping are quick plain fades (0.28s in, 0.2s out), and
   only once the project's pictures are loaded. */
(function () {
  'use strict';
  var PROJECTS = [
    { k: 'annual-report', n: 5, t: 'Annual report', studio: 'Sage Expense Management', role: 'Report, landing page, socials', yr: '2025' },
    { k: 'g20', n: 3, t: 'G20', studio: 'With Design Brewery', role: 'Reports and collateral', yr: '2023' },
    { k: 'tedx', n: 6, t: 'TEDx', studio: 'With Spread Design', role: 'Event identity', yr: '2024' },
    { k: 'mahe', n: 4, t: 'MAHE Bengaluru', studio: 'With Spread Design', role: 'Identity system', yr: '2024' },
    { k: 'gox', n: 5, t: 'GOx', studio: 'With Spread Design', role: 'Brand work', yr: '2024' },
    { k: 'ledure', n: 3, t: 'Ledure', studio: 'With Design Brewery', role: 'Lighting packaging', yr: '2023' },
    { k: 'arcade', n: 6, t: 'Arcade brand', studio: 'With Design Brewery', role: 'Brand identity', yr: '2023' },
    { k: 'beverage', n: 4, t: 'Beverage brand', studio: 'Studio tbc', role: '3D product models', yr: 'tbc' }
  ];
  // a soft colour per brand (swap any of these for '#EFECE5' to go neutral)
  var TINT = { 'annual-report': '#E2EEE3', g20: '#F4E6D2', tedx: '#F7DEDA', mahe: '#DFE6F3', gox: '#E2EDEF', ledure: '#F3E9D6', arcade: '#ECE0F3', beverage: '#F6DFE6' };
  var IMG = function (k, n) { return 'assets/img/backyard/' + k + (n ? '-' + n : '') + '.jpg'; };
  // one scattered arrangement for each number of pictures (3 to 6), after the
  // Boanyard: pictures spread around the screen, never in a row. x and y are the
  // top-left corner in % of the screen; width is the smaller of the two values
  // (vw, svh) so nothing reaches the name at the bottom on short screens
  var LAYOUTS = {
    3: [{ x: 8, y: 13, w: [26, 40], r: '4/3', z: 10 }, { x: 60, y: 7, w: [19, 32], r: '4/5', z: 16 }, { x: 41, y: 44, w: [15, 24], r: '1/1', z: 24 }],
    4: [{ x: 5, y: 9, w: [19, 31], r: '4/5', z: 12 }, { x: 34, y: 17, w: [24, 36], r: '4/3', z: 20 }, { x: 77, y: 7, w: [16, 27], r: '1/1', z: 16 }, { x: 68, y: 49, w: [21, 30], r: '4/3', z: 24 }],
    5: [{ x: 4, y: 12, w: [17, 28], r: '1/1', z: 14 }, { x: 25, y: 6, w: [20, 30], r: '4/3', z: 10 }, { x: 50, y: 22, w: [15, 25], r: '4/5', z: 24 }, { x: 75, y: 8, w: [20, 33], r: '4/5', z: 16 }, { x: 11, y: 51, w: [21, 29], r: '4/3', z: 20 }],
    6: [{ x: 3, y: 8, w: [16, 27], r: '4/5', z: 12 }, { x: 23, y: 29, w: [14, 23], r: '1/1', z: 22 }, { x: 41, y: 7, w: [20, 30], r: '4/3', z: 10 }, { x: 66, y: 14, w: [13, 23], r: '4/5', z: 18 }, { x: 83, y: 41, w: [13, 21], r: '1/1', z: 26 }, { x: 6, y: 59, w: [17, 23], r: '4/3', z: 16 }]
  };
  var MOBILE = [{ x: 4, y: 9, w: [44, 99], r: '4/5', z: 10 }, { x: 54, y: 13, w: [40, 99], r: '1/1', z: 18 }, { x: 8, y: 38, w: [34, 99], r: '1/1', z: 24 }, { x: 48, y: 36, w: [46, 99], r: '4/3', z: 14 }, { x: 58, y: 56, w: [34, 99], r: '1/1', z: 20 }, { x: 6, y: 58, w: [38, 99], r: '4/3', z: 16 }];

  var meta = function (p) { return [p.studio, p.role].filter(function (x) { return x && !/tbc/.test(x); }); };

  /* The wall: every picture of every project, scattered at different sizes on a
     field larger than the screen. The field drifts towards wherever the pointer
     is (on touch: drag, and it drifts slowly by itself). Pictures sit at slightly
     different depths, so they slide past each other a little. */
  function wall(L) {
    var sec = document.querySelector('[data-wall]'); if (!sec) return [];
    var field = sec.querySelector('.wall-field'), nm = sec.querySelector('.wall-name'), mt = sec.querySelector('.wall-meta'), yr = sec.querySelector('.wall-yr');
    var dflt = [nm.textContent, mt.textContent, ''];
    var rnd = (function (a) { return function () { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; })(20261202);
    var SHAPES = [1, .8, 1.33, .75, 1];
    var all = [];
    PROJECTS.forEach(function (p, i) { for (var k = 0; k < p.n; k++) all.push({ i: i, k: k }); });
    // shuffle, so projects are mixed across the wall
    for (var a = all.length - 1; a > 0; a--) { var b = Math.floor(rnd() * (a + 1)), t = all[a]; all[a] = all[b]; all[b] = t; }
    var figs = all.map(function (it, n) {
      var p = PROJECTS[it.i], f = document.createElement('button'), im = document.createElement('img');
      f.type = 'button'; f.className = 'wall-f'; f.setAttribute('data-open', it.i);
      f.setAttribute('data-cursor', 'work'); f.setAttribute('data-cursor-text', 'More');
      f.setAttribute('aria-label', 'Open ' + p.t);
      im.src = IMG(p.k, it.k); im.alt = ''; im.loading = n < 18 ? 'eager' : 'lazy'; im.decoding = 'async';
      f.appendChild(im); field.appendChild(f);
      return { el: f, i: it.i, shape: it.k === 0 ? .8 : SHAPES[Math.floor(rnd() * SHAPES.length)], s: .55 + rnd() * .75, d: .82 + rnd() * .36 };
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
        placed.push({ x: x, y: y, w: w, h: h }); g.x = x; g.y = y; g.w = w; g.h = h;
        var st = g.el.style; st.width = w.toFixed(1) + 'px'; st.height = h.toFixed(1) + 'px'; st.left = x.toFixed(1) + 'px'; st.top = y.toFixed(1) + 'px';
      });
    }
    layout();
    // the pan: eased towards a target set by the pointer, or by dragging
    var tx = .5, ty = .5, cx = .5, cy = .5, drag = null, touch = matchMedia('(hover: none)').matches, reduced = window.SJ.reduced, raf = 0, t0 = performance.now();
    L.on(sec, 'pointermove', function (e) {
      if (e.pointerType === 'mouse') { var r = sec.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; }
      else if (drag) { tx = drag.tx - (e.clientX - drag.x) / (FW - vw); ty = drag.ty - (e.clientY - drag.y) / (FH - vh) * .5; tx = Math.min(1, Math.max(0, tx)); ty = Math.min(1, Math.max(0, ty)); }
    });
    L.on(sec, 'pointerdown', function (e) { if (e.pointerType !== 'mouse') drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty }; });
    L.on(window, 'pointerup', function () { drag = null; });
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (touch && !drag && !reduced) { tx = .5 + .42 * Math.sin((now - t0) / 14000); ty = .5 + .3 * Math.sin((now - t0) / 19000); }   // a slow wander on phones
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
    L.on(window, 'resize', function () { layout(); });
    // hover: that project's pictures stay, the rest step back; its details below
    function show(g) {
      if (!g) { sec.classList.remove('has-on'); figs.forEach(function (o) { o.el.classList.remove('is-kin', 'is-on'); }); nm.textContent = dflt[0]; mt.textContent = dflt[1]; yr.textContent = ''; return; }
      var p = PROJECTS[g.i];
      sec.classList.add('has-on');
      figs.forEach(function (o) { o.el.classList.toggle('is-kin', o.i === g.i); o.el.classList.toggle('is-on', o === g); });
      nm.textContent = p.t; mt.textContent = meta(p).join(' · '); yr.textContent = p.yr === 'tbc' ? '' : p.yr;
    }
    figs.forEach(function (g) {
      g.el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(g); });
      g.el.addEventListener('focus', function () { show(g); });
      g.el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') show(null); });
      g.el.addEventListener('blur', function () { show(null); });
    });
    // arrive: the pictures fade in, scattered in time
    figs.forEach(function (g) { g.el.style.setProperty('--in', (rnd() * .9).toFixed(2) + 's'); });
    requestAnimationFrame(function () { sec.classList.add('is-in'); });
    setTimeout(function () { sec.classList.add('is-ready'); }, 1700);      // after the entrance, hover changes are immediate
    return figs.map(function (g) { return g.el; });
  }

  function setup(L) {
    var lb = document.querySelector('.lb'); if (!lb) return;
    document.body.appendChild(lb);                 // above the nav, outside the page's layers
    L.add(function () { lb.remove(); document.body.style.overflow = ''; });
    var stage = lb.querySelector('.lb-stage'), foot = lb.querySelector('.lb-foot'), title = lb.querySelector('.lb-title'), role = lb.querySelector('.lb-role'), count = lb.querySelector('.lb-count');
    var tiles = wall(L);                           // the wall's pictures (each with data-open)
    var cur = -1, from = null, busy = false, byKey = false, gs = window.gsap, reduced = window.SJ.reduced;

    // pictures load ahead of time (all of them, once the page is idle; a project
    // first the moment the pointer reaches its tile), so a lightbox never opens
    // onto empty frames
    var ready = {};
    function load(i) {
      if (ready[i]) return ready[i];
      var p = PROJECTS[i], n = Math.max(3, Math.min(6, p.n || 4)), all = [];
      for (var k = 0; k < n; k++) { var im = new Image(); im.src = IMG(p.k, k); all.push(im.decode ? im.decode().catch(function () {}) : Promise.resolve()); }
      return (ready[i] = Promise.all(all));
    }
    function when(i, fn) {                          // run fn once project i is ready, or after 600ms at most
      var go = false, once = function () { if (!go && !L.dead) { go = true; fn(); } };
      load(i).then(once); setTimeout(once, 600);
    }
    tiles.forEach(function (t) { var i = +t.getAttribute('data-open'); t.addEventListener('pointerenter', function () { load(i); }); });
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 800); };
    idle(function () { PROJECTS.forEach(function (p, i) { setTimeout(function () { if (!L.dead) load(i); }, i * 150); }); });

    function place(i) {                             // build this project's pictures in its arrangement
      var p = PROJECTS[i], n = Math.max(3, Math.min(6, p.n || 4)), lay = innerWidth <= 900 ? MOBILE : LAYOUTS[n];
      stage.innerHTML = '';
      for (var k = 0; k < n; k++) {
        var s = lay[k], f = document.createElement('figure'), im = document.createElement('img');
        f.className = 'lb-f'; im.src = IMG(p.k, k); im.alt = k === 0 ? p.t : ''; im.decoding = 'async';
        f.style.left = s.x + '%'; f.style.top = s.y + 'svh';
        f.style.width = 'min(' + s.w[0] + 'vw, ' + s.w[1] + 'svh)'; f.style.aspectRatio = s.r;
        f.style.setProperty('--z', s.z / 10); f.style.setProperty('--d', (6 + k * 1.1) + 's'); f.style.setProperty('--dl', (-k * 1.7) + 's');
        f.appendChild(im); stage.appendChild(f);
      }
    }
    function fit() {                                // shrink a long name so it stays on one line
      title.style.fontSize = '';
      var max = innerWidth * .92, w = title.scrollWidth;
      if (w > max) title.style.fontSize = (parseFloat(getComputedStyle(title).fontSize) * max / w) + 'px';
    }
    function fill(i) {
      var p = PROJECTS[i];
      title.textContent = p.t; role.textContent = meta(p).concat(p.yr === 'tbc' ? [] : [p.yr]).join(' · ');
      count.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + PROJECTS.length).slice(-2);
      lb.style.setProperty('--lbc', TINT[p.k] || '#EFECE5');
      place(i); fit();
    }
    function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; if (window.SJ.lenis) window.SJ.lenis[on ? 'stop' : 'start'](); }

    function open(i, el) {
      if (busy) return; cur = i; from = el || null;
      busy = true;
      if (window.SJ.sound) window.SJ.sound.tick(true);
      when(i, function () {
        lb.hidden = false; fill(i); lock(true);
        lb.querySelector('.lb-close').focus({ preventScroll: true });
        if (!gs || reduced) { busy = false; return; }
        gs.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .28, ease: 'power1.out', onComplete: function () { busy = false; } });
      });
    }
    function close() {
      if (busy || cur < 0) return;
      var home = from;
      function done() { lb.hidden = true; gs && gs.set(lb, { clearProps: 'opacity' }); lock(false); busy = false; cur = -1; if (byKey && home) home.focus({ preventScroll: true }); }
      if (!gs || reduced) { done(); return; }
      busy = true;
      gs.to(lb, { opacity: 0, duration: .2, ease: 'power1.in', onComplete: done });
    }
    function step(d) {
      if (busy || cur < 0) return;
      var n = (cur + d + PROJECTS.length) % PROJECTS.length; cur = n;
      if (window.SJ.sound) window.SJ.sound.tick(true);
      if (!gs || reduced) { fill(n); return; }
      busy = true;
      var parts = [stage, foot, count];
      gs.to(parts, { opacity: 0, duration: .16, ease: 'power1.in', onComplete: function () {
        when(n, function () {
          fill(n);
          gs.to(parts, { opacity: 1, duration: .26, ease: 'power1.out', onComplete: function () { busy = false; } });
        });
      } });
    }
    document.querySelectorAll('[data-open]').forEach(function (el) {
      el.addEventListener('click', function (e) { byKey = e.detail === 0; open(+el.getAttribute('data-open'), el); });
    });
    lb.querySelectorAll('[data-close]').forEach(function (el) { el.addEventListener('click', close); });
    lb.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
    lb.querySelector('[data-next]').addEventListener('click', function () { step(1); });
    L.on(window, 'keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
    });
    // the wheel and a swipe also move between projects, one per gesture
    var lastWheel = 0;
    lb.addEventListener('wheel', function (e) {
      e.preventDefault(); var now = performance.now();
      if (Math.abs(e.deltaY) < 8 || now - lastWheel < 700) { lastWheel = now; return; }
      lastWheel = now; step(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    var tx = null;
    lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });
    // the pictures drift a little with the pointer, the nearer ones more
    lb.addEventListener('pointermove', function (e) {
      if (reduced) return;
      lb.style.setProperty('--px', ((e.clientX / innerWidth - .5) * -16).toFixed(2));
      lb.style.setProperty('--py', ((e.clientY / innerHeight - .5) * -12).toFixed(2));
    });
    L.on(window, 'resize', function () { if (cur >= 0) { place(cur); fit(); } });
  }
  (window.SJQ = window.SJQ || []).push(['backyard', setup]);
})();
