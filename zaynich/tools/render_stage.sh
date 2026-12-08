#!/usr/bin/env bash
# The full stage show previz (pre-show, act 1, act 2 + countdown, the film, finale): 1920x1080 @ 24 fps,
# 232 s, with the show's sound (zaynich/audio/show.py -> zaynich/audio/show_mix.wav).
# Needs the film master (zaynich/tools/render_all.sh) and zaynich/audio/mix.wav.
set -euo pipefail
cd "$(dirname "$0")/../.."
MASTER=out/zaynich/zaynich_open_the_window_2208x720_master.mp4
LEDDIR=out/zaynich/stage_led
TMP=out/zaynich/stage_chunks
OUT=out/zaynich/zaynich_stage_show_two_performers_1080p.mp4
WORKERS="${WORKERS:-3}"
mkdir -p "$LEDDIR" "$TMP"
if [ ! -s "$LEDDIR/f02639.jpg" ] || [ "$MASTER" -nt "$LEDDIR/f00000.jpg" ]; then
  ffmpeg -v error -y -i "$MASTER" -vf scale=1472:480:flags=lanczos -q:v 3 -start_number 0 "$LEDDIR/f%05d.jpg"
fi
FR=$((232 * 24)); NCH=12; PER=$(( (FR + NCH - 1) / NCH ))
if [ -z "${SKIP_VIDEO:-}" ]; then
for c in $(seq 0 $((NCH - 1))); do
  a=$(python3 -c "print(f'{$c * $PER / 24:.5f}')"); b=$(python3 -c "print(f'{min($FR, ($c + 1) * $PER) / 24:.5f}')")
  echo "$c $a $b"
done | xargs -P "$WORKERS" -L 1 sh -c 'GL=llvm LP_NUM_THREADS=2 xvfb-run -a -s "-screen 0 1920x1080x24" node zaynich/tools/render.mjs video --page /zaynich/stage/index.html --size 1920x1080 --from "$1" --to "$2" --out "'$TMP'/show_$0.mkv" --crf 14 --preset fast > "'$TMP'/log_$0.txt" 2>&1 && echo "chunk $0 done" || echo "chunk $0 FAILED"'
fi
for c in $(seq 0 $((NCH - 1))); do echo "file '$(pwd)/$TMP/show_$c.mkv'"; done > "$TMP/list.txt"
python3 -I zaynich/audio/show.py zaynich/audio/mix.wav zaynich/audio/
ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -i zaynich/audio/show_mix.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration,size -of compact "$OUT"
echo STAGE_DONE
