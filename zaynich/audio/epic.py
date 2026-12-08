#!/usr/bin/env python3
"""ZAYNICH, HUMANITY WINS (zaynich/stage/epic.js + zaynich/epic/): the trailer-style score.

usage:  python3 -I zaynich/audio/epic.py zaynich/audio/

  0-12     a heartbeat in the dark, a low drone; 12 the light: a warm D major swell
  12-40    the cathedral of life: slow D major chorale, bells, a soft 70 BPM pulse
  40-48    the enemy: dissonance, a crawling cluster, a riser; 48 the burst (a braam)
  50-70    the fight: D minor braams, taiko on every strike; each strike is swallowed (A, then B 2 s later)
  70-84    the fall: descending braams, a slowing heartbeat; 84 the flatline; 86-90 silence
  90.5     one heartbeat. 90-100 the search: a lone voice, the pulse returns
  100      the touch: a bell chord. 104-118 the rise: choir, taiko accelerando, risers
  118      THE SHATTER: the biggest hit, breaking glass, the full choir in D major
  122-132  rebirth, 120 BPM, a strong steady heart under it
  132-142  the Earth: the grand swell, the theme on the choir
  146.5    the brand sting; the tail to 162
Writes epic_mix.wav (-14 LUFS, true peak <= -1.3 dBTP) and epic_mix.m4a.
For the final production a composer should score this to picture; this is the temp score.
"""
import importlib.util
import os
import subprocess
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("showsound", os.path.join(HERE, "show.py"))
SH = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(SH)
Z, S = SH.Z, SH.S
S.SEED = 20261208
SR = S.SR
ns, tv, db, lp, hp, bp = S.ns, S.tv, S.db, S.lp, S.hp, S.bp
midi, Mixer, osc_phase, saw = S.midi, S.Mixer, S.osc_phase, S.saw
kick, snare, hat, pad_voice, impact, clack = S.kick, S.snare, S.hat, S.pad_voice, S.impact, S.clack
whoosh, riser, zap, bell, crackle = S.whoosh, S.riser, S.zap, S.bell, S.crackle
make_ir, convolve_st, true_peak, limiter_gain, glue = S.make_ir, S.convolve_st, S.true_peak, S.limiter_gain, S.glue
thud, drone, env = Z.thud, Z.drone, Z.env
bass, stab, clap, heartbeat = SH.bass, SH.stab, SH.clap, SH.heartbeat

END = 162.0
T = dict(ignite=12, dark=40, burst=48, fight=50, fall=70, floor=80, flat=84, black=86, pulse2=90, touch=100,
         zrise=104, zfull=112, shatter=118, reborn=122, earth=132, brand=142, word=146.5)
STRIKES_A = [50.5, 54.5, 58.5, 62.5, 66.0]
STRIKES = [(t, -0.55) for t in STRIKES_A] + [(t + 2.0, 0.55) for t in STRIKES_A]
HEART = [0.6 + i for i in range(12)]

# chords (midi)
DMAJ = [38, 50, 57, 62, 66, 69]
GMAJ = [43, 50, 55, 59, 62, 67]
AMAJ = [45, 52, 57, 61, 64, 69]
BMIN = [47, 54, 59, 62, 66, 71]
DMIN = [38, 50, 57, 62, 65, 69]
BBMAJ = [46, 53, 58, 62, 65, 70]
GMIN = [43, 50, 55, 58, 62, 67]
CMAJ = [36, 48, 55, 60, 64, 67]


def M(ns_):
    return [midi(n) for n in ns_]


def braam(rng, freqs, dur, open_=1.0):
    """a brass-and-synth 'braam': stacked detuned saws, the filter opening then closing"""
    n = ns(dur)
    t = tv(n)
    x = np.zeros(n)
    for f in freqs:
        for d in (-0.07, 0.0, 0.06):
            x += saw(osc_phase(np.full(n, f * 2 ** (d / 12))))
    x /= 3 * len(freqs)
    cut = 120 + 2600 * open_ * np.minimum(1, t / 0.35) * np.exp(-t / (dur * 0.5))
    y = S.tv_lp(x, cut)
    y += lp(rng.standard_normal(n), 300, 2) * 0.15 * np.exp(-t / 0.4)
    return y * env(n, 0.03, dur * 0.45) * 1.8


def choir(rng, freqs, dur, a=1.5, r=1.5, bright=1.0):
    """an 'aah' choir: detuned pads pushed through two vowel formants"""
    x = pad_voice(freqs, dur, rng, 8, 0.18)
    y = bp(x, 600, 1100) * 1.3 + bp(x, 2300, 3200) * 0.5 * bright + lp(x, 450) * 0.6
    return y * env(len(y), a, r)


def taiko(rng, f0=58, weight=1.0):
    n = ns(1.2)
    t = tv(n)
    f = f0 * (1 + 0.6 * np.exp(-t / 0.03))
    body = np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-t / 0.28)
    skin = bp(rng.standard_normal(n), 150, 900) * np.exp(-t / 0.05) * 0.8
    return (body * 1.2 + skin) * weight


def glass(rng, dur=3.0, n=60):
    out = np.zeros(ns(dur))
    for _ in range(n):
        f = 2500 + 6000 * rng.random()
        b = bell(f, 0.6 + rng.random() * 1.2) * (0.05 + 0.1 * rng.random())
        i = ns(rng.random() ** 2.2 * dur * 0.7)
        m = min(len(b), len(out) - i)
        out[i:i + m] += b[:m]
    noise = hp(rng.standard_normal(len(out)), 3000, 2) * np.exp(-tv(len(out)) / 0.25) * 0.8
    return out + noise + crackle(rng, dur, 420)[: len(out)] * 0.4


def sub_drop(dur=2.0, f0=70, f1=28):
    t = tv(ns(dur))
    f = f1 + (f0 - f1) * np.exp(-t / (dur * 0.3))
    return np.sin(np.cumsum(2 * np.pi * f / SR)) * env(len(t), 0.005, dur * 0.6)


def reverse_swell(rng, dur, freqs):
    x = pad_voice(freqs, dur, rng, 6, 0.15) * np.linspace(0, 1, ns(dur)) ** 3
    return x + hp(rng.standard_normal(ns(dur)), 2000) * np.linspace(0, 1, ns(dur)) ** 4 * 0.3


def monitor_tone(dur, f=980.0):
    t = tv(ns(dur))
    return np.sin(2 * np.pi * f * t) * env(len(t), 0.01, 0.4) * 0.35


def build():
    N = ns(END + 1)
    mx = Mixer(N)
    rng = np.random.default_rng(S.SEED)
    mx.cut = []

    # ---------------------------------------------------------------- 0-12 the heartbeat in the dark
    mx.add(drone(rng, 13, M([26, 33, 38]), 220) * 0.45 * env(ns(13), 4, 1.5), 0.0, 1, 0, "pad", 0.3)
    for i, t in enumerate(HEART):
        mx.add(heartbeat(rng) * (0.9 + 0.05 * i), t, 1, 0, "drums", 0.3)
    mx.add(choir(rng, M([50, 57, 62]), 8, 5, 1, 0.3) * 0.18, 4.5, 1, 0, "pad", 0.6)
    mx.add(reverse_swell(rng, 3.0, M(DMAJ)) * 0.5, T["ignite"] - 3.0, 1, 0, "pad", 0.4)

    # ---------------------------------------------------------------- 12-40 the cathedral of life
    mx.add(impact(rng, 36, 5.0, 0.3, 0.5) * 1.0, T["ignite"], 1, 0, "hits", 0.8)
    mx.add(bell(midi(74), 5.0) * 0.4, T["ignite"], 1, -0.2, "fx", 0.7)
    mx.add(bell(midi(81), 5.0) * 0.25, T["ignite"] + 0.02, 1, 0.2, "fx", 0.7)
    prog = [DMAJ, BMIN, GMAJ, AMAJ, DMAJ, GMAJ, BMIN, AMAJ]
    bar = 60 / 70 * 4
    for k, ch in enumerate(prog):
        t = T["ignite"] + k * bar * 0.875  # 3 s per chord over 12-36
        if t > T["dark"] - 2:
            break
        d = bar * 0.875 + 0.8
        mx.add(pad_voice(M(ch[1:]), d, rng, 6, 0.1) * env(ns(d), 1.0, 1.0) * 0.32, t, 1, 0, "pad", 0.5)
        mx.add(choir(rng, M(ch[2:5]), d, 1.2, 1.2) * (0.12 + 0.012 * k), t, 1, 0, "pad", 0.6)
        mx.add(bass(midi(ch[0]), d, rng, 400) * 0.35, t, 1, 0, "bass")
    # a soft pulse and a bell theme over it (the life theme, later sung by the choir)
    theme = [(0, 74), (1, 76), (1.5, 78), (2, 81), (3.5, 78), (4, 76), (5, 74), (6, 73), (6.5, 71), (7, 69)]
    for rep in range(2):
        for q, n in theme:
            t = 18 + rep * 10.5 + q * 1.3
            if t < T["dark"] - 1:
                mx.add(bell(midi(n), 3.0) * 0.16, t, 1, 0.15, "fx", 0.6)
    pt = T["ignite"] + 2
    while pt < T["dark"]:
        mx.add(kick(rng, 46, 0.4, 0.05) * 0.35, pt, 1, 0, "drums", 0.2)
        pt += 60 / 70

    # ---------------------------------------------------------------- 40-48 the enemy
    mx.cut.append((T["dark"] - 0.05, T["dark"] + 0.5))
    mx.add(impact(rng, 30, 3.0, 0.7, 0.3) * 0.9, T["dark"], 1, 0, "hits", 0.5)
    mx.add(drone(rng, 9, M([26, 27, 33, 39]), 260, 0.2) * 0.6 * env(ns(9), 2, 0.5), T["dark"], 1, 0, "pad", 0.3)
    for i in range(14):  # something crawling, closer
        mx.add(Z.creak(rng, 0.8, 200 + 40 * i, 60) * 0.15 * (0.4 + i / 14), T["dark"] + 0.4 + i * 0.52, 1, (rng.random() - 0.5) * 1.6, "fx", 0.4)
    mx.add(riser(rng, 6.5, 80, 7000) * 0.45, T["burst"] - 6.5, 1, 0, "fx", 0.3)
    mx.add(reverse_swell(rng, 2.0, M(DMIN)) * 0.5, T["burst"] - 2.0, 1, 0, "pad", 0.3)
    mx.cut.append((T["burst"] - 0.25, T["burst"]))
    mx.add(braam(rng, M([26, 38, 45, 50, 53]), 4.5) * 1.1, T["burst"], 1, 0, "hits", 0.6)
    mx.add(impact(rng, 28, 5.0, 0.6, 0.8) * 1.3, T["burst"], 1, 0, "hits", 0.7)
    mx.add(whoosh(rng, 1.4, 200, 7000) * 0.8, T["burst"] - 0.7, 1, 0, "fx", 0.3)
    mx.add(glass(rng, 2.0, 25) * 0.4, T["burst"] + 0.05, 1, 0, "fx", 0.4)

    # ---------------------------------------------------------------- 50-70 the fight
    fightc = [DMIN, BBMAJ, GMIN, AMAJ, DMIN]
    for k, ch in enumerate(fightc):
        t = T["fight"] + k * 4
        mx.add(braam(rng, M([ch[0] - 12, ch[0], ch[2], ch[3]]), 4.2, 0.6 + 0.1 * k) * (0.32 + 0.06 * k), t, 1, 0, "music", 0.5)
        mx.add(choir(rng, M(ch[2:5]), 4.2, 0.6, 1.0, 0.8) * (0.15 + 0.04 * k), t, 1, 0, "pad", 0.6)
    # the taiko ostinato: 70 BPM, eighths, the force of the fight
    b8 = 60 / 70 / 2
    k = 0
    while T["fight"] + k * b8 < T["fall"] + 1:
        t = T["fight"] + k * b8
        acc = k % 8 in (0, 3, 6)
        mx.add(taiko(rng, 62 if acc else 75, 0.4 if acc else 0.18), t, 1, (0.4 if k % 2 else -0.4) * 0.5, "drums", 0.35)
        k += 1
    for t, pan in STRIKES:
        mx.add(whoosh(rng, 0.85, 200, 4000) * 0.45, t - 0.85, 1, pan * 0.6, "fx", 0.2)
        mx.add(taiko(rng, 50, 0.95), t, 1, pan, "hits", 0.5)
        mx.add(zap(rng, 0.75, 1800, 300) * 0.3, t, 1, pan * 0.5, "fx", 0.3)
        # the wave reaches the darkness and is swallowed
        mx.add(impact(rng, 32, 1.6, 0.6, 0.2) * 0.5, t + 0.75, 1, 0, "hits", 0.4)
        mx.add(lp(braam(rng, M([37, 38, 44]), 1.2, 0.4), 500) * 0.5, t + 0.78, 1, 0, "fx", 0.3)

    # ---------------------------------------------------------------- 70-84 the fall
    for k, ch in enumerate([[38, 50, 53], [37, 49, 52], [34, 46, 50], [33, 45, 48]]):
        t = T["fall"] + k * 2.5
        mx.add(braam(rng, M(ch), 3.2, 0.9 - 0.18 * k) * (0.9 - 0.12 * k), t, 1, 0, "hits", 0.7)
    mx.add(sub_drop(3.0, 60, 24) * 0.7, T["floor"], 1, 0, "hits", 0.3)
    mx.add(drone(rng, 7, M([26, 33]), 180) * 0.45 * env(ns(7), 1, 2), T["fall"] + 7, 1, 0, "pad", 0.4)
    t, gap = T["fall"] + 1.0, 0.85
    while t < T["flat"] - 0.6:  # the heartbeat slows
        mx.add(heartbeat(rng) * 1.05, t, 1, 0, "drums", 0.3)
        t += gap
        gap *= 1.13
    mx.add(monitor_tone(T["black"] + 1.2 - T["flat"]) * 0.8, T["flat"], 1, 0, "fx", 0.2)
    # silence 86-90; then one heartbeat
    mx.add(heartbeat(rng) * 1.5, 90.5, 1, 0, "drums", 0.5)
    mx.add(sub_drop(1.5, 55, 30) * 0.4, 90.5, 1, 0, "hits", 0.3)

    # ---------------------------------------------------------------- 90-100 the search
    for t in [91.7, 92.8, 93.8, 94.8, 95.75, 96.7, 97.6, 98.5, 99.4]:
        mx.add(heartbeat(rng) * 0.9, t, 1, 0, "drums", 0.3)
    mx.add(choir(rng, M([62]), 4.5, 1.5, 1.5, 0.6) * 0.3, 92.0, 1, -0.2, "pad", 0.8)  # a lone voice
    mx.add(choir(rng, M([62, 69]), 4.5, 1.5, 1.5, 0.6) * 0.3, 95.5, 1, 0.2, "pad", 0.8)
    mx.add(pad_voice(M([50, 57, 62, 66]), 9, rng, 6, 0.1) * env(ns(9), 4, 1) * 0.25, 92, 1, 0, "pad", 0.6)
    mx.add(riser(rng, 3.0, 300, 7000) * 0.3, T["touch"] - 3.0, 1, 0, "fx", 0.3)

    # ---------------------------------------------------------------- 100 the touch, 104-118 the rise
    mx.add(bell(midi(74), 6) * 0.4, T["touch"], 1, -0.3, "fx", 0.8)
    mx.add(bell(midi(78), 6) * 0.3, T["touch"] + 0.01, 1, 0, "fx", 0.8)
    mx.add(bell(midi(81), 6) * 0.3, T["touch"] + 0.02, 1, 0.3, "fx", 0.8)
    mx.add(impact(rng, 40, 4.0, 0.2, 0.9) * 0.8, T["touch"], 1, 0, "hits", 0.8)
    mx.add(choir(rng, M([50, 57, 62, 66]), 4.4, 0.3, 1.5) * 0.4, T["touch"], 1, 0, "pad", 0.7)
    risec = [DMAJ, BMIN, GMAJ, AMAJ, BMIN, GMAJ, AMAJ]
    for k, ch in enumerate(risec):
        t = T["zrise"] + k * 2.0
        d = 2.4
        mx.add(choir(rng, M([n + (12 if k > 3 else 0) for n in ch[1:5]]), d, 0.4, 0.6) * (0.25 + 0.05 * k), t, 1, 0, "pad", 0.7)
        mx.add(braam(rng, M([ch[0] - 12, ch[0], ch[2]]), 2.4, 0.5 + 0.07 * k) * (0.35 + 0.06 * k), t, 1, 0, "music", 0.5)
        mx.add(bass(midi(ch[0] - 12), d, rng, 300) * 0.5, t, 1, 0, "bass")
    # taiko accelerando 104 -> 117.6
    t, gap = T["zrise"], 0.86
    while t < T["shatter"] - 0.4:
        u = (t - T["zrise"]) / (T["shatter"] - T["zrise"])
        mx.add(taiko(rng, 60, 0.35 + 0.6 * u), t, 1, (rng.random() - 0.5) * 0.6, "drums", 0.35)
        if u > 0.5:
            mx.add(snare(rng) * 0.25 * u, t, 1, 0.1, "drums", 0.2)
        t += gap
        gap = max(0.12, gap * 0.94)
    mx.add(riser(rng, T["shatter"] - T["zrise"], 60, 10000) * 0.5, T["zrise"], 1, 0, "fx", 0.3)
    mx.add(S.hum(T["shatter"] - T["zrise"], 55.0) * 0.25 * env(ns(T["shatter"] - T["zrise"]), 3, 0.05), T["zrise"], 1, 0, "fx", 0.2)
    mx.add(impact(rng, 32, 3.0, 0.4, 0.8) * 1.1, T["reborn"], 1, 0, "hits", 0.6)
    mx.add(impact(rng, 34, 4.0, 0.3, 0.7) * 1.0, T["zfull"], 1, 0, "hits", 0.7)
    mx.add(reverse_swell(rng, 2.5, M(DMAJ)) * 0.7, T["shatter"] - 2.75, 1, 0, "pad", 0.3)
    mx.cut.append((T["shatter"] - 0.32, T["shatter"]))

    # ---------------------------------------------------------------- 118 THE SHATTER
    mx.add(impact(rng, 26, 7.0, 0.7, 1.0) * 1.6, T["shatter"], 1, 0, "hits", 0.9)
    mx.add(sub_drop(4.0, 80, 26) * 1.0, T["shatter"], 1, 0, "hits", 0.3)
    mx.add(braam(rng, M([26, 38, 45, 50, 54, 57]), 5.0, 1.2) * 1.2, T["shatter"], 1, 0, "hits", 0.8)
    mx.add(glass(rng, 4.0, 90) * 0.8, T["shatter"] + 0.02, 1, 0, "fx", 0.6)
    mx.add(choir(rng, M([50, 57, 62, 66, 69, 74]), 5.0, 0.05, 2.0, 1.2) * 0.7, T["shatter"], 1, 0, "pad", 0.8)
    mx.add(whoosh(rng, 2.0, 7000, 200) * 0.6, T["shatter"] + 0.1, 1, 0, "fx", 0.4)
    mx.add(riser(rng, 2.5, 200, 6000) * 0.3, T["reborn"] - 2.5, 1, 0, "fx", 0.2)

    # ---------------------------------------------------------------- 122-132 rebirth, 120 BPM + 132-142 the Earth
    reb = [DMAJ, AMAJ, BMIN, GMAJ]
    k = 0
    while T["reborn"] + k * 0.5 < T["brand"]:
        t = T["reborn"] + k * 0.5
        barn, pos = divmod(k, 4)
        ch = reb[barn % 4]
        earth = t >= T["earth"]
        if not earth or pos in (0, 2):
            mx.add(kick(rng, 50, 0.5, 0.45) * (0.95 if not earth else 1.1), t, 1, 0, "drums")
        if pos in (1, 3) and not earth:
            mx.add(snare(rng) * 0.65, t, 1, 0.05, "drums", 0.25)
            mx.add(clap(rng) * 0.35, t, 1, -0.05, "drums", 0.25)
        if earth and pos == 2:
            mx.add(taiko(rng, 55, 0.9), t, 1, 0, "drums", 0.5)
            mx.add(snare(rng) * 0.6, t, 1, 0.05, "drums", 0.4)
        mx.add(hat(rng) * 0.14, t + 0.25, 1, 0.3, "drums")
        mx.add(bass(midi(ch[0] - 12 if ch[0] > 40 else ch[0]), 0.45, rng, 900) * 0.5, t, 1, 0, "bass")
        for s_ in range(2):  # the string ostinato: sixteenths
            n = ch[[2, 3, 4, 3][(k * 2 + s_) % 4]] + 12
            mx.add(S.pluck(midi(n), 0.2, 1.1) * 0.19, t + s_ * 0.25, 1, (-0.4 if s_ else 0.4), "arp", 0.3)
        if pos == 0:
            d = 2.2
            mx.add(pad_voice(M(ch[1:]), d, rng, 6, 0.1) * env(ns(d), 0.2, 0.6) * 0.22, t, 1, 0, "pad", 0.5)
            mx.add(choir(rng, M([n + 12 for n in ch[1:4]]), d, 0.3, 0.6, 1.1) * (0.32 if not earth else 0.42), t, 1, 0, "pad", 0.7)
            mx.add(braam(rng, M([ch[0] - 12, ch[0], ch[2], ch[3]]), 2.3, 0.8) * (0.32 if not earth else 0.45), t, 1, 0, "music", 0.5)
        k += 1
    # the heart, strong and steady at 72 BPM under the rebirth
    t = T["reborn"]
    while t < T["brand"]:
        mx.add(heartbeat(rng) * 0.7, t, 1, 0, "drums", 0.2)
        t += 60 / 72
    mx.add(impact(rng, 32, 5.0, 0.4, 0.9) * 1.2, T["earth"], 1, 0, "hits", 0.8)
    # the life theme, sung, over the Earth
    for q, n in theme:
        t = T["earth"] + 1.0 + q * 1.1
        mx.add(choir(rng, M([n, n - 12]), 1.6, 0.15, 0.6, 1.2) * 0.32, t, 1, 0, "pad", 0.7)
        mx.add(bell(midi(n + 12), 2.5) * 0.12, t, 1, 0.2, "fx", 0.6)
    mx.add(impact(rng, 30, 5.0, 0.5, 1.0) * 1.1, 137.4, 1, 0, "hits", 0.8)  # FOR ALL OF HUMANITY

    # ---------------------------------------------------------------- 142-162 the brand
    mx.add(pad_voice(M(GMAJ[1:]), 2.6, rng, 6, 0.1) * env(ns(2.6), 0.3, 1.0) * 0.3, T["brand"], 1, 0, "pad", 0.6)
    mx.add(pad_voice(M(AMAJ[1:]), 2.4, rng, 6, 0.1) * env(ns(2.4), 0.3, 0.4) * 0.3, T["brand"] + 2.2, 1, 0, "pad", 0.6)
    mx.add(riser(rng, 3.5, 150, 9000) * 0.4, T["word"] - 3.5, 1, 0, "fx", 0.3)
    mx.add(reverse_swell(rng, 1.8, M(DMAJ)) * 0.6, T["word"] - 1.8, 1, 0, "pad", 0.3)
    mx.cut.append((T["word"] - 0.2, T["word"]))
    mx.add(impact(rng, 30, 8.0, 0.4, 1.0) * 1.5, T["word"], 1, 0, "hits", 0.9)
    mx.add(braam(rng, M([26, 38, 45, 50, 54, 57, 62]), 6.0, 1.0) * 1.0, T["word"], 1, 0, "hits", 0.8)
    mx.add(sub_drop(3.0, 70, 28) * 0.8, T["word"], 1, 0, "hits", 0.3)
    for i, n in enumerate([74, 78, 81, 86]):
        mx.add(bell(midi(n), 7.0) * 0.28, T["word"] + i * 0.03, 1, (i - 1.5) * 0.3, "fx", 0.8)
    tail = END - T["word"]
    mx.add(choir(rng, M([50, 57, 62, 66, 69]), tail, 0.1, 6, 1.0) * 0.45, T["word"], 1, 0, "pad", 0.8)
    mx.add(pad_voice(M(DMAJ), tail, rng, 8, 0.1) * env(ns(tail), 0.2, 7) * 0.35, T["word"], 1, 0, "pad", 0.6)
    for i, t in enumerate([149.5, 150.33, 151.17, 152.0, 152.83]):  # a last, calm heartbeat
        mx.add(heartbeat(rng) * (0.6 - 0.08 * i), t, 1, 0, "drums", 0.4)
    return mx, N


def master(mx, N):
    b = mx.b
    z = lambda k: b.get(k, np.zeros((2, N)))
    music = z("pad") + z("arp") + z("bass") + z("music")
    drums = z("drums")
    cut = np.ones(N)
    for a_, b_ in mx.cut:
        cut[ns(a_):ns(b_)] = 0.0
    music *= cut
    rv_hall = convolve_st(z("rv_hall"), make_ir("cathedral", 4.5, 0.04, 4000))
    mix = glue(music * 0.9 + drums, -20, 2.0) + z("fx") * 0.9 + z("hits") * 1.0 + rv_hall * 0.5
    mix = hp(mix, 25, 2)
    gate = np.ones(N)
    a, b2 = ns(86.0), ns(90.3)
    gate[a - ns(0.8):a] = np.linspace(1, 0, ns(0.8))
    gate[a:b2] = 0
    mix *= gate
    meter = pyln.Meter(SR)
    mix = mix[:, : ns(END)]
    f = ns(4.0)
    mix[:, -f:] *= np.linspace(1, 0, f) ** 1.5
    for _ in range(5):
        mix *= db(-14.0 - meter.integrated_loudness(mix.T))
        mix *= limiter_gain(mix, db(-1.3))
    return mix


def main():
    out_dir = sys.argv[1]
    mx, N = build()
    mix = master(mx, N)
    wav = os.path.join(out_dir, "epic_mix.wav")
    sf.write(wav, mix.T, SR, subtype="PCM_24")
    meter = pyln.Meter(SR)
    print("epic mix: %.2f LUFS, TP %.2f dBTP, %.2f s" % (meter.integrated_loudness(mix.T), true_peak(mix), mix.shape[1] / SR))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "aac", "-b:a", "256k", os.path.join(out_dir, "epic_mix.m4a")], check=True)


if __name__ == "__main__":
    main()
