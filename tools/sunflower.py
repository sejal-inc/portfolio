"""Sunflower close-ups for the loader: eight grayscale macro studies of Helianthus
annuus, drawn from its anatomy rather than photographed.

  s0 seed head    disc florets on Fermat's spiral (golden angle 137.5 deg), seen at a low angle
  s1 ray petal    a ligule: parallel veins running the length, converging at the base, velvety papillae
  s2 leaf below   the underside: three main veins from the base (triplinerved), a raised net between
  s3 seeds        ripe achenes packed on the spiral, each with soft dark stripes
  s4 bracts       phyllaries: overlapping ovate bracts with long tips, hairy edges, in rows
  s5 florets      tubular disc florets, five-lobed, dark anther tubes, the style's two curling arms
  s6 stem         a ribbed, hispid stem: stiff hairs on swollen bases
  s7 pollen       spiny (echinate) pollen grains scattered on a petal, most of them out of focus

Each is a height field in soft, wrapping light, seen through a fast lens wide open:
shallow focus, a little bloom, no pure blacks or whites, fine grain. Easy on the eyes. Run: python3 tools/sunflower.py
"""
import os
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw

W, H = 720, 900                         # rendered at 2x, saved at 360 x 450
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img', 'macro')
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
X = (xx - W / 2) / (H / 2)              # x in about -0.8..0.8
Y = (yy - H / 2) / (H / 2)              # y in -1..1, down is positive


# ---------------------------------------------------------------- building blocks
def smooth(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

def plane(tilt, D=2.2, sx=0, sy=0):
    """A flat surface tilted away from the lens by `tilt` degrees. Returns surface
    coordinates (u, v) for every pixel and its distance from the lens."""
    a = np.radians(tilt)
    y = -Y + sy                                       # up the frame = further away
    den = np.maximum(np.cos(a) - y * np.sin(a), .16)  # past the horizon: held far away (and blurred)
    v = y * D / den
    z = D + v * np.sin(a)
    u = (X + sx) * z
    return u, v, z

def worley(u, v, scale, jitter=.9, seed=0, stretch=(1, 1)):
    """Cell noise: distance to the nearest and second-nearest cell centre."""
    r = np.random.default_rng(seed)
    su, sv = u * scale / stretch[0], v * scale / stretch[1]
    lo = np.floor(np.array([su.min(), sv.min()])) - 2; hi = np.ceil(np.array([su.max(), sv.max()])) + 2
    gx, gy = np.mgrid[lo[0]:hi[0], lo[1]:hi[1]]
    pts = np.stack([gx.ravel(), gy.ravel()], 1) + .5 + (r.random((gx.size, 2)) - .5) * jitter
    d, _ = cKDTree(pts).query(np.stack([su.ravel(), sv.ravel()], 1), k=2)
    return d[:, 0].reshape(u.shape), d[:, 1].reshape(u.shape)

def fbm(u, v, scale, oct=4, seed=0):
    r = np.random.default_rng(seed); out = np.zeros_like(u); amp = 1; tot = 0
    for o in range(oct):
        n = nd.gaussian_filter(r.standard_normal((96, 96)), 1.2, mode='wrap')
        n = (n - n.mean()) / (n.std() + 1e-9)
        f = scale * 2 ** o
        out += amp * nd.map_coordinates(n, [(v * f) % 96, (u * f) % 96], order=1, mode='grid-wrap'); tot += amp; amp *= .5
    return out / tot

def warp(u, v, amp, scale, seed=0):
    """Bend the surface a little, so nothing grows on a perfect grid."""
    return u + fbm(u, v, scale, 3, seed) * amp, v + fbm(u, v, scale, 3, seed + 50) * amp

def mottle(u, v, scale=1.5, seed=0, depth=.35):
    """Soft blotches of tone, like pigment unevenly laid down."""
    return 1 - depth * .5 + depth * .5 * np.tanh(fbm(u, v, scale, 3, seed) * 1.6)

def spiral(c, n0, n1, jitter=.14, seed=0):
    r_ = np.random.default_rng(seed)
    n = np.arange(n0, n1); r = c * np.sqrt(n); t = n * np.radians(137.508)
    pts = np.stack([r * np.cos(t), r * np.sin(t)], 1)
    return pts + r_.standard_normal(pts.shape) * c * jitter

def shade(h, light=(-.55, -.65, .52), amb=.16, spec=.35, shin=24, ao=8, soft=True):
    """Raking light on a height field (h in pixels)."""
    gy, gx = np.gradient(h)
    if soft: gx, gy = nd.gaussian_filter(gx, 1.6), nd.gaussian_filter(gy, 1.6)   # no knife edges
    n = np.stack([-gx, -gy, np.ones_like(h)], 0); n /= np.linalg.norm(n, axis=0)
    l = np.array(light, float); l /= np.linalg.norm(l)
    lam = np.clip(((n * l[:, None, None]).sum(0) + .35) / 1.35, 0, 1)      # light that wraps round the forms
    hv = l + np.array([0, 0, 1.]); hv /= np.linalg.norm(hv)
    sp = np.clip((n * hv[:, None, None]).sum(0), 0, 1) ** shin
    occ = np.clip(1 + (h - nd.gaussian_filter(h, ao)) * .06, .35, 1.15)
    return (amb + .1 + lam * .8) * occ + sp * spec * .45

def dof(img, depth, focus, k, levels=(0, .8, 1.6, 2.8, 4.5, 7, 10.5)):
    """Shallow depth of field: blur grows with distance from the focal plane."""
    coc = np.clip(np.abs(depth - focus) * k, 0, len(levels) - 1.001)
    stack = [img if s == 0 else nd.gaussian_filter(img, s) for s in levels]
    i = np.floor(coc).astype(int); f = coc - i
    out = np.zeros_like(img)
    for j in range(len(levels) - 1):
        m = i == j
        out[m] = stack[j][m] * (1 - f[m]) + stack[j + 1][m] * f[m]
    return out

def finish(img, name, lo=.1, hi=.9, gamma=1, grain=.018, vig=.3):
    # soft, like a fast lens wide open: details melt a little, highlights bloom,
    # nothing is pure black or pure white
    img = .55 * nd.gaussian_filter(img, 1.8) + .45 * nd.gaussian_filter(img, .9)
    img = img - np.percentile(img, 1); img = img / (np.percentile(img, 99) + 1e-9)
    img = np.clip(img, 0, 1) ** gamma
    glow = nd.gaussian_filter(img, 22)
    img = 1 - (1 - img) * (1 - glow * .28)                                 # bloom
    img = smooth(img * .92 + .04) * .6 + img * .4                          # a gentle S, not a hard one
    img *= 1 - vig * smooth(np.sqrt(X ** 2 * 1.3 + Y ** 2) - .45)
    g = nd.gaussian_filter(rng.standard_normal(img.shape), 1.1)
    img = img + g * grain * (.4 + .6 * np.sqrt(np.clip(img, 0, 1)))       # film grain, more in the light
    img = lo + (hi - lo) * np.clip(img, 0, 1)
    im = Image.fromarray((img * 255).astype(np.uint8), 'L').resize((W // 2, H // 2), Image.LANCZOS)
    path = os.path.join(OUT, name + '.jpg'); im.save(path, quality=84, optimize=True, progressive=True)
    return path

def rot(u, v, deg):
    a = np.radians(deg); return u * np.cos(a) - v * np.sin(a), u * np.sin(a) + v * np.cos(a)


# ---------------------------------------------------------------- tone helpers
def soft_lines(dist, width):
    """A soft pale line: 1 on the line, fading out."""
    return np.exp(-(dist / width) ** 2)

def relief(h, k=.22, light=(-.5, -.6, .6)):
    """Only a hint of form: mostly flat tone, lit a little."""
    sh = shade(nd.gaussian_filter(h, 3), light=light, amb=.3, spec=.15, shin=12)
    return 1 - k + k * sh / (sh.mean() + 1e-9)

def splats(xs, ys, rs, tones, blurs, base, levels=(0, 1.5, 4, 9)):
    """Round soft dots: drawn sharp at 2x, then blurred by how far out of focus each is."""
    out = base.copy()
    for li, lv in enumerate(levels):
        m = np.digitize(blurs, [.25, .5, .75]) == li
        if not m.any(): continue
        a = Image.new('L', (W * 2, H * 2), 0); c = Image.new('L', (W * 2, H * 2), 0)
        da, dc = ImageDraw.Draw(a), ImageDraw.Draw(c)
        for x, y, r, t in zip(xs[m], ys[m], rs[m], tones[m]):
            px, py, pr = (x * H / 2 + W / 2) * 2, (y * H / 2 + H / 2) * 2, max(1, r * H)
            da.ellipse([px - pr, py - pr, px + pr, py + pr], fill=255)
            dc.ellipse([px - pr, py - pr, px + pr, py + pr], fill=int(t * 255))
        A = np.asarray(a.resize((W, H), Image.LANCZOS)) / 255.; C = np.asarray(c.resize((W, H), Image.LANCZOS)) / 255.
        if lv: A, C = nd.gaussian_filter(A, lv), nd.gaussian_filter(C, lv)
        col = np.where(A > 1e-3, C / np.maximum(A, 1e-3), 0)
        out = out * (1 - A * .9) + col * A * .9
    return out

def spiral_tone(u, v, pts, c):
    d, i = cKDTree(pts).query(np.stack([u.ravel(), v.ravel()], 1), k=2)
    d0 = d[:, 0].reshape(u.shape); d1 = d[:, 1].reshape(u.shape); idx = i[:, 0].reshape(u.shape)
    return d0, d1, idx


# ---------------------------------------------------------------- s0 seed head
def seed_head():
    # the disc from low and close: buds on the golden-angle spiral, pale tips,
    # soft dark seams, sweeping away into blur
    u, v, z = plane(50, D=1.1)
    u, v = rot(u + .35, v - 1.9, 10)
    u, v = warp(u, v, .05, 1.0, 31)
    c = .085
    d0, d1, idx = spiral_tone(u, v, spiral(c, 1, 5000, .16, 31), c)
    cell = d1 - d0
    A = .42 + .4 * smooth(cell / (c * .7)) ** .7 + .12 * np.exp(-(d0 / (c * .2)) ** 2)
    A = nd.gaussian_filter(A, 2.4) * mottle(u, v, 1.0, 32, .5)
    img = A * relief(smooth(cell / (c * .5)) * 18 / z)
    return finish(dof(img, z, 1.05, 7.5), 's0', lo=.3, hi=.86)


# ---------------------------------------------------------------- s1 ray petal
def petal():
    # a ray petal bending across the dark: fine pale veins along its length,
    # drawing together towards the base, the velvet surface catching soft light
    u, v, z = plane(48, D=1.8, sx=.1)
    s_, t = rot(u, v, -28)
    t = t + .18 * np.sin(s_ * 1.3)
    conv = .55 + .45 * smooth((s_ + 1.6) / 3.2)
    tt = t / conv + fbm(s_, t, 2, 2, 33) * .01
    veins = np.zeros_like(s_)
    for k in range(-9, 10):
        veins += soft_lines(tt - k * .1 - .008 * np.sin(s_ * 3 + k), .018 if k % 3 else .026) * (.7 if k % 3 else 1)
    edge = smooth((.95 - np.abs(t)) / .1)
    form = np.cos(np.clip(t, -1.2, 1.2) * 1.3)              # the petal's curve, lit from above
    A = (.45 + .35 * form + .2 * veins) * mottle(s_, t, 1.2, 34, .3)
    img = A * edge + .08 * (1 - edge)
    return finish(dof(img, z + (1 - edge) * 1.5, 1.8, 3.6), 's1', lo=.08, hi=.88)


# ---------------------------------------------------------------- s2 leaf underside
def vein_field(u, v, seed=5):
    """Hierarchy of veins on a sunflower leaf, base at (0, -1.2): midrib and two
    strong laterals from the base, secondaries off them, a net in between."""
    def line(px, py, dx, dy, length, width, bend=0):
        # distance to a gently curved vein from (px,py) in direction (dx,dy)
        ux, uy = u - px, v - py
        along = ux * dx + uy * dy; across = -ux * dy + uy * dx
        along_c = np.clip(along, 0, length)
        across = across - bend * along_c ** 2
        dist = np.sqrt((along - along_c) ** 2 + across ** 2)
        taper = 1 - .65 * along_c / length
        return np.exp(-(dist / (width * taper)) ** 2), along_c
    h = np.zeros_like(u)
    base = (0, -1.25)
    mains = [(0, 1, 3.2, .032, 0), (-.62, .78, 2.4, .026, -.12), (.62, .78, 2.4, .026, .12)]
    for (dx, dy, L, w, b) in mains:
        n = np.hypot(dx, dy); dx, dy = dx / n, dy / n
        hv, _ = line(base[0], base[1], dx, dy, L, w, b); h = np.maximum(h, hv * 1.0)
        for j in range(1, 9):                         # secondaries, alternating sides
            a = .22 * j
            px, py = base[0] + dx * a * L / 2.2 + 0, base[1] + dy * a * L / 2.2
            px += b * (a * L / 2.2) ** 2 * -dy; py += b * (a * L / 2.2) ** 2 * dx
            for sg in (-1, 1):
                ang = np.arctan2(dy, dx) + sg * np.radians(48)
                sv_, _ = line(px, py, np.cos(ang), np.sin(ang), .7, w * .45, .25 * sg)
                h = np.maximum(h, sv_ * .62)
    f1, f2 = worley(u, v, 6, seed=seed)
    net = np.exp(-((f2 - f1) / .09) ** 2) * .4
    g1, g2 = worley(u, v, 15, seed=seed + 1)
    fine = np.exp(-((g2 - g1) / .07) ** 2) * .08
    return h, net, fine

def leaf_under():
    # the underside: three main veins from the base, pale and raised, side veins
    # arching off, a soft net between, the tissue mottled
    u, v, z = plane(46, D=1.5, sy=.05)
    u = u * .62 + .08; v = v * .62 - .55
    wu, wv = warp(u, v, .08, 1.1, 34)
    h, net, fine = vein_field(wu, wv)
    net = nd.gaussian_filter(net, 2)
    A = .28 + .55 * np.clip(h, 0, 1) + .35 * net + .12 * fine
    A = A * mottle(u, v, 1.4, 35, .5)
    img = A * relief(h * 8 + net * 3, .18)
    return finish(dof(img, z, 1.45, 5.0), 's2', lo=.16, hi=.86)


# ---------------------------------------------------------------- s3 seeds
def seeds():
    # the ripe head: striped seeds packed on the spiral, one band in focus
    u, v, z = plane(44, D=1.2, sy=.05)
    u, v = rot(u - .2, v - 2.2, -8)
    u, v = warp(u, v, .05, 1.0, 36)
    c = .11
    pts = spiral(c, 1, 2600, .15, 36)
    d0, d1, idx = spiral_tone(u, v, pts, c)
    pu, pv = pts[idx, 0], pts[idx, 1]
    lu, lv = rot(u - pu, v - pv, -np.degrees(np.arctan2(pv, pu)))
    body = smooth((d1 - d0) / (c * .7)) ** .6
    stripes = .5 + .5 * np.cos(lv / (c * .9) * 2 * np.pi * 3.2 + np.sin(lu * 30) * .5)
    A = (.36 + .44 * body * (.7 + .3 * stripes)) * mottle(u, v, 1.1, 37, .45)
    img = nd.gaussian_filter(A, 2.2) * relief(body * 12 / z, .2)
    return finish(dof(img, z, 1.15, 7.0), 's3', lo=.3, hi=.86)


# ---------------------------------------------------------------- s4 bracts
def bracts():
    # the green bracts behind the head: overlapping, pointed, lifting at the tips
    u, v, z = plane(50, D=1.4)
    u, v = warp(u, v, .05, 1.0, 38)
    h = np.full(u.shape, -9.0); edge = np.zeros_like(u); mid = np.zeros_like(u)
    rr_ = np.random.default_rng(21)
    for r_ in range(16):
        y0 = 2.9 - r_ * .26
        for k in range(-7, 8):
            x0 = k * .27 + (r_ % 2) * .135 + rr_.uniform(-.07, .07)
            sc = rr_.uniform(.75, 1.25)
            lu, lv = rot(u - x0, v - y0 + rr_.uniform(-.06, .06), rr_.uniform(-20, 20))
            L, Wd = .62 * sc, .15 * sc
            s_ = lv / L
            prof = Wd * np.sin(np.pi * np.clip(s_, 0, 1) ** .5) * (1 - .9 * smooth((s_ - .45) / .55))
            inside = (np.abs(lu) < prof) & (s_ > 0) & (s_ < 1.0)
            hb = r_ * .3 + smooth((s_ - .5) / .5) * .9 + np.sqrt(np.clip(1 - (lu / (prof + 1e-6)) ** 2, 0, 1)) * .5
            m = inside & (hb > h)
            h = np.where(m, hb, h)
            edge = np.where(m, smooth((prof - np.abs(lu)) / .06), edge)
            mid = np.where(m, soft_lines(lu, .008) * (s_ < .85), mid)
    ground = h < -8
    A = np.where(ground, .12, (.42 + .4 * edge + .06 * mid))
    A = nd.gaussian_filter(A, 2.4) * mottle(u, v, 1.3, 39, .4)
    img = A * relief(np.where(ground, 0, h) * 14 / z, .2)
    return finish(dof(img, z, 1.4, 5.5), 's4', lo=.18, hi=.88)


# ---------------------------------------------------------------- s5 florets
def florets():
    # open disc florets from above: pale five-lobed mouths, a dark anther tube in
    # each, soft dark gaps; only a band in focus
    u, v, z = plane(30, D=1.0, sy=.05)
    u, v = warp(u, v, .05, 1.0, 40)
    c = .15
    pts = spiral(c, 1, 5000, .14, 40) - np.array([.3, -4.0])
    d0, d1, idx = spiral_tone(u, v, pts, c)
    pu, pv = pts[idx, 0], pts[idx, 1]
    ang = np.arctan2(v - pv, u - pu) + idx * 1.3
    rr = d0 / (c * .82)
    tube = np.sqrt(np.clip(1 - rr ** 2.2, 0, 1)) * smooth((d1 - d0) / (c * .1))
    mouth = smooth((.5 + .28 * (.5 + .5 * np.cos(5 * ang)) - rr) / .14)
    column = np.exp(-(rr / .22) ** 2)
    A = .3 + .45 * tube - .14 * mouth * (1 - column) + .06 * column
    A = nd.gaussian_filter(A, 2.4) * mottle(u, v, 1.2, 41, .45)
    img = A * relief(tube * 12 / z, .2)
    return finish(dof(img, z, .98, 7.5), 's5', lo=.24, hi=.86)


# ---------------------------------------------------------------- s6 stem
def stem():
    # the stem on dark: soft ribs, fine stiff hairs catching the light at its edge
    a = np.radians(-14)
    s_ = X * np.cos(a) + Y * np.sin(a); t = -X * np.sin(a) + Y * np.cos(a)
    R = .52
    inside = smooth((R - np.abs(s_)) / .015)
    zc = np.sqrt(np.clip(1 - (s_ / R) ** 2, 0, 1))
    th = np.arcsin(np.clip(s_ / R, -1, 1))
    ribs = .5 + .5 * np.cos(th * 16 + .3 * np.sin(t * 3))
    A = (.2 + .55 * zc ** .6 + .1 * ribs * zc) * mottle(th, t, 1.3, 42, .35)
    img = A * inside + .06 * (1 - inside)
    img = nd.gaussian_filter(img, 1.2)
    r_ = np.random.default_rng(46)
    n = 90
    s0 = r_.uniform(.55, 1, n) * r_.choice([-1, 1], n) * R; t0 = r_.uniform(-1.3, 1.3, n)
    xs, ys, rs, ts, bs = [], [], [], [], []
    for k in range(n):                                   # each hair: a string of soft dots
        dirn = a + (0 if s0[k] > 0 else np.pi) + r_.uniform(-.4, .4) - .5
        L = r_.uniform(.05, .13); bl = r_.uniform(0, 1)
        for q in np.linspace(0, 1, 40):
            sx_, tx_ = s0[k] + np.cos(dirn - a) * L * q, t0[k] + np.sin(dirn - a) * L * q
            xs.append(sx_ * np.cos(a) - tx_ * np.sin(a)); ys.append(sx_ * np.sin(a) + tx_ * np.cos(a))
            rs.append(.0016 * (1.6 - q)); ts.append(.75 - .3 * q); bs.append(bl)
    img = splats(*map(np.array, (xs, ys, rs, ts, bs)), img)
    return finish(img, 's6', lo=.08, hi=.88, vig=.4)


# ---------------------------------------------------------------- s7 pollen
def pollen():
    # pollen drifting off the florets: a soft cloud of round grains over a
    # blurred petal, dense in a band, thinning out, a little light leaking in
    base = .58 + .22 * np.tanh(fbm(X, Y, .9, 3, 43) * 1.5) + .15 * smooth((X - Y * .3 + .6) / 1.6)
    base = nd.gaussian_filter(base, 20)
    r_ = np.random.default_rng(45)
    n = 2400
    py = r_.uniform(-1.05, 1.05, n)
    px = r_.normal(0, .26, n) + .12 * np.sin(py * 2.4)
    keep = r_.random(n) < (.45 + .55 * np.tanh(fbm(px, py, 1.1, 3, 44) * 2 + 1) / 2)
    px, py = px[keep], py[keep]
    rad = r_.uniform(.0035, .008, px.size) * (1 + 1.4 * (r_.random(px.size) < .07))
    tone = r_.uniform(.12, .32, px.size)
    blur = r_.uniform(0, 1, px.size) ** 1.5
    img = splats(px, py, rad * (1 + blur), tone + blur * .25, blur, base)
    return finish(img, 's7', lo=.12, hi=.9, grain=.02, vig=.2)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in (seed_head, petal, leaf_under, seeds, bracts, florets, stem, pollen):
        print(f())
