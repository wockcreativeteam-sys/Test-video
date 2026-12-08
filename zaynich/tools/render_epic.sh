#!/usr/bin/env bash
# HUMANITY WINS: renders the LED content (2208x720 @ 24 fps, 162 s) and the stage previz (1920x1080) with the score.
# Usage: render_epic.sh led | stage | all   (the stage page leaks memory per frame: keep its chunks short)
set -euo pipefail
cd "$(dirname "$0")/../.."
WORKERS="${WORKERS:-3}"
TMP=out/zaynich/epic_chunks; LEDDIR=out/zaynich/epic_led
mkdir -p "$TMP" "$LEDDIR"
FR=$((162 * 24))
chunks() { # page size prefix nch
  local PER=$(( (FR + $4 - 1) / $4 ))
  for c in $(seq 0 $(($4 - 1))); do
    a=$(python3 -c "print(f'{$c * $PER / 24:.5f}')"); b=$(python3 -c "print(f'{min($FR, ($c + 1) * $PER) / 24:.5f}')")
    echo "$c $a $b"
  done | xargs -P "$WORKERS" -L 1 sh -c 'GL=llvm LP_NUM_THREADS=2 xvfb-run -a -s "-screen 0 '$2'x24" node zaynich/tools/render.mjs video --page '$1' --size '$2' --from "$1" --to "$2" --out "'$TMP'/'$3'_$0.mkv" --crf 14 --preset fast > "'$TMP'/log_'$3'_$0.txt" 2>&1 && echo "'$3' chunk $0 done" || echo "'$3' chunk $0 FAILED"'
  for c in $(seq 0 $(($4 - 1))); do echo "file '$(pwd)/$TMP/$3_$c.mkv'"; done > "$TMP/list_$3.txt"
}
if [ "$1" = ledchunks ]; then chunks /zaynich/epic/index.html 2208x720 led 9; echo LEDCHUNKS_DONE; exit 0; fi
if [ "$1" = led ] || [ "$1" = all ]; then
  [ -n "${SKIP_VIDEO:-}" ] || chunks /zaynich/epic/index.html 2208x720 led 9
  for c in $(seq 0 8); do echo "file '$(pwd)/$TMP/led_$c.mkv'"; done > "$TMP/list_led.txt"
  [ -s zaynich/audio/epic_mix.wav ] || python3 -I zaynich/audio/epic.py zaynich/audio/
  ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list_led.txt" -c:v copy "$TMP/led_master.mkv"
  ffmpeg -v error -y -i "$TMP/led_master.mkv" -vf scale=1472:480:flags=lanczos -q:v 3 -start_number 0 "$LEDDIR/f%05d.jpg"
  ffmpeg -v error -y -i "$TMP/led_master.mkv" -i zaynich/audio/epic_mix.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 22 \
    -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart out/zaynich/zaynich_humanity_wins_led_2208x720.mp4
  echo LED_DONE
fi
if [ "$1" = stage ] || [ "$1" = all ]; then
  [ -n "${SKIP_VIDEO:-}" ] || chunks /zaynich/stage/epic.html 1920x1080 stage 18
  for c in $(seq 0 17); do echo "file '$(pwd)/$TMP/stage_$c.mkv'"; done > "$TMP/list_stage.txt"
  ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list_stage.txt" -i zaynich/audio/epic_mix.wav -map 0:v -map 1:a \
    -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart \
    out/zaynich/zaynich_humanity_wins_stage_previz_1080p.mp4
  echo STAGE_DONE
fi
