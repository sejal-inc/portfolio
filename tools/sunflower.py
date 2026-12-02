"""Sunflower close-ups for the loader: eight grayscale macro studies of Helianthus
annuus, drawn from its anatomy rather than photographed.

  s0 seed head    disc florets on Fermat's spiral (golden angle 137.5 deg), seen at a low angle
  s1 ray petal    a ligule: parallel veins running the length, converging at the base, velvety papillae
  s2 leaf below   the underside: three main veins from the base (triplinerved), a raised net between
  s3 leaf base    an engraved plate: the petiole splitting into the three veins, cells, hair bases
  s4 bracts       phyllaries: overlapping ovate bracts with long tips, hairy edges, in rows
  s5 florets      tubular disc florets, five-lobed, dark anther tubes, the style's two curling arms
  s6 stem         a ribbed, hispid stem: stiff hairs on swollen bases
  s7 pollen       spiny (echinate) pollen grains scattered on a petal, most of them out of focus

Each is a height field lit from the side (raking light), seen through a lens with
shallow depth of field, with film grain. Run: python3 tools/sunflower.py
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

def shade(h, light=(-.55, -.65, .52), amb=.16, spec=.35, shin=24, ao=8):
    """Raking light on a height field (h in pixels)."""
    gy, gx = np.gradient(h)
    n = np.stack([-gx, -gy, np.ones_like(h)], 0); n /= np.linalg.norm(n, axis=0)
    l = np.array(light, float); l /= np.linalg.norm(l)
    lam = np.clip((n * l[:, None, None]).sum(0), 0, 1)
    hv = l + np.array([0, 0, 1.]); hv /= np.linalg.norm(hv)
    sp = np.clip((n * hv[:, None, None]).sum(0), 0, 1) ** shin
    occ = np.clip(1 + (h - nd.gaussian_filter(h, ao)) * .06, .35, 1.15)
    return (amb + lam * .9) * occ + sp * spec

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

def finish(img, name, lo=.02, hi=.98, gamma=1, grain=.035, vig=.35):
    img = img - np.percentile(img, .5); img = img / (np.percentile(img, 99.6) + 1e-9)
    img = np.clip(img, 0, 1) ** gamma
    img *= 1 - vig * smooth(np.sqrt(X ** 2 * 1.3 + Y ** 2) - .45)
    g = nd.gaussian_filter(rng.standard_normal(img.shape), .7)
    img = img + g * grain * (.4 + .6 * np.sqrt(np.clip(img, 0, 1)))       # film grain, more in the light
    img = lo + (hi - lo) * np.clip(img, 0, 1)
    im = Image.fromarray((img * 255).astype(np.uint8), 'L').resize((W // 2, H // 2), Image.LANCZOS)
    path = os.path.join(OUT, name + '.jpg'); im.save(path, quality=84, optimize=True, progressive=True)
    return path

def rot(u, v, deg):
    a = np.radians(deg); return u * np.cos(a) - v * np.sin(a), u * np.sin(a) + v * np.cos(a)


# ---------------------------------------------------------------- s0 seed head
def seed_head():
    # the capitulum from low and close: its centre far beyond the top of the frame,
    # so the parastichies sweep across; open florets near, closed buds far
    u, v, z = plane(50, D=1.15)
    u, v = rot(u + .35, v - 1.9, 10)
    c = .055; N = 9000
    n = np.arange(1, N); r = c * np.sqrt(n); t = n * np.radians(137.508)
    pts = np.stack([r * np.cos(t), r * np.sin(t)], 1)
    q = np.stack([u.ravel(), v.ravel()], 1)
    d, i = cKDTree(pts).query(q, k=2)
    d0 = d[:, 0].reshape(u.shape); d1 = d[:, 1].reshape(u.shape); idx = i[:, 0].reshape(u.shape)
    R = np.sqrt(u ** 2 + v ** 2)
    cell = (d1 - d0)
    pu, pv = pts[idx, 0], pts[idx, 1]
    ang = np.arctan2(v - pv, u - pu) - np.arctan2(pv, pu)
    rr = d0 / (c * .62)
    young = smooth((3.6 - R) / .6)                    # closed buds (most of the frame), opening florets at the very front
    # a closed floret: a dome filling its cell, a little pointed, with five faint
    # creases where the lobes will part
    fill = smooth(cell / (c * .55))
    bud = fill ** .75 * (1 - .12 * np.clip(np.cos(5 * ang), 0, 1) * (1 - fill)) + .25 * np.exp(-(rr / .25) ** 2)
    ring = np.exp(-((rr - .6) / .2) ** 2) * .85 + np.exp(-(rr / .2) ** 2) * .6     # open: a five-lobed rim around the anther tip
    ring *= .85 + .15 * np.cos(5 * ang)
    h = (bud * young + ring * (1 - young) * smooth(cell / (c * .1)))
    h = h * 26 / z + fbm(u, v, 30, 3, 1) * .4
    img = shade(h, light=(-.7, -.5, .5), shin=40, spec=.5)
    img *= .35 + .65 * smooth(cell / (c * .3))                  # dark seams between florets
    return finish(dof(img, z, 1.12, 4.6), 's0', gamma=.9)


# ---------------------------------------------------------------- s1 ray petal
def petal():
    # a ligule bending across the frame: veins run its length and converge at the
    # base (bottom left); between them long cells covered in papillae
    u, v, z = plane(48, D=1.8, sx=.1)
    s, t = rot(u, v, -28)
    t = t + .18 * np.sin(s * 1.3)                     # the petal's gentle twist
    conv = .55 + .45 * smooth((s + 1.6) / 3.2)        # narrower towards the base
    tt = t / conv
    veins = np.zeros_like(s)
    for k in range(-14, 15):
        w = .011 if k % 3 else .016
        veins += np.exp(-((tt - k * .062 - .006 * np.sin(s * 3 + k)) / w) ** 2) * (1 if k % 3 else 1.5)
    f1, f2 = worley(s, tt, 34, seed=3, stretch=(4.5, 1))
    cells = smooth((f2 - f1) / .12)
    pap = 1 - worley(s, tt, 260, seed=4)[0]
    curl = -1.6 * t ** 2                              # the cross-section curve
    h = curl * 60 + veins * 2.2 + cells * 1.1 + pap * .9
    img = shade(h, light=(.4, -.7, .55), spec=.55, shin=30)
    edge = smooth((.95 - np.abs(t)) / .08)             # petal edge: beyond it, dark depth
    img = img * edge + .05 * (1 - edge)
    return finish(dof(img, z + (1 - edge) * 1.5, 1.8, 3.4), 's1', gamma=1.05)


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
    f1, f2 = worley(u, v, 9, seed=seed)
    net = np.exp(-((f2 - f1) / .06) ** 2) * .32
    g1, g2 = worley(u, v, 26, seed=seed + 1)
    fine = np.exp(-((g2 - g1) / .05) ** 2) * .12
    return h, net, fine

def leaf_under():
    u, v, z = plane(46, D=1.5, sy=.05)
    u = u * .62 + .08; v = v * .62 - .55
    h, net, fine = vein_field(u, v)
    areole = fbm(u, v, 40, 3, 6) * .15
    hh = (h * 9 + net * 5 + fine * 3 + areole * 2) / z
    hairs = (1 - smooth(worley(u, v, 90, seed=8)[0] / .1)) * (h > .3) * 1.5   # hair bases on the big veins
    img = shade(hh + hairs, light=(-.5, -.6, .55), spec=.25, shin=18)
    img *= .7 + .3 * smooth(h * 2 + net)
    return finish(dof(img, z, 1.5, 3.2), 's2', gamma=1.1)


# ---------------------------------------------------------------- s3 engraved leaf base
def engraving():
    # the petiole dividing into the three main veins, drawn as a botanical plate:
    # tone made of fine lines that follow the form, the blade cells as stipple
    u, v = X * 1.05, Y * 1.05 - .1
    base = (-.05, .55)
    h = np.zeros_like(u); dirs = np.zeros_like(u)
    for (ang, L, w) in [(-90, 2.0, .085), (-140, 1.6, .06), (-38, 1.6, .06), (90, .9, .11)]:
        a = np.radians(ang); dx, dy = np.cos(a), np.sin(a)
        ux, uy = u - base[0], v - base[1]
        along = np.clip(ux * dx + uy * dy, 0, L); across = -ux * dy + uy * dx - .12 * np.sign(dx) * along ** 2 * (abs(dx) > .3)
        dist = np.sqrt((ux * dx + uy * dy - along) ** 2 + across ** 2)
        taper = 1 - .55 * along / L
        m = np.sqrt(np.clip(1 - (dist / (w * taper)) ** 2, 0, 1))
        upd = m > h; dirs = np.where(upd, ang, dirs); h = np.maximum(h, m)
    lit = shade(h * 40, light=(-.6, -.5, .6), amb=.2, spec=.2)
    tone = np.clip(lit, 0, 1.2)
    # hatch lines along each vein, across the blade elsewhere
    a = np.radians(dirs + 90)
    coord = np.where(h > 0, u * np.cos(a) + v * np.sin(a), (u * .5 + v) * .9)
    lines = .5 + .5 * np.cos(coord * 2 * np.pi * 95)
    vein_ink = (lines > (tone * .85)) * (h > .02)
    f1, f2 = worley(u, v, 11, seed=9)
    cellwall = np.exp(-((f2 - f1) / .03) ** 2)
    dots = (1 - smooth(worley(u, v, 38, seed=10)[0] / .16)) * (h < .02)
    blade = .5 + .5 * np.cos((u * .4 + v) * 2 * np.pi * 70)
    blade_ink = (blade > .86 - .08 * (.5 + .5 * fbm(u, v, 2.5, 2, 11))) * (h < .02)
    ink = np.clip(vein_ink * .95 + cellwall * .7 * (h < .02) + dots * .9 + blade_ink * .55, 0, 1)
    paper = .93 + fbm(u, v, 6, 3, 12) * .02
    img = paper * (1 - ink * .88)
    img = nd.gaussian_filter(img, .55)
    return finish(img, 's3', lo=.05, hi=.96, grain=.02, vig=.25)


# ---------------------------------------------------------------- s4 bracts
def bracts():
    # phyllaries on the back of the head: overlapping ovate bracts with long
    # tapering tips that lift away, in staggered rows receding from the lens
    u, v, z = plane(50, D=1.4)
    h = np.full(u.shape, -9.0); edge = np.zeros_like(u); tip = np.zeros_like(u)
    rr_ = np.random.default_rng(21)
    for r_ in range(16):
        y0 = 2.9 - r_ * .26                             # far rows first, nearer rows overlap their bases
        for k in range(-7, 8):
            x0 = k * .27 + (r_ % 2) * .135 + rr_.uniform(-.03, .03)
            sc = rr_.uniform(.85, 1.15)
            lu, lv = rot(u - x0, v - y0, rr_.uniform(-12, 12))
            L, Wd = .62 * sc, .15 * sc
            s_ = lv / L                                  # 0 at base, 1 at tip (tips point away)
            prof = Wd * np.sin(np.pi * np.clip(s_, 0, 1) ** .5) * (1 - .9 * smooth((s_ - .45) / .55))
            inside = (np.abs(lu) < prof) & (s_ > 0) & (s_ < 1.0)
            dome = np.sqrt(np.clip(1 - (lu / (prof + 1e-6)) ** 2, 0, 1))
            lift = smooth((s_ - .5) / .5) * .9          # the tip curls up off the head
            hb = dome * .55 + lift - .18 * np.exp(-(lu / .01) ** 2) * (s_ < .85) - r_ * .32 * 0 + (16 - r_) * -.05 + r_ * .3
            m = inside & (hb > h)
            h = np.where(m, hb, h)
            edge = np.where(m, smooth((prof - np.abs(lu)) / .018), edge)
            tip = np.where(m, s_, tip)
    ground = h < -8
    hb = np.where(ground, h.max() * 0 - 1, h)
    img = shade(hb * 20 / z + fbm(u, v, 50, 3, 13) * .5, light=(-.45, -.7, .5), spec=.35, shin=28)
    img *= .3 + .7 * edge
    img = np.where(ground, .03, img)
    hair = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(hair)
    ys, xs = np.where((edge > .05) & (edge < .45) & (rng.random(edge.shape) < .01) & (z < 2.2))
    for y_, x_ in zip(ys, xs):
        a_ = rng.uniform(0, 2 * np.pi); L_ = rng.uniform(5, 13) * 1.6 / z[y_, x_]
        dr.line([x_, y_, x_ + np.cos(a_) * L_, y_ + np.sin(a_) * L_], fill=int(rng.uniform(140, 225)), width=1)
    img = np.maximum(img, np.asarray(hair) / 255 * .85)
    return finish(dof(img, z, 1.45, 3.4), 's4', gamma=1.05)


# ---------------------------------------------------------------- s5 disc florets
def florets():
    # close on open disc florets packed shoulder to shoulder: each a tube whose
    # five lobes fold back around a dark anther column, the style rising out of it
    # and splitting into two curled arms
    u, v, z = plane(30, D=1.0, sy=.05)
    c = .15
    n = np.arange(1, 5000); r = c * np.sqrt(n); t = n * np.radians(137.508)
    pts = np.stack([r * np.cos(t), r * np.sin(t)], 1) - np.array([.3, -4.0])
    d, i = cKDTree(pts).query(np.stack([u.ravel(), v.ravel()], 1), k=2)
    d0 = d[:, 0].reshape(u.shape); d1 = d[:, 1].reshape(u.shape); idx = i[:, 0].reshape(u.shape)
    pu, pv = pts[idx, 0], pts[idx, 1]
    a0 = np.arctan2(v - pv, u - pu)
    ang = a0 + idx * 1.3
    rad = c * .82
    rr = d0 / rad
    cell = d1 - d0
    tube = np.sqrt(np.clip(1 - rr ** 2.2, 0, 1)) * smooth(cell / (c * .08))   # each floret a round tube, dark gaps between
    lobes = .5 + .5 * np.cos(5 * ang)
    star = smooth((.5 + .28 * lobes - rr) / .1)       # the five-lobed mouth, lobes folded back
    column = np.exp(-(rr / .24) ** 2)                 # anther tube rising out of the mouth
    h = tube * 1.0 - star * .45 + column * 1.1 + lobes * .12 * tube * (rr > .45)
    arms = np.zeros_like(h)
    for sg in (-1, 1):
        cx = pu + sg * .045 * np.cos(idx * 1.3); cy = pv + sg * .045 * np.sin(idx * 1.3)
        ra = np.hypot(u - cx, v - cy)
        arms = np.maximum(arms, np.exp(-((ra - .034) / .008) ** 2) * (np.cos(np.arctan2(v - cy, u - cx) + sg + idx) > -.3))
    h = h * 12 + arms * 5 + fbm(u, v, 60, 2, 14) * .3
    img = shade(h / z * 1.3, light=(-.6, -.6, .55), spec=.45, shin=30)
    img *= (.3 + .7 * smooth((rr - .12) / .2)) * (.15 + .85 * tube) + arms * .5      # anther tubes and the gaps read dark
    pts2 = rng.random((420, 2)) * [1.6, 2] - [.8, 1]
    pd, _ = cKDTree(pts2).query(np.stack([X.ravel(), Y.ravel()], 1))
    img = img + (1 - smooth(pd.reshape(X.shape) / .006)) * .55     # loose pollen
    return finish(dof(img, z, 1.0, 5.0), 's5', gamma=.95)


# ---------------------------------------------------------------- s6 stem
def stem():
    # a ribbed, hispid stem across the frame on a dark ground; stiff hairs rise
    # from swollen multicellular bases, catching the light
    a = np.radians(-14)
    s = X * np.cos(a) + Y * np.sin(a); t = -X * np.sin(a) + Y * np.cos(a)
    R = .52
    inside = np.abs(s) < R
    zc = np.sqrt(np.clip(1 - (s / R) ** 2, 0, 1))
    th = np.arcsin(np.clip(s / R, -1, 1))
    ribs = .5 + .5 * np.cos(th * 18 + .3 * np.sin(t * 3))
    bump = (1 - smooth(worley(th * 1.2, t, 7, seed=15)[0] / .12)) * zc
    h = (zc * 1.0 + ribs * .05 + bump * .05 + fbm(th, t, 20, 3, 16) * .015) * 120
    img = shade(h, light=(-.75, -.3, .55), spec=.5, shin=35) * inside
    img = img * (.4 + .6 * zc ** .5) + .03 * (1 - inside)
    depth = np.where(inside, 2 - zc * .3, 2.6)
    img = dof(img, depth, 1.72, 2.2)
    # hairs: from bases on the stem, some across the dark beyond the edge
    hair = Image.new('L', (W * 2, H * 2), 0); dr = ImageDraw.Draw(hair)
    for _ in range(260):
        s0 = rng.uniform(-R, R) * .98; t0 = rng.uniform(-1.3, 1.3)
        x0 = (s0 * np.cos(a) - t0 * np.sin(a)) * H / 2 + W / 2; y0 = (s0 * np.sin(a) + t0 * np.cos(a)) * H / 2 + H / 2
        side = np.sign(s0) if abs(s0) > .2 else rng.choice([-1, 1])
        dirn = a + (0 if side > 0 else np.pi) + rng.uniform(-.5, .5) - .55
        L_ = rng.uniform(40, 120) * (.6 + .6 * abs(s0) / R)
        x1, y1 = x0 + np.cos(dirn) * L_, y0 + np.sin(dirn) * L_
        g = int(rng.uniform(140, 255))
        dr.line([x0 * 2, y0 * 2, x1 * 2, y1 * 2], fill=g, width=3)
        dr.ellipse([x0 * 2 - 7, y0 * 2 - 7, x0 * 2 + 7, y0 * 2 + 7], fill=int(g * .7))
    hm = np.asarray(hair.resize((W, H), Image.LANCZOS)) / 255.
    img = np.maximum(img, nd.gaussian_filter(hm, .6) * .95)
    return finish(img, 's6', gamma=1.0, vig=.45)


# ---------------------------------------------------------------- s7 pollen
def pollen():
    # spiny pollen grains spilled on a petal: a soft surface, a band of sharp
    # grains, the rest dissolving into bokeh
    u, v, z = plane(55, D=1.7, sy=-.1)
    f1, f2 = worley(u, v, 40, seed=17, stretch=(3, 1))
    surf = smooth((f2 - f1) / .2) * .6 + fbm(u, v, 25, 4, 18) * .4
    img = shade(surf * 3 / z, light=(.5, -.6, .6), amb=.35, spec=.15) * .75
    img = img + .25 * smooth((Y + .2) / 1.2)            # light falling across the petal
    # grains in surface space, so they shrink and blur with distance
    n = 1600
    gp = np.stack([rng.uniform(-1.5, 1.5, n), rng.uniform(-.9, 2.6, n)], 1)
    gp = gp[rng.random(n) < .5 + .5 * np.exp(-((gp[:, 0] - .2 * gp[:, 1]) / .7) ** 2)]   # a drift of grains
    d, i = cKDTree(gp).query(np.stack([u.ravel(), v.ravel()], 1))
    d = d.reshape(u.shape); i = i.reshape(u.shape)
    rg = .026 * (1 + .15 * np.sin(i * 7.1))
    rr = d / rg
    ang = np.arctan2(v - gp[i, 1], u - gp[i, 0]) + i
    spines = .22 * np.clip(np.cos(ang * 14) * np.cos(ang * 9 + 1), 0, 1) * (rr > .55)
    grain_h = np.sqrt(np.clip(1 - rr ** 2, 0, 1)) + spines * (rr < 1.25)
    gl = shade(grain_h * 26 / z, light=(-.6, -.55, .58), amb=.12, spec=.7, shin=40)
    on = (rr < 1.15).astype(float)
    img = img * (1 - on * .85) + gl * on * 1.05
    return finish(dof(img, z, 1.65, 4.4), 's7', gamma=1.0, grain=.045)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in (seed_head, petal, leaf_under, engraving, bracts, florets, stem, pollen):
        print(f())
