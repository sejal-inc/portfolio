"""Loader textures: eight soft grayscale patterns, plain textures and simple
patterns layered over each other. Low contrast, no pure black or white, a little
blur and fine grain, so they are easy on the eyes while they flick past.

  p0 rings     two sets of rings, slightly apart, making a moire where they cross
  p1 weave     two fields of fine lines at a small angle to each other
  p2 halftone  a dot screen fading across the frame, a second screen turned over it
  p3 plaster   a plain textured surface: soft grain and a few broad tonal shifts
  p4 contours  contour lines over a gentle landscape of tone
  p5 circles   large translucent discs overlapping, each with its own fine lines
  p6 linen     a woven cloth: warp and weft, slubs, a soft fold of light
  p7 stripes   stripes of changing width, a soft gradient laid across them

Run: python3 tools/patterns.py  (writes assets/img/macro/p0-p7.jpg)
"""
import os
import numpy as np
from scipy import ndimage as nd
from PIL import Image

W, H = 720, 900
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img', 'macro')
rng = np.random.default_rng(11)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
X = (xx - W / 2) / (H / 2); Y = (yy - H / 2) / (H / 2)


def smooth(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

def fbm(u, v, scale, oct=4, seed=0):
    r = np.random.default_rng(seed); out = np.zeros_like(u); amp = 1; tot = 0
    for o in range(oct):
        n = nd.gaussian_filter(r.standard_normal((96, 96)), 1.2, mode='wrap'); n = (n - n.mean()) / (n.std() + 1e-9)
        f = scale * 2 ** o
        out += amp * nd.map_coordinates(n, [(v * f) % 96, (u * f) % 96], order=3, mode='grid-wrap'); tot += amp; amp *= .5
    return out / tot

def wave(x, period, soft=.5):
    """Soft lines: 1 on the line, 0 between; `soft` widens them."""
    return (.5 + .5 * np.cos(2 * np.pi * x / period)) ** (1 / max(soft, 1e-3) * 2)

def finish(img, name, lo=.2, hi=.84, blur=1.8, grain=.016, vig=.25):
    img = nd.gaussian_filter(img, blur)
    img = img - np.percentile(img, 1); img = img / (np.percentile(img, 99) + 1e-9)
    img = np.clip(img, 0, 1)
    img = img * (1 - vig * smooth(np.sqrt(X ** 2 * 1.3 + Y ** 2) - .5))
    img = img + nd.gaussian_filter(rng.standard_normal(img.shape), 1.0) * grain
    img = lo + (hi - lo) * np.clip(img, 0, 1)
    im = Image.fromarray((img * 255).astype(np.uint8), 'L').resize((W // 2, H // 2), Image.LANCZOS)
    path = os.path.join(OUT, name + '.jpg'); im.save(path, quality=86, optimize=True, progressive=True)
    return path


def rings():
    a = np.hypot(X + .18, Y + .1); b = np.hypot(X - .2, Y - .14)
    l1 = wave(a, .085, .9); l2 = wave(b, .09, .9)
    img = .55 + .2 * (l1 * .6 + l2 * .6 - l1 * l2 * .7) - .1 * smooth(a - .4)
    return finish(img, 'p0')

def weave():
    u1 = X * np.cos(.12) + Y * np.sin(.12); u2 = X * np.cos(-.05) + Y * np.sin(-.05)
    img = .5 + .16 * wave(u1, .06, 1) + .16 * wave(u2 + fbm(X, Y, 1, 2, 2) * .02, .064, 1)
    img = img * (.85 + .15 * smooth((X + Y + 1) / 2))
    return finish(img, 'p1')

def halftone():
    g = smooth((X * .6 - Y + 1) / 2)                      # tone, light to dark across the frame
    def screen(ang, period, tone):
        c, s = np.cos(ang), np.sin(ang)
        u, v = X * c + Y * s, -X * s + Y * c
        du = (u / period) % 1 - .5; dv = (v / period) % 1 - .5
        r = np.hypot(du, dv)
        return smooth((np.sqrt(tone) * .5 - r) / .08)
    d1 = screen(.26, .055, g * .85); d2 = screen(-.5, .09, (1 - g) * .45)
    img = .8 - .32 * d1 - .16 * d2 + .06 * d1 * d2
    return finish(img, 'p2')

def plaster():
    img = .58 + .18 * np.tanh(fbm(X, Y, 1.2, 4, 4) * 1.4) + .05 * fbm(X, Y, 18, 3, 5)
    img += .03 * (rng.random(img.shape) - .5)
    pits = nd.gaussian_filter((rng.random(img.shape) < .0008).astype(float), 2) * 8
    return finish(img - pits * .12, 'p3', lo=.24, hi=.82)

def contours():
    f = fbm(X, Y, .9, 3, 6) * 1.2 + X * .4 - Y * .2
    lines = wave(f, .12, 1)
    img = .45 + .25 * smooth((f + 1) / 2) + .15 * lines
    return finish(img, 'p4')

def circles():
    img = np.full(X.shape, .5)
    for (cx, cy, r, ang, per, k) in [(-.25, -.3, .55, .5, .05, .16), (.2, .1, .6, -.6, .055, .15), (-.1, .5, .45, 1.4, .05, .14)]:
        d = np.hypot(X - cx, Y - cy); m = smooth((r - d) / .02)
        u = X * np.cos(ang) + Y * np.sin(ang)
        img = img + m * (k * (wave(u, per, .8) - .4) + .08)
    return finish(img, 'p5', lo=.22)

def linen():
    wu = X + fbm(X, Y, 2, 2, 7) * .004; wv = Y + fbm(X, Y, 2, 2, 8) * .004
    warp = wave(wu, .03, 1.2); weft = wave(wv, .03, 1.2)
    over = (np.floor(wu / .03) + np.floor(wv / .03)) % 2
    cloth = np.where(over > 0, warp * .7 + .3, weft * .7 + .3)
    slub = 1 + .25 * fbm(X * 8, Y * .3, 3, 2, 9)            # thicker threads here and there
    fold = .8 + .2 * np.sin((X * .4 + Y) * 2.5)
    img = cloth * slub * fold * .6 + .2
    return finish(img, 'p6', lo=.24, hi=.84)

def stripes():
    x = X * np.cos(.08) - Y * np.sin(.08)
    pos = x + .05 * np.sin(Y * 2)
    # stripes widen across the frame: phase grows more slowly as they widen
    phase = (pos + .9) / .05 - 6 * smooth((pos + .9) / 1.8) ** 2
    s_ = .5 + .5 * np.cos(2 * np.pi * phase)
    img = .45 + .2 * s_ ** 1.4 + .15 * smooth((Y + 1) / 2)
    return finish(img, 'p7')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in (rings, weave, halftone, plaster, contours, circles, linen, stripes):
        print(f())
