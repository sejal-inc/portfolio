/* "What I bring": real objects and books standing on a slow conveyor shelf,
   each the same distance from the next. Every object rests turned to its
   narrowest side. Hover one and it turns to face you; as it turns, the room it
   takes up grows from its depth to its width, and because the gap to each
   neighbour stays the same, the neighbours are pushed out to either side.
   Every object turns to face you; one whose front is narrower than its side also
   opens up room around itself, so the neighbours are always pushed. Nothing is scaled.
   A round one (the bulb) also leans toward you, because its turn alone would not show.
   Models: Poly Haven (CC0), packed small by tools/pack_glb.py.
   World units are CSS pixels, so layout maths can stay in pixels. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const D = Math.PI / 180;
/* h: height in px · face: yaw that faces you · idle: yaw while waiting
   hide: parts of the model to leave out */
const ITEMS = [
  { book: 'Brand strategy', line: 'Positioning and messaging people can repeat.', c: '#121011', ink: '#FBF7EC', T: 42, W: 176, H: 250 },
  { file: 'Camera_01', h: 118, face: 0, idle: 62, hide: ['Camera_01_strap'], title: 'Campaigns and ads', line: 'Shoots and ads that make people stop.' },
  { cup: true, h: 112, face: 0, title: 'Second coffee', line: 'Refreshing ideas, every time.' },
  { book: 'Design systems', line: 'One kit for every channel, so nothing drifts.', c: '#F4EEDC', ink: '#121011', T: 36, W: 170, H: 236 },
  { file: 'magnifying_glass_01', h: 230, face: 0, idle: 72, title: 'Search and AI visibility', line: 'Pages that rank on Google and show up in AI answers.' },
  { file: 'dartboard', h: 196, face: 0, idle: 74, title: 'Positioning', line: 'One brand, one clear target.' },
  { book: 'Content design', line: 'Words and layouts that do the explaining.', c: '#FF0592', ink: '#121011', T: 34, W: 168, H: 262 },
  { file: 'measuring_tape_01', h: 92, face: 90, idle: 30, title: 'Measurement', line: 'Every launch gets a number.' },
  { file: 'Megaphone_01', h: 150, face: 75, idle: 0, title: 'Launches', line: 'Making noise on day one.' },
  { file: 'desk_lamp_arm_01', h: 260, face: 90, idle: 35, title: 'Craft', line: 'The last ten percent is where it shows.' },
  { book: 'Brand identity', line: 'Logos, type and colour that hold together.', c: '#2E4A3C', ink: '#FBF7EC', T: 40, W: 180, H: 244 },
  { file: 'vintage_video_camera', h: 190, face: 25, idle: 90, title: 'Social and video', line: 'Reels and films with a point.' },
  { file: 'rubber_duck_toy', h: 118, face: 0, idle: 70, title: 'Thinking out loud', line: 'Every idea gets talked through first.' },
  { file: 'portable_cassette_player', h: 140, face: 0, idle: 70, hide: ['portable_cassette_player_casette'], title: 'Good music', line: 'A soundtrack for every brief.' },
  { file: 'round_spectacles', h: 62, face: 0, idle: 70, title: 'Research', line: 'Reading the market before designing for it.' },
  { book: 'On type', line: 'Notes on the typefaces I keep coming back to.', c: '#C9A24A', ink: '#121011', T: 28, W: 160, H: 214 },
  { file: 'lightbulb_01', h: 128, face: 0, idle: 0, title: 'Big ideas', line: 'Concepts that can carry a whole campaign.' },
  { file: 'seadogs_compass', h: 104, face: 20, idle: 80, title: 'Direction', line: 'Strategy first, then the pretty part.' }
];

const GAP = 24, SPEED = 34, LIFT = 6, FLOOR = 96;   // GAP: the same edge-to-edge distance between every pair · FLOOR: room under the shelf for the caption

export async function mount(root, base) {
  const canvas = root.querySelector('canvas'), cap = root.querySelector('.shelf-cap');
  const capT = cap.querySelector('b'), capL = cap.querySelector('span');
  // like the loader's "Click to enable sound": a small label beside the pointer
  const follow = document.createElement('span'); follow.className = 'shelf-follow'; follow.textContent = 'Hover on an object';
  root.appendChild(follow);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.castShadow = true; key.shadow.mapSize.set(2048, 1024); key.shadow.radius = 6; key.shadow.bias = -.0004;
  scene.add(key, key.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: .13 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const camera = new THREE.PerspectiveCamera(16, 1, 10, 20000);

  await Promise.all([document.fonts.load('80px Gloock'), document.fonts.load('300 20px Geist'), document.fonts.load('11px "Geist Mono"')]).catch(() => {});

  /* ---- build every item ---- */
  const loader = new GLTFLoader();
  // where each model lives: assets/models/ in the repo; the preview host keeps them elsewhere
  let where = {};
  try { where = await (await fetch(base + 'assets/models/models.json')).json(); } catch (e) {}
  const items = await Promise.all(ITEMS.map(async (d) => {
    const it = { d, open: 0, target: 0, push: 0 };
    const spin = new THREE.Group(), lift = new THREE.Group();
    lift.add(spin); scene.add(lift); it.lift = lift; it.spin = spin;
    if (d.book) {
      spin.add(book(d)); it.sx = d.W; it.sz = d.T; it.h = d.H; it.face = 0; it.idle = 90;
      it.hull = [-d.W / 2, -d.T / 2, d.W / 2, -d.T / 2, d.W / 2, d.T / 2, -d.W / 2, d.T / 2];
    } else if (d.cup) {
      const g = cup(d.h); spin.add(g);
      it.sx = 150; it.sz = 150; it.h = d.h; it.face = d.face; it.hull = outline(g);
    } else {
      const url = where[d.file] || (base + 'assets/models/' + d.file + '.glb');
      const g = (await loader.loadAsync(url)).scene;
      (d.hide || []).forEach((n) => { const o = g.getObjectByName(n); if (o) o.visible = false; });
      g.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        const m = o.material;
        if (m.transmission > 0 || m.transparent) {          // glass: clear, with reflections
          o.material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transparent: true, opacity: .18, envMapIntensity: 1.6, depthWrite: false });
          o.castShadow = false;
        }
      });
      const box = new THREE.Box3();
      g.updateMatrixWorld(true);
      g.traverse((o) => { if (o.isMesh && o.visible) box.expandByObject(o); });
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const s = d.h / size.y;
      g.position.set(-c.x * s, -box.min.y * s, -c.z * s); g.scale.setScalar(s);
      spin.add(g);
      it.sx = size.x * s; it.sz = size.z * s; it.h = d.h; it.face = d.face; it.idle = d.idle;
      it.hull = outline(g);
    }
    rest(it);
    return it;
  }));

  /* On very wide screens one pass of the row is shorter than the screen, so it
     would show its own end. Add a second pass (models are cloned, not reloaded). */
  const pass = items.reduce((t, it) => t + foot(it, it.idle) + GAP, 0);
  if (pass < root.clientWidth + 1300) {
    items.slice().forEach((src) => {
      const spin = new THREE.Group(), lift = new THREE.Group(); lift.add(spin); scene.add(lift);
      spin.add(src.d.book ? book(src.d) : src.spin.children[0].clone());
      items.push(Object.assign({}, src, { lift, spin, open: 0, target: 0 }));
    });
  }

  /* ---- layout ---- */
  let camDist = Infinity, W = 0, H = 0, u = 1, offset = 0, speed = SPEED, hovered = null, last = performance.now(), anchor = null;
  const ease = (t) => t * t * (3 - 2 * t);
  function resize() {
    W = root.clientWidth; H = root.clientHeight;
    u = W < 640 ? .52 : W < 1024 ? .78 : 1;
    // never taller than the stage: the tallest open object, plus its caption, must fit
    const tallest = Math.max(...items.map((it) => it.h)) + LIFT;
    u = Math.min(u, (H - FLOOR - 28) / tallest);
    root.style.setProperty('--floor', FLOOR + 'px');
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const dist = (H / 2) / Math.tan(camera.fov * D / 2), yc = H / 2 - FLOOR; camDist = dist;
    camera.position.set(0, yc + dist * Math.tan(5 * D), dist); camera.lookAt(0, yc, 0); camera.updateProjectionMatrix();
    floor.scale.set(W * 3, 2000, 1);
    key.position.set(-W * .25, 900, 700); key.target.position.set(0, 0, 0);
    const sc = key.shadow.camera; sc.left = -W * .8; sc.right = W * .8; sc.top = 700; sc.bottom = -700; sc.near = 10; sc.far = 3000; sc.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  /* ---- pointer ---- */
  const ptr = { x: -1e4, y: -1e4, in: false };
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.in = e.pointerType === 'mouse'; follow.style.transform = 'translate(' + (ptr.x + 16) + 'px,' + (ptr.y - 5) + 'px)'; });
  canvas.addEventListener('pointerleave', () => { ptr.in = false; if (!touchPick) hovered = null; });
  let touchPick = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    touchPick = true; const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
    const hit = pick(); hovered = hit === hovered ? null : hit;
  });
  const v = new THREE.Vector3();
  const toScreen = (x, y) => { v.set(x, y, 0).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  function pick() {
    for (const it of items) {
      if (it.x0 === undefined) continue;
      const [l, b] = toScreen(it.x0, 0), [r, t] = toScreen(it.x0 + it.w, it.h * u + 16);
      if (ptr.x >= l && ptr.x <= r && ptr.y >= t && ptr.y <= b) return it;
    }
    return null;
  }

  /* ---- frame ---- */
  let running = false, visible = false;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (ptr.in && !touchPick) hovered = pick();
    const k = 1 - Math.exp(-dt * 7);
    speed += ((hovered || reduced ? 0 : SPEED) - speed) * (1 - Math.exp(-dt * 3));
    offset += speed * dt;
    // each object's room on the shelf is its true footprint at its current turn
    let L = 0;
    items.forEach((it) => {
      it.target = it === hovered ? 1 : 0;
      it.open += (it.target - it.open) * k;
      const e = ease(it.open);
      it.yaw = it.idle + (it.face - it.idle) * e;
      const ex = extent(it, it.yaw, Math.max(-W / 2, Math.min(W / 2, it.px || 0)), camDist, u); it.ex0 = ex[0];   // as the lens sees it where it stood last frame
      it.w = ex[1] - ex[0];
      it.slot = it.w + GAP * u + (it.room || 0) * u * e;
      L += it.slot;
    });
    // the turning object stays where it is; the extra room pushes both sides out
    let cum = 0;
    items.forEach((it) => { it.cum = cum; cum += it.slot; });
    if (hovered) {
      const c = hovered.cum + hovered.slot / 2;
      if (anchor && anchor.it === hovered) offset += (c - anchor.c);
      anchor = { it: hovered, c };
    } else anchor = null;
    const left = -W / 2 - 480 * u;   // wide enough off screen that the row never shows a gap at the edge
    items.forEach((it) => {
      const x = ((it.cum - offset) % L + L) % L + left;
      it.x0 = x + (it.slot - it.w) / 2;                      // where the object itself starts: centred in its room
      it.px = it.x0 - it.ex0;
      it.lift.position.set(it.px, LIFT * u * ease(it.open), 0);   // its visible left edge sits at x0
      it.lift.scale.setScalar(u);
      it.spin.rotation.y = it.yaw * D;
      it.spin.rotation.x = it.round ? .3 * ease(it.open) : 0;
      if (it.d.cup) it.spin.traverse((o) => {            // the steam rises and sways
        if (o.name !== 'steam') return;
        const k = o.userData.k, t = now / 1000 + k * 1.7;
        o.position.y = o.userData.y + ((t * 9) % 18);
        o.rotation.y = Math.sin(t * .8 + k) * .5;
        o.material.opacity = .32 * Math.sin(Math.PI * (((t * 9) % 18) / 18));
      });
    });
    // caption
    if (hovered && hovered.open > .5 && !hovered.d.book) {
      // under the shelf line, below the object: it can never sit on another object
      const [cx] = toScreen(hovered.x0 + hovered.w / 2, 0);
      capT.textContent = hovered.d.title; capL.textContent = hovered.d.line;
      const half = cap.offsetWidth / 2 + 12, x = Math.min(W - half, Math.max(half, cx));
      cap.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(H - FLOOR + 18) + 'px) translate(-50%,0)';
      cap.classList.add('is-on');
    } else cap.classList.remove('is-on');
    canvas.style.cursor = hovered ? 'pointer' : '';
    follow.classList.toggle('is-on', ptr.in && !hovered);
    renderer.render(scene, camera);
    if (running) requestAnimationFrame(frame);
  }
  function setRun(on) {
    if (on === running) return; running = on;
    if (on) { last = performance.now(); requestAnimationFrame(frame); }
  }
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; setRun(visible && !document.hidden); });
  io.observe(root);
  const vis = () => setRun(visible && !document.hidden);
  document.addEventListener('visibilitychange', vis);
  // leaving the page: stop drawing and give the graphics memory back
  function destroy() {
    setRun(false); io.disconnect(); removeEventListener('resize', resize); document.removeEventListener('visibilitychange', vis);
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { if (x.map) x.map.dispose(); x.dispose(); }); });
    renderer.dispose(); renderer.forceContextLoss();
  }
  root.classList.add('is-ready');
  frame(performance.now());
  return { items, destroy, pick: () => hovered, hover: (i) => { hovered = i == null ? null : items[i]; touchPick = true; }, shift: (dx) => { offset += dx; } };
}

/* A hardback: boards, spine and a page block, with printed type. */
// The object's real outline seen from above (a convex hull of its vertices), so
// its width at any turn is exact: glasses' arms, a cable, a dartboard's rim all count.
function outline(g) {
  g.updateMatrixWorld(true);
  const pts = [], v = new THREE.Vector3();
  g.traverseVisible((o) => {                 // hidden parts (a camera's strap) take no room
    if (!o.isMesh || o.userData.noRoom) return;
    const pos = o.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 1500));
    for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); pts.push([v.x, v.z]); }
  });
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  return lo.slice(0, -1).concat(hi.slice(0, -1)).flat();
}
// left and right edge of the object at a turn (three.js turns x towards -z... x' = x cos + z sin)
// With the lens's perspective (X: where the object stands, dist: the camera's
// distance; both in px, k: the object's scale): parts nearer the lens spread
// outwards, so a deep object looks wider towards the sides of the screen.
function extent(it, yaw, X = 0, dist = Infinity, k = 1) {
  const c = Math.cos(yaw * D), sn = Math.sin(yaw * D), h = it.hull; let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < h.length; i += 2) {
    const x = (h[i] * c + h[i + 1] * sn) * k, z = (-h[i] * sn + h[i + 1] * c) * k;
    const sx = (X + x) * dist / (dist - z) - X;
    const e = isFinite(sx) ? sx : x;
    if (e < mn) mn = e; if (e > mx) mx = e;
  }
  return [mn, mx];
}
const foot = (it, yaw) => { const e = extent(it, yaw); return e[1] - e[0]; };
// Every object turns on hover to face you: from a side view (76-120 degrees
// away, always turning the same way) to its exact front, never its back.
// Where the front is wider, the turn itself pushes the neighbours out; where the
// front is narrower (camera, duck, compass), the object also opens up room
// around itself (it.room), so every object pushes its neighbours aside.
function rest(it) {
  const front = it.face;
  // at rest: a three-quarter view (50-70 degrees off), so the front still shows;
  // books stand spine out
  let idle = front + 60, min = Infinity;
  if (it.d.book) idle = front + 90;
  else for (let d = 50; d <= 70; d += 2) for (const sg of [1, -1]) { const f = foot(it, front + sg * d); if (f < min - .5) { min = f; idle = front + sg * d; } }
  let max = 0, lo = Infinity;
  for (let a = 0; a < 180; a += 2) { const f = foot(it, a); max = Math.max(max, f); lo = Math.min(lo, f); }
  it.round = max / lo < 1.15;                                              // round things also lean toward you
  it.idle = idle;
  it.room = Math.max(0, foot(it, idle) * 1.35 - foot(it, front));          // extra room at the front, if the turn alone gives too little
}

// A hot cup of coffee on its saucer, made here rather than loaded: a ceramic cup
// (turned profile), a handle, the coffee, and three soft wisps of steam.
function cup(h) {
  const g = new THREE.Group(), k = h / 112;
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xF6F1E6, roughness: .32, metalness: 0 });
  const V = (pts) => pts.map(([x, y]) => new THREE.Vector2(x * k, y * k));
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(V([[0, 0], [52, 0], [64, 4], [74, 9], [75, 10.5], [70, 10], [56, 6], [36, 4.5], [0, 4.5]]), 64), ceramic);
  const body = new THREE.Mesh(new THREE.LatheGeometry(V([[0, 5], [26, 5], [29, 7], [31, 12], [37, 40], [42, 66], [43.5, 74], [42, 75], [40, 73], [35, 44], [29, 16], [0, 14]]), 64), ceramic);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(15 * k, 4.6 * k, 16, 40, Math.PI * 1.25), ceramic);
  handle.position.set(44 * k, 44 * k, 0); handle.rotation.z = -Math.PI * .62;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(39.6 * k, 48), new THREE.MeshStandardMaterial({ color: 0x3A2316, roughness: .15 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 66 * k;
  const crema = new THREE.Mesh(new THREE.RingGeometry(33 * k, 39.6 * k, 48), new THREE.MeshStandardMaterial({ color: 0x8A5A36, roughness: .4 }));
  crema.rotation.x = -Math.PI / 2; crema.position.y = 66.2 * k;
  [saucer, body, handle].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  g.add(saucer, body, handle, coffee, crema);
  for (let i = 0; i < 3; i++) {
    const pts = []; for (let j = 0; j <= 12; j++) { const t = j / 12; pts.push(new THREE.Vector3(Math.sin(t * 5 + i * 2) * 7 * k + (i - 1) * 12 * k, t * 60 * k, Math.cos(t * 4 + i) * 4 * k)); }
    const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 2.2 * k, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .25, depthWrite: false }));
    w.name = 'steam'; w.userData = { k: i, y: 72 * k, noRoom: true }; w.position.y = 72 * k; w.castShadow = false;
    g.add(w);
  }
  return g;
}

function book(d) {
  const S = 3;   // texture pixels per world pixel
  const paint = (w, h, fn) => {
    const c = document.createElement('canvas'); c.width = Math.round(w * S); c.height = Math.round(h * S);
    const x = c.getContext('2d'); x.scale(S, S); fn(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const spine = paint(d.T, d.H, (x, w, h) => {
    x.fillStyle = d.c; x.fillRect(0, 0, w, h);
    x.fillStyle = d.ink; x.globalAlpha = .9;
    x.save(); x.translate(w / 2, 22); x.rotate(Math.PI / 2);
    x.font = '400 ' + Math.min(17, w * .46) + 'px Gloock'; x.textBaseline = 'middle'; x.fillText(d.book, 0, 0); x.restore();
    x.font = '500 8px "Geist Mono", monospace'; x.textAlign = 'center'; x.fillText('SJ', w / 2, h - 16);
    x.globalAlpha = .18; x.fillRect(0, 12, w, .6); x.fillRect(0, h - 30, w, .6);
  });
  const cover = paint(d.W, d.H, (x, w, h) => {
    x.fillStyle = d.c; x.fillRect(0, 0, w, h);
    x.fillStyle = d.ink;
    x.font = '400 26px Gloock'; x.textBaseline = 'top';
    wrap(x, d.book, 18, 22, w - 36, 28);
    x.font = '300 11.5px Geist, sans-serif'; x.globalAlpha = .82;
    wrap(x, d.line, 18, 22 + 28 * lines(x, d.book, w - 36, '400 26px Gloock') + 12, w - 36, 15.5);
    x.globalAlpha = .7; x.font = '500 7.5px "Geist Mono", monospace'; x.fillText('S E J A L   J A I N', 18, h - 26);
  });
  const back = paint(d.W, d.H, (x, w, h) => { x.fillStyle = d.c; x.fillRect(0, 0, w, h); });
  const pages = (w, h, vertical) => paint(w, h, (x) => {
    x.fillStyle = '#F3EFE6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,.07)'; x.lineWidth = .35;
    for (let i = 1; i < (vertical ? w : h); i += 1.3) { x.beginPath(); if (vertical) { x.moveTo(i, 0); x.lineTo(i, h); } else { x.moveTo(0, i); x.lineTo(w, i); } x.stroke(); }
  });
  const mat = (map, rough) => new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });
  const geo = new RoundedBoxGeometry(d.W, d.H, d.T, 2, 1.5);
  // +x fore-edge · -x spine · +y top · -y bottom · +z cover · -z back
  const m = new THREE.Mesh(geo, [mat(pages(d.T, d.H, true), .9), mat(spine, .55), mat(pages(d.T, d.W, true), .9), mat(back, .9), mat(cover, .55), mat(back, .55)]);
  m.position.y = d.H / 2; m.castShadow = true;
  return m;
}
function lines(x, text, max, font) { const f = x.font; x.font = font; let n = 1, line = ''; text.split(' ').forEach((w) => { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > max && line) { n++; line = w; } else line = t; }); x.font = f; return n; }
function wrap(x, text, l, t, max, lh) { let line = '', y = t; text.split(' ').forEach((w) => { const s = line ? line + ' ' + w : w; if (x.measureText(s).width > max && line) { x.fillText(line, l, y); y += lh; line = w; } else line = s; }); x.fillText(line, l, y); }
