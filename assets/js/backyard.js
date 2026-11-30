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
    var ease = 'power3.inOut';

    function fill(i) {
      var p = PROJECTS[i];
      imgs.forEach(function (im, n) { im.src = IMG(p.k, n + 1); im.alt = n === 0 ? p.t : ''; });
      card.querySelector('b').textContent = p.t; card.querySelector('span').textContent = p.role;
      meta.textContent = p.studio + ' · ' + p.yr; title.textContent = p.t; role.textContent = p.role;
      count.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + PROJECTS.length).slice(-2);
    }
    function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; if (window.SJ.lenis) window.SJ.lenis[on ? 'stop' : 'start'](); }

    // a copy of the clicked picture flies between the tile and the first grid cell
    function fly(a, b, src, radiusA, radiusB, done) {
      var f = document.createElement('div'); f.className = 'lb-fly';
      f.innerHTML = '<img alt="" src="' + src + '">';
      document.body.appendChild(f);
      gs.set(f, { left: a.left, top: a.top, width: a.width, height: a.height, borderRadius: radiusA });
      gs.to(f, { left: b.left, top: b.top, width: b.width, height: b.height, borderRadius: radiusB, duration: .85, ease: ease, onComplete: function () { done(f); } });
    }
    function open(i, el) {
      if (busy) return; busy = true; cur = i; from = el && el.classList.contains('yard-tile') ? el : tiles[i];
      fill(i); lb.hidden = false; lock(true);
      if (window.SJ.sound) window.SJ.sound.tick(true);
      if (!gs || reduced) { busy = false; lb.querySelector('.lb-close').focus(); return; }
      var info = lb.querySelectorAll('.lb-info > *, .lb-close');
      gs.set(cells, { opacity: 0 }); gs.set(info, { opacity: 0, y: 16 }); gs.set(grid, { boxShadow: 'none' });
      gs.fromTo(lb.querySelector('.lb-bg'), { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power2.out' });
      var a = from.getBoundingClientRect(), b = cells[0].getBoundingClientRect();
      fly(a, b, imgs[0].src, 20, '28px 0 0 0', function (f) {
        gs.set(cells[0], { opacity: 1 }); f.remove();
        gs.to(cells.slice(1), { opacity: 1, duration: .6, stagger: .08, ease: 'power2.out' });
        gs.to(grid, { boxShadow: '0 40px 90px -40px rgba(29, 27, 28, .35)', duration: .6 });
        gs.to(info, { opacity: 1, y: 0, duration: .6, stagger: .05, ease: 'power3.out', onComplete: function () { busy = false; } });
        lb.querySelector('.lb-close').focus({ preventScroll: true });
      });
    }
    function close() {
      if (busy || cur < 0) return; busy = true;
      var home = tiles[cur] || from;
      if (!gs || reduced) { lb.hidden = true; lock(false); busy = false; cur = -1; return; }
      var info = lb.querySelectorAll('.lb-info > *, .lb-close');
      gs.to(info, { opacity: 0, duration: .25 });
      gs.to(cells.slice(1), { opacity: 0, duration: .3 });
      var a = cells[0].getBoundingClientRect(), b = home.getBoundingClientRect();
      gs.set(cells[0], { opacity: 0 });
      fly(a, b, imgs[0].src, '28px 0 0 0', 20, function (f) { f.remove(); });
      gs.to(lb.querySelector('.lb-bg'), { opacity: 0, duration: .7, delay: .2, ease: 'power2.inOut', onComplete: function () { lb.hidden = true; lock(false); busy = false; cur = -1; if (byKey) home.focus({ preventScroll: true }); } });
    }
    function step(d) {
      if (busy || cur < 0) return;
      var n = (cur + d + PROJECTS.length) % PROJECTS.length; cur = n;
      if (window.SJ.sound) window.SJ.sound.tick(true);
      if (!gs || reduced) { fill(n); return; }
      busy = true;
      gs.to(cells.concat([title, role, meta]), { opacity: 0, x: -12 * d, duration: .3, stagger: .03, ease: 'power2.in', onComplete: function () {
        fill(n);
        gs.fromTo(cells.concat([title, role, meta]), { opacity: 0, x: 12 * d }, { opacity: 1, x: 0, duration: .5, stagger: .04, ease: 'power3.out', onComplete: function () { busy = false; } });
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
