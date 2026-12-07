# ZAYNICH — "Open the window" (anamorphic LED film)

A 110 s, 2208×720 @ 24 fps film for a curved/flat LED wall, rendered entirely from code:
Three.js (vendored in `vendor/three`, r170) in headless Chromium, frames piped to ffmpeg, and a
score + sound design synthesised in Python from the picture's cue sheet.

## How it is built

- **One master shot.** A single purple neon corridor with a glossy reflective floor, seen by one
  locked camera (`src/stage.js`): no cuts, no moves, no zoom; the vanishing point never shifts.
  Every frame is a pure function of time (`src/director.js` → `direct(t)`).
- **Anamorphic frame.** The corridor mouth is mapped exactly onto the LED "window" (`WIN`) inside a
  painted bezel. Objects in front of the screen plane (z > 0) are drawn in a second, unscissored
  pass, so characters, the Z and fortress debris break over the bezel; the bezel catches their light.
- **Characters** (`src/chars/`): procedural fuzz/sheen materials, a face rig with blended expressions,
  instanced vibrating spikes, lag-driven flagella (yellow), a tube rod with controlled elongation,
  and a CPU-deformed squash/stretch round character.
- **Z** (`src/zmark.js`): bevelled extruded letter, two currents (white-violet, electric blue) flowing
  along the stroke, edge light and particles. **Beams** (`src/beams.js`, `src/beampath.js`).
- **Fortress** (`src/fortress.js`): built in visible stages; its collapse uses a deterministic
  rigid-body simulation precomputed at load. Debris hits feed the sound.
- **Sound** (`audio/sound.py`): reads `audio/cues.json` (beats, every footfall, every debris hit),
  places each sound in the corridor by x/z, and mixes to −14 LUFS, true peak ≤ −1 dBTP.

## Run

```
# preview in a browser (serve the repo root):   /zaynich/index.html
node zaynich/tools/export_cues.mjs                                        # cue sheet
python3 -I zaynich/audio/sound.py zaynich/audio/cues.json zaynich/audio/  # mix.wav + mix.m4a
bash zaynich/tools/render_all.sh                                          # full film -> out/zaynich/
bash zaynich/tools/review.sh "17.6 44.2 96" name                          # contact sheet of stills
```

## Calibration (to do on site)

The anamorphic illusion holds exactly only from one viewing position on one physical screen.
Set `CAM_D` (viewer distance, in corridor units), `WIN`/`BEZEL` (the active LED area in pixels) and
the canvas `W`/`H` in `src/stage.js` from the real LED pixel map and the audience sweet spot;
everything else derives from them.

The ZAYNICH wordmark on the end card is typeset (Inter Display) as a stand-in: swap in the official
logo artwork before release.
