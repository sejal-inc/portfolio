/* Backyard: an even grid of projects. Click one and it opens a lightbox after
   Clay Boan's Boanyard: the project's name large and centred at the bottom, its
   pictures floating above it on a soft colour that suits the brand. Arrows, the
   wheel, a swipe or the keyboard move between projects; Esc or Close shuts it.
   Opening, closing and stepping are plain fades: nothing slides in or out. */
(function () {
  'use strict';
  var PROJECTS = [
    { k: 'annual-report', t: 'Annual report', studio: 'Sage Expense Management', role: 'Report, landing page, socials', yr: '2025' },
    { k: 'g20', t: 'G20', studio: 'With Design Brewery', role: 'Reports and collateral', yr: '2023' },
    { k: 'tedx', t: 'TEDx', studio: 'With Spread Design', role: 'Event identity', yr: '2024' },
    { k: 'mahe', t: 'MAHE Bengaluru', studio: 'With Spread Design', role: 'Identity system', yr: '2024' },
    { k: 'gox', t: 'GOx', studio: 'With Spread Design', role: 'Brand work', yr: '2024' },
    { k: 'ledure', t: 'Ledure', studio: 'With Design Brewery', role: 'Lighting packaging', yr: '2023' },
    { k: 'arcade', t: 'Arcade brand', studio: 'With Design Brewery', role: 'Brand identity', yr: '2023' },
    { k: 'beverage', t: 'Beverage brand', studio: 'Studio tbc', role: '3D product models', yr: 'tbc' }
  ];
  // a soft colour per brand (swap any of these for '#EFECE5' to go neutral)
  var TINT = { 'annual-report': '#E2EEE3', g20: '#F4E6D2', tedx: '#F7DEDA', mahe: '#DFE6F3', gox: '#E2EDEF', ledure: '#F3E9D6', arcade: '#ECE0F3', beverage: '#F6DFE6' };
  var IMG = function (k, n) { return 'assets/img/backyard/' + k + (n ? '-' + n : '') + '.jpg'; };
  // three loose arrangements, used in turn; x and y in % of the screen,
  // width as the smaller of vw and svh so nothing reaches the name below
  var LAYOUTS = [
    [{ x: 6, y: 11, w: [22, 36], r: '4/5', z: 10 }, { x: 34, y: 8, w: [14, 23], r: '1/1', z: 18 }, { x: 53, y: 25, w: [17, 27], r: '1/1', z: 26 }, { x: 74, y: 9, w: [19, 32], r: '4/5', z: 14 }],
    [{ x: 9, y: 22, w: [17, 27], r: '1/1', z: 22 }, { x: 28, y: 7, w: [21, 34], r: '4/5', z: 12 }, { x: 55, y: 10, w: [15, 24], r: '1/1', z: 26 }, { x: 73, y: 20, w: [20, 33], r: '4/5', z: 16 }],
    [{ x: 5, y: 8, w: [18, 30], r: '4/5', z: 14 }, { x: 26, y: 26, w: [15, 25], r: '1/1', z: 24 }, { x: 45, y: 6, w: [22, 36], r: '4/5', z: 10 }, { x: 72, y: 16, w: [18, 29], r: '1/1', z: 20 }]
  ];
  var MOBILE = [{ x: 5, y: 10, w: [46, 99], r: '4/5', z: 10 }, { x: 55, y: 15, w: [39, 99], r: '1/1', z: 18 }, { x: 9, y: 41, w: [36, 99], r: '1/1', z: 24 }, { x: 50, y: 39, w: [43, 99], r: '4/5', z: 14 }];

  function setup(L) {
    var lb = document.querySelector('.lb'); if (!lb) return;
    document.body.appendChild(lb);                 // above the nav, outside the page's layers
    L.add(function () { lb.remove(); document.body.style.overflow = ''; });
    var figs = [].slice.call(lb.querySelectorAll('.lb-f')), imgs = figs.map(function (f) { return f.querySelector('img'); });
    var stage = lb.querySelector('.lb-stage'), foot = lb.querySelector('.lb-foot'), title = lb.querySelector('.lb-title'), role = lb.querySelector('.lb-role'), count = lb.querySelector('.lb-count');
    var tiles = [].slice.call(document.querySelectorAll('.yard-tile'));
    var cur = -1, from = null, busy = false, byKey = false, gs = window.gsap, reduced = window.SJ.reduced;

    function place(i) {
      var lay = innerWidth <= 900 ? MOBILE : LAYOUTS[i % LAYOUTS.length];
      figs.forEach(function (f, n) {
        var s = lay[n];
        f.style.left = s.x + '%'; f.style.top = s.y + 'svh';
        f.style.width = 'min(' + s.w[0] + 'vw, ' + s.w[1] + 'svh)'; f.style.aspectRatio = s.r;
        f.style.setProperty('--z', s.z / 10); f.style.setProperty('--d', (6 + n * 1.3) + 's'); f.style.setProperty('--dl', (-n * 1.7) + 's');
      });
    }
    function fit() {                                // shrink a long name so it stays on one line
      title.style.fontSize = '';
      var max = innerWidth * .92, w = title.scrollWidth;
      if (w > max) title.style.fontSize = (parseFloat(getComputedStyle(title).fontSize) * max / w) + 'px';
    }
    function fill(i) {
      var p = PROJECTS[i];
      imgs.forEach(function (im, n) { im.src = IMG(p.k, n); im.alt = n === 0 ? p.t : ''; });
      title.textContent = p.t; role.textContent = p.studio + ' · ' + p.role + ' · ' + p.yr;
      count.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + PROJECTS.length).slice(-2);
      lb.style.setProperty('--lbc', TINT[p.k] || '#EFECE5');
      place(i); fit();
    }
    function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; if (window.SJ.lenis) window.SJ.lenis[on ? 'stop' : 'start'](); }

    function open(i, el) {
      if (busy) return; cur = i; from = el && el.classList.contains('yard-tile') ? el : tiles[i];
      lb.hidden = false; fill(i); lock(true);
      if (window.SJ.sound) window.SJ.sound.tick(true);
      lb.querySelector('.lb-close').focus({ preventScroll: true });
      if (!gs || reduced) return;
      busy = true;
      gs.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .45, ease: 'power2.out', onComplete: function () { busy = false; } });
    }
    function close() {
      if (busy || cur < 0) return;
      var home = tiles[cur] || from;
      function done() { lb.hidden = true; gs && gs.set(lb, { clearProps: 'opacity' }); lock(false); busy = false; cur = -1; if (byKey) home.focus({ preventScroll: true }); }
      if (!gs || reduced) { done(); return; }
      busy = true;
      gs.to(lb, { opacity: 0, duration: .35, ease: 'power2.inOut', onComplete: done });
    }
    function step(d) {
      if (busy || cur < 0) return;
      var n = (cur + d + PROJECTS.length) % PROJECTS.length; cur = n;
      if (window.SJ.sound) window.SJ.sound.tick(true);
      if (!gs || reduced) { fill(n); return; }
      busy = true;
      var parts = [stage, foot, count];
      gs.to(parts, { opacity: 0, duration: .25, ease: 'power2.in', onComplete: function () {
        fill(n);
        gs.to(parts, { opacity: 1, duration: .45, ease: 'power2.out', onComplete: function () { busy = false; } });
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
