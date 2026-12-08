#!/usr/bin/env python3
"""ZAYNICH stage show: the music and sound around the film, plus the film's own mix in its slot.

usage:  python3 -I zaynich/audio/show.py zaynich/audio/mix.wav zaynich/audio/

Show time (matches zaynich/stage/show.js):
  0-20      pre-show: dark air, footsteps, four heartbeats, first light (shimmer on the arm circles),
            the lightning call, the V hit
  20-63.5   act 1, 110 BPM E minor: the dancers' strikes burst bacteria (bright zaps); the shockwave;
            the bacteria evolve (the harmony turns, strikes clang off armour); alarm and collapse; cut
  63.5-90   act 2: silence, two bell tones (the two lights), a pad; the countdown 5-4-3-2-1 (hits),
            the lights converge
  90-200    the film's mix (mix.wav)
  200-232   finale, 120 BPM D major: claps, the drop, the build, the final hit on Dmaj9
Writes show_mix.wav (-14 LUFS, true peak <= -1 dBTP) and show_mix.m4a.
"""
import importlib.util
import os
import subprocess
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("zsound", os.path.join(HERE, "sound.py"))
Z = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(Z)
S = Z.S
S.SEED = 20261208
SR, TAU = S.SR, S.TAU
ns, tv, db, lp, hp, bp = S.ns, S.tv, S.db, S.lp, S.hp, S.bp
midi, Mixer, osc_phase, saw = S.midi, S.Mixer, S.osc_phase, S.saw
kick, snare, hat, pluck, pad_voice, impact, clack = S.kick, S.snare, S.hat, S.pluck, S.pad_voice, S.impact, S.clack
whoosh, riser, zap, bell, blip, crackle = S.whoosh, S.riser, S.zap, S.bell, S.blip, S.crackle
make_ir, convolve_st, true_peak, limiter_gain, glue = S.make_ir, S.convolve_st, S.true_peak, S.limiter_gain, S.glue
thud, drone, env = Z.thud, Z.drone, Z.env

END, FILM0 = 232.0, 90.0
b1 = lambda n: 20.0 + n * 60 / 110
bf = lambda n: 200.0 + n * 0.5
T_EVOLVE = b1(24) + 1.2


def bass(f, dur, rng, cut=900):
    t = tv(ns(dur))
    ph = osc_phase(np.full(len(t), f))
    x = 0.6 * saw(ph) + 0.4 * np.sin(ph / 2)
    x = lp(x, cut, 2)
    return x * env(len(t), 0.005, min(0.12, dur * 0.4))


def stab(freqs, dur, bright=1.0):
    return sum(pluck(f, dur, bright) for f in freqs) / len(freqs)


def clap(rng):
    n = ns(0.25)
    x = rng.standard_normal(n)
    e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]):
        i = ns(o)
        e[i:] += np.exp(-np.arange(n - i) / ns(0.012 if k < 2 else 0.08))
    return bp(x * e, 900, 3500) * 0.9


def heartbeat(rng):
    a = kick(rng, 48, 0.35, 0.05)
    b = kick(rng, 44, 0.3, 0.03) * 0.7
    out = np.zeros(ns(0.6))
    out[: len(a)] += a
    out[ns(0.24): ns(0.24) + len(b)] += b[: len(out) - ns(0.24)]
    return lp(out, 220)


def build():
    N = ns(END + 1)
    mx = Mixer(N)
    rng = np.random.default_rng(S.SEED)
    # ------------------------------------------------------------------ pre-show
    mx.add(drone(rng, 12.5, [midi(28), midi(35), midi(40)], 300) * 0.35 * env(ns(12.5), 3, 2), 0.0, 1, 0, "pad", 0.3)
    for i in range(1, 13):  # footsteps on stage, both performers
        t = 1.0 + i * 0.425
        mx.add(thud(rng, 70, 0.2, 0.4) * 0.35, t, 1, (-0.6 if i % 2 else 0.6), "fx", 0.2, "rv_room")
    for t in [7.5, 8.44, 9.38, 10.32]:
        mx.add(heartbeat(rng) * 1.4, t, 1, 0, "drums", 0.25)
    mx.add(riser(rng, 7.0, 200, 6000) * 0.3, 12.6, 1, 0, "fx", 0.3)
    mx.add(pad_voice([midi(52), midi(59), midi(64), midi(71)], 7.4, rng, 5, 0.1) * env(ns(7.4), 2.5, 0.2) * 0.3, 12.4, 1, 0, "pad", 0.4)
    for q in range(8):
        t = 12.6 + q * 0.5
        mx.add(whoosh(rng, 0.5, 600, 3000) * 0.25, t, 1, (-0.5 if q % 2 else 0.5), "fx", 0.3)
    mx.add(zap(rng, 1.2, 2400, 300) * 0.35, 17.2, 1, 0, "fx", 0.3)
    mx.add(crackle(rng, 1.2, 240) * 0.25, 17.2, 1, 0, "fx", 0.2)
    mx.add(riser(rng, 1.3, 400, 9000) * 0.35, 18.3, 1, 0, "fx", 0.2)
    mx.add(impact(rng, 38, 3.5, 0.4, 0.7) * 1.1, 19.6, 1, 0, "hits", 0.5)
    # ------------------------------------------------------------------ act 1
    beat = 60 / 110
    roots = [40, 40, 36, 38]  # E E C D
    roots_ev = [40, 41, 40, 39]  # E F E D#: the bacteria have turned the harmony
    chords = {40: [52, 55, 59], 36: [48, 52, 55], 38: [50, 54, 57], 41: [53, 56, 60], 39: [51, 54, 58]}
    nb = int((63.5 - 20) / beat)
    for k in range(nb):
        t = 20 + k * beat
        bar, pos = divmod(k, 4)
        ev = t >= T_EVOLVE
        fall = 1.0 - 0.6 * max(0.0, min(1.0, (t - b1(48)) / (b1(70) - b1(48))))
        r = (roots_ev if ev else roots)[bar % 4]
        mx.add(kick(rng, 52, 0.45, 0.45) * 0.9, t, 1, 0, "drums")
        if pos in (1, 3):
            mx.add(snare(rng) * 0.55 * fall, t, 1, 0.05, "drums", 0.12)
        for h in (0, 0.5):
            mx.add(hat(rng) * (0.22 if h else 0.12), t + h * beat, 1, 0.3, "drums")
        f = midi(r - 12 + 12 * (pos == 2))
        mx.add(bass(f, beat * 0.9, rng, 700 if not ev else 1200) * 0.5 * fall, t, 1, 0, "bass")
        mx.add(bass(f, beat * 0.4, rng, 700) * 0.3 * fall, t + 0.5 * beat, 1, 0, "bass")
        if pos in (1, 3):
            mx.add(stab([midi(n) for n in chords[r]], 0.3, 1.2 if ev else 0.9) * 0.25 * fall, t + 0.5 * beat, 1, (-0.3 if pos == 1 else 0.3), "arp", 0.25)
    mx.add(pad_voice([midi(n) for n in [52, 59, 64, 67]], T_EVOLVE - 20, rng, 5, 0.1) * env(ns(T_EVOLVE - 20), 1, 0.3) * 0.15, 20, 1, 0, "pad", 0.3)
    mx.add(pad_voice([midi(n) for n in [52, 53, 59, 64]], 63.5 - T_EVOLVE, rng, 6, 0.25) * env(ns(63.5 - T_EVOLVE), 1, 0.05) * 0.2, T_EVOLVE, 1, 0, "pad", 0.3)
    ok = [(b1(n), -0.6) for n in (3, 13, 15, 21)] + [(b1(n), 0.6) for n in (3, 14, 16, 21)]
    for t, p in ok:  # the strikes burst bacteria
        mx.add(zap(rng, 0.4, 3200, 500) * 0.35, t, 1, p, "fx", 0.25)
        mx.add(Z.squelch(rng, 0.2, 900) * 0.4, t + 0.05, 1, p, "fx", 0.2)
    mx.add(impact(rng, 34, 4.0, 0.3, 0.8) * 1.2, b1(24), 1, 0, "hits", 0.5)  # the shockwave
    mx.add(whoosh(rng, 1.4, 4000, 200) * 0.5, b1(24), 1, 0, "fx", 0.4)
    mx.add(riser(rng, 1.2, 200, 1200) * 0.25, T_EVOLVE - 1.0, 1, 0, "fx", 0.3)
    for n in (27, 29, 37, 45, 54):  # strikes clang off the armour
        for p in (-0.6, 0.6):
            mx.add(clack(rng, 0.6, 0.4) * 0.5, b1(n), 1, p, "fx", 0.3)
            mx.add(zap(rng, 0.5, 900, 120) * 0.3, b1(n) + 0.05, 1, p, "fx", 0.2)
    # alarm and the collapse
    t = tv(ns(4.3))
    alarm = np.sin(osc_phase(660 + 220 * (np.sin(TAU * (1.5 + t * 0.6) * t) > 0))) * 0.15 * np.clip(t / 4.3, 0, 1)
    mx.add(alarm, 59.0, 1, 0, "fx", 0.2)
    mx.add(riser(rng, 4.3, 100, 3000) * 0.35, 59.0, 1, 0, "fx", 0.2)
    mx.cut = [(63.5, 66.0)]
    mx.add(impact(rng, 30, 3.0, 0.6, 0.4) * 1.1, 63.5, 1, 0, "hits", 0.6)
    # ------------------------------------------------------------------ act 2
    mx.add(bell(midi(76), 5.0) * 0.4, 66.0, 1, -0.5, "fx", 0.6)
    mx.add(bell(midi(83), 5.0) * 0.4, 66.8, 1, 0.5, "fx", 0.6)
    mx.add(pad_voice([midi(n) for n in [50, 57, 62, 66, 69]], 17.0, rng, 5, 0.1) * env(ns(17.0), 4, 1.0) * 0.28, 67.0, 1, 0, "pad", 0.5)
    for i in range(12):  # the figure-eights
        mx.add(whoosh(rng, 0.6, 800, 2400) * 0.12, 70.6 + i * 0.6, 1, (-0.4 if i % 2 else 0.4), "fx", 0.4)
    mx.add(bell(midi(74), 3.0) * 0.3, 78.6, 1, 0, "fx", 0.5)
    mx.add(bell(midi(78), 3.0) * 0.3, 80.8, 1, 0, "fx", 0.5)
    for k, (t, n) in enumerate([(84.0, 5), (85.2, 4), (86.4, 3), (87.6, 2), (88.8, 1)]):
        mx.add(impact(rng, 44 - k * 2, 1.4, 0.5, 0.6) * (0.8 + 0.1 * k), t, 1, 0, "hits", 0.4)
        mx.add(blip(midi(81 + k), 0.12) * 0.25, t, 1, 0, "ui", 0.3)
        for h in (0.3, 0.6, 0.9):  # the ticks in between
            mx.add(clack(rng, 1.6, 0.08) * 0.15, t + h, 1, 0, "ui", 0.1)
    mx.add(riser(rng, 6.0, 150, 8000) * 0.35, 84.0, 1, 0, "fx", 0.2)
    mx.add(whoosh(rng, 0.9, 200, 5000) * 0.45, 88.8, 1, 0, "fx", 0.3)
    # ------------------------------------------------------------------ finale
    chordsF = [[50, 54, 57, 61], [47, 50, 54, 57], [43, 47, 50, 54], [45, 49, 52, 57]]  # Dmaj7 Bm7 Gmaj7 A
    nbF = int((bf(56) - 200) / 0.5)
    for k in range(nbF):
        t = bf(k)
        bar, pos = divmod(k, 4)
        ch = chordsF[(bar // 1) % 4]
        if pos in (1, 3):
            mx.add(clap(rng) * 0.6, t, 1, 0, "drums", 0.15)
        if t >= bf(8):
            build_ = t >= bf(48)
            mx.add(kick(rng, 50, 0.45, 0.5) * 0.95, t, 1, 0, "drums")
            if pos in (1, 3):
                mx.add(snare(rng) * 0.5, t, 1, 0, "drums", 0.12)
            mx.add(hat(rng) * 0.18, t + 0.25, 1, 0.3, "drums")
            mx.add(bass(midi(ch[0] - 12), 0.42, rng, 1000) * 0.5, t, 1, 0, "bass")
            mx.add(bass(midi(ch[0]), 0.2, rng, 1400) * 0.25, t + 0.25, 1, 0, "bass")
            if pos in (0, 2) and not build_:
                mx.add(stab([midi(n + 12) for n in ch], 0.35, 1.3) * 0.22, t + 0.25, 1, (-0.3 if pos else 0.3), "arp", 0.25)
            if build_:
                for s in range(2 if t < bf(52) else 4):
                    mx.add(snare(rng) * 0.25 * (1 + (t - bf(48)) / 4), t + s * 0.5 / (2 if t < bf(52) else 4), 1, 0, "drums", 0.1)
        if pos == 0:
            mx.add(pad_voice([midi(n) for n in ch], 2.0, rng, 4, 0.1) * env(ns(2.0), 0.1, 0.4) * 0.12, t, 1, 0, "pad", 0.3)
    for n in (12, 23):
        for p in (-0.6, 0.6):
            mx.add(zap(rng, 0.4, 3200, 500) * 0.3, bf(n), 1, p, "fx", 0.25)
    mx.add(impact(rng, 36, 2.5, 0.3, 0.7) * 0.9, bf(14), 1, 0, "hits", 0.4)
    mx.add(riser(rng, 4.0, 300, 10000) * 0.4, bf(48), 1, 0, "fx", 0.2)
    T = bf(56)
    mx.add(impact(rng, 32, 5.0, 0.4, 0.8) * 1.3, T, 1, 0, "hits", 0.6)
    mx.add(pad_voice([midi(n) for n in [38, 50, 54, 57, 61, 64]], END - T, rng, 6, 0.1) * env(ns(END - T), 0.02, 2.5) * 0.45, T, 1, 0, "music", 0.5)
    mx.add(bell(midi(86), 4.0) * 0.35, T, 1, 0, "fx", 0.6)
    return mx, N


def master(mx, N, film):
    b = mx.b
    z = lambda k: b.get(k, np.zeros((2, N)))
    music = z("pad") + z("arp") + z("bass") + z("music")
    drums = z("drums")
    cut = np.ones(N)
    for a_, b_ in mx.cut:
        cut[ns(a_):ns(b_)] = 0.0
    music *= cut
    drums *= cut
    rv_hall = convolve_st(z("rv_hall"), make_ir("hall", 3.0, 0.03, 4500))
    rv_room = convolve_st(z("rv_room"), make_ir("room", 0.9, 0.012, 7000))
    mix = glue(music * 0.9 + drums, -20, 2.0) + z("fx") * 0.9 + z("hits") * 0.95 + z("ui") * 0.8 + rv_hall * 0.45 + rv_room * 0.4
    mix = hp(mix, 25, 2)
    meter = pyln.Meter(SR)
    # level the show's own sections to the film's loudness, then drop the film in its slot
    a, bb = ns(FILM0), ns(FILM0) + film.shape[1]
    outside = np.concatenate([mix[:, :a], mix[:, bb:]], axis=1)
    mix *= db(-14.0 - meter.integrated_loudness(outside.T))
    xf = ns(0.05)
    mix[:, a - xf:a] *= np.linspace(1, 0, xf)
    mix[:, a:bb] *= 0.15  # tails under the film, quietly
    mix[:, a:bb] += film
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
    mx, N = build()
    mix = master(mx, N, film.T)
    wav = os.path.join(out_dir, "show_mix.wav")
    sf.write(wav, mix.T, SR, subtype="PCM_24")
    meter = pyln.Meter(SR)
    print("show mix: %.2f LUFS, TP %.2f dBTP, %.2f s" % (meter.integrated_loudness(mix.T), true_peak(mix), mix.shape[1] / SR))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "aac", "-b:a", "256k", os.path.join(out_dir, "show_mix.m4a")], check=True)


if __name__ == "__main__":
    main()
