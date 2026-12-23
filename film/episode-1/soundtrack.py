#!/usr/bin/env python3
"""Synthesises the Episode 1 sound bed (work/soundtrack.wav): 60 s, 48 kHz stereo.

Everything is generated from noise and oscillators, so there is nothing to license.
Cue times follow the bible. Dialogue comes with the video clips and is not in here.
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


# --- continuous beds. 40-42 s, 44-46 s and 48-50 s are underwater or nearly so; 57 s on is silence.
bed(lambda: norm(band(noise(T), 120, 700)) * wobble(.35, 1, .5),
    [(0, .30), (10, .24), (13.9, .22), (14.3, .10), (20, .10), (20.2, .3), (34, .3), (37, .02), (37.9, .02), (38, .3),
     (39.9, .3), (40, 0), (41.9, 0), (42, .22), (44, .1), (46, .22), (47.9, .2), (48, 0), (50, .22), (54, .14), (57, .02), (58, 0), (60, 0)])
swell = .25 + .75 * np.clip(np.sin(2 * np.pi * t / 6.3 - 1), 0, 1) ** 2
bed(lambda: norm(band(noise(T), 250, 5000)) * swell,
    [(0, .10), (4, .16), (10, .16), (12, .05), (20, .05), (30, .2), (36.9, .2), (37, .02), (38, .2), (39.9, .2),
     (40, 0), (41.9, 0), (42, .22), (44, .06), (46, .22), (47.9, .22), (48, 0), (50, .14), (54, .12), (57, .02), (57.6, 0), (60, 0)])
bed(lambda: norm(sosfilt(butter(2, 3500, "high", fs=SR, output="sos"), noise(T))),
    [(0, .02), (10, .035), (15, .06), (20, .06), (36.9, .06), (37, .005), (38, .06), (39.9, .06), (40, 0), (41.9, 0),
     (42, .05), (47.9, .05), (48, 0), (50, .05), (56, .03), (57, 0), (60, 0)])
# insects, cut dead at 14.0 s
ins = np.zeros(N)
for f, r in ((4150, 17), (4730, 23), (5320, 13), (3650, 31)):
    ins += np.sin(2 * np.pi * f * t) * np.clip(np.sin(2 * np.pi * r * t + r), 0, 1) ** 3 * wobble(.4, 1, 1.3)
mix += (norm(ins) * env([(0, 0), (4, .02), (10, .06), (12, .13), (14, .13), (14.015, 0), (60, 0)]))[:, None]
# radio static
st = norm(band(noise(T), 500, 3200)) * (.5 + .5 * wobble(0, 1, 9))
mix += (st * env([(0, 0), (12, 0), (12.05, .15), (14, .12), (15, .06), (15.05, 0), (60, 0)]))[:, None]
# underwater rumble and the sub-bass presence below
bed(lambda: norm(low(noise(T), 140, 4)),
    [(0, 0), (39.95, 0), (40, .6), (41.9, .5), (42, .05), (44, .25), (46, .08), (47.9, .08), (48, .55), (49.9, .55), (50, 0), (60, 0)])
hum = np.sin(2 * np.pi * 41 * t) + .6 * np.sin(2 * np.pi * 61.7 * t + 1)
mix += (norm(hum) * env([(0, 0), (16, 0), (20, .12), (20.1, 0), (43.5, 0), (46, .2), (48, .14), (49, .5), (50, .1), (51, 0), (60, 0)]))[:, None]
# fire, from the ignition on
fire = norm(band(noise(T), 80, 900)) * wobble(.4, 1, 7)
pops = np.zeros(N)
for i in rng.integers(38 * SR, 57 * SR, 420):
    c = norm(band(noise(.02), 900, 7000)) * np.exp(-tone(.02) / .004) * rng.uniform(.2, 1)
    pops[i:i + len(c)] += c
mix += ((fire * .5 + pops * .35) * env([(0, 0), (38.6, 0), (39, .5), (39.9, .5), (40, .03), (41.9, .03), (42, .4), (44, .2), (46, .35),
                                         (47.9, .3), (48, .02), (49.9, .02), (50, .22), (54, .22), (56, .1), (57, 0), (60, 0)]))[:, None] * [1.1, .7]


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

put(thunder(), .3, .35, -.3); put(thunder(), 5.5, .16, .3)
for at in (2.4, 3.5): put(groan(.7, 170), at, .035, .5)                      # rope creak
for at in (4.8, 6.1, 8.3): put(norm(low(noise(.4), 500) * decay(.4, .08)), at, .12, -.4)   # canvas
for at in (10.15, 10.8, 11.35): put(norm(low(noise(.5), 420) * decay(.5, .1)), at, .35)    # water on metal
clicks(17.6, 19.8, 2.5, 5, .10, .22)
# attack
put(crash(.9, 200, 5000, 60), 20.0, .7, -.4); put(boom(), 20.05, .7); put(wet(scream(.5)), 20.9, .10, .2)
put(crash(1.3, 300, 7000, 70), 22.0, .6, -.2); put(boom(1), 22.1, .5)
for at, p in ((22.7, -.4), (23.2, .3), (23.7, 0)): put(wet(glass()), at, .16, p)
put(boom(1.2, 38), 25.1, .7, -.3); put(crash(.5, 150, 2500, 25), 25.1, .35, -.6)
for k in range(9): put(norm(band(noise(.09), 1500, 6000) * decay(.09, .03)), 26 + k * .19 * (1 + k * .03), .10 - k * .006, np.sin(k * 1.7) * .7)
clicks(26.3, 28.1, 4, 6, .16, .28)
put(wet(scream(2.1), .5), 28.2, .62); put(boom(2, 40), 28.2, .6)
# run
at, k = 30.0, 0
while at < 36.4:
    put(step(1 if at < 35 else 2.2), at, .32, .15 * (-1) ** k); at += .115 * rng.uniform(.8, 1.2); k += 1
at = 32.0
while at < 36.6:                                                            # heavy uneven gallop
    for o in (0, .11, .3): put(boom(.35, 55), at + o, .32 + .06 * (at - 32), -.4)
    at += .56 - .03 * (at - 32)
clicks(31.5, 36.7, 5, 16, .10, .26)
put(splash(), 36.2, .4, .5); put(splash(), 36.55, .4, .6)
for o, g in ((0, 1), (.2, .7)): put(boom(.6, 44), 37.25 + o, .75 * g)        # one heartbeat
put(crash(1.6, 150, 7000, 110), 38.0, .85, -.1); put(boom(2.4, 36), 38.0, .95); put(wet(glass(1.5)), 38.1, .22, .2)
woosh = norm(low(noise(1.7), 600)) * np.interp(tone(1.7), [0, .35, 1.7], [0, 1, .15]); put(woosh, 38.6, .7)
# water
for _ in range(26):
    d = rng.uniform(.04, .12); x = tone(d)
    put(np.sin(2 * np.pi * np.cumsum(rng.uniform(250, 600) * (1 + 5 * x)) / SR) * np.sin(np.pi * x / d), 40 + rng.uniform(0, 1.7), .10, rng.uniform(-.8, .8))
put(splash(), 42.0, .4)
for at in (42.6, 43.2, 46.2, 46.7, 47.3): put(splash(), at, .16, rng.uniform(-.4, .6))
put(norm(np.sin(2 * np.pi * 29 * tone(2.4)) + .5 * np.sin(2 * np.pi * 43.5 * tone(2.4))) * np.sin(np.pi * tone(2.4) / 2.4), 48.2, .7)
put(boom(.5, 120), 50.0, .4); put(splash(), 50.5, .22)
for _ in range(16): put(norm(band(noise(.03), 900, 4000) * decay(.03, .008)), rng.uniform(50.3, 54), .05, rng.uniform(-.7, .7))
clicks(53.6, 56.4, 5, 1, .16, .05, -.2)
# the only music: one low string note, 57 s to the cut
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
