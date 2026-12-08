# ZAYNICH launch: HUMANITY WINS, the cue sheet for two performers

One clock runs the show: `zaynich/stage/epic.js`. The LED content (`zaynich/epic/`), the score
(`zaynich/audio/epic.py`) and every move are keyed to it, so the times below are **show
timecode**. Rehearse to the show track with a visible timecode, not to counts.

- LED content: `out/zaynich/zaynich_humanity_wins_led_2208x720.mp4` (2:42, with the score)
- Previz with the performers: `out/zaynich/zaynich_humanity_wins_stage_previz_1080p.mp4`
- Render both: `zaynich/tools/render_epic.sh all`

**The idea: Two Become One.** Life is a cathedral of light. A darkness that learned to survive our
medicines breaks in and wins. The old guard (the two performers alone) fights it and falls. From the
silence a heartbeat returns: two forces reach for each other, and where their hands meet, ZAYNICH
rises. It is taller than the screen, it shatters the darkness, and the heartbeat comes back for the
whole world. *The two forces stand for the combination (zidebactam + cefepime). That metaphor and every
line of on-screen text need medical and regulatory approval before the show.*

## The story

| Show time | Section | LED | Performers |
|---|---|---|---|
| 0:00–0:12 | **The pulse** | Black. One red heartbeat glowing far away, 60 BPM | Walk on from the wings in the dark, slow, to the marks. Turn to the screen |
| 0:12–0:40 | **The world within** | The light ignites: an endless cathedral of arches, light streaming through it. "EVERY LIFE IS A UNIVERSE." | LIFT on the ignition (four slow counts), embrace the light, turn and offer it to the house, a slow walk downstage, conduct the stream, the slow SWEEP, overhead |
| 0:40 | **The skip** | The heartbeat skips; the light flickers | Heads snap up. Freeze |
| 0:40–0:50 | **The darkness** | Far down the cathedral a red crystalline mass grows. "THEN CAME AN ENEMY." At **0:48** shards burst out over the frame towards the audience | Guard; at 0:48.25 SHIELD (lean back, palms out); fight stance |
| 0:50–1:10 | **The stand** | "THAT LEARNED TO SURVIVE OUR MEDICINES." Every strike sends a ring of light into the depth; it reaches the mass and is swallowed (a red flash). The mass keeps coming | Five big, slow strikes each: PUSH, SLAM, SWEEP, PUSH, JUMP. A at 0:50.5, 0:54.5, 0:58.5, 1:02.5, 1:06.0; **B the same, 2 s later**. Wind up 0.85 s, hit, knocked back, stance |
| 1:10–1:24 | **The fall** | The darkness fills the cathedral and spills over the frame, past the audience | Knocked back, down on one knee, try to rise, pushed down, one hand against the dark, then lie still (1:20) |
| 1:24–1:30 | **Flatline** | Black. The flatline tone, then silence | Still on the floor |
| 1:30.5 | **One heartbeat** | One pulse of light | A breath: the head lifts |
| 1:30–1:40 | **Two forces** | Each performer's hand leaves a trail of light on the screen (A violet, B blue). "BUT HUMANITY NEVER STOPS SEARCHING." | Up onto the knees, reach for each other, walk to centre |
| **1:40.0** | **The touch** | Where their hands meet: a white flash and one fused light. "TWO FORCES. ONE ANSWER." | Hands meet at centre (A's right, B's left). Hold |
| 1:44–1:58 | **ZAYNICH rises** | The Z rises out of the floor, taller than the screen, breaking the frame; the darkness trembles. Moving heads converge on the two, then lift | Kneel together, hands joined; rise as it rises; joined hands to the sky (1:51.6); step apart, reach to it; gather (1:57.75) |
| **1:58.0** | **THE SHATTER** | The Z's light shatters the darkness: everything blows out past the audience. White | Arms flung open, a small jump |
| 2:02–2:12 | **The heartbeat returns** (120 BPM) | The cathedral reborn in full colour, the Z at its heart, pulsing at 72 BPM | The full dance, in unison: side steps, LEAP, floor sweeps, LIFT, arm circles, SPLIT, V |
| 2:12–2:22 | **Humanity** | The cathedral opens onto the Earth; the Z rises over it like a sunrise, the cities light up. "FOR EVERY LIFE." "FOR ALL OF HUMANITY." Beams straight up | Present the world (2:13.2), kneel (2:15.6), rise with arms up (2:17.6), hands on the heart (2:20.4) |
| 2:22–2:42 | **ZAYNICH** | The Z comes forward over the Earth. At **2:26.5**: ZAYNICH · Zidebactam + Cefepime · A NEW CHAPTER IN ANTIBIOTIC INNOVATION. | Walk aside to frame it; on the wordmark: A's right arm diagonal up, B's left; the other hand on the heart. Hold to the end |

## Staging

- **Marks:** A audience left and B audience right, about 4.5 m from centre and 2 m in front of the LED.
  The stand is played downstage of the marks (about 4.3 m from centre); the touch at centre; the rise
  and the dance about 0.9 m either side of centre, in front of the Z.
- **Pace:** slow and monumental. Every move takes its full count: the LIFT four counts, the strikes a
  0.85 s wind-up. Nothing is busy; the scale comes from stillness and big shapes.
- **Facing:** the stand is played to the screen (a three-quarter back to the house) so the strikes go
  into the depth. The touch is in profile. The rise, the dance, Humanity and the brand face the house.
- **Light:** the LED is the main light; the performers read as silhouettes against it. **No lasers.**
  Moving heads (in haze) only from the touch: converging on the two for the rise, blinding white on the
  shatter, sweeping on the beat in the rebirth, straight up for the Earth and the brand. One soft
  front wash for the dark passages.
- **Costume:** dark and matte with light-up trims along the outside of each arm (white-violet for A,
  electric blue for B), on the show track: dim, out at the fall, waking at the touch, full at the shatter.
- **Falls:** rehearse with a movement director, on a sprung or padded floor.

## Rehearsal notes

- The sync points: the ignition (0:12), the shield (0:48.25), each of the ten strikes, the touch
  (1:40.0), the gather and the shatter (1:57.75 and 1:58.0), the LEAP (2:05.5) and the final pose (2:26.5).
- The trails of light at 1:30–1:40 and the strike rings start from where the performers' hands will
  be (as seen from the centre of the house). If the marks or timings change, the LED content is
  regenerated from `zaynich/stage/epic.js`.
- The view is calibrated for the audience centre. Put the director there for the final run-throughs.

## Production notes

- The score is a temp score made in code (heartbeat, braams, taiko, choir, risers). For the show it
  should be composed and mixed by a composer to this structure and these hit points.
- The LED content is a full previz. The final should be built by a CG studio at full resolution from
  this timeline.

## Earlier versions (archive)

The first version (two performers in front of the whole film), the show (pre-show, acts and film) and
THE STORY (the bug fight) are in this file's git history, with their code in `zaynich/stage/choreo.js`,
`show.js` and `story.js`.
