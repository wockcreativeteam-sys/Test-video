# ZAYNICH launch: performer cue sheet (two performers)

Every move is tied to a moment in the LED film. The times are **LED film timecode** (seconds from the
first frame of `zaynich_open_the_window_2208x720.mp4`). They are the same beat times the animation
is built on (`zaynich/src/director.js`, `TM`). Rehearse with the film running and a visible
timecode, not with counts.

Previz: `out/zaynich/zaynich_stage_show_two_performers_1080p.mp4`. It runs the whole show (3:52):
pre-show, act 1, act 2 with the countdown, the full film, and the finale.

## The show

| Show time | Section | What happens |
|---|---|---|
| 0:00–0:20 | **Pre-show: ignition** | The performers walk on in the dark. Four heartbeats run across the LED as an ECG line. Their arm circles paint rings of light. A lightning line joins them, then the V hit and a starburst. |
| 0:20–1:03.5 | **Act 1: the invisible enemy** (110 BPM) | The LED is a microscope field full of glowing bacteria. Every PUSH bursts the bacteria where it lands. The SLAM sends a shockwave that clears the screen. The bacteria then come back armoured: strikes clang off them and flash red. The swarm closes in and the screen turns red. Blackout. |
| 1:03.5–1:30 | **Act 2: two forces** | Darkness. A violet light ignites in A's right palm and a blue light in B's left. Their trails paint the LED ("TWO FORCES." / "ONE ANSWER."). Then a **countdown, 5-4-3-2-1**, with a hit on every number. On "1" the two lights fly into the centre of the screen and merge, and the film begins. |
| 1:30–3:20 | **The film** (the anamorphic film, film time 0:00–1:50) | The film plays with a beat layer on top: LED-segment EQ towers in the black margins either side of the 3D frame that pulse at 120 BPM; frame flashes and shock rings on every sync hit; and 3D story words: THEY ADAPT · THEY MULTIPLY · STOP. · TWO FORCES. ONE ANSWER. · THEY BUILD A FORTRESS · CONTACT · BREAKTHROUGH. |
| 3:20–3:52 | **Finale** (120 BPM) | The end card stays on, with rings pulsing behind each performer and hand trails. Claps, the drop, a full unison routine, then the build. The final hit lands at 3:48 with a flash. Fade out. |

The LED content, music and choreography share one clock (`zaynich/stage/show.js`). The LED
graphics follow the performers' hands, so the marks, the walking paths and the timing are fixed.
Rehearse to the show track.

The dancers never stand still unless the story says so: everything below runs on top of a constant
groove (bounce on the beat, weight shift, torso and head). It is strongest in act 1, the film's chaos
and the finale. It drops to zero only for the freeze, the act 1 collapse and the darkness before the
two lights.

### Pre-show (show time)

| Time | LED | A (audience left) | B (audience right) |
|---|---|---|---|
| 0:01–0:06 | Dark, a dim horizon line | Walk on from the wing in six steps to the mark | Same, from the other wing |
| 0:06.9 | — | Turn to the house, head down | Same |
| 0:07.5 · 0:08.4 · 0:09.4 · 0:10.3 | **The heartbeat**: an ECG line, one spike per beat | Both fists pulse into the chest on each beat | Unison |
| 0:12.6–0:16.6 | Hand trails and rings from the body | LIFT, then two big arm circles | Unison |
| 0:17.2 | A lightning line hand to hand | Point at B | Point at A |
| 0:18.3 | Light gathers at the centre | Point at the screen | Point at the screen |
| **0:19.6** | **Starburst and flash** | **Gather, then V, arms up** | **Same** |

### Act 1: the invisible enemy (110 BPM; one count = 0.545 s from 0:20)

| Counts | LED | Both performers (B mirrors A) |
|---|---|---|
| 0–7 | Bacteria fade in ("EVERY DAY, IN EVERY ICU, / A SILENT WAR IS FOUGHT.") | Punch, punch, **lunge PUSH (burst)**, low SWEEP, open, SPLIT |
| 8–16 | Bursts where the hands strike | Travel 2.5 m towards the centre with arm waves; **PUSH on 13 and 15** (B on 14 and 16, in canon) |
| 16–24 | **Shockwave at count 24** clears the screen | SPLIT, LIFT, face the partner, PUSH, **SLAM** |
| 25–31 | "BUT BACTERIA EVOLVE.": armoured, red | PUSH (it fails), knocked back, twice; shield |
| 32–39 | "SOME HAVE LEARNED TO SURVIVE OUR STRONGEST MEDICINES." | Retreat to the mark fighting: SWEEP ×3, PUSH fails, shield |
| 40–48 | "ANTIMICROBIAL RESISTANCE: one of the top global public health threats" | The long resisted PUSH; give ground; go down |
| 50–70 | The swarm closes in; the screen turns red ("WHEN THE LAST LINES OF DEFENCE BEGIN TO FAIL…") | Low shield; one last PUSH fails; reach up; collapse |
| 1:03.5 | Blackout | Still |

### Act 2 and the countdown

| Time | LED | A | B |
|---|---|---|---|
| 1:06.0 / 1:06.8 | A violet point / a blue point | Light in the right palm (light-orb prop) | Light in the left palm |
| 1:07–1:10 | — | Rise | Rise |
| 1:10.6–1:17.8 | Trails | Walk to centre, painting figure-eights | Same |
| 1:18.4–1:23.4 | "TWO FORCES." / "ONE ANSWER." | Reach to B, raise the light, walk back to the mark | Mirror |
| **1:24.0** | **5** | Left arm punches up | Mirror |
| **1:25.2** | **4** | PUSH | Mirror |
| **1:26.4** | **3** | SLAM | Mirror |
| **1:27.6** | **2** | Gather, fists | Mirror |
| **1:28.8** | **1**: the lights leave the hands, fly to the centre and merge | V, arms up (hand off the orb to the wing on the blackout) | Mirror |
| 1:30.0 | The film starts | Relax; ready for the film's opening | Same |

### Finale (120 BPM; one count = 0.5 s from 3:20)

| Counts | Both performers |
|---|---|
| 0–7 | Claps on 2 and 4; step in |
| 8–15 | **The drop**: SPLIT, V, punch, punch, lunge PUSH (burst), SLAM, open |
| 16–32 | Travel to the centre with overhead waves; punches in canon; two arm circles; V |
| 33–47 | Low floor sweeps, LIFT, SPLIT, then back out to frame the logo, punching |
| 48–55 | The build: gather low |
| **56 (3:48)** | **The final hit**: A's right arm diagonal up, B's left arm; hold to the end |

The film cue sheet below is in **film timecode**: show time = film time + 1:30.

## Staging

- **Marks:** A is audience left and B is audience right, each about 4.5 m from centre and 2 m in front
  of the LED. They stand in front of the left and right sides of the LED's frame, not over the
  corridor, so their bodies never cover the characters or the Z.
- **Feet:** shoulder-width apart. Every step is a single short step (about 30 cm), and the performer
  returns to the mark.
- **Facing:**
  - "To the LED" means turned about 115° towards the centre of the screen, so the audience sees a
    three-quarter back or profile silhouette.
  - "Audience" means square to the house.
  - The rod section and the brand reveal are played facing the audience; the rest is played to the
    screen.
- **Light:** no lasers.
  - The performers are lit mainly by the LED itself, so they read as silhouettes against it.
  - Add one soft, low front wash so the arms read in the dark passages: the opening, the freeze, the
    two points of light, and the final dim.
- **Costume:** dark and matte.
  - A thin light line along the outside of each arm helps in the dark passages: white-violet for A,
    electric blue for B, matching the two beams.
  - It is optional, and it is not laser or show lighting.
- **The six actions:** PUSH, PULL, SWEEP, SLAM, SPLIT, LIFT.
  - The four characters get sharp moves.
  - The beams get controlled moves.
  - The Z gets strong, symmetrical moves.
  - The fortress gets heavy, resisted moves.

## Film cue sheet (film timecode)

### 1. Opening: the world comes alive (0:00–0:11.5)

| LED | On screen | A (audience left) | B (audience right) |
|---|---|---|---|
| 0:00 | Dark corridor | Neutral, facing the audience, arms relaxed | Neutral, facing the audience |
| 0:01.6 | Violet pin of light | Turn towards the LED; right hand rises to the chest, palm to the LED (by 0:03.2) | Turn towards the LED; left hand rises, palm up (by 0:03.4) |
| 0:02.8–0:05.6 | The line travels towards us | Hold | Rotate the left wrist outwards (0:04.4–0:05.6) |
| 0:05.2–0:08.6 | Walls and neon light far to near | Slow PUSH: right arm extends (0:04.4–0:07.8) | Extend the left arm to the LED, "inviting it out" (0:06.0–0:07.8) |
| 0:08.7 | Green appears in the distance | Hold | Open the right hand, palm up (0:08.2–0:09.0) |
| 0:09.6–0:10.1 | Green looks around | Short step forward, right foot | Both hands apart, chest level (by 0:09.8) |
| 0:10.4–0:10.85 | Green looks at the audience | Close the right fist and PULL it to the chest | Hold |

### 2. The characters (0:11.5–0:44.2)

| LED | On screen | A | B |
|---|---|---|---|
| 0:11.9 | Green crouches | Compress: knees bend, lean forward, fists at the waist, elbows back (by 0:12.3) | Watch green |
| 0:12.6–0:16.3 | Green charges | Sink deeper as the charge builds (to 0:16.2) | Left hand sweeps across the body (0:12.4–0:14.4); right hand reaches to the screen (0:15.0–0:15.7) |
| 0:16.3 | Green leaps out of the frame | Both fists THRUST forward, step on the right foot (land 0:16.55); fists back to the waist (0:16.9) | Pull the right hand back to the shoulder (0:16.3–0:16.6) |
| **0:17.22** | **Green lands on the ledge** | **STAMP right foot + push both hands down, knees bent** | Small side step to the right; arms slightly extended (by 0:17.7) |
| 0:18.3 | Yellow enters | Straighten; turn the upper body to B (by 0:18.7) | Right hand to shoulder height |
| 0:18.6 | Yellow dart 1 | Right arm extends towards B (by 0:19.4) | Right hand snaps right · back to centre (0:19.0) |
| 0:19.75 | Yellow dart 2 | Hold | Left hand snaps left · back to centre (0:20.1) |
| 0:20.9 | Yellow dart 3 | SWEEP the right arm across the body (0:20.1–0:20.95) | Right, centre, left, centre, faster (0:20.95–0:21.55) |
| 0:21.5–0:22.05 | Yellow circles | Elbows to the ribs; small step back | Hold |
| 0:22.55 | Yellow leaps at us | Hold | Both arms diagonal up and out; wrists rotate out (0:22.85) |
| 0:22.95 | Yellow lands | Hold | Arms arc down, controlled (to 0:23.7) |
| 0:23.2–0:26.4 | Rod slides in | Face the audience, back to the mark (by 0:24.4); arms horizontal to the left (by 0:26.5) | Mirror of A: arms to the right |
| 0:26.9–0:28.3 | Rod stretches | Slowly draw the hands apart, stretching | Mirror of A |
| 0:28.3–0:29.8 | Rod bends into an arc and holds | Hold the stretch | Hold the stretch |
| **0:29.8** | **Rod recoils** | **PULL both fists to the chest, knees bend (0.25 s)** | **Same moment** |
| 0:30.4 | (before the drop) | Hold | Hands together in front of the abdomen |
| 0:31.0 | Round drops from above | Lower both hands towards the floor, knees bend (to 0:31.6) | Hands open into a circle (to 0:31.4), widen as it inflates (0:31.65) |
| **0:31.8** | **Round hits the floor** | **SLAM: push down sharply** | **Knees bend, hands lower** |
| 0:32.15 / 0:32.75 / 0:33.1 | Rebound and bounces | Straighten; hands to chest level (by 0:33.35) | Rise, hands up · down · up |
| 0:34.0 | All four play | Turn to the LED | Turn to the LED |
| 0:34.5–0:42 | Chaos | PUSH 0:34.6 · SWEEP left 0:35.7 · PULL 0:36.8 · PUSH 0:38.0 · STAMP 0:39.15 · SLAM 0:40.0 · neutral 0:42.0 | SWEEP R 0:34.9 · SWEEP L 0:36.1 · arms to the sides 0:37.3 · hands together 0:38.4 · SPLIT 0:39.55 · step right 0:40.7 · back 0:41.7 |
| 0:43.0–0:44.15 | The four gather in front | Face the LED, arms slightly out | Mirror of A |
| **0:44.2** | **Freeze** | **Absolute stillness** | **Absolute stillness** |

### 3. The beams and the Z (0:45.4–1:04.5)

| LED | On screen | A | B |
|---|---|---|---|
| 0:45.4–0:46.0 | Two points of light, then ovals | Right hand rises above the shoulder, palm to the LED | Left hand, mirrored |
| 0:46.8 | The beams launch | Arm extends diagonally towards the centre | Mirror |
| 0:46.8–0:50.4 | The beams travel | Slowly draw the arm down, following the white-violet beam, to the chest | Follow the electric-blue beam |
| 0:50.6–0:51.3 | The beams curve and orbit | Both arms diagonally to the centre | Mirror |
| 0:51.3–0:52.7 | They spiral tighter | Bring the hands together, 30 cm apart, wrists rotating in | Mirror |
| 0:52.7–0:53.6 | They cross twice | PULL both hands to the chest | Mirror |
| **0:53.9** | **Collision: the Z appears** | **SPLIT: arms open sharply, then hold** | **Same, symmetrical** |
| 0:56.0–0:59.2 | The Z turns 360° | Hold | Hold |
| 0:59.3 | The characters react in fear | Arms in to the chest (by 1:00.3) | Right hand in (1:00.0), then the left (1:00.4) |
| 1:01.0 | The Z advances | Step back; palms to the LED (1:01.7); lean back (1:02.3) | Step back; palms to the LED; lean back |
| 1:03.05–1:04.4 | The Z keeps coming | Another small step back; lower the hands | Lower the hands |

### 4. The fortress (1:04.5–1:28.9)

| LED | On screen | A | B |
|---|---|---|---|
| 1:04.5 | Green braces | Feet wide, knees bend, hands low and close together | Hands at the waist |
| **1:06.1** | **Green slams the floor (shockwave)** | **Hands low; hold** | — |
| 1:06.6–1:09.4 | The wall rises: centre, then sides | LIFT: drive the hands up, palms to the LED, knees straightening; shoulder height by 1:09.4 | Right hand up, then the left; extend forward |
| 1:09.6 | Green braces the wall | PUSH both palms; hold | Hold |
| 1:10.0–1:14.0 | Yellow's reinforcement passes | Palms forward: right up and left down, then reverse | SWEEP R · SWEEP L · repeat (one per pass); centre, then open diagonally at the top pass |
| 1:14.0–1:17.2 | Rod binds: horizontal, then upper | Arms to the left, fists; PULL to the chest with a lean back, twice; fists at the waist | Mirror of A (to the right) |
| 1:17.0–1:18.6 | The dome inflates | Hands overhead, palms facing, open into a wide arch; widen as it grows | Mirror: the two arches frame the stage |
| 1:19.0 | Fortress complete | Arms down slowly; face the Z | Same |
| **1:20.5** | **The Z makes contact** | **PUSH hard, knees bent, leaning in; hold** | **PUSH; hold** |
| 1:21.0 / 1:21.5 | Cracks appear and spread | Repair: left hand to the chest and out, right hand lower, push again | SWEEP right; right hand to the chest; left hand out and back, twice; both extended |
| 1:22.5–1:24.0 | The centre vibrates | Elbows give; small step back; push again | Small step back |
| ~1:26.0 | The rod slips at one end, then the other | Arms out, fists, PULL; then release suddenly and let the arms drop; recoil | Same |
| ~1:27.0 | The dome sags | Arms overhead, then down slowly; knees bend, head lowers, hands to the waist | Same, together |
| **1:24.5–1:29** | **Collapse; debris through the frame** | Final PUSH, hold, snap back, step back, drop low and hold | Arms to the sides, together, push, split, step back, drop low and hold |

### 5. The Z takes over and the brand reveal (1:28.9–1:50)

| LED | On screen | A | B |
|---|---|---|---|
| 1:28.9 | Exposed | Low, defeated position | Same |
| 1:29.4–1:31.0 | The characters retreat | Rise slowly, head up, looking at the Z | Same |
| 1:31.35 | The Z advances | Small step back; arms hang | Same |
| 1:35.6 | The Z fills the frame | One final step back, together; stop and look at the Z | Same |
| 1:37–1:40.2 | The corridor dims, far to near | Still | Still |
| 1:40.0–1:41.2 | The Z's final rotation | Right arm diagonal up; left hand at the waist | Left arm diagonal up; right hand at the waist |
| 1:41.6–1:42.4 | | Left hand to chest level, palm to the Z | Right hand, mirrored |
| 1:42.6 | ZAYNICH wordmark | Hold the formation | Hold |
| 1:44.0–1:45.0 | Zidebactam + Cefepime, then the tagline | Lower the hands slowly | Same |
| 1:45.2–1:46.4 | | Face the audience; hold to the end | Same |

## Rehearsal notes

- The bolded rows are the sync points that must land on the frame: green's landing, the rod recoil, the
  round's impact, the freeze, the Z's appearance and the Z's contact. Everything else can be read
  off the screen.
- Do not get ahead of the film. Every move follows a visual event; nothing anticipates it.
- The anamorphic illusion is calibrated for one seat (`zaynich/src/stage.js`, `CAM_D`). Put the
  director and choreographer in that seat for the final run-throughs.
