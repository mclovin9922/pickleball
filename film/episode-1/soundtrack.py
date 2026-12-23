#!/usr/bin/env python3
"""Synthesises the Episode 1 sound bed (work/soundtrack.wav): 60 s, 48 kHz stereo.

Everything is generated from noise and oscillators, so there is nothing to license.
Cue times follow build_shots.py. Dialogue comes with the video clips and is not in here.
"""
import pathlib, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR, T = 48000, 60
N = SR * T
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))
t = np.arange(N) / SR


def tone(n): return np.arange(int(n * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def band(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)
def low(x, f, order=2): return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)
def norm(x): return x / (np.abs(x).max() + 1e-9)
def env(points): return np.interp(t, *zip(*points))
def decay(d, tau, attack=0.004):
    x = tone(d)
    return np.minimum(x / attack, 1) * np.exp(-x / tau)


def put(x, at, gain, pan=0.0):
    i = int(at * SR)
    x = x[:max(0, N - i)]
    th = (pan + 1) * np.pi / 4
    mix[i:i + len(x), 0] += x * gain * np.cos(th)
    mix[i:i + len(x), 1] += x * gain * np.sin(th)


def wobble(lo, hi, rate):
    k = int(T * rate) + 3
    return np.interp(t * rate, np.arange(k), rng.uniform(lo, hi, k))


def bed(make, points):
    e = env(points)
    for ch in (0, 1):
        mix[:, ch] += make() * e


reverb = np.exp(-tone(2.2) / 0.5) * rng.standard_normal(int(2.2 * SR))
reverb = low(reverb, 3500)
reverb /= np.sqrt((reverb ** 2).sum())
def wet(x, a=0.35): return np.r_[x, np.zeros(len(reverb) - 1)] + a * fftconvolve(x, reverb)


# --- continuous beds. 48-50 s is underwater; 57 s on is silence but for the last note.
bed(lambda: norm(band(noise(T), 120, 700)) * wobble(.35, 1, .5),
    [(0, .10), (3, .10), (3.1, .3), (36.9, .3), (37, .03), (38.8, .03), (39, .3), (42, .06), (44.8, .06), (45, .3), (47.95, .25), (48, 0),
     (49.9, 0), (50, .2), (55, .14), (57, .02), (58, 0), (60, 0)])
swell = .25 + .75 * np.clip(np.sin(2 * np.pi * t / 6.3 - 1), 0, 1) ** 2
bed(lambda: norm(band(noise(T), 250, 5000)) * swell,
    [(0, .05), (3, .06), (26, .14), (36.9, .2), (37, .02), (38.9, .02), (39, .2), (47.9, .2), (48, 0), (49.9, 0), (50, .16), (55, .14), (57, .02), (57.6, 0), (60, 0)])
bed(lambda: norm(sosfilt(butter(2, 3500, "high", fs=SR, output="sos"), noise(T))),
    [(0, .05), (36.9, .05), (37, .005), (39, .05), (47.9, .05), (48, 0), (49.9, 0), (50, .05), (56, .03), (57, 0), (60, 0)])
# insects, cut dead at 1.4 s
ins = np.zeros(N)
for f, r in ((4150, 17), (4730, 23), (5320, 13), (3650, 31)):
    ins += np.sin(2 * np.pi * f * t) * np.clip(np.sin(2 * np.pi * r * t + r), 0, 1) ** 3 * wobble(.4, 1, 1.3)
mix += (norm(ins) * env([(0, .14), (1.4, .14), (1.415, 0), (60, 0)]))[:, None]
# underwater rumble, and the presence below
bed(lambda: norm(low(noise(T), 140, 4)), [(0, 0), (47.95, 0), (48, .6), (49.9, .5), (50, 0), (60, 0)])
# fire: the beach from 19.5 s, the boat from 45.3 s
fire = norm(band(noise(T), 80, 900)) * wobble(.4, 1, 7)
pops = np.zeros(N)
for i in rng.integers(int(19.5 * SR), 57 * SR, 800):
    c = norm(band(noise(.02), 900, 7000)) * np.exp(-tone(.02) / .004) * rng.uniform(.2, 1)
    pops[i:i + len(c)] += c
mix += ((fire * .5 + pops * .35) * env([(0, 0), (19.5, 0), (19.8, .5), (26, .4), (31, .2), (36.9, .2), (37, .02), (39, .2), (42, .06),
                                         (45.2, .06), (45.6, .5), (47.9, .5), (48, .03), (49.9, .03), (50, .3), (55, .25), (56.5, .08), (57, 0), (60, 0)]))[:, None] * [1.1, .7]


# --- spot effects
def thunder():
    return norm(low(noise(5), 110, 3) * np.interp(tone(5), [0, .3, 1.2, 1.8, 5], [0, 1, .4, .7, 0]))
def click(p=1.0):
    d = .035
    x = band(noise(d), 700 * p, 2600 * p) * np.exp(-tone(d) / .006)
    f = 900 * p * np.exp(-tone(d) * 25)
    return norm(norm(x) + .8 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tone(d) / .008))
def clicks(a, b, r0, r1, g0, g1, pan=-.4):
    at = a
    while at < b:
        u = (at - a) / (b - a)
        put(wet(click(rng.uniform(.7, 1.2)), .5), at, g0 + (g1 - g0) * u, pan + rng.uniform(-.1, .1))
        at += (1 / (r0 + (r1 - r0) * u)) * rng.uniform(.5, 1.4)
def boom(d=1.6, f=48): 
    x = tone(d)
    return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * np.exp(-x / .05))) / SR) * decay(d, d / 4))
def crash(d, lo, hi, grains):
    out = np.zeros(int(d * SR) + SR)
    for _ in range(grains):
        i = int(rng.beta(1, 2.6) * d * SR)
        g = band(noise(rng.uniform(.03, .16)), lo, hi) * rng.uniform(.2, 1)
        g *= np.exp(-np.arange(len(g)) / (len(g) / 5))
        out[i:i + len(g)] += g
    return norm(out)
def glass(d=1.2):
    out = np.zeros(int(d * SR) + SR)
    for _ in range(45):
        i = int(rng.beta(1, 3) * d * SR)
        x = tone(.25)
        g = np.sin(2 * np.pi * rng.uniform(2500, 9000) * x) * np.exp(-x / rng.uniform(.01, .06)) * rng.uniform(.1, 1)
        out[i:i + len(g)] += g
    return norm(out)
def scream(d=2.2):
    x = tone(d)
    f = np.interp(x, [0, .25, .9, 1.6, d], [260, 760, 640, 700, 210]) * (1 + .03 * np.sin(2 * np.pi * 7 * x))
    f *= 1 + .05 * np.interp(x * 40, np.arange(int(d * 40) + 2), rng.standard_normal(int(d * 40) + 2))
    out = 0
    for m, g in ((1, 1), (.5, .8), (1.51, .5), (2.02, .45), (3.1, .25)):
        out = out + g * np.sin(2 * np.pi * np.cumsum(f * m) / SR + rng.uniform(0, 6))
    gargle = .55 + .45 * np.sin(2 * np.pi * 31 * x + 3 * np.sin(2 * np.pi * 4 * x))
    out = np.tanh(2.2 * out * gargle) + .5 * norm(band(noise(d), 500, 4500))
    return norm(out * np.interp(x, [0, .08, d * .75, d], [0, 1, .9, 0]))
def splash():
    return norm(band(noise(1.1), 300, 6000) * decay(1.1, .22, .01) + 1.5 * low(noise(1.1), 200) * decay(1.1, .1))
def step(p=1): return norm(low(noise(.13), 260 * p) * decay(.13, .03) + .2 * band(noise(.13), 900, 4000) * decay(.13, .02))
def groan(d=2.0, f0=62):
    x = tone(d)
    f = f0 * (1 + .12 * np.sin(2 * np.pi * .7 * x) + .02 * np.sin(2 * np.pi * 9 * x))
    s = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) + .5 * np.sin(2 * np.pi * np.cumsum(f * 3.97) / SR)
    return norm(low(s, 900) * np.sin(np.pi * x / d) ** .7)

def swish(d=.35):
    return norm(band(noise(d), 300, 2600) * np.sin(np.pi * tone(d) / d) ** 3)
def clang(d=1.6, f=210):
    x = tone(d)
    return norm(sum(np.sin(2 * np.pi * f * r * x + r) * np.exp(-x * (2.5 + r)) / (1 + .25 * r) for r in (1, 2.76, 5.4, 8.93, 11.3))
                + .8 * band(noise(d), 1000, 8000) * decay(d, .02))
def flare(d=1.5):
    return norm(band(noise(d), 1500, 9000) * decay(d, .5) + 2.5 * low(noise(d), 500) * decay(d, .05))
def whoosh(d=1.7): return norm(low(noise(d), 700)) * np.interp(tone(d), [0, d * .2, d], [0, 1, .1])
def winch(d):
    x = tone(d); f = np.interp(x, [0, d], [180, 620])
    return norm(np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * (.7 + .3 * np.sin(2 * np.pi * 38 * x)) + .4 * norm(band(noise(d), 1200, 6000)))
def hit(at, g=.8, pan=0.0): put(boom(.9, 46), at, g, pan); put(crash(.4, 200, 4000, 25), at, g * .5, pan)

# round 1
clicks(1.7, 2.9, 2, 5, .10, .2)
put(crash(.8, 200, 5000, 60), 3.0, .75, -.4); hit(3.05); put(wet(scream(.9)), 3.5, .3)
put(crash(1.3, 300, 7000, 70), 5.0, .7, -.1); hit(5.1, .6)
for at, p in ((5.5, -.4), (6.0, .4), (6.5, 0)): put(wet(glass()), at, .16, p)
put(swish(), 7.5, .4, .3); put(wet(clang()), 7.8, .35); hit(7.8, .8)
put(swish(), 9.1, .4, .3); put(wet(clang(1.4, 180)), 9.4, .4); hit(9.4, .85)
put(swish(), 9.75, .4); put(clang(.4, 240), 10.0, .3); 
hit(12.85, .9, -.5); put(wet(glass(.8)), 13.2, .12)
# round 2
put(flare(1.7), 14.9, .6); hit(16.1, .5); put(norm(band(noise(1.6), 3000, 10000)) * decay(1.6, .6), 16.1, .16)
put(wet(scream(2.0), .5), 17.0, .66); put(boom(2, 40), 17.0, .6)
put(swish(.4), 19.2, .35, .4); put(clang(.5, 260), 19.5, .16); put(whoosh(1.6), 19.6, .85); put(boom(1.6, 36), 19.6, .8)
clicks(21.0, 22.1, 3, 2, .16, .10, 0)
put(whoosh(1.2), 22.4, .8); put(wet(scream(.8)), 22.5, .35); hit(23.4, .95)
put(swish(.5), 24.3, .25, .5); clicks(24.6, 25.5, 5, 14, .12, .28); hit(25.7, .8, -.3)
# round 3
at, k = 26.0, 0
while at < 31:
    put(step(), at, .32, .15 * (-1) ** k); at += .115 * rng.uniform(.8, 1.2); k += 1
at = 26.6
while at < 31:
    for o in (0, .11, .3): put(boom(.35, 55), at + o, .34 + .05 * (at - 26.6), -.4)
    at += .54 - .03 * (at - 26.6)
clicks(27, 31, 6, 16, .10, .24); put(crash(.6, 300, 4000, 35), 29.3, .45, -.5)
put(winch(.5), 31.3, .12, .5); put(swish(.5), 31.9, .45); put(wet(clang(2, 120)), 32.3, .55); hit(32.3, 1); put(crash(1.2, 200, 7000, 90), 32.6, .7, -.3); put(wet(glass(1.3)), 32.7, .22)
put(wet(groan(1, 70)), 33.2, .25)
for at in (34.2, 34.9): put(swish(.25), at, .35); put(step(2), at + .15, .5)
put(wet(scream(.6)), 34.3, .28); put(clang(.8, 420), 36.0, .45); hit(36.0, .5)
for o, g in ((0, 1), (.2, .7), (1.0, 1), (1.2, .7)): put(boom(.6, 44), 37.15 + o, .75 * g)   # heartbeat only
put(winch(2.4), 39.0, .24, .4); put(clang(1, 500), 39.5, .4); put(wet(scream(1.8)), 39.6, .42, -.4)
put(crash(2.0, 300, 3500, 90), 39.8, .45, -.4)
put(boom(.6, 44), 42.5, .6); put(boom(.6, 44), 42.7, .4); put(flare(1.4), 43.6, .5, .3)
put(splash(), 43.2, .15, .6); put(splash(), 43.5, .15, .7)
put(boom(3.0, 30), 45.2, 1.1); put(whoosh(2.6), 45.2, 1.0); put(crash(2.4, 120, 7000, 170), 45.25, .95); put(wet(glass(1.5)), 45.4, .2, .2)
# the pack: overlapping voices at different pitches, and two wet beats
def voice(d, p):
    s = scream(d * p); q = np.arange(0, len(s) - 1, p)
    return np.interp(q, np.arange(len(s)), s)
for a0, b0, n, g in ((3.1, 7, 9, .16), (8, 14, 10, .13), (17.4, 19, 8, .20), (22.4, 26, 9, .16), (28, 34, 12, .15), (39.4, 42, 7, .16), (55.2, 56.4, 9, .16)):
    for _ in range(n): put(wet(voice(rng.uniform(.35, .8), rng.uniform(.75, 1.7))), rng.uniform(a0, b0 - .6), g * rng.uniform(.5, 1), rng.uniform(-.8, .5))
def squelch(d=.6):
    return norm(band(noise(d), 150, 1800) * decay(d, .1, .01) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 23 * tone(d)))) + low(noise(d), 160) * decay(d, .06))
for at, g in ((10.7, .55), (10.95, .4), (24.9, .4), (25.2, .3), (25.5, .3)): put(squelch(), at, g)
put(crash(.25, 700, 3500, 14), 10.75, .4)                                    # joint giving way
# percussion under the fight, dropping out for each held breath
for a0, b0, step_, g in ((7, 9.9, .5, .3), (19.5, 21, .5, .34), (26, 34, .4, .36), (34, 36, .3, .36), (39, 42, .3, .42)):
    for q, at in enumerate(np.arange(a0, b0 - .01, step_)):
        put(boom(.5, 60 if q % 4 else 42), at, g * (1 if q % 4 == 0 else .55)); put(norm(band(noise(.06), 200, 1200) * decay(.06, .015)), at, g * .3)
# water
put(splash(), 48.0, .35)
for _ in range(26):
    d = rng.uniform(.04, .12); x = tone(d)
    put(np.sin(2 * np.pi * np.cumsum(rng.uniform(250, 600) * (1 + 5 * x)) / SR) * np.sin(np.pi * x / d), 48 + rng.uniform(0, 1.7), .10, rng.uniform(-.8, .8))
put(splash(), 50.0, .35); put(boom(.5, 120), 50.5, .3)
for _ in range(16): put(norm(band(noise(.03), 900, 4000) * decay(.03, .008)), rng.uniform(50.3, 54), .05, rng.uniform(-.7, .7))
for at in (53.1, 53.9, 54.7): put(boom(.7, 50), at, .4, -.2)                 # its footsteps, then the wave
put(norm(band(noise(1.2), 400, 5000) * np.sin(np.pi * tone(1.2) / 1.2)), 54.9, .16, -.2)
clicks(55.4, 56.8, 9, 1, .18, .05, -.2)
# one low string note, 57 s to the cut
d = 2.6; x = tone(d); s = 0
for det in (-.25, 0, .31):
    f = 55 + det
    s = s + sum(np.sin(2 * np.pi * f * h * x + rng.uniform(0, 6)) / h ** 1.1 for h in range(1, 14))
s = norm(low(s, 1300) * (1 + .15 * norm(low(noise(d), 12)))) * np.interp(x, [0, 1.6, d], [0, 1, 1])
s[-int(.02 * SR):] *= np.linspace(1, 0, int(.02 * SR))
put(s, 57.1, .30); put(groan(1.6, 48), 58.1, .34, .1)

mix[int(59.75 * SR):] = 0                                                   # cut to silence on black
mix -= mix.mean(0)
mix = np.tanh(mix * 1.15) * .85
out = pathlib.Path(__file__).resolve().parent / "work" / "soundtrack.wav"
out.parent.mkdir(exist_ok=True)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print(out)
