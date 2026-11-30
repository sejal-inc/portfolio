/* Backyard: a loose row of projects; click one and its picture grows into a
   lightbox with a four-image grid. Arrows and the keyboard move between
   projects, Esc or a click outside closes and the picture flies back home. */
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
  var IMG = function (k, n) { return 'assets/img/backyard/' + k + '-' + n + '.jpg'; };

  function setup(L) {
    var lb = document.querySelector('.lb'); if (!lb) return;
    document.body.appendChild(lb);                 // above the nav, outside the page's layers
    L.add(function () { lb.remove(); document.body.style.overflow = ''; });
    var grid = lb.querySelector('.lb-grid'), cells = [].slice.call(lb.querySelectorAll('.lb-cell')), imgs = cells.slice(0, 3).map(function (c) { return c.querySelector('img'); });
    var card = lb.querySelector('.lb-card'), meta = lb.querySelector('.lb-meta'), title = lb.querySelector('.lb-title'), role = lb.querySelector('.lb-role'), count = lb.querySelector('.lb-count');
    var tiles = [].slice.call(document.querySelectorAll('.yard-tile'));
    var cur = -1, from = null, busy = false, byKey = false, gs = window.gsap, reduced = window.SJ.reduced;

    function fill(i) {
      var p = PROJECTS[i];
      imgs.forEach(function (im, n) { im.src = IMG(p.k, n + 1); im.alt = n === 0 ? p.t : ''; });
      card.querySelector('b').textContent = p.t; card.querySelector('span').textContent = p.role;
      meta.textContent = p.studio + ' · ' + p.yr; title.textContent = p.t; role.textContent = p.role;
      count.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + PROJECTS.length).slice(-2);
    }
    function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; if (window.SJ.lenis) window.SJ.lenis[on ? 'stop' : 'start'](); }

    // open and close are a plain fade of the whole lightbox: nothing slides or flies
    function open(i, el) {
      if (busy) return; cur = i; from = el && el.classList.contains('yard-tile') ? el : tiles[i];
      fill(i); lb.hidden = false; lock(true);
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
      var parts = [grid, title, role, meta];
      gs.to(parts, { opacity: 0, duration: .25, ease: 'power2.in', onComplete: function () {
        fill(n);
        gs.to(parts, { opacity: 1, duration: .4, ease: 'power2.out', onComplete: function () { busy = false; } });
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
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
    });
  }
  (window.SJQ = window.SJQ || []).push(['backyard', setup]);
})();
