"""
The site's background music, rendered offline into two looping stems.

Style: about 60% Peter Cat Recording Co. (jazzy extended chords, the old-Bollywood
minor-iv turn, a lazy bossa swing, a muted trumpet, vinyl crackle) and 40% Tame
Impala (phaser-swept wide synth pads, a melodic round bass, soft saturated 70s
drums, rubbery gliding synth lead, tape wobble).

Two stems that loop in sync:
  bed     chords, pad, organ, bass, crackle  (plays everywhere)
  groove  drums, trumpet, synth lead         (faded out on reading pages)

Every effect is linear and periodic over the loop (or applied after wrapping),
so the loop is mathematically seamless. Output files carry one second of pre-
and post-roll; the player loops the exact middle window.

Run:  python3 tools/music.py  ->  assets/audio/bed.m4a, assets/audio/groove.m4a
"""
import os, subprocess, numpy as np
from scipy.signal import lfilter, butter, fftconvolve

SR = 44100
BPM = 92
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 32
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
# (beat, chord voicing) per bar; two chords in a bar change on beat 3
CH = [
    [(0, [53, 57, 64, 67, 72])],                                   # Fmaj9
    [(0, [52, 55, 58, 62]), (2, [55, 61, 64, 70])],                # Em7b5  A7b9
    [(0, [53, 57, 60, 64, 69])],                                   # Dm9
    [(0, [51, 55, 58, 62]), (2, [51, 57, 62, 67])],                # Cm9    F13
    [(0, [50, 53, 57, 60, 65])],                                   # Bbmaj9
    [(0, [49, 53, 55, 58]), (2, [49, 55, 58, 65])],                # Bbm6   Eb9  (the nostalgic minor iv)
    [(0, [52, 55, 60, 64]), (2, [54, 60, 63, 66])],                # Am7    D7b9
    [(0, [53, 58, 62, 69]), (2, [53, 58, 64, 69])],                # Gm9    C13sus
]
BASS = [  # (beat, length, midi)
    [(0, 1.5, 41), (1.5, .5, 48), (2, 1, 45), (3, .5, 48), (3.5, .5, 40)],
    [(0, 1.5, 40), (1.5, .5, 46), (2, 1.5, 45), (3.5, .5, 44)],
    [(0, 1.5, 38), (1.5, .5, 45), (2, 1, 41), (3, .5, 45), (3.5, .5, 47)],
    [(0, 1.5, 36), (1.5, .5, 43), (2, 1.5, 41), (3.5, .5, 45)],
    [(0, 1.5, 34), (1.5, .5, 41), (2, 1, 46), (3, .5, 45), (3.5, .5, 41)],
    [(0, 1.5, 34), (1.5, .5, 37), (2, 1.5, 39), (3.5, .5, 40)],
    [(0, 1.5, 45), (1.5, .5, 40), (2, 1.5, 38), (3.5, .5, 42)],
    [(0, 1.5, 43), (1.5, .5, 38), (2, 1, 36), (3, .5, 43), (3.5, .5, 40)],
]
MEL = [  # (beat, length, midi) per bar: a wistful line over the eight chords
    [(1, .5, 69), (1.5, .5, 72), (2, 2, 76)],
    [(0, 1.5, 74), (1.5, .5, 72), (2, 1, 70), (3, 1, 69)],
    [(0, 2, 77), (2, .5, 76), (2.5, .5, 74), (3, 1, 72)],
    [(0, 1.5, 75), (1.5, .5, 74), (2, 1, 72), (3, 1, 69)],
    [(0, 3, 74), (3, 1, 72)],
    [(0, 2, 73), (2, 1, 72), (3, 1, 70)],
    [(0, 1.5, 69), (1.5, .5, 72), (2, 1, 75), (3, 1, 74)],
    [(0, 2, 70), (2, 1, 69), (3, 1, 67)],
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
    idx = (1.7 * vel) * np.exp(-t / .3) + .25
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    y += .06 * vel * np.sin(2 * np.pi * f * 14.8 * t) * np.exp(-t / .03)       # tine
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

def organ(f, dur):
    n = int((dur + .4) * SR); t = tt(n)
    y = sum(w * np.sin(2 * np.pi * f * m * t) for m, w in ((.5, .5), (1, 1), (2, .45), (3, .2), (4, .1)))
    y += .25 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t / .12)                # key click percussion
    env = np.minimum(1, t / .02); k = int(dur * SR); env[k:] *= np.exp(-(t[k:] - dur) / .08)
    return fade_tail(y * env, .05)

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

def trumpet(notes):                       # muted (Harmon) trumpet, legato phrase
    out = []
    for (t0, dur, m) in notes:
        f = hz(m); n = int((dur + .35) * SR); t = tt(n)
        vib = 1 + .006 * np.sin(2 * np.pi * 5.3 * t) * np.minimum(1, np.maximum(0, (t - .25) / .4))
        fr = f * vib; fr[:int(.03 * SR)] *= np.linspace(.985, 1, int(.03 * SR))   # slight scoop
        src = blep_saw_glide(fr)
        y = bp(src, 900, 1500) * 1.0 + bp(src, 2100, 3000) * .55 + lp(src, 600) * .25
        y += .05 * bp(rng.standard_normal(n), 1200, 2400) * np.exp(-t / .08)       # breath
        env = np.minimum(1, t / .05)
        k = int(dur * SR); env[k:] *= np.exp(-(t[k:] - dur) / .09)
        out.append((t0, fade_tail(np.tanh(1.3 * y * env), .05)))
    return out

def lead(notes):                          # rubbery gliding synth (Tame), one continuous voice
    if not notes: return None, 0
    t0 = notes[0][0]; t1 = notes[-1][0] + notes[-1][1] + .4
    n = int((t1 - t0) * SR); fr = np.zeros(n); g = np.zeros(n)
    prev = None
    for (ts, dur, m) in notes:
        i = int((ts - t0) * SR); j = min(n, i + int(dur * SR))
        f = hz(m - 12)
        if prev is None: fr[i:] = f
        else:
            k = min(int(.08 * SR), n - i)
            fr[i:i + k] = np.geomspace(prev, f, k); fr[i + k:] = f
        g[i:j] = 1; prev = f
    g = lfilter([.0015], [1, -.9985], g)                                          # smooth gate
    y = .6 * blep_saw_glide(fr) + .4 * np.sign(np.sin(2 * np.pi * np.cumsum(fr * 1.003) / SR))
    y = lp(y, 1600) * g
    return fade_tail(y, .2), t0

# ------------------------------------------------------------------ effects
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
    d = (1.0 + .9 * np.sin(2 * np.pi * per(.55) * i / SR) + .06 * np.sin(2 * np.pi * per(6.1) * i / SR)) * SR / 1000
    return np.stack([np.interp((i - d) % L, i, c, period=L) for c in x])

# ------------------------------------------------------------------ arrangement
def section(bar): return bar // 8          # 0 bossa · 1 trumpet · 2 Tame · 3 drift back

def build():
    rh, pad, org, bass, crack = track(), track(), track(), track(), track()
    kit, room, tpt, ld = track(), track(), track(), track()

    for bar in range(BARS):
        s = section(bar); b8 = bar % 8; chords = CH[b8]
        # Rhodes comping: chord on the change, upper notes on the and-of-two/four
        for k, (beat, v) in enumerate(chords):
            end = chords[k + 1][0] if k + 1 < len(chords) else 4
            vel = {0: .55, 1: .5, 2: .42, 3: .5}[s]
            for j, m in enumerate(v):
                place(rh, rhodes(hz(m), (end - beat) * BEAT * .9, hum(vel)), T(bar, beat) + j * .012, -.15 + j * .08)
            hit = beat + 1.5
            if hit < end:
                for j, m in enumerate(v[-3:]):
                    place(rh, rhodes(hz(m), .35 * BEAT, hum(vel * .55)), T(bar, hit) + j * .008, .1 + j * .05)
            # pad holds each chord
            for m in v:
                place(pad, pad_note(hz(m), (end - beat) * BEAT), T(bar, beat), 0)
            # combo organ: quiet in the trumpet and closing passes
            if s in (1, 3):
                for m in v[-3:]:
                    place(org, organ(hz(m + 12), (end - beat) * BEAT * .95) * .5, T(bar, beat), .25)
        prev = None
        for (beat, ln, m) in BASS[b8]:
            g = hz(prev) if (prev and s == 2 and abs(m - prev) >= 5 and rng.random() < .5) else None
            place(bass, bass_note(hz(m), ln * BEAT * .92, hum(.9 if beat % 1 == 0 else .7, .08), g), T(bar, beat), 0)
            prev = m

        # drums
        if s in (0, 1):
            for b_ in (0, 1.5, 2, 3.5): place(kit, kick(hum(.75 if b_ % 1 == 0 else .5)), T(bar, b_))
            for b_ in ((0, 1.5, 3) if bar % 2 == 0 else (1, 2.5)): place(kit, rim(hum(.45)), T(bar, b_), .25)
        elif s == 2:
            for b_ in (0, 1.75, 2.5): place(kit, kick(hum(.95 if b_ == 0 else .7)), T(bar, b_))
            sn = snare(hum(.85)); place(kit, sn, T(bar, 2)); place(room, sn * .8, T(bar, 2))
            for e in range(8):
                place(kit, hat(hum(.22 if e % 2 else .32)), T(bar, e * .5), .3)
            if bar % 4 == 3: place(kit, hat(.25, True), T(bar, 3.5), .3)
            if bar == 23:                                     # tom fill into the last pass
                for k, (b_, f0) in enumerate(((3, 150), (3.25, 130), (3.5, 110), (3.75, 92))):
                    tm = tom(f0, hum(.8)); place(kit, tm, T(bar, b_), -.3 + k * .2); place(room, tm * .6, T(bar, b_))
        else:
            if bar % 2 == 0: place(kit, kick(.6), T(bar, 0))
            if bar < 30:
                for b_ in ((0, 1.5, 3) if bar % 2 == 0 else (1, 2.5)): place(kit, rim(hum(.32)), T(bar, b_), .25)
        if True:
            for q in range(16):
                acc = (.14 if q % 4 == 2 else .1 if q % 2 else .06) * (.7 if s == 3 else 1)
                place(kit, shaker(hum(acc, .2)), T(bar, q * .25), -.35)

    # trumpet: the full line in pass two, fragments in pass four
    tn = []
    for bar in range(8, 16):
        for (b_, ln, m) in MEL[bar % 8]: tn.append((T(bar, b_), ln * BEAT, m))
    for bar in (24, 25, 28, 29):
        for (b_, ln, m) in MEL[bar % 8][:2]: tn.append((T(bar, b_), ln * BEAT, m))
    for t0, y in trumpet(tn): place(tpt, y * .9, t0, .18)

    # synth lead with glide in the Tame pass, one phrase across two bars at a time
    for start in (16, 18, 20, 22):
        notes = []
        for bar in (start, start + 1):
            for (b_, ln, m) in MEL[bar % 8]: notes.append((T(bar, b_), ln * BEAT * .95, m))
        y, t0 = lead(notes)
        if y is not None: place(ld, y, t0, -.1)

    # vinyl crackle and a little hiss (the bed carries it)
    pops = rng.random(N) < 9 / SR
    c = np.zeros(N); c[pops] = rng.uniform(.2, 1, pops.sum()) * rng.choice([-1, 1], pops.sum())
    c = hp(lfilter([1], [1, -.6], c), 900) * .5 + lp(rng.standard_normal(N), 5000) * .006
    crack[0] += c; crack[1] += np.roll(c, 37)

    # ---- processing (all linear and loop-periodic, then wrapped)
    cutoff_pts = [(0, 950), (8, 1300), (16, 1600), (20, 3400), (24, 2400), (28, 1100), (32, 950)]
    def cut_at(t):
        b = (t / BAR) % BARS
        for (b0, c0), (b1, c1) in zip(cutoff_pts, cutoff_pts[1:]):
            if b0 <= b <= b1: return c0 + (c1 - c0) * (b - b0) / (b1 - b0)
        return 950
    for ch in range(2):
        pad[ch] = chunked(pad[ch], lambda t: butter(2, cut_at(t), 'low', fs=SR), 512)
    phase_mix = lambda t: .9 if 16 <= (t / BAR) % BARS < 24 else .55
    pad = chorus(phaser(pad, .11, mix=phase_mix), 13, 3.5, .45, .55)
    rh = autopan(lp(rh, 4200), 4.3, .28)
    org = chorus(org, 6, 1.6, 5.6, .6)                                   # Leslie-ish
    ld = chorus(phaser(ld, .23, 400, 3000, 4, lambda t: .8), 11, 3, .6, .5)

    bed = track()
    add(bed, rh * .55); add(bed, pad * .26); add(bed, org * .16); add(bed, bass * .62); add(bed, crack * .5)
    add(bed, reverb(rh * .55 + pad * .26 + org * .16, .22))
    add(bed, pingpong(rh * .5, .75, .3, 2500) * .25)

    groove = track()
    add(groove, kit * .7); add(groove, tpt * .3); add(groove, ld * .2)
    add(groove, reverb(room * .7 + kit * .12, .3))
    add(groove, reverb(tpt * .3 + ld * .2, .5))
    add(groove, pingpong(tpt * .3 + ld * .2, .75, .38, 2200) * .45)

    bed, groove = wrap(bed), wrap(groove)
    bed, groove = wow(bed), wow(groove)
    return bed, groove

def finish(bed, groove):
    mix = bed + groove
    rms = np.sqrt((mix ** 2).mean())
    g = 10 ** (-17 / 20) / rms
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
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio', f'{name}.m4a')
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
