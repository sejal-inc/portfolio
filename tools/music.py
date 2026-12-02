"""
The site's background music, rendered offline into two looping stems.

One calm piece on a single loop, made to read through. Warm, consonant chords
with Peter Cat Recording Co.'s gentle nostalgic turn (Fmaj9, Am7, Bbmaj7, Bbm6),
a laid-back swing, and Tame Impala's colour kept subtle: a soft phased pad, a
round melodic bass, quiet saturated drums and a touch of tape. No trumpet, no
sections, no lead line to pull the ear away from the words.

Two stems that loop in sync:
  bed     Rhodes, pad, bass        (plays everywhere)
  groove  soft drums               (faded out on reading pages)

Every effect is linear and periodic over the loop (or applied after wrapping),
so the loop is mathematically seamless. Output files carry one second of pre-
and post-roll; the player loops the exact middle window.

Run:  python3 tools/music.py  ->  assets/audio/bed.m4a, assets/audio/groove.m4a
"""
import os, subprocess, numpy as np
from scipy.signal import lfilter, butter, fftconvolve

SR = 44100
BPM = 84
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 16
L = int(round(BARS * BAR * SR))          # loop length in samples
TAIL = int(6 * SR)
N = L + TAIL
rng = np.random.default_rng(7)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def per(f): return round(f * L / SR) * SR / L     # nearest frequency with whole cycles in the loop
def tt(n): return np.arange(n) / SR

def blep_saw(f, n, detune=0.0, phase0=None):
    f = f * 2 ** (detune / 1200)
    dt = f / SR
    ph = ((phase0 if phase0 is not None else rng.random()) + dt * np.arange(n)) % 1.0
    y = 2 * ph - 1
    a = ph < dt; x = ph[a] / dt; y[a] -= x + x - x * x - 1
    b = ph > 1 - dt; x = (ph[b] - 1) / dt; y[b] -= x * x + x + x + 1
    return y

def blep_saw_glide(freqs):                 # saw with a per-sample frequency
    dt = freqs / SR
    ph = np.cumsum(dt) % 1.0
    y = 2 * ph - 1
    a = ph < dt; x = ph[a] / dt[a]; y[a] -= x + x - x * x - 1
    b = ph > 1 - dt; x = (ph[b] - 1) / dt[b]; y[b] -= x * x + x + x + 1
    return y

def lp(x, fc, order=2):
    b, a = butter(order, min(fc, SR * .45), 'low', fs=SR); return lfilter(b, a, x, axis=-1)
def hp(x, fc, order=2):
    b, a = butter(order, fc, 'high', fs=SR); return lfilter(b, a, x, axis=-1)
def bp(x, lo, hi, order=2):
    b, a = butter(order, [lo, hi], 'band', fs=SR); return lfilter(b, a, x, axis=-1)

def fade_tail(y, rel):
    r = min(len(y), int(rel * SR))
    if r > 1: y[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    y[:32] *= np.linspace(0, 1, 32)
    return y

def pan2(y, p):                          # p: -1 left .. 1 right, equal power
    a = (p + 1) * np.pi / 4
    return np.stack([y * np.cos(a), y * np.sin(a)])

def place(track, y, t, p=0.0):
    i = int(round(t * SR))
    if i >= track.shape[1]: return
    s = pan2(y, p) if y.ndim == 1 else y
    n = min(s.shape[1], track.shape[1] - i)
    track[:, i:i + n] += s[:, :n]

def track(): return np.zeros((2, N))

# ------------------------------------------------------------------ harmony
CH = [                                    # one chord a bar, voiced close and warm
    [53, 57, 60, 64, 67],                 # Fmaj9   (F A C E G)
    [52, 55, 60, 64],                     # Am7     (E G C E: soft, no root)
    [50, 53, 57, 62],                     # Bbmaj7  (D F A D)
    [49, 53, 55, 58],                     # Bbm6    (Db F G Bb: the gentle nostalgic turn)
]
ROOT = [41, 45, 46, 46]                   # F A Bb Bb
BASS = [  # (beat, length, interval from root): root, a fifth, a passing note
    [(0, 1.5, 0), (1.5, .5, 7), (2, 1.5, 12), (3.5, .5, 7)],
    [(0, 1.5, 0), (1.5, .5, 7), (2, 2, 0)],
]
MOTIF = [  # a quiet Rhodes line in the second half: (bar, beat, length, midi)
    (8, 2, 1.5, 76), (8, 3.5, .5, 74), (9, 0, 2, 72), (9, 2.5, 1.5, 76),
    (10, 1, 1, 74), (10, 2, 2, 69), (11, 0, 1.5, 70), (11, 2, 2, 67),
    (12, 2, 1.5, 76), (12, 3.5, .5, 77), (13, 0, 2, 79), (13, 2.5, 1.5, 76),
    (14, 1, 1, 74), (14, 2, 2, 72), (15, 0, 3, 70),
]

def sw(b):                                # light swing on off-beat eighths and sixteenths
    w, f = divmod(b, 1.0)
    if abs(f - .5) < 1e-6: f = .56
    elif abs(f - .25) < 1e-6: f = .29
    elif abs(f - .75) < 1e-6: f = .79
    return w + f

def T(bar, beat): return bar * BAR + sw(beat) * BEAT
def hum(v, amt=.1): return v * (1 + amt * (rng.random() * 2 - 1))

# ------------------------------------------------------------------ instruments
def rhodes(f, dur, vel):
    n = int((dur + 1.4) * SR); t = tt(n)
    idx = (1.1 * vel) * np.exp(-t / .25) + .15
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    y += .03 * vel * np.sin(2 * np.pi * f * 14.8 * t) * np.exp(-t / .025)      # tine
    env = np.minimum(1, t / .003) * np.exp(-t / 1.7)
    rel = np.ones(n); k = int(dur * SR)
    if k < n: rel[k:] = np.exp(-(t[k:] - dur) / .12)
    return fade_tail(y * env * rel * vel, .05)

def pad_note(f, dur):
    n = int((dur + 1.6) * SR); t = tt(n)
    y = sum(blep_saw(f, n, d) for d in (-7, 0, 7)) / 3
    y += .35 * np.sin(2 * np.pi * f / 2 * t)                                   # warm sub
    env = np.minimum(1, t / .7)
    k = int(dur * SR); rel = np.ones(n); rel[k:] = np.exp(-(t[k:] - dur) / .45)
    return fade_tail(y * env * rel, .1)

def bass_note(f, dur, vel, glide_from=None):
    n = int((dur + .5) * SR); t = tt(n)
    fr = np.full(n, f)
    if glide_from: g = int(.06 * SR); fr[:g] = np.geomspace(glide_from, f, g)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = np.sin(ph) + .35 * lp(blep_saw_glide(fr), 700)
    y = np.tanh(1.8 * y) / np.tanh(1.8)
    env = np.minimum(1, t / .006) * np.exp(-t / 1.1)
    k = int(dur * SR); env[k:] *= np.exp(-(t[k:] - dur) / .05)
    return fade_tail(lp(y * env * vel, 1100), .03)

def kick(vel):
    n = int(.5 * SR); t = tt(n)
    f = 48 + 85 * np.exp(-t / .035)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .32)
    y += .5 * rng.standard_normal(n) * np.exp(-t / .002)
    return fade_tail(np.tanh(1.6 * y * vel), .05)

def snare(vel):
    n = int(.6 * SR); t = tt(n)
    nz = bp(rng.standard_normal(n), 900, 7000) * np.exp(-t / .13)
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t / .07)
    return fade_tail(np.tanh(1.5 * (nz * .9 + tone * .7) * vel), .05)

def rim(vel):
    n = int(.15 * SR); t = tt(n)
    y = (np.sin(2 * np.pi * 1700 * t) * .6 + np.sin(2 * np.pi * 820 * t)) * np.exp(-t / .018)
    y += .3 * hp(rng.standard_normal(n), 2000) * np.exp(-t / .01)
    return fade_tail(y * vel, .02)

_shk = hp(rng.standard_normal(int(.2 * SR)), 5500, 4)
def shaker(vel):
    t = tt(len(_shk)); env = np.minimum(1, t / .006) * np.exp(-t / .045)
    return fade_tail(_shk * env * vel, .02)

def hat(vel, open_=False):
    n = int((.5 if open_ else .12) * SR); t = tt(n)
    y = hp(rng.standard_normal(n), 7500, 4) * np.exp(-t / (.18 if open_ else .03))
    return fade_tail(y * vel, .02)

def tom(f0, vel):
    n = int(.7 * SR); t = tt(n)
    f = f0 * (.75 + .25 * np.exp(-t / .08))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .3)
    return fade_tail(np.tanh(1.4 * y * vel), .05)

def chunked(x, coeffs, chunk=256):
    """Filter with coefficients that change every chunk (time-varying)."""
    y = np.zeros_like(x); zi = None
    for s in range(0, len(x), chunk):
        b, a = coeffs(s / SR)
        if zi is None: zi = np.zeros(max(len(a), len(b)) - 1)
        y[s:s + chunk], zi = lfilter(b, a, x[s:s + chunk], zi=zi)
    return y

def phaser(x, rate, lo=300, hi=2600, stages=6, mix=lambda t: .5):
    rate = per(rate)
    def a_at(t):
        fc = lo * (hi / lo) ** (.5 + .5 * np.sin(2 * np.pi * rate * t))
        w = np.tan(np.pi * fc / SR); return (w - 1) / (w + 1)
    out = np.zeros_like(x)
    for c in range(x.shape[0]):
        y = x[c]
        for _ in range(stages):
            y = chunked(y, lambda t: ([a_at(t), 1.0], [1.0, a_at(t)]))
        m = np.array([mix(i / SR) for i in range(0, x.shape[1], 256)]).repeat(256)[:x.shape[1]]
        out[c] = (x[c] + m * y) / (1 + m) * 1.4      # dry plus the all-pass chain: moving notches
    return out

def mod_delay(x, base_ms, depth_ms, rate, phase=0.0):
    n = x.shape[-1]; i = np.arange(n)
    d = (base_ms + depth_ms * np.sin(2 * np.pi * per(rate) * i / SR + phase)) * SR / 1000
    return np.interp(i - d, i, x, left=0)

def chorus(x, base=14, depth=3.5, rate=.55, wet=.5):
    m = x.mean(0)
    l = mod_delay(m, base, depth, rate, 0); r = mod_delay(m, base, depth, rate, np.pi)
    return np.stack([x[0] * (1 - wet) + l * wet, x[1] * (1 - wet) + r * wet])

def autopan(x, rate, depth):
    i = np.arange(x.shape[1]); s = np.sin(2 * np.pi * per(rate) * i / SR)
    return np.stack([x[0] * (1 - depth * s), x[1] * (1 + depth * s)])

def pingpong(x, beats, fb, lpf=3000, taps=7):
    d = int(beats * BEAT * SR); out = np.zeros((2, x.shape[1] + d * taps)); m = x.mean(0)
    g = 1.0; src = m
    for k in range(1, taps + 1):
        g *= fb; src = lp(src, lpf, 1)
        c = k % 2; out[c, k * d:k * d + len(src)] += src * g
    return out

def make_ir(secs=2.6, tau=.42, pre=.025, bright=5500):
    n = int(secs * SR); t = tt(n)
    ir = np.zeros((2, n + int(pre * SR)))
    for c in range(2):
        nz = rng.standard_normal(n) * np.exp(-t / tau)
        nz = lp(nz, bright, 1); nz = lp(nz * 1.0, bright * .6, 1) * .5 + nz * .5
        ir[c, int(pre * SR):] = nz
    return ir / np.sqrt((ir ** 2).sum() / 2)

IR = make_ir()
def reverb(x, amt):
    m = x.mean(0)
    return np.stack([fftconvolve(m, IR[0]), fftconvolve(m, IR[1])]) * amt

def add(dst, src):
    n = min(dst.shape[1], src.shape[1]); dst[:, :n] += src[:, :n]
    return dst

def wrap(x):
    """Fold everything past the loop end back onto the start: a seamless loop."""
    out = np.zeros((2, L))
    for s in range(0, x.shape[1], L):
        seg = x[:, s:s + L]; out[:, :seg.shape[1]] += seg
    return out

def wow(x):
    i = np.arange(L)
    d = (1.0 + .3 * np.sin(2 * np.pi * per(.5) * i / SR) + .02 * np.sin(2 * np.pi * per(6.1) * i / SR)) * SR / 1000
    return np.stack([np.interp((i - d) % L, i, c, period=L) for c in x])

# ------------------------------------------------------------------ arrangement
def build():
    rh, pad, bass, kit, mo = track(), track(), track(), track(), track()

    for bar in range(BARS):
        b4 = bar % 4; v = CH[b4]
        # Rhodes: the chord on one, a softer lift of its top notes on the and-of-two,
        # and on alternate bars a light touch on the and-of-four
        for j, m in enumerate(v):
            place(rh, rhodes(hz(m), 2.2 * BEAT, hum(.42, .06)), T(bar, 0) + j * .014, -.2 + j * .1)
        for j, m in enumerate(v[-3:]):
            place(rh, rhodes(hz(m), 1.2 * BEAT, hum(.24, .08)), T(bar, 1.5) + j * .01, .1 + j * .06)
        if bar % 2:
            for j, m in enumerate(v[-2:]):
                place(rh, rhodes(hz(m), .8 * BEAT, hum(.16, .1)), T(bar, 3.5) + j * .01, .15)
        for m in v:
            place(pad, pad_note(hz(m), 4 * BEAT), T(bar, 0), 0)
        # bass: root and fifth, one octave lift, the last bar of each four walks back
        pat = BASS[1] if b4 == 3 else BASS[0]
        for (beat, ln, iv) in pat:
            place(bass, bass_note(hz(ROOT[b4] + iv), ln * BEAT * .9, hum(.8 if beat % 1 == 0 else .62, .06)), T(bar, beat))
        if b4 == 3:
            place(bass, bass_note(hz(ROOT[0] - 1), .45 * BEAT, .55), T(bar, 3.5))   # E, leading back to F
        # soft drums: kick on one and the and-of-three, a brushed rim on two and four, swung shaker
        place(kit, kick(hum(.55)), T(bar, 0)); place(kit, kick(hum(.38)), T(bar, 2.5))
        for b_ in (1, 3): place(kit, rim(hum(.22, .15)), T(bar, b_), .2)
        for q in range(16):
            place(kit, shaker(hum(.09 if q % 4 == 2 else .065 if q % 2 else .04, .2)), T(bar, q * .25), -.3)

    for (bar, b_, ln, m) in MOTIF:
        place(mo, rhodes(hz(m), ln * BEAT, hum(.2, .08)) , T(bar, b_), .05)   # the melody, on its own track

    # ---- processing (linear and loop-periodic, then wrapped)
    pad[0] = lp(pad[0], 1250); pad[1] = lp(pad[1], 1250)
    pad = chorus(phaser(pad, .08, 350, 1800, 4, lambda t: .3), 13, 3, .4, .5)
    rh = autopan(lp(rh, 3200), per(4.2), .15)
    mo = autopan(lp(mo, 3600), per(4.2), .1)

    bed = track()
    # the chords and pad sit back (about 3dB down) so the melody, bass and the
    # little percussion come through
    add(bed, rh * .4); add(bed, pad * .14); add(bed, mo * .6); add(bed, bass * .6)
    add(bed, reverb(rh * .4 + pad * .14 + mo * .6, .2))
    add(bed, pingpong((rh * .3 + mo * .5), .75, .25, 2200) * .18)

    groove = track()
    add(groove, kit * .55)
    add(groove, reverb(kit * .1, .25))

    bed, groove = wrap(bed), wrap(groove)
    bed, groove = wow(bed), wow(groove)
    return bed, groove

def finish(bed, groove):
    mix = bed + groove
    rms = np.sqrt((mix ** 2).mean())
    g = 10 ** (-19 / 20) / rms                        # a little quieter: music to read by
    sat = lambda x: np.tanh(x * 1.1) / 1.1
    bed, groove = sat(lp(bed * g, 13000)), sat(lp(groove * g, 13000))
    peak = np.abs(bed + groove).max()
    if peak > .9: bed, groove = bed * .9 / peak, groove * .9 / peak
    return bed, groove

def write(name, x):
    pre = SR
    y = np.concatenate([x[:, -pre:], x, x[:, :pre]], axis=1)      # one second of pre- and post-roll
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').T.copy()
    raw = f'/tmp/{name}.raw'; pcm.tofile(raw)
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio', f'{name}.mp4')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', raw,
                    '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', out], check=True)
    return out

if __name__ == '__main__':
    bed, groove = finish(*build())
    print('loop', L / SR, 's')
    for n, x in (('bed', bed), ('groove', groove)): print(write(n, x))
    # a quick listen: the full mix, twice through the loop
    mix = np.concatenate([bed + groove] * 2, axis=1)
    (np.clip(mix, -1, 1) * 32767).astype('<i2').T.copy().tofile('/tmp/mix.raw')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '/tmp/mix.raw',
                    '-c:a', 'libmp3lame', '-b:a', '160k', '/tmp/preview-mix.mp3'], check=True)
    rd = np.concatenate([bed] * 1, axis=1)
    (np.clip(rd, -1, 1) * 32767).astype('<i2').T.copy().tofile('/tmp/bed.raw')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '/tmp/bed.raw',
                    '-c:a', 'libmp3lame', '-b:a', '160k', '/tmp/preview-reading.mp3'], check=True)
