# ZAYNICH launch: performer cue sheet (two performers)

Every move is tied to a moment in the LED film. The times are **LED film timecode** (seconds from the
first frame of `zaynich_open_the_window_2208x720.mp4`). They are the same beat times the animation
is built on (`zaynich/src/director.js`, `TM`). Rehearse with the film running and a visible
timecode, not with counts.

Previz: `out/zaynich/zaynich_stage_story_two_performers_1080p.mp4` (2:20). The show runs on one
clock (`zaynich/stage/story.js`): the LED graphics, the music and the moves are all keyed to it, and
the bugs on the LED fly to where the performers' hands will be. Rehearse to the show track and hit
the marks and timings exactly.

## The story

| Show time | Section | LED | Performers |
|---|---|---|---|
| 0:00–0:20 | **Pre-show** | Heartbeat line, rings from their arm circles, a lightning line, a starburst | Walk on, four heartbeat chest hits, LIFT and arm circles, point to each other, then to the screen, then V |
| 0:20–0:24 | **The bugs arrive** | The anamorphic corridor opens; the bugs (the film's four characters) march out of it. Text: "THEY ARE EVERYWHERE." | Turn to the screen, fight stance, boxer's bounce |
| 0:24–0:46 | **The fight** (110 BPM) | Every strike meets a bug flying out of the screen; it gets knocked away spinning with a burst. In wave 2 the bugs get bigger and start winning (red flashes) | Jab, cross, hook, kick, uppercut, elbow, slam, travelling across the stage. B answers A half a beat later. Wave 2: blocked, knocked back |
| 0:46–1:02 | **The fall** | A giant bug rises and roars; the bugs laugh; the screen turns red. Text: "THEY ARE GETTING STRONGER." / "NOTHING WORKS ANYMORE…" | PUSH against the giant, get driven back, THROWN, down on one knee. Get up, one last jab, thrown again, floored |
| 1:02–1:14 | **The call** | The corridor darkens, storm clouds roll in, light flickers inside them. Text: "WHEN NOTHING ELSE WORKS, / CALL FOR A HIGHER POWER." Every bug looks up | Up onto the knees; both arms rise slowly to the sky |
| **1:14.0** | **THUNDER** | Lightning strikes their raised hands; white flash; shock rings | Jolt back with the strike |
| 1:14–1:22 | **Renewed** | The bugs turn scared, tremble and back into the depth; the giant flees | Rise glowing (light-up arm trims at full), stomp, stomp, POWER STANCE |
| 1:22–1:30 | **ZAYNICH** | The Z charges out of the corridor, spinning, and at 1:26.5 **swipes the whole wall** as a blade of light. The bugs shrink and run into the four corners | Watch it come; a big SWEEP with the swipe; run to the front of the Z, face the house |
| 1:30–1:42 | **The kill** | Every arm thrust fires the Z's laser from its core through the performer's hand into a corner bug, which bursts. At 1:41 the Z fires everywhere: ALL CLEAR | Standing in front of the Z: A takes the left corners (right arm), B the right corners (left arm), in turn, then both together. ALL CLEAR: V and a jump |
| 1:42–1:58 | **The dance** (120 BPM) | Light rays behind the Z, pulsing on the beat | Victory routine in front of the Z: punch, V, jump-slam, arm circles, travelling punches, floor sweeps, LIFT, jump |
| 1:58–2:05.5 | **Centre stage** | The Z grows to fill the wall | Walk aside, present the Z with open palms, kneel |
| 2:05.5–2:20 | **The brand reveal** (film 1:37.1–1:50) | The film's Z turns and lands: ZAYNICH · Zidebactam + Cefepime · the tagline | Rise; on the wordmark, A's right arm diagonal up and B's left; hold to the end |

Notes:
- **Big movement.** The fight travels: each performer covers about 2 m side to side and steps into
  every strike, with a bounce on the beat in between. The throws are real: a short jump back, then
  down on one knee. Rehearse the falls with a movement director, on a sprung or padded floor.
- **No lasers or show lighting.** The "lasers" and the lightning are LED graphics. The performers'
  glow after the thunder comes from their costume: light-up arm trims switched to full, on a
  cue from the show track.
- **Laser kills.** Each thrust points at its corner bug, and the beam runs from the Z's centre
  through the hand. The arm must hit the position on the beat: rehearse with the LED running.

## Staging

- **Marks:** A is audience left and B is audience right, each about 4.5 m from centre and 2 m in front
  of the LED. They fight around their marks (about ±1 m), and for the kill and the dance they move to
  about 1.6 m from centre, either side of the Z.
- **Footwork:** a boxer's bounce on the beat between strikes; step into every strike.
- **Facing:** the fight is played to the screen (turned about 150°, a three-quarter back to the
  audience) so the strikes go into the LED. The call, the kill, the dance and the reveal face the house.
- **Light:** no lasers or show lighting. The performers are lit mainly by the LED itself, so they read
  as silhouettes against it. Add one soft, low front wash for the dark passages: the walk-on and the call.
- **Costume:** dark and matte, with light-up trims along the outside of each arm: white-violet for A,
  electric blue for B. Dim during the fight; full after the thunder.
- **The vocabulary:** strikes (jab, cross, hook, uppercut, elbow, kick, slam) for the fight; PUSH,
  SWEEP, LIFT, SPLIT and V for the power moments; the arm thrust for the kill.

## The first version (archive)

The cue sheets for the first version, two performers in front of the whole 110 s film (its fortress
included), are in this file's git history and in `zaynich/stage/choreo.js` / `show.js`.

## Rehearsal notes

- The sync points that must land on the beat: every strike in the fight, the two throws, the
  thunder (1:14.0), the SWEEP with the swipe (1:26.9), each laser thrust and ALL CLEAR.
- The strikes meet bugs that are already flying: the performer hits the spot on the count, wherever
  the bug looks to be.
- The LED graphics follow the hand positions in this previz. If the marks or timings change, the LED
  content is regenerated from `zaynich/stage/story.js`.
- The view is calibrated for the audience centre. Put the director and choreographer there for the
  final run-throughs.
