#!/usr/bin/env bash
# Stage previz (two performers + the film on the LED), 1920x1080 @ 24 fps, with the film's sound.
# Needs the film master (zaynich/tools/render_all.sh) and zaynich/audio/mix.wav.
set -euo pipefail
cd "$(dirname "$0")/../.."
MASTER=out/zaynich/zaynich_open_the_window_2208x720_master.mp4
LEDDIR=out/zaynich/stage_led
TMP=out/zaynich/stage_chunks
OUT=out/zaynich/zaynich_stage_previz_two_performers_1080p.mp4
WORKERS="${WORKERS:-3}"
mkdir -p "$LEDDIR" "$TMP"
if [ ! -s "$LEDDIR/f02639.jpg" ] || [ "$MASTER" -nt "$LEDDIR/f00000.jpg" ]; then
  ffmpeg -v error -y -i "$MASTER" -vf scale=1472:480:flags=lanczos -q:v 3 -start_number 0 "$LEDDIR/f%05d.jpg"
fi
# sample = film 0-64.5 s + 88.9-110 s = 85.6 s = 2054 frames
FR=2054; NCH=6; PER=$(( (FR + NCH - 1) / NCH ))
for c in $(seq 0 $((NCH - 1))); do
  a=$(python3 -c "print(f'{$c * $PER / 24:.5f}')"); b=$(python3 -c "print(f'{min($FR, ($c + 1) * $PER) / 24:.5f}')")
  echo "$c $a $b"
done | xargs -P "$WORKERS" -L 1 sh -c 'GL=llvm LP_NUM_THREADS=2 xvfb-run -a -s "-screen 0 1920x1080x24" node zaynich/tools/render.mjs video --page /zaynich/stage/index.html --size 1920x1080 --from "$1" --to "$2" --out "'$TMP'/chunk_$0.mkv" --crf 14 --preset fast > "'$TMP'/log_$0.txt" 2>&1 && echo "chunk $0 done" || echo "chunk $0 FAILED"'
for c in $(seq 0 $((NCH - 1))); do echo "file '$(pwd)/$TMP/chunk_$c.mkv'"; done > "$TMP/list.txt"
# sound: the film's mix over the same two segments, dipped at the join
ffmpeg -v error -y -i zaynich/audio/mix.wav -filter_complex \
  "[0:a]atrim=0:64.5,asetpts=PTS-STARTPTS,afade=t=out:st=64.05:d=0.45[a];[0:a]atrim=88.9:110,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.45[b];[a][b]concat=n=2:v=0:a=1[o]" \
  -map "[o]" "$TMP/audio.wav"
ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -i "$TMP/audio.wav" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration,size -of compact "$OUT"
echo STAGE_DONE
