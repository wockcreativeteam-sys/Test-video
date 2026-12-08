#!/usr/bin/env python3
"""ZAYNICH stage show, THE STORY (zaynich/stage/story.js): its score and sound, with the film's own
mix for the brand reveal at the end.

usage:  python3 -I zaynich/audio/story.py zaynich/audio/mix.wav zaynich/audio/

  0-20     pre-show: footsteps, heartbeat, first light, the V hit
  20-46    the fight, 110 BPM E minor: every strike lands (thud + the bug's boing away) or loses
           (a squelch, a laughing boing); wave 2 hits harder
  46-62    the giant: a roar, the throws; the music drops out; a slowing heartbeat; laughter
  62-74    the call: a rising choir pad, thunder rumbling in the clouds
  74       THUNDER
  74-90    renewed (D major, stomps); the Z charges (riser) and swipes the wall
  90-102   the kill, 120 BPM: a laser zap and a pop for every bug; ALL CLEAR
  102-118  the dance, 120 BPM D major
  118-125  the swell into the film; 125.5-140 the film's mix (film 97.1-110)
Writes story_mix.wav (-14 LUFS, true peak <= -1 dBTP) and story_mix.m4a.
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
S.SEED = 20261209
SR, TAU = S.SR, S.TAU
ns, tv, db, lp, hp, bp = S.ns, S.tv, S.db, S.lp, S.hp, S.bp
midi, Mixer, osc_phase = S.midi, S.Mixer, S.osc_phase
kick, snare, hat, pad_voice, impact, clack = S.kick, S.snare, S.hat, S.pad_voice, S.impact, S.clack
whoosh, riser, zap, bell, crackle = S.whoosh, S.riser, S.zap, S.bell, S.crackle
make_ir, convolve_st, true_peak, limiter_gain, glue = S.make_ir, S.convolve_st, S.true_peak, S.limiter_gain, S.glue
thud, drone, env, boing, squelch, creak = Z.thud, Z.drone, Z.env, Z.boing, Z.squelch, Z.creak
bass, stab, clap, heartbeat = SH.bass, SH.stab, SH.clap, SH.heartbeat

END, FILM_IN, FILM_T0 = 140.0, 125.5, 97.1
BT = 60 / 110
fb = lambda n: 20 + n * BT
cb = lambda n: 90 + n * 0.5
T_GIANT, T_THROW, T_THROW2, T_CALL, T_THUNDER = fb(42.5), fb(48), fb(57), 62.0, 74.0
T_Z, T_SWIPE, T_ZSET, T_DANCE, T_PRESENT = 82.0, 86.5, 88.6, 102.0, 118.0
T_ALLCLEAR = cb(22)
# the attacks: (beat, lose) for A then B (story.js W1/W2, W1B/W2B)
W = {
    "A": [(8, 0), (9, 0), (10.5, 0), (12, 0), (13.5, 0), (15, 0), (16, 0), (17.5, 0), (19, 0), (21, 0), (22, 0), (23.5, 0),
          (26, 0), (27, 0), (28, 1), (29.5, 0), (31, 0), (32, 1), (34, 0), (35, 1), (36.5, 0), (38, 1), (39, 1), (40.5, 1)],
    "B": [(8.5, 0), (10, 0), (11, 0), (12.5, 0), (14.5, 0), (15.5, 0), (17, 0), (18, 0), (19, 0), (21.5, 0), (22.5, 0), (24, 0),
          (26.5, 0), (27.5, 0), (28.5, 1), (30, 0), (31.5, 0), (33, 1), (34.5, 0), (35.5, 1), (36.5, 0), (38.5, 1), (39.5, 1), (41, 1)],
}
KILLS = [cb(4), cb(6), cb(8), cb(10), cb(12), cb(12), cb(14.5), cb(15.5), cb(16.5), cb(17.5), cb(18.5), cb(19.5)]


def rumble(rng, dur, cut=180):
    x = lp(rng.standard_normal(ns(dur)), cut, 2) * 3
    return x * env(ns(dur), dur * 0.15, dur * 0.6)


def crack(rng):
    n = ns(0.5)
    x = rng.standard_normal(n) * np.exp(-np.arange(n) / ns(0.05))
    return hp(x, 1500, 2) * 1.2


def build():
    N = ns(END + 1)
    mx = Mixer(N)
    rng = np.random.default_rng(S.SEED)
    mx.cut = []
    # ------------------------------------------------------------------ pre-show
    mx.add(drone(rng, 12.5, [midi(28), midi(35), midi(40)], 300) * 0.35 * env(ns(12.5), 3, 2), 0.0, 1, 0, "pad", 0.3)
    for i in range(1, 13):
        mx.add(thud(rng, 70, 0.2, 0.4) * 0.35, 1.0 + i * 0.425, 1, (-0.6 if i % 2 else 0.6), "fx", 0.2, "rv_room")
    for t in [7.5, 8.44, 9.38, 10.32]:
        mx.add(heartbeat(rng) * 1.4, t, 1, 0, "drums", 0.25)
    mx.add(riser(rng, 7.0, 200, 6000) * 0.3, 12.6, 1, 0, "fx", 0.3)
    mx.add(pad_voice([midi(52), midi(59), midi(64), midi(71)], 7.4, rng, 5, 0.1) * env(ns(7.4), 2.5, 0.2) * 0.3, 12.4, 1, 0, "pad", 0.4)
    for q in range(8):
        mx.add(whoosh(rng, 0.5, 600, 3000) * 0.25, 12.6 + q * 0.5, 1, (-0.5 if q % 2 else 0.5), "fx", 0.3)
    mx.add(zap(rng, 1.2, 2400, 300) * 0.35, 17.2, 1, 0, "fx", 0.3)
    mx.add(riser(rng, 1.3, 400, 9000) * 0.35, 18.3, 1, 0, "fx", 0.2)
    mx.add(impact(rng, 38, 3.5, 0.4, 0.7) * 1.1, 19.6, 1, 0, "hits", 0.5)
    # ------------------------------------------------------------------ the bugs arrive + the fight
    for i in range(14):  # chatter as they march out
        t = 20.2 + i * 0.27
        mx.add(boing(rng, 300 + 200 * rng.random(), 0.25, 0.3, up=bool(i % 2)) * 0.18, t, 1, (rng.random() - 0.5), "fx", 0.3)
    roots = [40, 40, 36, 38]
    chords = {40: [52, 55, 59], 36: [48, 52, 55], 38: [50, 54, 57]}
    k = 0
    while fb(k) < T_THROW:
        t = fb(k)
        bar, pos = divmod(k, 4)
        r = roots[bar % 4]
        half = t >= fb(42)
        if not half or pos in (0, 2):
            mx.add(kick(rng, 52, 0.45, 0.5) * 0.95, t, 1, 0, "drums")
        if pos in (1, 3) and not half:
            mx.add(snare(rng) * 0.6, t, 1, 0.05, "drums", 0.12)
        if t >= fb(4):
            for h in (0, 0.5):
                mx.add(hat(rng) * (0.22 if h else 0.12), t + h * BT, 1, 0.3, "drums")
            f = midi(r - 12 + 12 * (pos == 2))
            mx.add(bass(f, BT * 0.9, rng, 900) * 0.55, t, 1, 0, "bass")
            mx.add(bass(f, BT * 0.4, rng, 900) * 0.3, t + 0.5 * BT, 1, 0, "bass")
            if pos in (1, 3) and not half:
                mx.add(stab([midi(n) for n in chords[r]], 0.3, 1.1) * 0.22, t + 0.5 * BT, 1, (-0.3 if pos == 1 else 0.3), "arp", 0.25)
        k += 1
    for who, pan in (("A", -0.6), ("B", 0.6)):
        for n, lose in W[who]:
            t = fb(n)
            mx.add(whoosh(rng, 0.45, 300, 2500) * 0.25, t - 0.45, 1, pan * 0.5, "fx", 0.2)
            if not lose:
                mx.add(thud(rng, 90, 0.25, 1.0) * 0.7, t, 1, pan, "fx", 0.15, "rv_room")
                mx.add(clack(rng, 1.2, 0.15) * 0.35, t, 1, pan, "fx", 0.1)
                mx.add(boing(rng, 520, 0.45, 0.35, up=True) * 0.3, t + 0.04, 1, pan * 0.7, "fx", 0.3)
            else:
                mx.add(squelch(rng, 0.25, 500) * 0.6, t, 1, pan, "fx", 0.2)
                mx.add(thud(rng, 55, 0.4, 1.2) * 0.8, t + 0.03, 1, pan, "fx", 0.2, "rv_room")
                mx.add(boing(rng, 260, 0.6, 0.5, up=False) * 0.35, t + 0.15, 1, pan * 0.7, "fx", 0.3)
    # ------------------------------------------------------------------ the giant and the fall
    mx.add(creak(rng, 2.5, 90, 50) * 0.6, T_GIANT - 1.2, 1, 0, "fx", 0.4)
    mx.add(drone(rng, 4.0, [midi(26), midi(33)], 250) * 0.5 * env(ns(4.0), 0.5, 0.5), T_GIANT - 1.0, 1, 0, "fx", 0.3)
    for t in (T_THROW, T_THROW2):
        mx.add(impact(rng, 30, 3.0, 0.5, 0.5) * 1.2, t, 1, 0, "hits", 0.5)
        mx.add(rumble(rng, 2.0, 120) * 0.6, t, 1, 0, "fx", 0.4)
        for j in range(6):  # the bugs laugh
            mx.add(boing(rng, 330 + 60 * j, 0.3, 0.6, up=bool(j % 2)) * 0.15, t + 0.4 + j * 0.18, 1, (j / 3 - 1), "fx", 0.3)
    mx.add(drone(rng, T_CALL - T_THROW, [midi(28), midi(31), midi(35)], 300) * 0.35 * env(ns(T_CALL - T_THROW), 1, 2), T_THROW, 1, 0, "pad", 0.4)
    t, gap = T_THROW + 1.0, 0.75
    while t < T_CALL + 3:  # a heartbeat, slowing
        mx.add(heartbeat(rng) * 1.1, t, 1, 0, "drums", 0.3)
        t += gap
        gap *= 1.09
    # ------------------------------------------------------------------ the call and the thunder
    mx.add(pad_voice([midi(n) for n in [50, 57, 62, 65, 69]], T_THUNDER - T_CALL, rng, 8, 0.15) * env(ns(T_THUNDER - T_CALL), 6, 0.02) * 0.45, T_CALL, 1, 0, "pad", 0.6)
    for t in (66.2, 68.4, 70.0, 71.5, 72.6, 73.3):
        mx.add(rumble(rng, 3.0, 140) * 0.5, t, 1, (rng.random() - 0.5) * 0.8, "fx", 0.6)
    mx.add(riser(rng, 4.0, 100, 9000) * 0.45, 70.0, 1, 0, "fx", 0.3)
    mx.add(crack(rng) * 1.2, T_THUNDER, 1, -0.3, "hits", 0.4)
    mx.add(crack(rng) * 1.0, T_THUNDER + 0.07, 1, 0.3, "hits", 0.4)
    mx.add(impact(rng, 28, 5.0, 0.6, 0.9) * 1.4, T_THUNDER, 1, 0, "hits", 0.8)
    mx.add(rumble(rng, 6.0, 160) * 0.9, T_THUNDER + 0.1, 1, 0, "fx", 0.7)
    mx.cut.append((T_THUNDER - 0.02, T_THUNDER + 0.02))
    # renewed: D major, power
    mx.add(pad_voice([midi(n) for n in [38, 50, 54, 57, 62, 66]], T_Z + 4 - T_THUNDER, rng, 6, 0.1) * env(ns(T_Z + 4 - T_THUNDER), 1.5, 1.0) * 0.35, T_THUNDER + 0.4, 1, 0, "pad", 0.5)
    for t in (78.2, 79.3):
        mx.add(thud(rng, 50, 0.5, 1.5) * 1.0, t, 1, 0, "drums", 0.3)
    mx.add(impact(rng, 36, 2.5, 0.4, 0.6) * 1.0, 80.0, 1, 0, "hits", 0.4)
    # ------------------------------------------------------------------ the Z
    mx.add(riser(rng, T_SWIPE - T_Z, 80, 7000) * 0.5, T_Z, 1, 0, "fx", 0.3)
    mx.add(S.hum(T_SWIPE - T_Z + 2, 60.0) * 0.25, T_Z, 1, 0, "fx", 0.2)
    mx.add(whoosh(rng, 1.4, 120, 6000) * 0.8, T_SWIPE, 1, 0, "fx", 0.3)
    mx.add(impact(rng, 34, 4.0, 0.4, 0.8) * 1.2, T_SWIPE + 0.15, 1, 0, "hits", 0.6)
    for j in range(12):  # scurrying to the corners
        mx.add(boing(rng, 700 + 300 * rng.random(), 0.15, 0.4, up=True) * 0.12, T_SWIPE + 0.3 + j * 0.09, 1, (rng.random() - 0.5) * 1.6, "fx", 0.2)
    # ------------------------------------------------------------------ the kill + the dance, 120 BPM D
    chordsF = [[50, 54, 57, 61], [47, 50, 54, 57], [43, 47, 50, 54], [45, 49, 52, 57]]
    k = 0
    while cb(k) < T_PRESENT:
        t = cb(k)
        bar, pos = divmod(k, 4)
        ch = chordsF[bar % 4]
        dance = t >= T_DANCE
        if t >= cb(2):
            mx.add(kick(rng, 50, 0.45, 0.5) * 0.95, t, 1, 0, "drums")
            if pos in (1, 3):
                mx.add((snare(rng) * 0.5 if dance else clap(rng) * 0.5), t, 1, 0, "drums", 0.12)
            mx.add(hat(rng) * 0.18, t + 0.25, 1, 0.3, "drums")
            mx.add(bass(midi(ch[0] - 12), 0.42, rng, 1000) * 0.5, t, 1, 0, "bass")
            mx.add(bass(midi(ch[0]), 0.2, rng, 1400) * 0.25, t + 0.25, 1, 0, "bass")
            if dance and pos in (0, 2):
                mx.add(stab([midi(n + 12) for n in ch], 0.35, 1.3) * 0.22, t + 0.25, 1, (-0.3 if pos else 0.3), "arp", 0.25)
        if pos == 0:
            mx.add(pad_voice([midi(n) for n in ch], 2.0, rng, 4, 0.1) * env(ns(2.0), 0.1, 0.4) * 0.12, t, 1, 0, "pad", 0.3)
        k += 1
    for i, t in enumerate(KILLS):
        pan = -0.6 if i % 2 == 0 else 0.6
        mx.add(zap(rng, 0.35, 5200, 900) * 0.4, t, 1, pan * 0.5, "fx", 0.2)
        mx.add(squelch(rng, 0.2, 900) * 0.5, t + 0.08, 1, pan, "fx", 0.2)
        mx.add(crackle(rng, 0.5, 300) * 0.3, t + 0.08, 1, pan, "fx", 0.2)
    mx.add(impact(rng, 32, 4.0, 0.5, 0.9) * 1.3, T_ALLCLEAR, 1, 0, "hits", 0.6)
    mx.add(riser(rng, 2.0, 300, 8000) * 0.35, T_ALLCLEAR - 2.0, 1, 0, "fx", 0.2)
    for n in (6.6, 22.6):  # the jumps land
        mx.add(impact(rng, 40, 1.5, 0.3, 0.6) * 0.8, T_DANCE + (n + 0.6) * 0.5, 1, 0, "hits", 0.3)
    # ------------------------------------------------------------------ centre stage
    mx.add(pad_voice([midi(n) for n in [38, 50, 54, 57, 61, 64]], FILM_IN - T_PRESENT + 0.5, rng, 6, 0.1) * env(ns(FILM_IN - T_PRESENT + 0.5), 2, 0.4) * 0.4, T_PRESENT, 1, 0, "pad", 0.5)
    mx.add(riser(rng, FILM_IN - T_PRESENT - 2, 200, 9000) * 0.4, T_PRESENT + 2, 1, 0, "fx", 0.3)
    return mx, N


def master(mx, N, film_seg):
    b = mx.b
    z = lambda k: b.get(k, np.zeros((2, N)))
    music = z("pad") + z("arp") + z("bass")
    drums = z("drums")
    cut = np.ones(N)
    for a_, b_ in mx.cut:
        cut[ns(a_):ns(b_)] = 0.0
    music *= cut
    rv_hall = convolve_st(z("rv_hall"), make_ir("hall", 3.0, 0.03, 4500))
    rv_room = convolve_st(z("rv_room"), make_ir("room", 0.9, 0.012, 7000))
    mix = glue(music * 0.9 + drums, -20, 2.0) + z("fx") * 0.9 + z("hits") * 0.95 + rv_hall * 0.45 + rv_room * 0.4
    mix = hp(mix, 25, 2)
    meter = pyln.Meter(SR)
    a = ns(FILM_IN)
    mix *= db(-14.0 - meter.integrated_loudness(mix[:, :a].T))
    xf = ns(0.6)
    mix[:, a:] *= np.concatenate([np.linspace(1, 0.1, xf), np.full(mix.shape[1] - a - xf, 0.1)])
    m = min(film_seg.shape[1], mix.shape[1] - a)
    mix[:, a:a + m] += film_seg[:, :m] * 0.68
    mix = mix[:, : ns(END)]
    f = ns(1.5)
    mix[:, -f:] *= np.linspace(1, 0, f) ** 1.5
    for _ in range(5):
        mix *= db(-14.0 - meter.integrated_loudness(mix.T))
        mix *= limiter_gain(mix, db(-1.3))
    return mix


def main():
    film_wav, out_dir = sys.argv[1], sys.argv[2]
    film, sr = sf.read(film_wav, always_2d=True)
    assert sr == SR
    seg = film.T[:, ns(FILM_T0):]
    mx, N = build()
    mix = master(mx, N, seg)
    wav = os.path.join(out_dir, "story_mix.wav")
    sf.write(wav, mix.T, SR, subtype="PCM_24")
    meter = pyln.Meter(SR)
    print("story mix: %.2f LUFS, TP %.2f dBTP, %.2f s" % (meter.integrated_loudness(mix.T), true_peak(mix), mix.shape[1] / SR))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "aac", "-b:a", "256k", os.path.join(out_dir, "story_mix.m4a")], check=True)


if __name__ == "__main__":
    main()
