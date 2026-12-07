#!/usr/bin/env bash
# Render the ZAYNICH film: sound, picture chunks on a worker pool (Chromium on Xvfb, ANGLE -> Mesa
# llvmpipe), then mux.   CHUNKS="3 4" re-renders some chunks; SKIP_AUDIO=1 keeps zaynich/audio/mix.wav.
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="${OUT:-out/zaynich/zaynich_open_the_window_2208x720_master.mp4}"
WORKERS="${WORKERS:-3}"
TMP="${CHUNK_DIR:-out/zaynich/chunks}"
export TMP
FPS=24
NCH=12
PER=220 # 12 x 220 = 2640 frames = 110 s @ 24 fps
mkdir -p "$TMP" "$(dirname "$OUT")"
if [ -z "${SKIP_AUDIO:-}" ]; then
  node zaynich/tools/export_cues.mjs
  python3 -I zaynich/audio/sound.py zaynich/audio/cues.json zaynich/audio/ > "$TMP/audio_log.txt"
fi
CH="${CHUNKS:-$(seq -s ' ' 0 $((NCH - 1)))}"
for c in $CH; do
  a=$(python3 -c "print(f'{$c * $PER / $FPS:.5f}')")
  b=$(python3 -c "print(f'{($c + 1) * $PER / $FPS:.5f}')")
  echo "$c $a $b"
done | xargs -r -P "$WORKERS" -L 1 sh -c 'GL=llvm LP_NUM_THREADS=2 xvfb-run -a -s "-screen 0 2208x720x24" node zaynich/tools/render.mjs video --from "$1" --to "$2" --out "$TMP/chunk_$0.mkv" --crf 12 --preset fast > "$TMP/log_$0.txt" 2>&1 && echo "chunk $0 done" || echo "chunk $0 FAILED"'
for c in $(seq 0 $((NCH - 1))); do [ -s "$TMP/chunk_$c.mkv" ] || { echo "missing chunk $c"; exit 1; }; done
for c in $(seq 0 $((NCH - 1))); do echo "file '$(pwd)/$TMP/chunk_$c.mkv'"; done > "$TMP/list.txt"
AUDIO=zaynich/audio/mix.wav
ffmpeg -y -loglevel error -f concat -safe 0 -i "$TMP/list.txt" -i "$AUDIO" \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 14 -tune animation -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT"
WEB="${OUT%_master.mp4}.mp4"
ffmpeg -y -loglevel error -i "$OUT" -c:v libx264 -preset slow -b:v 9000k -pass 1 -passlogfile "$TMP/2pass" -an -f mp4 /dev/null
ffmpeg -y -loglevel error -i "$OUT" -c:v libx264 -preset slow -b:v 9000k -pass 2 -passlogfile "$TMP/2pass" -c:a aac -b:a 256k -movflags +faststart "$WEB"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact "$WEB"
ls -la "$OUT" "$WEB"
echo RENDER_ALL_DONE
