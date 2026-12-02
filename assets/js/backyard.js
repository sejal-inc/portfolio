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

  function setup(L) {
    var lb = document.querySelector('.lb'); if (!lb) return;
    document.body.appendChild(lb);                 // above the nav, outside the page's layers
    L.add(function () { lb.remove(); document.body.style.overflow = ''; });
    var stage = lb.querySelector('.lb-stage'), foot = lb.querySelector('.lb-foot'), title = lb.querySelector('.lb-title'), role = lb.querySelector('.lb-role'), count = lb.querySelector('.lb-count');
    var tiles = [].slice.call(document.querySelectorAll('.yard-tile'));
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
    tiles.forEach(function (t) { var i = +t.getAttribute('data-open'); t.addEventListener('pointerenter', function () { load(i); }, { once: true }); });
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
      title.textContent = p.t; role.textContent = p.studio + ' · ' + p.role + ' · ' + p.yr;
      count.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + PROJECTS.length).slice(-2);
      lb.style.setProperty('--lbc', TINT[p.k] || '#EFECE5');
      place(i); fit();
    }
    function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; if (window.SJ.lenis) window.SJ.lenis[on ? 'stop' : 'start'](); }

    function open(i, el) {
      if (busy) return; cur = i; from = el && el.classList.contains('yard-tile') ? el : tiles[i];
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
      var home = tiles[cur] || from;
      function done() { lb.hidden = true; gs && gs.set(lb, { clearProps: 'opacity' }); lock(false); busy = false; cur = -1; if (byKey) home.focus({ preventScroll: true }); }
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
