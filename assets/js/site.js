/* Shared behaviour for every page: split pill navigation, mobile menu,
   cursor, loader and welcome, sound, footer reveal, slow anchor scrolling,
   reveals. Plain JavaScript plus GSAP (free) for scroll work. */
(function () {
  'use strict';

  var EMAIL = 'jsejaldesigns@gmail.com';
  var LINKEDIN = 'https://www.linkedin.com/in/jain-sejal';
  var INSTAGRAM = 'https://www.instagram.com/jsejal_';

  var root = document.documentElement;
  var body = document.body;
  var page = body.getAttribute('data-page') || '';
  var isHome = page === 'home';
  function readPage() { page = body.getAttribute('data-page') || ''; isHome = page === 'home'; }
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var store = {
    get: function (k) { try { return localStorage.getItem('sj.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('sj.' + k, v); } catch (e) {} },
    sget: function (k) { try { return sessionStorage.getItem('sj.' + k); } catch (e) { return null; } },
    sset: function (k, v) { try { sessionStorage.setItem('sj.' + k, v); } catch (e) {} }
  };
  var PIECE = 'M20 30H40C38 16 62 16 60 30H80V50C94 48 94 72 80 70V90H60C62 78 38 78 40 90H20V70C32 72 32 48 20 50Z';
  var PIECE_SVG = '<svg viewBox="10 10 90 90" aria-hidden="true"><path d="' + PIECE + '" fill="currentColor"/></svg>';
  window.SJ = Object.assign(window.SJ || {}, { PIECE: PIECE, PIECE_SVG: PIECE_SVG, reduced: reduced, fine: fine });

  /* ------------------------------------------------------------------ Page lifecycle
     Pages swap in place (see the router below), so the music, nav, cursor and
     footer never reload. Each page's script registers a setup with
       (window.SJQ = window.SJQ || []).push(['home', function (life) { ... }]);
     and uses `life` for anything global (listeners, loops, observers, scroll),
     so all of it stops cleanly when the visitor moves to another page. */
  function Life() { this.fns = []; this.dead = false; }
  Life.prototype = {
    add: function (fn) { this.fns.push(fn); return fn; },
    on: function (t, type, fn, o) { t.addEventListener(type, fn, o); this.add(function () { t.removeEventListener(type, fn, o); }); },
    io: function (cb, o) { var x = new IntersectionObserver(cb, o); this.add(function () { x.disconnect(); }); return x; },
    raf: function (fn) {   // a frame loop that ends with the page
      var self = this, id = 0;
      (function f(t) { if (self.dead) return; fn(t); id = requestAnimationFrame(f); })(performance.now());
      this.add(function () { cancelAnimationFrame(id); });
    },
    every: function (fn, ms) { var id = setInterval(fn, ms); this.add(function () { clearInterval(id); }); },
    scroll: function (fn) {   // Lenis scroll if there is one, else the native event
      if (window.SJ.lenis) { var off = window.SJ.lenis.on('scroll', fn); this.add(typeof off === 'function' ? off : function () { window.SJ.lenis.off('scroll', fn); }); }
      else this.on(window, 'scroll', fn, { passive: true });
    },
    kill: function () { this.dead = true; var f = this.fns.reverse(); this.fns = []; f.forEach(function (fn) { try { fn(); } catch (e) { console.warn(e); } }); }
  };
  var setups = {};
  var live = null;   // set once the current page has started: late scripts join it
  function register(entry) {
    var k = entry[0], s = { fn: entry[1], early: entry[2] === 'early' };
    (setups[k] = setups[k] || []).push(s);
    if (live && live.page === k && !live.life.dead && (s.early || live.started)) live.start(s);
  }
  (window.SJQ || []).forEach(register);
  window.SJQ = { push: register };   // scripts loaded later register straight away


  /* ------------------------------------------------------------------ Sound
     Background music: a track made for the site (tools/music.py), in two stems
     that loop together. "bed" (chords, pad, bass) plays everywhere; "groove"
     (drums, trumpet, synth lead) fades out on reading pages and back in
     elsewhere. The files load only when someone turns sound on, and since pages
     swap in place, the music never restarts between pages. */
  var Sound = {
    on: false, ctx: null, master: null, groove: null, loading: null, started: false,
    PRE: 1, LOOP: 2016000 / 44100,          // one second of pre-roll, then the exact loop
    mood: /^(case|work)$/.test(document.body.getAttribute('data-page') || '') ? 'read' : 'main',
    init: function () {
      if (this.ctx) return this.ctx;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      var c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
      this.bedGain = c.createGain(); this.bedGain.connect(this.master);
      this.groove = c.createGain(); this.groove.gain.value = this.mood === 'read' ? 0 : 1; this.groove.connect(this.master);
      return c;
    },
    load: function () {
      if (this.loading) return this.loading;
      var c = this.ctx;
      function decode(buf) { return new Promise(function (ok, no) { var p = c.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); }); }
      return (this.loading = Promise.all(['bed', 'groove'].map(function (n) {
        return fetch('assets/audio/' + n + '.mp4').then(function (r) { return r.arrayBuffer(); }).then(decode);
      })));
    },
    start: function () {
      var self = this;
      this.load().then(function (bufs) {
        if (self.started) return;
        self.started = true;
        var t = self.ctx.currentTime + .1;
        [self.bedGain, self.groove].forEach(function (dest, i) {
          var src = self.ctx.createBufferSource();
          src.buffer = bufs[i]; src.loop = true; src.loopStart = self.PRE; src.loopEnd = self.PRE + self.LOOP;
          src.connect(dest); src.start(t, self.PRE);          // both stems from the same moment: always in step
        });
      }).catch(function () { self.loading = null; });
    },
    setMood: function (m) {
      this.mood = m;
      if (!this.groove) return;
      var g = this.groove.gain, now = this.ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(m === 'read' ? 0 : 1, now + 2.5);   // drums and lead drift out for reading
    },
    fade: function (to, secs) {
      var g = this.master.gain, now = this.ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);   // start from where it is: no jump
      g.linearRampToValueAtTime(to, now + secs);
    },
    setOn: function (v, wait) {
      this.on = v; store.set('sound', v ? 'on' : 'off');
      if (v) {
        if (!this.init()) return;
        this.ctx.resume();                     // unlock audio inside the click itself (browsers need that)
        var self = this, go = function () { if (!self.on) return; self.start(); self.fade(.6, wait ? 1.2 : 1.5); };
        if (wait) { this.load(); setTimeout(go, wait); } else go();   // wait: let the loader finish first
      } else if (this.ctx) {
        this.fade(0, .6);
      }
      document.querySelectorAll('[data-sound]').forEach(function (b) {
        b.classList.toggle('is-on', v); b.setAttribute('aria-pressed', v ? 'true' : 'false');
        b.setAttribute('aria-label', v ? 'Turn sound off' : 'Turn sound on');
      });
    },
    tick: function (hi) {
      if (!this.on || !this.ctx) return;
      var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(hi ? 1320 : 880, t); o.frequency.exponentialRampToValueAtTime(hi ? 990 : 660, t + .08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hi ? .05 : .03, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .12);
      o.connect(g).connect(this.master); o.start(t); o.stop(t + .14);
    }
  };
  window.SJ.sound = Sound;

  /* ------------------------------------------------------------------ Navigation */
  var contactHref = document.getElementById('contact') ? '#contact' : 'index.html#contact';
  var LINKS = [
    { href: 'index.html', label: 'Home', key: 'home' },
    { href: 'work.html', label: 'Selected work', key: 'work' },
    { href: 'backyard.html', label: 'Backyard', key: 'backyard' },
    { href: 'about.html', label: 'About', key: 'about' },
    { href: contactHref, label: 'Talk to Sejal', key: 'contact', cta: true }
  ];
  function link(n) { return '<a class="' + (n.cta ? 'btn btn--sm' : 'pill') + ' nav-link" href="' + n.href + '"' + (n.key === page ? ' aria-current="page"' : '') + '>' + n.label + '</a>'; }

  function buildNav() {
    var n = document.createElement('nav');
    n.className = 'nav';
    n.setAttribute('aria-label', 'Main');
    n.innerHTML =
      '<div>' + LINKS.slice(0, 2).map(link).join('') + '</div>' +
      '<div>' + LINKS.slice(2).map(link).join('') +
        '<button class="pill round" type="button" data-sound aria-pressed="false" aria-label="Turn sound on"><span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
        '<button class="pill menu-btn" type="button" data-menu-open aria-expanded="false" aria-controls="menu">Menu</button>' +
      '</div>' +
      '<a class="nav-mark" href="index.html" aria-label="Sejal Jain, home">Sejal Jain</a>';
    if (!isHome) n.classList.add('show-mark');
    body.insertBefore(n, body.firstChild);
    // a soft blurred band behind the pills once they sit at the top
    var veil = document.createElement('div'); veil.className = 'nav-veil'; veil.setAttribute('aria-hidden', 'true');
    body.insertBefore(veil, n);
    // Home: the pills start at the bottom of the hero and travel up exactly with the scroll,
    // then stay at the top (no jump). Everywhere: they switch to dark glass over dark sections.
    var start = 0;
    function measure() { start = isHome ? Math.max(0, innerHeight - 40 - 40 - 16) : 0; }
    function place(y) {
      if (isHome) n.style.transform = 'translate3d(0,' + Math.max(0, start - y).toFixed(1) + 'px,0)';
      var navY = n.getBoundingClientRect().top + 20, dark = false;
      document.querySelectorAll('[data-dark]').forEach(function (el) {
        var cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < .5) return;
        var r = el.getBoundingClientRect(); if (r.height && r.top <= navY && r.bottom >= navY && r.left <= innerWidth / 2 && r.right >= innerWidth / 2) dark = true;   // under the nav, across the middle of the screen (sideways panels too)
      });
      n.classList.toggle('on-dark', dark);
      veil.classList.toggle('on-dark', dark);
      veil.classList.toggle('is-on', !isHome || y >= start - 2);
    }
    measure(); place(scrollY);
    window.SJ.navPlace = place;
    window.SJ.navMeasure = function () { measure(); place(scrollY); };
    addEventListener('resize', function () { measure(); place(scrollY); });
    addEventListener('scroll', function () { if (!window.SJ.lenis) place(scrollY); }, { passive: true });
  }

  // after a page swap: which link is current, and the small name in the nav
  function navUpdate() {
    document.querySelectorAll('.nav a.nav-link, .menu li a').forEach(function (a) {
      var key = (LINKS.filter(function (l) { return l.href === a.getAttribute('href'); })[0] || {}).key;
      if (key === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var n = document.querySelector('.nav');
    if (n) { n.classList.toggle('show-mark', !isHome); n.style.transform = ''; }
    if (window.SJ.navMeasure) window.SJ.navMeasure();
  }

  function buildMenu() {
    var m = document.createElement('div');
    m.className = 'menu'; m.id = 'menu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Menu');
    m.innerHTML =
      '<div class="menu-top"><span></span><button class="pill" type="button" data-menu-close>Close</button></div>' +
      '<ul>' + LINKS.map(function (l) { return '<li><a href="' + l.href + '"' + (l.key === page ? ' aria-current="page"' : '') + '>' + l.label + '</a></li>'; }).join('') + '</ul>' +
      '<div class="menu-foot"><a href="' + INSTAGRAM + '" target="_blank" rel="noopener">Instagram ↗</a><a href="' + LINKEDIN + '" target="_blank" rel="noopener">LinkedIn ↗</a><a href="mailto:' + EMAIL + '">Email ↗</a></div>';
    body.appendChild(m);
    var openBtn = document.querySelector('[data-menu-open]');
    function open() { m.classList.add('is-open'); openBtn.setAttribute('aria-expanded', 'true'); body.style.overflow = 'hidden'; Sound.tick(true); setTimeout(function () { m.querySelector('[data-menu-close]').focus(); }, 300); }
    function close() { m.classList.remove('is-open'); openBtn.setAttribute('aria-expanded', 'false'); body.style.overflow = ''; }
    openBtn.addEventListener('click', open);
    m.querySelector('[data-menu-close]').addEventListener('click', function () { close(); openBtn.focus(); });
    m.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('is-open')) { close(); openBtn.focus(); } });
  }

  /* ------------------------------------------------------------------ Footer: sharp, centred, revealed from underneath */
  function buildFooter() {
    var f = document.createElement('footer');
    f.className = 'footer';
    var pages = [['index.html', 'Home'], ['work.html', 'Selected work'], ['backyard.html', 'Backyard'], ['about.html', 'About']];
    var social = [[INSTAGRAM, 'Instagram'], [LINKEDIN, 'LinkedIn'], ['mailto:' + EMAIL, 'Email']];
    f.innerHTML =
      '<div class="footer-top">' +
        '<p class="footer-msg">Got a brand problem worth <span class="accent">solving?</span> Let’s talk.</p>' +
        '<p class="footer-mail"><a href="mailto:' + EMAIL + '">' + EMAIL + '</a><button class="footer-copy" type="button">Copy</button></p>' +
      '</div>' +
      '<div class="footer-cols">' +
        '<nav class="footer-col" aria-label="Around the house"><span class="label">Around the house</span>' + pages.map(function (l) { return '<a href="' + l[0] + '">' + l[1] + '</a>'; }).join('') + '</nav>' +
        '<nav class="footer-col footer-col--r" aria-label="Elsewhere"><span class="label">Elsewhere</span>' + social.map(function (l) { return '<a href="' + l[0] + '"' + (l[0].indexOf('http') === 0 ? ' target="_blank" rel="noopener"' : '') + '>' + l[1] + ' <span aria-hidden="true">↗</span></a>'; }).join('') + '</nav>' +
      '</div>' +
      '<div class="footer-base"><small class="footer-open"><i aria-hidden="true"></i>Open to brand strategy and marketing roles</small><small class="footer-time">Mumbai</small><small>© 2026 Sejal Jain</small></div>';
    body.appendChild(f);
    // the copy button, and the time where Sejal is right now
    var cp = f.querySelector('.footer-copy');
    cp.addEventListener('click', function () {
      function ok() { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy'; }, 1600); }
      try { navigator.clipboard.writeText(EMAIL).then(ok, function () {}); } catch (e) {}
    });
    var tm = f.querySelector('.footer-time');
    function tick() {
      try { tm.textContent = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date()).replace(/\s?(am|pm)/i, function (m) { return ' ' + m.trim().toLowerCase(); }) + ' in Mumbai'; } catch (e) { tm.textContent = 'Mumbai, India'; }
    }
    tick(); setInterval(tick, 20000);
    function size() { root.style.setProperty('--footer-h', f.offsetHeight + 'px'); }
    window.SJ.footerFit = function () {
      var pg = document.querySelector('.page'), off = body.getAttribute('data-footer') === 'off';
      f.style.display = off ? 'none' : '';
      if (pg && !off) pg.classList.add('has-footer-reveal');
      size();
    };
    window.SJ.footerFit(); addEventListener('resize', size);
  }

  /* ------------------------------------------------------------------ Cursor
     Ring by default (inverts over dark things). Over [data-cursor="work"]:
     a cream pill with a pink puzzle piece. Over [data-cursor="puzzle"]:
     a pink puzzle piece. Over .lens numbers: the part under the cursor turns pink. */
  function buildCursor() {
    if (!fine) return;
    var c = document.createElement('div');
    c.className = 'cursor'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<span class="ring"></span><span class="cur-pill"><span class="t">Dive in</span></span>';
    body.appendChild(c);
    root.classList.add('has-cursor');
    var label = c.querySelector('.t'), x = -200, y = -200, cx = x, cy = y, lenses = [];
    addEventListener('pointermove', function (e) { x = e.clientX; y = e.clientY; }, { passive: true });
    addEventListener('pointerdown', function () { c.classList.add('is-down'); });
    addEventListener('pointerup', function () { c.classList.remove('is-down'); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest('[data-cursor]'), kind = t && t.getAttribute('data-cursor');
      var l = e.target.closest('a, button, [role="button"]');
      if (l && l.classList.contains('loader-go')) l = null;   // the loader's full-screen button keeps the ring small
      c.classList.toggle('is-work', kind === 'work');
      c.classList.toggle('is-lens', !!e.target.closest('.lens-on'));
      if (kind === 'work') label.textContent = t.getAttribute('data-cursor-text') || 'Dive in';
      c.classList.toggle('is-link', !kind && !!l);
      if (l && !l.contains(e.relatedTarget)) Sound.tick(false);
    });
    document.addEventListener('pointerleave', function () { x = y = -200; });

    // pink lens: wrap each number with a pink copy, clipped to the cursor.
    // The rule across the site: a word in a heading turns pink whole (.accent);
    // a number or stat turns pink only where the cursor is (this lens).
    var LENS = '.lens, .p-results b, .work-stats dt, .p-mini b, .ch-bars b, .ch-cols b';
    function lensScan() {   // also called after a section rebuilds its cards
      lenses = [];
      document.querySelectorAll(LENS).forEach(function (el) {
        el.classList.add('lens-on');
        var copy = el.querySelector('.lens-copy');
        if (!copy) { copy = document.createElement('span'); copy.className = 'lens-copy'; copy.setAttribute('aria-hidden', 'true'); copy.textContent = el.textContent; el.appendChild(copy); }
        lenses.push({ el: el, copy: copy, on: false });
      });
    }
    lensScan(); window.SJ.lensScan = lensScan;
    var R = 34, frame = 0;
    // the ring is ink on light surfaces and cream on dark ones, so it never disappears
    function onDark() {
      var el = document.elementFromPoint(x, y); if (!el) return false;
      if (el.closest('[data-dark], .footer, .loader, .lost')) return true;
      return body.classList.contains('rays-on') && !!el.closest('.hero, .intro');
    }
    (function loop() {
      cx += (x - cx) * (reduced ? 1 : .2); cy += (y - cy) * (reduced ? 1 : .2);
      c.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      if (++frame % 6 === 0 && x > -100) c.classList.toggle('on-dark', onDark());
      for (var i = 0; i < lenses.length; i++) {
        var L = lenses[i], r = L.el.getBoundingClientRect();
        var near = cx > r.left - R && cx < r.right + R && cy > r.top - R && cy < r.bottom + R;
        if (near) { L.copy.style.clipPath = 'circle(' + R + 'px at ' + (cx - r.left) + 'px ' + (cy - r.top) + 'px)'; L.on = true; }
        else if (L.on) { L.copy.style.clipPath = 'circle(0 at -100px -100px)'; L.on = false; }
      }
      requestAnimationFrame(loop);
    })();
  }

  /* ------------------------------------------------------------------ Slow, visible anchor scrolling */
  function anchors() {
    function go(id, push) {
      var t = document.getElementById(id); if (!t) return false;
      var y = t.getBoundingClientRect().top + scrollY;
      if (window.SJ.lenis) window.SJ.lenis.scrollTo(y, { duration: Math.min(2.6, 1.4 + Math.abs(y - scrollY) / 4000), easing: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } });
      else if (window.gsap && window.ScrollToPlugin && !reduced) gsap.to(window, { scrollTo: { y: y, autoKill: true }, duration: Math.min(2.4, 1.2 + Math.abs(y - scrollY) / 4000), ease: 'power3.inOut' });
      else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
      if (push) history.replaceState(null, '', '#' + id);
      return true;
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]'); if (!a) return;
      var href = a.getAttribute('href'), i = href.indexOf('#'); if (i < 0) return;
      var file = href.slice(0, i), id = href.slice(i + 1);
      var here = location.pathname.split('/').pop() || 'index.html';
      if (file && file !== here) return;
      if (id && go(id, true)) e.preventDefault();
    });
    // arriving from another page with #contact: start at the top, then glide down
    if (location.hash.length > 1) {
      var id = location.hash.slice(1);
      if (document.getElementById(id)) { history.scrollRestoration = 'manual'; scrollTo(0, 0); window.SJ.pendingHash = id; }
    }
    window.SJ.scrollToId = go;
  }

  /* ------------------------------------------------------------------ Loader (home, once a visit)
     Black screen, a small frame between brackets that widens as things load
     while images flick through it. Once loaded: click anywhere to dive in with
     sound, or "Enter without sound" at the bottom. Nothing plays while the
     loader is up; music, if chosen, starts as the site opens. */
  function scrambleTo(el, text, total) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', n = 0; total = total || 16;
    (function step() {
      var out = '';
      for (var i = 0; i < text.length; i++) out += (n > total * (i + 1) / text.length || text[i] === ' ' || text[i] === '(' || text[i] === ')') ? text[i] : chars[Math.floor(Math.random() * chars.length)];
      el.textContent = out;
      if (++n <= total) requestAnimationFrame(step); else el.textContent = text;
    })();
  }
  function runLoader(done) {
    var el = document.querySelector('.loader');
    if (!el) { done(); return; }
    if (store.sget('entered') || reduced) { el.remove(); done(); return; }
    body.style.overflow = 'hidden'; scrollTo(0, 0); if (window.SJ.lenis) window.SJ.lenis.stop();
    var frame = el.querySelector('.loader-frame'), status = el.querySelector('.loader-status'), hint = el.querySelector('.loader-hint');
    var slides = [].slice.call(el.querySelectorAll('.loader-hole i')), k = 0, flick = 0;
    var tasks = [document.fonts ? document.fonts.ready : Promise.resolve(), window.SJ.heroReady || Promise.resolve(),
      new Promise(function (r) { if (document.readyState === 'complete') r(); else addEventListener('load', r); }),
      new Promise(function (r) { setTimeout(r, 3000); })];
    var target = 0, shown = 0, ready = false, entering = false, t0 = performance.now(), lastFlick = 0;
    tasks.forEach(function (p) { p.then(function () { target += 100 / tasks.length; }); });
    function fw(p) { var h = frame.offsetHeight; return Math.max(2, h * .78 * p); }
    // the textures keep flicking (slower once loaded) until you enter
    (function flick(now) {
      if (entering) return;
      if (now - lastFlick > (ready ? 260 : 140) && shown > 4) { lastFlick = now; slides.forEach(function (s) { s.classList.remove('on'); }); slides[k++ % slides.length].classList.add('on'); }
      requestAnimationFrame(flick);
    })(t0);
    var prevT = t0;
    (function tick(now) {
      var dt = Math.min(.25, (now - prevT) / 1000); prevT = now;   // time-based, so slow devices don't crawl
      var limit = Math.min(target, (now - t0) / 30);
      shown += (limit - shown) * (1 - Math.exp(-dt * 6)); if (limit - shown < .6) shown = limit;
      frame.style.setProperty('--fw', fw(shown / 100) + 'px');
      if (shown >= 100) { finish(); return; }
      requestAnimationFrame(tick);
    })(t0);
    // keywords come in as scrambled letters that settle, like SCRL
    var words = [].slice.call(el.querySelectorAll('.void-row > span')).map(function (w) { var t = w.textContent; w.textContent = ''; return [w, t]; });
    function finish() {
      scrambleTo(status, '( LOADED )');
      setTimeout(function () {
        ready = true; el.classList.add('is-ready'); el.querySelector('.loader-go').focus({ preventScroll: true });
        if (Sound.init()) Sound.load();    // fetch the music quietly now (nothing plays), so it can start the moment the loader fades
        words.forEach(function (w, i) { setTimeout(function () { w[0].textContent = w[1].replace(/\S/g, ' '); scrambleTo(w[0], w[1], 26); }, i * 70); });
      }, 900);
    }
    // "Click to enable sound" sits right beside the pointer
    el.addEventListener('pointermove', function (e) { hint.style.transform = 'translate(' + (e.clientX + 16) + 'px,' + (e.clientY - 5) + 'px)'; el.classList.add('has-pointer'); });
    function enter(sound) {
      if (!ready || entering) return;
      entering = true;
      Sound.setOn(sound, 850);          // the loader has faded out by now: music comes in with the hero
      store.sset('entered', '1');
      el.classList.add('is-entering');
      body.style.overflow = ''; if (window.SJ.lenis) window.SJ.lenis.start();
      done();
      setTimeout(function () { el.remove(); }, 1600);
    }
    el.querySelector('.loader-skip').addEventListener('click', function (e) { e.stopPropagation(); enter(false); });
    el.addEventListener('click', function () { enter(true); });
  }

  /* ------------------------------------------------------------------ Page transition (Supersolid style)
     An arched dark sheet with a glowing pink-violet rim rises over the page;
     the next page opens under it and the sheet carries on up and away. */
  function pageTransition() {
    var wrap = document.createElement('div');
    wrap.className = 'pt'; wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="ptg" x1="0" x2="1"><stop offset="0" stop-color="#6E3BFF"/><stop offset=".5" stop-color="#FF0592"/><stop offset="1" stop-color="#6E3BFF"/></linearGradient></defs><path class="sheet"/><path class="rim"/></svg>';
    body.appendChild(wrap);
    var sheet = wrap.querySelector('.sheet'), rim = wrap.querySelector('.rim');
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function run(ms, draw, cb) {
      var s = performance.now();
      (function f(now) { var t = Math.min(1, (now - s) / ms); draw(ease(t)); if (t < 1) requestAnimationFrame(f); else if (cb) cb(); })(s);
    }
    function cover(cb) {   // sheet rises from the bottom, top edge arched
      wrap.classList.add('is-on');
      run(900, function (e) {
        var y = 100 - 112 * e, c = 22 * Math.sin(Math.PI * Math.min(1, e * 1.1));
        sheet.setAttribute('d', 'M0 100 L0 ' + y + ' Q50 ' + (y - c) + ' 100 ' + y + ' L100 100 Z');
        rim.setAttribute('d', 'M0 ' + y + ' Q50 ' + (y - c) + ' 100 ' + y);
      }, cb);
    }
    function reveal() {    // sheet carries on up, bottom edge curving, uncovering the new page
      wrap.classList.add('is-on'); root.classList.remove('pt-in');
      run(1200, function (e) {
        var y = 100 - 112 * e, c = 22 * Math.sin(Math.PI * Math.min(1, e * 1.05));
        sheet.setAttribute('d', 'M0 -5 L100 -5 L100 ' + y + ' Q50 ' + (y + c) + ' 0 ' + y + ' Z');
        rim.setAttribute('d', 'M100 ' + y + ' Q50 ' + (y + c) + ' 0 ' + y);
      }, function () { wrap.classList.remove('is-on'); });
      // once the page has settled (no shift, no blur), measure everything again
      setTimeout(function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 1150);
    }
    if (root.classList.contains('pt-in')) {
      try { sessionStorage.removeItem('sj.pt'); } catch (e) {}
      if (reduced) root.classList.remove('pt-in'); else setTimeout(reveal, 120);
    }
    addEventListener('pageshow', function (e) { if (e.persisted) { wrap.classList.remove('is-on'); root.classList.remove('pt-in'); } });

    /* The router: the next page is fetched while the sheet rises, the old page
       stops, the new one is swapped in under the sheet, and the sheet lifts.
       The document never reloads, so the music plays straight through. Anything
       unexpected falls back to a normal page load. */
    var busy = false, loaded = {};
    [].forEach.call(document.querySelectorAll('script[src]'), function (sc) { loaded[sc.getAttribute('src')] = true; });
    function loadScript(src) {
      return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.body.appendChild(sc); loaded[src] = true; });
    }
    function go(href, push) {
      if (busy) return; busy = true;
      var got = fetch(href, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw r.status; return r.text(); });
      var covered = new Promise(function (ok) { reduced ? ok() : cover(ok); });
      Promise.all([got, covered]).then(function (res) {
        var doc = new DOMParser().parseFromString(res[0], 'text/html'), next = doc.querySelector('.page');
        if (!next) throw 'no page';
        var need = [].map.call(doc.querySelectorAll('script[src]'), function (sc) { return sc.getAttribute('src'); }).filter(function (src) { return !loaded[src]; });
        saveSpot();                                       // remember where you were, for Back
        unmount();
        store.sset('entered', '1');                       // no loader once you're in
        return need.reduce(function (p, src) { return p.then(function () { return loadScript(src); }); }, Promise.resolve()).then(function () {
          document.title = doc.title;
          ['data-page', 'data-footer'].forEach(function (a) { var v = doc.body.getAttribute(a); if (v === null) body.removeAttribute(a); else body.setAttribute(a, v); });
          body.classList.remove('rays-on'); (doc.body.className || '').split(/\s+/).forEach(function (c) { if (c) body.classList.add(c); });
          root.style.removeProperty('--rp');
          root.classList.add('pt-in');                     // the new page starts soft, then comes into focus
          var cur = document.querySelector('.page'), fresh = document.importNode(next, true);
          cur.parentNode.replaceChild(fresh, cur);
          if (push) history.pushState({ sj: 1 }, '', href);
          var hash = new URL(href, location.href).hash.slice(1);
          if (window.SJ.lenis) window.SJ.lenis.scrollTo(0, { immediate: true, force: true }); scrollTo(0, 0);
          here = spotKey(href);
          mount(false);
          if (window.SJ.lenis) window.SJ.lenis.resize();
          if (!push && !hash) restoreSpot();               // Back / Forward: land where you left it
          busy = false;
          if (reduced) root.classList.remove('pt-in'); else requestAnimationFrame(function () { requestAnimationFrame(reveal); });
          if (hash) setTimeout(function () { window.SJ.scrollToId(hash, false); }, 900);
        });
      }).catch(function () { location.href = href; });
    }
    window.SJ.go = go;
    addEventListener('popstate', function () { go(location.href, false); });
    history.replaceState({ sj: 1 }, '');
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
      if (url.pathname === location.pathname) {   // same page: anchors handle hashes; a plain link glides to the top
        if (!url.hash) { e.preventDefault(); if (window.SJ.lenis) window.SJ.lenis.scrollTo(0, { duration: 1.6 }); else if (window.gsap && window.ScrollToPlugin) gsap.to(window, { scrollTo: 0, duration: 1.4, ease: 'power3.inOut' }); else scrollTo({ top: 0, behavior: 'smooth' }); }
        return;
      }
      if (/(^|\/)404\.html$/.test(url.pathname)) return;
      e.preventDefault();
      Sound.tick(true);
      go(url.href, true);
    });
  }

  /* ------------------------------------------------------------------ Small behaviours */
  function scrl(life) {
    var el = document.querySelector('.scrl .g'); if (!el || reduced) return;
    var words = ['s cr l', 'scroll'], i = 0;
    function swap() { i = 1 - i; scrambleTo(el, words[i]); }
    life.every(swap, 2600);
    var near = false;
    life.on(window, 'pointermove', function (e) {
      var r = el.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      if (d < 120 && !near) { near = true; swap(); } else if (d > 160) near = false;
    }, { passive: true });
  }

  function copyEmail() {
    document.querySelectorAll('[data-copy-email]').forEach(function (b) {
      b.addEventListener('click', function () {
        var orig = b.textContent;
        function ok() { b.textContent = 'Copied'; setTimeout(function () { b.textContent = orig; }, 1600); }
        try { navigator.clipboard.writeText(EMAIL).then(ok, function () { b.textContent = EMAIL; }); } catch (e) { b.textContent = EMAIL; }
      });
    });
  }

  function reveals(life) {
    var un = document.querySelectorAll('.unveil');
    if (!('IntersectionObserver' in window) || reduced) un.forEach(function (n) { n.classList.add('in'); });
    else { var io2 = life.io(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }); }, { threshold: .5 }); un.forEach(function (n) { io2.observe(n); }); }
    var items = document.querySelectorAll('.reveal'), charts = document.querySelectorAll('.grow');
    if (!('IntersectionObserver' in window) || reduced) { items.forEach(function (n) { n.classList.add('in'); }); charts.forEach(function (n) { n.classList.add('in'); }); return; }
    var io = life.io(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .15 });
    items.forEach(function (n) { io.observe(n); });
    // a chart waits until it is fully on screen and away from the edges, then
    // holds a beat before it draws, so you see it arrive before it moves
    var io3 = life.io(function (es) { es.forEach(function (e) {
      var tall = e.rootBounds && e.intersectionRect.height >= e.rootBounds.height * .9;   // a chart taller than the screen
      if (e.intersectionRatio < .95 && !tall) return;
      io3.unobserve(e.target); var n = e.target;
      setTimeout(function () { if (!life.dead) n.classList.add('in'); }, 350);
    }); }, { threshold: [.5, .75, .95, 1], rootMargin: '-8% -12% -8% -12%' });
    charts.forEach(function (n) { io3.observe(n); });
  }

  /* ------------------------------------------------------------------ Snap
     Full-screen sections marked data-snap never stop half on screen. When
     scrolling settles inside or next to one, the page glides on, in the
     direction it was going, to the nearest clean edge: the section filling the
     screen, or the section fully gone. */
  function snapSections(life) {
    window.SJ.snapWheel = null;
    var els = [].slice.call(document.querySelectorAll('[data-snap]')); if (!els.length) return;
    life.add(function () { window.SJ.snapWheel = null; });
    var last = scrollY, dir = 1, timer = null, gliding = false, cool = false, lastWheel = 0, lastAbs = 0, glideEnd = 0;
    function docTop(el) { return el.getBoundingClientRect().top + scrollY; }
    function stopsAt() {
      var vh = innerHeight, st = [];
      els.forEach(function (el) { var t = docTop(el), h = el.offsetHeight; st.push(t - vh, t, t + h - vh, t + h); });
      var max = document.documentElement.scrollHeight - vh;
      return st.map(function (v) { return Math.round(Math.max(0, Math.min(max, v))); })
        .filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    }
    // speed of the page right now (px per ms), so a glide can pick up from it
    var vel = 0, vy = scrollY, vt = performance.now();
    function glide(target) {
      gliding = true;
      var done = function () { gliding = false; cool = true; last = scrollY; vel = 0; glideEnd = performance.now(); };
      var from = window.SJ.lenis ? window.SJ.lenis.animatedScroll : scrollY, D = Math.abs(target - from) || 1;
      var v0 = (target - from) * vel > 0 ? Math.abs(vel) : 0, T = 1.05, k = v0 * T * 1000 / D;
      if (k > 2.6) { T = Math.max(.6, 2.6 * D / (v0 * 1000)); k = v0 * T * 1000 / D; }
      // starts at the speed the page already has (from rest: a gentle ease-in-out), lands softly
      var ease = function (t) { return k * (t * t * t - 2 * t * t + t) + (3 * t * t - 2 * t * t * t); };
      if (window.SJ.lenis) window.SJ.lenis.scrollTo(target, { duration: T, easing: ease, onComplete: done, force: true });
      else { scrollTo({ top: target, behavior: 'smooth' }); setTimeout(done, T * 1000); }
    }
    // Wheel: each gesture inside a snap zone goes straight to the next clean
    // edge (one gesture, one screen). The tail of a trackpad flick is ignored.
    window.SJ.snapWheel = function (e) {
      var ev = e.event; if (!ev || ev.type !== 'wheel' || !e.deltaY) return true;
      var now = performance.now(), abs = Math.abs(e.deltaY), gap = now - lastWheel;
      // a new gesture, not the fading tail of the last one: after a pause the push
      // is not getting weaker (or the pause is long), or it is clearly stronger
      var fresh = now - glideEnd > 300 && ((gap > 160 && (abs >= lastAbs * .9 || gap > 450)) || abs > lastAbs * 1.8 + 8);
      lastWheel = now; lastAbs = abs;
      if (gliding) { ev.preventDefault(); return false; }
      var y = window.SJ.lenis ? window.SJ.lenis.animatedScroll : scrollY, st = stopsAt();
      var lo = st[0], hi = st[st.length - 1], down = e.deltaY > 0;
      if (cool && !fresh) { ev.preventDefault(); return false; }   // momentum from the last glide, even once out of the section
      if (y < lo - 2 || y > hi + 2 || (down && y >= hi - 2) || (!down && y <= lo + 2)) { cool = false; return true; }
      cool = false;
      var target = down ? st.filter(function (v) { return v > y + 2; })[0] : st.filter(function (v) { return v < y - 2; }).pop();
      if (target === undefined) return true;
      // coming down into a section: scroll freely (to read what's above it) until
      // the section fills about a third of the screen, then glide it into place
      // (only when coming from ordinary content: from another full-screen section
      // it is always one gesture, one screen)
      var inSnap = els.some(function (el) { var t = docTop(el); return y >= t - 2 && y < t + el.offsetHeight - 2; });
      if (down && !inSnap && els.some(function (el) { var t = docTop(el); return Math.abs(target - t) < 3 && t - y > innerHeight * .66; })) return true;
      ev.preventDefault(); glide(target); return false;
    };
    // Touch, scrollbar, keys: when scrolling settles half way, finish the move.
    function settle() {
      if (gliding || document.querySelector('.menu.is-open')) return;
      var y = scrollY, vh = innerHeight, inside = false;
      els.forEach(function (el) { var t = docTop(el), h = el.offsetHeight; if (y > t - vh * .34 && y < t + h - 2) inside = true; });
      if (!inside) return;
      var st = stopsAt();
      if (st.some(function (v) { return Math.abs(v - y) < 3; })) return;
      var target = dir > 0 ? st.filter(function (v) { return v > y; })[0] : st.filter(function (v) { return v < y; }).pop();
      var back = dir > 0 ? st.filter(function (v) { return v < y; }).pop() : st.filter(function (v) { return v > y; })[0];
      if (back !== undefined && Math.abs(y - back) < 40) target = back;
      if (target !== undefined) glide(target);
    }
    function onScroll() {
      var y = scrollY, now = performance.now();
      if (now > vt) { vel = vel * .5 + ((y - vy) / (now - vt)) * .5; } vy = y; vt = now;
      if (y !== last) dir = y > last ? 1 : -1; last = y;
      clearTimeout(timer); if (!gliding) timer = setTimeout(settle, 140);
      // scrolling down freely towards a full-screen section: the moment it covers
      // a third of the screen, carry on into it without losing speed
      if (!gliding && dir > 0 && vel > .02) {
        var vh = innerHeight, inSnap = els.some(function (el) { var t = docTop(el); return y >= t - 2 && y < t + el.offsetHeight - 2; });
        if (!inSnap) els.some(function (el) { var t = docTop(el); if (t - y > 2 && t - y <= vh * .66) { glide(Math.round(t)); return true; } });
      }
    }
    life.scroll(onScroll);
    life.add(function () { clearTimeout(timer); });
  }

  /* ------------------------------------------------------------------ Start */
  if (window.gsap) { if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger); if (window.ScrollToPlugin) gsap.registerPlugin(ScrollToPlugin); }
  // Scroll effects measure the page where it will settle, never where its fade-in
  // has it for a moment (24px lower): otherwise pinned parts jump once the fade ends.
  if (window.ScrollTrigger) {
    var held = null;
    ScrollTrigger.addEventListener('refreshInit', function () {
      var pg = document.querySelector('.page'); if (!pg || !root.classList.contains('pt-in') && !getComputedStyle(pg).transform.match(/matrix/)) return;
      held = { pg: pg, t: pg.style.transform, tr: pg.style.transition };
      pg.style.transition = 'none'; pg.style.transform = 'none';
    });
    ScrollTrigger.addEventListener('refresh', function () {
      if (!held) return; var h = held; held = null;
      h.pg.style.transform = h.t; void h.pg.offsetWidth; h.pg.style.transition = h.tr;
    });
  }
  if (window.Lenis && !reduced) {
    var lenis = new Lenis({ duration: 1.25, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true,
      virtualScroll: function (e) { return window.SJ.snapWheel ? window.SJ.snapWheel(e) : true; } });
    window.SJ.lenis = lenis;
    lenis.on('scroll', function (e) { if (window.ScrollTrigger) ScrollTrigger.update(); if (window.SJ.navPlace) window.SJ.navPlace(e.scroll); });
    if (window.gsap) { gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0); }
    else (function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(0);
  }
  buildNav();
  buildMenu();
  buildFooter();
  buildCursor();
  anchors();
  pageTransition();

  // everything that belongs to one page, started on load and after every swap
  var life = null, ctx = null;
  function mount(first) {
    readPage();
    Sound.setMood(/^(case|work)$/.test(page) ? 'read' : 'main');   // the groove fades out or in; the music never restarts
    life = new Life();
    var L = life;
    function start(s) {
      var exec = function () { var c = s.fn(L); if (typeof c === 'function') L.add(c); };
      if (window.gsap && gsap.context) { var c2 = gsap.context(exec); L.add(function () { c2.revert(); }); } else exec();
    }
    function run(early) { (setups[page] || []).forEach(function (s) { if (!!s.early === early) start(s); }); }
    live = { page: page, life: L, started: false, start: function (s) { start(s); if (window.ScrollTrigger) ScrollTrigger.refresh(); } };
    navUpdate();
    if (window.SJ.footerFit) window.SJ.footerFit();
    run(true);                                        // e.g. the hero colours, before the loader
    var after = function () {
      if (L.dead) return;
      reveals(L); snapSections(L); scrl(L); copyEmail();
      if (window.SJ.lensScan) window.SJ.lensScan();
      run(false); live.started = true;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    if (first) runLoader(function () { after(); window.SJ.ready = true; document.dispatchEvent(new CustomEvent('sj:ready'));
      if (window.SJ.pendingHash) { var id = window.SJ.pendingHash; setTimeout(function () { window.SJ.scrollToId(id, false); }, 700); } });
    else after();
  }
  function unmount() {
    if (life) life.kill();
    if (window.ScrollTrigger) ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
    body.style.overflow = '';
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-sound]')) Sound.setOn(!Sound.on); });
  // music plays only while this tab is in front: it fades out when the visitor
  // switches tab or window, and comes back (if it was on) when they return
  function away(hidden) {
    if (!Sound.ctx || !Sound.on || Sound.away === hidden) return;
    var c = Sound.ctx;
    Sound.away = hidden;
    if (hidden) { Sound.fade(0, .4); setTimeout(function () { if (Sound.away) c.suspend(); }, 500); }
    else { c.resume().then(function () { Sound.fade(.6, 1.2); }); }
  }
  document.addEventListener('visibilitychange', function () { away(document.hidden); });
  addEventListener('blur', function () { away(true); });
  addEventListener('focus', function () { if (!document.hidden) away(false); });

  // Returning visitors who chose sound: resume on their first tap (browsers need one)
  if (store.get('sound') === 'on' && (store.sget('entered') || !isHome)) {
    // Music carries on from the last page. Most browsers let a site that was just
    // clicked keep playing; where one wants a fresh gesture, the first touch,
    // click or key on this page starts it again.
    Sound.setOn(true);
    var evs = ['pointerdown', 'keydown', 'touchstart', 'wheel'];
    var nudge = function () {
      if (!Sound.on || !Sound.ctx) return;
      if (Sound.ctx.state !== 'running') Sound.ctx.resume();
      if (Sound.ctx.state === 'running') evs.forEach(function (n) { removeEventListener(n, nudge, true); });
    };
    evs.forEach(function (n) { addEventListener(n, nudge, { capture: true, passive: true }); });
  }

  /* ---------------- Back returns you to where you were
     Each page's scroll position is kept for the session. Pressing Back (or
     Forward) lands on the same spot; following a link starts at the top. */
  var spots = {}, here = spotKey(location.href);
  try { spots = JSON.parse(store.sget('spots') || '{}') || {}; } catch (e) { spots = {}; }
  function spotKey(u) { return new URL(u, location.href).pathname.replace(/index\.html$/, ''); }
  function saveSpot() {
    spots[here] = Math.round(window.SJ.lenis ? window.SJ.lenis.animatedScroll : scrollY);
    store.sset('spots', JSON.stringify(spots));
  }
  function restoreSpot() {
    var y = spots[here]; if (!y) return;
    var apply = function () {
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      if (window.SJ.lenis) window.SJ.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
    };
    requestAnimationFrame(function () { requestAnimationFrame(apply); });
  }
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  addEventListener('pagehide', saveSpot);

  mount(true);
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward' && !location.hash) restoreSpot();
})();
