#!/usr/bin/env python3
"""ZAYNICH — "Open the window": score and sound design, synthesised from nothing.

usage:  python3 -I zaynich/audio/sound.py zaynich/audio/cues.json zaynich/audio/

Hangs off the picture's cue sheet (cues.json, exported from zaynich/src/director.js via
`render.mjs cues`): beat times, every footfall of the four characters (time, x, z, weight) and the
fortress debris simulation (breaks and floor hits). Sound is placed in the corridor: pan from x,
level and air from depth (far = quiet, dull and wet; near the screen plane = loud and dry).

Music: a dark drone opening; a playful staccato E-minor groove while the characters play (cut dead on
the freeze); the beams' two tones rising to the collision; a D-minor 120 BPM theme for the
fortress, broken by the collapse; the Z's advance builds to D major, and the end card lands a Dmaj9
with a bell sting.

DSP helpers are shared with dv/audio/sound.py. Deterministic. Writes 48 kHz / 24-bit stereo:
  mix.wav (-14 LUFS integrated, true peak <= -1 dBTP), mix.m4a (AAC 256k)
"""
import importlib.util
import json
import os
import subprocess
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("dvsound", os.path.join(HERE, "..", "..", "dv", "audio", "sound.py"))
S = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(S)
S.SEED = 20261207  # this film's own random streams
from_s = S  # noqa
SR, TAU = S.SR, S.TAU
R, ns, tv, db, fade, lp, hp, bp, resonate = S.R, S.ns, S.tv, S.db, S.fade, S.lp, S.hp, S.bp, S.resonate
osc_phase, saw, midi, Mixer = S.osc_phase, S.saw, S.midi, S.Mixer
make_ir, convolve_st, true_peak, limiter_gain, glue = S.make_ir, S.convolve_st, S.true_peak, S.limiter_gain, S.glue
kick, snare, hat, pluck, pad_voice, impact, clack = S.kick, S.snare, S.hat, S.pluck, S.pad_voice, S.impact, S.clack
whoosh, riser, servo, hiss, blip, zap, crackle, bell = S.whoosh, S.riser, S.servo, S.hiss, S.blip, S.zap, S.crackle, S.bell

TARGET_LUFS = -14.0
TP_CEIL = -1.0
HW = 4.3  # corridor half width (m)
BEAT = 0.5


def place(x, z):
    """pan, gain and reverb send for a sound at corridor (x, z); z = 0 is the screen plane"""
    pan = float(np.clip(x / HW, -1, 1)) * 0.8
    d = max(0.0, -z)
    g = 0.18 + 0.82 * np.exp(-d / 14.0)
    if z > 0:
        g *= 1.15
    rv = 0.08 + 0.5 * (1 - np.exp(-d / 18.0))
    return pan, g, rv


def dull(x, z):
    d = max(0.0, -z)
    return lp(x, 9000 * np.exp(-d / 22.0) + 900)


def boing(rng, f0=220, dur=0.4, wob=0.25, up=False):
    t = tv(ns(dur))
    f = f0 * (1 + wob * np.sin(TAU * 11 * t) * np.exp(-t / 0.12)) * (1 + (0.6 if up else -0.3) * (t / dur))
    x = np.sin(osc_phase(f)) * np.exp(-t / (dur * 0.35))
    x += 0.3 * np.sin(osc_phase(f * 2.01)) * np.exp(-t / (dur * 0.15))
    return fade(x, 0.001, 0.03)


def squelch(rng, dur=0.18, f=700):
    t = tv(ns(dur))
    x = bp(rng.standard_normal(len(t)), f * 0.6, f * 2.2) * np.exp(-t / (dur * 0.3))
    x += np.sin(osc_phase(f * 0.3 * (1 - 0.5 * t / dur))) * np.exp(-t / (dur * 0.25)) * 0.6
    return fade(x, 0.001, 0.02)


def thud(rng, f0=60, dur=0.35, weight=1.0):
    t = tv(ns(dur))
    f = f0 + 90 * np.exp(-t / 0.02)
    x = np.sin(osc_phase(f)) * np.exp(-t / (0.08 + 0.1 * weight))
    x += lp(rng.standard_normal(len(t)), 900) * np.exp(-t / 0.015) * 0.5
    return np.tanh(1.4 * x)


def creak(rng, dur, f0=140, f1=90):
    n = ns(dur)
    u = np.arange(n) / n
    f = f0 * (f1 / f0) ** u * (1 + 0.04 * np.sin(TAU * 7 * u * dur))
    ph = osc_phase(f)
    x = saw(ph) * (0.5 + 0.5 * np.sin(TAU * 31 * u * dur) ** 8)
    x = bp(x, 300, 2500)
    return fade(x * np.sin(np.pi * u) ** 0.5, 0.01, 0.05)


def drone(rng, dur, freqs, cut=600, wob=0.08):
    n = ns(dur)
    x = pad_voice(freqs, dur, rng, voices=4, detune=wob)
    t = tv(n)
    fc = cut * (1 + 0.4 * np.sin(TAU * 0.07 * t))
    return S.tv_lp(x, fc)


def tone(f, dur, rng, vib=0.0):
    t = tv(ns(dur))
    ff = f * (1 + vib * np.sin(TAU * 5.5 * t))
    ph = osc_phase(ff)
    return np.sin(ph) * 0.6 + 0.2 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)


def env(n, a, r):
    e = np.ones(n)
    A, Rr = min(ns(a), n), min(ns(r), n)
    if A:
        e[:A] = np.linspace(0, 1, A) ** 2
    if Rr:
        e[n - Rr:] *= np.linspace(1, 0, Rr) ** 2
    return e


def build(C):
    TM = C["TM"]
    D = C["DURATION"]
    N = ns(D + 4)
    mx = Mixer(N)

    def A(sig, t, gain=1.0, pan=0.0, bus="fx", rv=0.0, rvbus="rv_hall"):
        mx.add(sig, t, gain, pan, bus, rv, rvbus)

    # ------------------------------------------------------------------ opening: dark, the pin, the line
    d = drone(R("open"), 9.5, [midi(26), midi(33), midi(38)], 350)
    A(d * env(len(d), 3.0, 1.5), 0.0, 0.32, 0, "pad", rv=0.2)
    A(bell(midi(93), 3.0) * 0.35, TM["pin"], 0.5, 0, "fx", rv=0.6)
    A(blip(midi(81), 0.4, midi(93)) * 0.3, TM["pin"], 0.4, 0, "fx", rv=0.4)
    L = TM["lineEnd"] - TM["lineGo"]
    w = whoosh(R("line"), L + 0.4, 400, 7000, 0.6)
    A(w, TM["lineGo"], 0.55, 0, "fx", rv=0.35)
    t = tv(ns(L))
    A(np.sin(osc_phase(midi(62) * 2 ** (t / L))) * (t / L) ** 1.5 * 0.2, TM["lineGo"], 0.5, 0, "fx", rv=0.3)
    # neon ignitions, far to near: each frame a relay clack + a buzz swell, louder as they near
    nfr = 9
    for i in range(nfr):
        ti = TM["wallsGo"] + (TM["wallsEnd"] - TM["wallsGo"]) * (nfr - 1 - i) / (nfr - 1)
        z = [0, -2.8, -5.5, -10.7, -17, -24.5, -33, -43, -54][i]
        pan, g, rv = place(0, z)
        A(dull(clack(R("ign%d" % i), 1.2 - i * 0.04, 0.3), z), ti, 0.45 * g, -0.5, "fx", rv=rv)
        A(dull(clack(R("ign%dr" % i), 1.25 - i * 0.04, 0.3), z), ti + 0.012, 0.45 * g, 0.5, "fx", rv=rv)
        bz = S.hum(1.2, 100 + 2 * i, 0.6) * np.exp(-tv(ns(1.2)) / 0.5)
        A(bz, ti, 0.25 * g, 0, "fx", rv=rv)
    # the corridor's mains hum from here to the end of the beams
    hh = S.hum(90.0, 50, 0.3)
    A(hh * env(len(hh), 2.5, 4.0), TM["wallsGo"], 0.07, 0, "fx")

    # ------------------------------------------------------------------ character foley from the cue sheet
    F = C["falls"]
    for i, (ti, x, z, s) in enumerate(F["green"]):
        pan, g, rv = place(x, z)
        A(dull(thud(R("gf%d" % i), 52, 0.4, 1.0), z), ti, 0.85 * g * (0.5 + 0.5 * s), pan, "fx", rv=rv)
        A(dull(crackle(R("gs%d" % i), 0.12, 300), z) * 0.35, ti, 0.4 * g, pan, "fx", rv=rv * 0.5)
    for i, (ti, x, z, s) in enumerate(F["yellow"]):
        pan, g, rv = place(x, z)
        A(dull(squelch(R("yf%d" % i), 0.07, 1500), z), ti, 0.28 * g * (0.4 + 0.6 * s), pan, "fx", rv=rv)
    for i, (ti, x, z, s) in enumerate(F["rod"]):
        pan, g, rv = place(x, z)
        A(dull(clack(R("rf%d" % i), 0.55, 0.15), z), ti, 0.22 * g * (0.4 + 0.6 * s), pan, "fx", rv=rv)
    for i, (ti, x, z, s) in enumerate(F["round"]):
        pan, g, rv = place(x, z)
        A(dull(boing(R("of%d" % i), 180 + 60 * s, 0.35), z), ti, 0.4 * g * (0.4 + 0.6 * s), pan, "fx", rv=rv)
        A(dull(squelch(R("os%d" % i), 0.15, 500), z), ti, 0.35 * g, pan, "fx", rv=rv)

    # green: arrival, looks, crouch, charge, leap, landing
    pan, g, rv = place(0, -54)
    gr = lp(saw(osc_phase(np.full(ns(1.2), 70.0) * (1 + 0.05 * R("gro").standard_normal(ns(1.2)).cumsum() / 400))), 700)
    A(gr * env(len(gr), 0.2, 0.5), TM["greenIn"] + 0.2, 0.25 * g, 0, "fx", rv=rv)
    for k, dt in enumerate((0.0, 0.9, 1.8)):
        A(blip(midi(76 - k * 3), 0.08), TM["greenLook"] + dt, 0.12, (-0.5, 0.5, 0)[k], "ui")
    A(servo(R("crouch"), 0.7, lambda u: 90 - 40 * u, grit=0.4), TM["greenCrouch"], 0.25 * g, 0, "fx", rv=rv)
    A(riser(R("charge"), TM["greenLeap"] - TM["greenCharge"], 200, 3000), TM["greenCharge"], 0.25, 0, "fx")
    A(whoosh(R("gleap"), 1.1, 300, 4000, 0.8), TM["greenLeap"], 0.7, -0.3, "fx", rv=0.1)
    A(impact(R("gland"), 38, 2.2, 0.2, 0.6), TM["greenLand"], 0.75, -0.45, "hits", rv=0.15)
    A(crackle(R("gland2"), 0.6, 500) * np.exp(-tv(ns(0.6)) / 0.2), TM["greenLand"], 0.35, -0.45, "fx")

    # yellow: entry, darts (three), leap
    for k in range(3):
        t0 = TM["yellowIn"] + 0.3 + k * 1.15
        A(zap(R("ydart%d" % k), 0.28, 900 + 200 * k, 2600), t0, 0.22, 0.55 - 0.25 * k, "fx", rv=0.25)
        A(whoosh(R("ydw%d" % k), 0.35, 1500, 6000, 1.5), t0, 0.3, 0.5 - 0.3 * k, "fx", rv=0.2)
    A(whoosh(R("yleap"), 0.6, 600, 7000, 0.8), TM["yellowLand"] - 0.45, 0.6, 0.45, "fx")
    A(thud(R("yland"), 110, 0.3, 0.3), TM["yellowLand"], 0.45, 0.5, "hits")
    A(squelch(R("yland2"), 0.25, 900), TM["yellowLand"], 0.4, 0.5, "fx")

    # rod: stretch (rubber servo up), arc (creak), recoil (spring), rise
    pan, g, rv = place(-0.5, -12)
    A(servo(R("rstr"), TM["rodArc"] - TM["rodStretch"], lambda u: 160 + 260 * u, grit=0.15), TM["rodStretch"], 0.22, -0.2, "fx", rv=rv)
    A(creak(R("rarc"), 1.4, 180, 120), TM["rodArc"], 0.3, -0.1, "fx", rv=rv)
    A(boing(R("rrec"), 90, 1.2, 0.5), TM["rodRecoil"], 0.6, -0.2, "fx", rv=rv)
    A(whoosh(R("rrecw"), 0.5, 500, 3000), TM["rodRecoil"] - 0.15, 0.3, -0.2, "fx")

    # round: the drop whistle, the splat, rebound
    t = tv(ns(0.8))
    A(np.sin(osc_phase(1800 * 0.35 ** (t / 0.8))) * 0.25 * np.exp(-t / 1.5), TM["roundIn"], 0.3, 0.1, "fx", rv=0.5)
    A(squelch(R("rhit"), 0.3, 400), TM["roundHit"], 0.5, 0.05, "fx", rv=0.4)
    A(boing(R("rhitb"), 140, 0.6, 0.4, up=True), TM["roundHit"] + 0.04, 0.4, 0.05, "fx", rv=0.4)
    A(boing(R("rland"), 200, 0.45, 0.3), TM["roundLand"], 0.55, 0.6, "fx", rv=0.1)
    A(blip(midi(84), 0.12, midi(91)) * 0.6, TM["roundLand"] + 0.35, 0.2, 0.6, "ui")  # cheeky

    # play / chaos accents: whooshes on a loose grid
    rg = R("play")
    tt = TM["play"]
    while tt < TM["gather"]:
        A(whoosh(rg, 0.3 + rg.random() * 0.3, 500, 5000, 1.2), tt, 0.18 + 0.12 * rg.random(), rg.uniform(-0.7, 0.7), "fx", rv=0.25)
        tt += 0.6 + rg.random() * 0.9
    A(creak(R("rodplay1"), 0.8, 220, 150), 36.4, 0.25, -0.2, "fx", rv=0.3)
    A(creak(R("rodplay2"), 0.8, 170, 260), 38.2, 0.25, 0.1, "fx", rv=0.3)
    A(boing(R("rodplay3"), 110, 0.8, 0.5), 40.1, 0.35, -0.3, "fx", rv=0.3)
    A(whoosh(R("gather"), 1.2, 300, 3000), TM["gather"], 0.4, 0, "fx")
    # the freeze: a hard tape-stop of everything + a glassy tick
    A(blip(midi(96), 0.15), TM["freeze"], 0.25, 0, "ui", rv=0.5)
    A(clack(R("freeze"), 1.5, 0.2), TM["freeze"], 0.4, 0, "hits", rv=0.5)

    # ------------------------------------------------------------------ groove 12.6 .. 44.2 (E minor, staccato)
    g0, g1 = TM["greenCharge"], TM["freeze"]
    prog = [[52, 55, 59], [48, 52, 55], [43, 47, 50], [50, 54, 57]]  # Em C G D
    rgm = R("groove")
    b = 0
    tt = g0
    while tt < g1 - 0.01:
        bar = int(b // 8)
        ch = prog[bar % 4]
        full = tt >= TM["yellowIn"]
        if b % 2 == 0:
            A(pluck(midi(ch[0] - 12), 0.28, 0.6) * 0.8, tt, 0.42, 0, "bass")
        if full and b % 8 in (2, 5, 7):
            A(pluck(midi(ch[(b // 2) % 3] + 12), 0.18, 1.2) * 0.5, tt, 0.28, rgm.uniform(-0.4, 0.4), "arp", rv=0.2)
        if full:
            A(hat(rgm, 0.05), tt + 0.25, 0.08, 0.3, "drums")
        if tt >= TM["play"]:
            if b % 4 == 0:
                A(kick(rgm, 58, 0.35, 0.3), tt, 0.55, 0, "drums")
            if b % 4 == 2:
                A(snare(rgm, 0.2), tt, 0.25, 0, "drums", rv=0.15, rvbus="rv_room")
        b += 1
        tt += BEAT / 1.0
    mx.cut = [(g1, TM["points"] - 0.6)]

    # ------------------------------------------------------------------ beams
    A(bell(midi(88), 4.0) * 0.4, TM["points"], 0.4, -0.5, "fx", rv=0.5)
    A(bell(midi(83), 4.0) * 0.4, TM["points"] + 0.15, 0.4, 0.5, "fx", rv=0.5)
    A(hiss(R("oval"), 1.2, 4000) * 0.5, TM["oval"], 0.3, 0, "fx", rv=0.4)
    tb = TM["collide"] - TM["launch"]
    n = ns(tb)
    u = np.arange(n) / n
    for side, f0 in ((-1, midi(62)), (1, midi(57))):
        f = f0 * 2 ** (u ** 1.8 * 1.0)
        ph = osc_phase(f * (1 + 0.006 * np.sin(TAU * (3 + 9 * u) * u * tb)))
        x = (saw(ph) * 0.3 + np.sin(ph)) * (0.15 + 0.85 * u ** 1.2)
        x = S.tv_lp(x, 400 + 6000 * u ** 2)
        # orbit: pan follows the counter-rotating spiral in the last 2.5 s
        A(x * env(n, 0.3, 0.02), TM["launch"], 0.22, side * 0.7, "fx", rv=0.3)
    A(riser(R("beamrise"), 3.2, 300, 12000), TM["collide"] - 3.2, 0.55, 0, "fx")
    A(whoosh(R("beam1"), 2.0, 200, 3000), TM["launch"], 0.4, 0, "fx", rv=0.3)
    # collision: big impact, white noise flash, a chord
    A(impact(R("coll"), 32, 4.5, 0.6, 1.0), TM["collide"], 1.0, 0, "hits", rv=0.5)
    A(hiss(R("collh"), 2.0, 2000), TM["collide"], 0.5, 0, "fx", rv=0.6)
    chord = pad_voice([midi(38), midi(45), midi(50), midi(53), midi(57)], 6.0, R("collc"), 5, 0.15)
    chord = lp(chord, 2200) * env(ns(6.0), 0.01, 4.0)
    A(chord, TM["collide"], 0.35, 0, "pad", rv=0.4)

    # ------------------------------------------------------------------ the Z: presence hum, rotation, threat
    z0, z1 = TM["collide"] + 0.3, D
    n = ns(z1 - z0)
    t = tv(n)
    calm = np.clip((t + z0 - TM["calm0"]) / 3.0, 0, 1)
    fz = 55 * (1 - 0.25 * calm)
    ph = osc_phase(fz)
    zh = np.sin(ph) + 0.5 * np.sin(2 * ph + 0.3 * np.sin(TAU * 0.5 * t)) + 0.25 * saw(ph * 3)
    zh = S.tv_lp(zh, 300 + 900 * (0.5 + 0.5 * np.sin(TAU * 0.23 * t)) * (1 - 0.6 * calm))
    near = np.clip((t + z0 - TM["zAdv2"]) / (TM["zNear"] - TM["zAdv2"]), 0, 1)
    zh *= (0.5 + 0.9 * near ** 2) * env(n, 1.5, 6.0)
    A(zh, z0, 0.22, 0, "fx", rv=0.15)
    rd = TM["zRot1"] - TM["zRot0"]
    A(servo(R("zrot"), rd, lambda u: 60 + 50 * np.sin(np.pi * u), grit=0.1), TM["zRot0"], 0.3, 0, "fx", rv=0.3)
    for k in range(4):
        A(whoosh(R("zrw%d" % k), rd / 4 + 0.3, 200, 1800, 1.2), TM["zRot0"] + k * rd / 4, 0.3, (-0.6, 0.6, -0.6, 0.6)[k], "fx", rv=0.3)
    A(impact(R("react"), 45, 1.5, 0.0, 0.2) * 0.5, TM["react"], 0.6, 0, "hits", rv=0.3)
    A(blip(midi(79), 0.25, midi(70)), TM["react"] + 0.1, 0.2, -0.4, "ui")
    A(blip(midi(84), 0.25, midi(74)), TM["react"] + 0.2, 0.2, 0.4, "ui")
    # the advance: a slow heartbeat until the defence begins
    tt = TM["zAdv0"]
    while tt < TM["defend"]:
        A(kick(R("hb%.2f" % tt), 42, 0.6, 0.0), tt, 0.6, 0, "drums")
        A(kick(R("hc%.2f" % tt), 40, 0.5, 0.0), tt + 0.28, 0.35, 0, "drums")
        tt += 1.1

    # ------------------------------------------------------------------ fortress
    A(riser(R("defend"), TM["slam"] - TM["defend"], 200, 5000), TM["defend"], 0.4, 0, "fx")
    A(impact(R("slam"), 30, 4.0, 0.3, 0.8), TM["slam"], 1.0, -0.4, "hits", rv=0.3)
    A(whoosh(R("shock"), 1.4, 3000, 200, 0.5), TM["slam"] + 0.05, 0.5, 0, "fx", rv=0.3)
    # the wall rising: rumble + a stone clack per section
    rr = TM["riseS"] - TM["rise0"] + 0.6
    rum = lp(R("rum").standard_normal(ns(rr)), 220) * env(ns(rr), 0.3, 0.5)
    A(rum * 2.5, TM["rise0"], 0.5, 0, "fx", rv=0.2)
    for k, ti in enumerate([TM["rise0"] + 0.7, TM["rise0"] + 1.2, TM["riseC"], TM["riseC"] + 0.5, TM["riseS"]]):
        A(impact(R("sec%d" % k), 50, 1.2, 0.5, 0.4) * 0.6, ti, 0.55, (0, -0.4, 0.4, -0.6, 0.6)[k], "hits", rv=0.25)
    A(clack(R("brace"), 0.7, 0.4), TM["brace"], 0.5, -0.4, "hits")
    # yellow's network: electric zaps per pass, a long crackle bed
    npass = 6
    for k in range(npass):
        ti = TM["net0"] + k * (TM["net1"] - TM["net0"]) / npass
        A(zap(R("net%d" % k), 0.55, 600 + 150 * k, 3200), ti, 0.32, (-0.7, 0.7)[k % 2], "fx", rv=0.25)
        A(whoosh(R("netw%d" % k), 0.5, 1000, 7000, 1.5), ti, 0.25, (-0.7, 0.7)[k % 2] * -1, "fx")
    cb = crackle(R("netbed"), TM["collapse"] - TM["net0"] + 1.0, 90)
    A(cb * env(len(cb), 1.0, 0.3), TM["net0"], 0.12, 0, "fx")
    # rod binding: rubber stretch under tension
    A(creak(R("bind1"), 1.6, 120, 210), TM["bind0"], 0.35, -0.3, "fx", rv=0.2)
    A(creak(R("bind2"), 1.6, 150, 260), TM["bind0"] + 1.6, 0.35, 0.3, "fx", rv=0.2)
    A(boing(R("bindset"), 70, 0.7, 0.3, up=True), TM["bind1"], 0.4, 0, "fx")
    # dome: inflating
    dd = TM["dome1"] - TM["dome0"]
    tt_ = tv(ns(dd))
    inf = bp(R("dome").standard_normal(ns(dd)), 300, 1500) * (tt_ / dd) * 0.6
    inf += np.sin(osc_phase(120 * 2 ** (tt_ / dd))) * 0.4 * (tt_ / dd)
    A(fade(inf, 0.05, 0.05), TM["dome0"], 0.4, 0.3, "fx", rv=0.3)
    A(squelch(R("domeset"), 0.3, 300), TM["dome1"], 0.5, 0.3, "fx")

    # contact, cracks, strain
    A(riser(R("precontact"), TM["contact"] - TM["hold"], 100, 3000), TM["hold"], 0.5, 0, "fx")
    A(impact(R("contact"), 28, 5.0, 0.8, 1.0), TM["contact"], 1.1, 0, "hits", rv=0.4)
    A(impact(R("contact2"), 36, 3.0, 0.4, 0.4), TM["contact"] + 0.03, 0.5, 0, "hits")
    for k, ti in enumerate([TM["crack1"], TM["crack2"], TM["crack2"] + 0.8, TM["crack2"] + 1.7, TM["crack2"] + 2.4]):
        A(crackle(R("crack%d" % k), 0.5, 600) * np.exp(-tv(ns(0.5)) / 0.2), ti, 0.5, (-0.3, 0.3, 0, -0.5, 0.5)[k], "fx")
        A(clack(R("crk%d" % k), 0.45, 0.3), ti, 0.5, (-0.3, 0.3, 0, -0.5, 0.5)[k], "hits", rv=0.2)
    st = TM["collapse"] - TM["crack2"]
    n = ns(st)
    u = np.arange(n) / n
    gr = sum(saw(osc_phase(np.full(n, f) * (1 + 0.02 * u))) for f in (55, 58.3, 61.7))
    gr = S.tv_lp(gr, 200 + 1600 * u ** 2) * (0.2 + 0.8 * u)
    A(gr * env(n, 0.3, 0.05), TM["crack2"], 0.2, 0, "fx")
    A(servo(R("strain"), st, lambda u: 70 + 30 * u + 6 * np.sin(TAU * 7 * u), grit=0.5), TM["crack2"], 0.25, -0.3, "fx")

    # collapse: the simulation's breaks and floor hits
    DB = C["debris"]
    A(impact(R("coll1"), 30, 4.0, 0.5, 1.0), TM["collapse"], 1.0, 0, "hits", rv=0.3)
    for i, (ti, x, z, s) in enumerate(DB["breaks"]):
        pan, g, rv = place(x, z)
        A(dull(impact(R("brk%d" % i), 45 + 20 * (1 - s), 1.6, 0.6, 0.6), z), ti, 0.35 * g * (0.5 + 0.5 * min(s, 1.2)), pan, "hits", rv=rv)
    hits = sorted(DB["hits"], key=lambda h: -h[3])[:140]
    for i, (ti, x, y, m) in enumerate(hits):
        pan, g, rv = place(x, -2.5)
        w = float(np.clip(m * 20, 0.1, 1.0))
        A(clack(R("dh%d" % i), 0.4 + 0.8 * (1 - w), 0.2), ti, 0.25 * w * g, pan, "hits", rv=0.2)
    A(crackle(R("netbreak"), 1.5, 300) * np.exp(-tv(ns(1.5)) / 0.6), TM["collapse"] + 1.0, 0.5, 0, "fx")
    A(boing(R("rodslip1"), 80, 0.6, 0.6), TM["collapse"] + 1.6, 0.4, -0.6, "fx")
    A(boing(R("rodslip2"), 70, 0.6, 0.6), TM["collapse"] + 2.3, 0.4, 0.6, "fx")
    t = tv(ns(1.6))
    A(fade(lp(R("domesag").standard_normal(len(t)), 700) * np.exp(-t / 0.6) + np.sin(osc_phase(200 * 0.4 ** (t / 1.6))) * 0.4 * np.exp(-t / 0.7)), TM["collapse"] + 2.6, 0.5, 0.3, "fx")
    dust = lp(R("dust").standard_normal(ns(5.0)), 1500) * env(ns(5.0), 0.3, 3.5)
    A(dust, TM["collapse"] + 0.5, 0.25, 0, "fx", rv=0.4)

    # the end of the Z: retreat whooshes, final rotation, dim
    A(whoosh(R("ret"), 2.0, 2000, 300), TM["retreat2"], 0.3, 0, "fx", rv=0.4)
    zr = TM["zFinal1"] - TM["zFinal0"]
    A(servo(R("zfin"), zr, lambda u: 50 + 30 * np.sin(np.pi * u), grit=0.05), TM["zFinal0"], 0.25, 0, "fx", rv=0.4)
    A(whoosh(R("zfinw"), zr, 150, 1500, 1.0), TM["zFinal0"], 0.4, 0, "fx", rv=0.4)
    nd = 9
    for i in range(nd):
        ti = TM["dim0"] + (TM["dim1"] - TM["dim0"]) * i / (nd - 1)
        A(clack(R("off%d" % i), 0.9 + i * 0.04, 0.2), ti, 0.18 * (1 - i / nd * 0.6), 0, "fx", rv=0.5)

    # ------------------------------------------------------------------ the theme: D minor -> D major
    # defence: 64.5 .. 80.5 (drums from the slam), strain/collapse: pads only, build from zAdv2 to zNear
    th = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]  # Dm Bb F C
    rgt = R("theme")
    t0 = TM["defend"]
    beat = 0
    while t0 + beat * BEAT < TM["contact"]:
        tt = t0 + beat * BEAT
        bar = beat // 8
        ch = th[bar % 4]
        if beat % 8 == 0:
            p = pad_voice([midi(n_) for n_ in ch], 4.2, rgt, 5, 0.14)
            A(lp(p, 2800) * env(ns(4.2), 0.3, 1.0), tt, 0.22, 0, "pad", rv=0.2)
        if tt >= TM["slam"]:
            A(pluck(midi(ch[0] - 24), 0.3, 0.4) * 0.9, tt, 0.5, 0, "bass")
            A(pluck(midi(ch[0] - 24), 0.2, 0.4) * 0.7, tt + 0.25, 0.35, 0, "bass")
            if beat % 2 == 0:
                A(kick(rgt, 50, 0.45, 0.4), tt, 0.7, 0, "drums")
            if beat % 4 == 2:
                A(snare(rgt), tt, 0.45, 0, "drums", rv=0.2, rvbus="rv_room")
            A(hat(rgt, 0.06), tt + 0.25, 0.1, 0.25, "drums")
            if tt >= TM["net0"]:
                for k in range(2):
                    A(pluck(midi(ch[(beat + k) % 3] + 24), 0.15, 1.0) * 0.4, tt + k * 0.25, 0.2, (-0.3, 0.3)[k], "arp", rv=0.15)
        beat += 1
    # strain / collapse: low string-like swell
    sw = pad_voice([midi(38), midi(39), midi(45)], 8.4, R("sw"), 5, 0.2)
    A(lp(sw, 900) * env(ns(8.4), 2.0, 2.0), TM["contact"] + 0.5, 0.25, 0, "pad", rv=0.3)
    # exposed: hush (Z hum only) -> the build from zAdv2
    bt = TM["zAdv2"]
    beat = 0
    build_prog = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]  # Dm Bb C A
    while bt + beat * BEAT < TM["zNear"]:
        tt = bt + beat * BEAT
        u = (tt - bt) / (TM["zNear"] - bt)
        ch = build_prog[(beat // 6) % 4]
        if beat % 6 == 0:
            p = pad_voice([midi(n_) for n_ in ch], 3.2, rgt, 5, 0.14)
            A(lp(p, 1500 + 3000 * u) * env(ns(3.2), 0.2, 0.8), tt, 0.18 + 0.2 * u, 0, "pad", rv=0.25)
        A(pluck(midi(ch[0] - 24), 0.25, 0.4), tt, 0.3 + 0.3 * u, 0, "bass")
        if u > 0.3 and beat % 2 == 0:
            A(kick(rgt, 48, 0.4, 0.3), tt, 0.4 + 0.4 * u, 0, "drums")
        if u > 0.55:
            A(snare(rgt, 0.15), tt + 0.25, 0.12 + 0.3 * u, 0, "drums")  # snare roll climbing
        beat += 1
    A(riser(R("zbuild"), 3.0, 200, 10000), TM["zNear"] - 3.0, 0.5, 0, "fx")
    # resolution: D major, wide, while the corridor dims
    A(impact(R("zpeak"), 34, 4.0, 0.3, 0.6), TM["zNear"], 0.8, 0, "hits", rv=0.5)
    dm = pad_voice([midi(38), midi(45), midi(50), midi(54), midi(57), midi(62)], 9.0, R("dmaj"), 6, 0.16)
    A(lp(dm, 3500) * env(ns(9.0), 0.05, 5.0), TM["zNear"], 0.36, 0, "pad", rv=0.5)
    # the end card: Dmaj9 sting + bell, then the tail
    tw = TM["word"]
    s9 = pad_voice([midi(50), midi(57), midi(61), midi(64), midi(66), midi(69)], 7.4, R("dmaj9"), 5, 0.1)
    A(lp(s9, 5000) * env(ns(7.4), 0.02, 5.5), tw, 0.35, 0, "pad", rv=0.6)
    A(bell(midi(74), 5.0), tw, 0.4, 0, "fx", rv=0.6)
    A(bell(midi(81), 4.0) * 0.6, tw + 0.05, 0.3, 0.2, "fx", rv=0.6)
    A(impact(R("logo"), 36, 3.0, 0.0, 0.0) * 0.6, tw, 0.4, 0, "hits", rv=0.4)
    A(blip(midi(86), 0.3) * 0.5, TM["combo"], 0.15, 0, "ui", rv=0.5)
    A(blip(midi(90), 0.3) * 0.5, TM["tag"], 0.12, 0, "ui", rv=0.5)
    return mx, N


def master(mx, N, D, TM):
    b = mx.b
    z = lambda k: b.get(k, np.zeros((2, N)))
    music = z("pad") + z("arp") + z("bass")
    drums = z("drums")
    # the freeze: music stops dead, returns with the two points
    cut = np.ones(N)
    for a_, b_ in getattr(mx, "cut", []):
        a, bb = ns(a_), ns(b_)
        cut[a:bb] = 0.0
    music *= cut
    drums *= cut
    # sidechain: theme pumps against the kick from the slam to contact
    duck = np.ones(N)
    for t in np.arange(TM["slam"], TM["contact"], 1.0):
        i, L = ns(t), ns(0.3)
        duck[i:i + L] = np.minimum(duck[i:i + L], 0.6 + 0.4 * (np.arange(L) / L) ** 0.7)
    music *= duck
    rv_hall = convolve_st(z("rv_hall"), make_ir("hall", 3.2, 0.03, 4500))
    rv_room = convolve_st(z("rv_room"), make_ir("room", 0.9, 0.012, 7000))
    mix = glue(music * 0.9 + drums, -20, 2.0) + z("fx") * 0.9 + z("hits") * 0.95 + z("ui") * 0.8 + rv_hall * 0.45 + rv_room * 0.4
    mix = hp(mix, 25, 2)
    mix = mix[:, : ns(D)]
    n = mix.shape[1]
    f = ns(1.5)
    mix[:, n - f:] *= np.linspace(1, 0, f) ** 1.5
    meter = pyln.Meter(SR)
    for _ in range(5):
        L2 = meter.integrated_loudness(mix.T)
        mix *= db(TARGET_LUFS - L2)
        mix *= limiter_gain(mix, db(TP_CEIL - 0.3))
    return mix


def main():
    cues, out_dir = sys.argv[1], sys.argv[2]
    C = json.load(open(cues))
    D = C["DURATION"]
    mx, N = build(C)
    mix = master(mx, N, D, C["TM"])
    os.makedirs(out_dir, exist_ok=True)
    wav = os.path.join(out_dir, "mix.wav")
    sf.write(wav, mix.T, SR, subtype="PCM_24")
    meter = pyln.Meter(SR)
    print("mix: %.2f LUFS, TP %.2f dBTP, %.2f s" % (meter.integrated_loudness(mix.T), true_peak(mix), mix.shape[1] / SR))
    m4a = os.path.join(out_dir, "mix.m4a")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", m4a], check=True)
    print("wrote", wav, m4a)


if __name__ == "__main__":
    main()
