/* Sejal Jain v2: reveals, the page colour that changes per section, the reel,
   copy email, Mumbai time and the Other work lightbox. No libraries. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the name in the corner steps away once the page scrolls
  var sc = function () { document.body.classList.toggle('scrolled', scrollY > 80); };
  addEventListener('scroll', sc, { passive: true }); sc();

  // reveal on arrival: a slow, plain fade up
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .01 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  // sections marked data-bg="ink" turn the whole page dark while they hold the middle of the screen
  var themed = [].slice.call(document.querySelectorAll('[data-bg]'));
  if (themed.length) {
    var tick = function () {
      var mid = innerHeight / 2, t = '';
      themed.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) t = s.getAttribute('data-bg'); });
      if (t) document.body.setAttribute('data-theme', t); else document.body.removeAttribute('data-theme');
    };
    var raf = 0;
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; tick(); }); }, { passive: true });
    addEventListener('resize', tick); tick();
  }

  // reel: both case study films in turn, playing only while on screen
  var reel = document.querySelector('[data-reel] video');
  if (reel) {
    var films = [['assets/video/work-linen.mp4', 'assets/img/work/linen.jpg'], ['assets/video/work-blog.mp4', 'assets/img/work/blog.jpg']], f = 0;
    reel.addEventListener('ended', function () {
      f = (f + 1) % films.length; reel.poster = films[f][1]; reel.src = films[f][0]; reel.play().catch(function () {});
    });
    if (reduce) reel.setAttribute('controls', '');
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) reel.play().catch(function () {}); else reel.pause(); });
      }, { threshold: .25 }).observe(reel);
    }
  }

  // copy email
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy'), done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () { sel(); });
      else sel();
      function sel() { var a = b.previousElementSibling, r = document.createRange(); r.selectNodeContents(a); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    });
  });

  // local time in Mumbai
  var tm = document.querySelector('[data-time]');
  if (tm) {
    var show = function () {
      try { tm.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()) + ' in Mumbai'; } catch (err) {}
    };
    show(); setInterval(show, 30000);
  }

  // Other work: one picture at a time, through every project in order
  var lb = document.querySelector('.lb');
  if (lb) {
    var cards = [].slice.call(document.querySelectorAll('.ow-card')), all = [], opener = null;
    cards.forEach(function (c, ci) {
      c.getAttribute('data-srcs').split('|').forEach(function (src, j, arr) { all.push({ src: src, line: c.getAttribute('data-line'), j: j, n: arr.length, ci: ci }); });
    });
    var img = lb.querySelector('img'), ln = lb.querySelector('.lb-line'), ct = lb.querySelector('.lb-count'), at = 0;
    var show2 = function (i) {
      at = (i + all.length) % all.length; var p = all[at];
      img.src = p.src; img.alt = cards[p.ci].querySelector('img').alt + ', picture ' + (p.j + 1);
      ln.innerHTML = p.line; ct.textContent = (p.j + 1) + ' / ' + p.n;
      var nx = all[(at + 1) % all.length]; (new Image()).src = nx.src;
    };
    var open = function (ci) {
      opener = cards[ci]; for (var i = 0; i < all.length; i++) if (all[i].ci === ci) { show2(i); break; }
      lb.hidden = false; document.documentElement.classList.add('lb-open'); lb.querySelector('.lb-close').focus();
    };
    var close = function () { lb.hidden = true; document.documentElement.classList.remove('lb-open'); if (opener) opener.focus(); };
    cards.forEach(function (c, ci) { c.addEventListener('click', function () { open(ci); }); });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show2(at - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show2(at + 1); });
    lb.addEventListener('click', function (ev) { if (ev.target === lb) close(); });
    addEventListener('keydown', function (ev) {
      if (lb.hidden) return;
      if (ev.key === 'Escape') close(); else if (ev.key === 'ArrowRight') show2(at + 1); else if (ev.key === 'ArrowLeft') show2(at - 1);
    });
    var x0 = null;
    lb.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (ev) { if (x0 === null) return; var dx = ev.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show2(at + (dx < 0 ? 1 : -1)); x0 = null; });
  }
})();
