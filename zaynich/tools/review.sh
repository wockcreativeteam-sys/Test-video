#!/usr/bin/env bash
# Render review stills at half size and tile them into contact sheets.
#   zaynich/tools/review.sh "1,2,3" name
set -euo pipefail
cd "$(dirname "$0")/../.."
D=out/zaynich/stills/$2
rm -rf "$D"; mkdir -p "$D"
GL=llvm LP_NUM_THREADS=4 xvfb-run -a -s "-screen 0 2208x720x24" node zaynich/tools/render.mjs stills --times "$1" --out "$D" --scale 0.5 2>&1 | grep -v "404" | tail -3
n=$(ls $D/*.jpg | wc -l)
ffmpeg -v error -y -pattern_type glob -i "$D/t*.jpg" -vf "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='%{metadata\:none}':fontcolor=white,tile=2x$(( (n+1)/2 )):padding=4" "$D/sheet.jpg" 2>/dev/null || ffmpeg -v error -y -pattern_type glob -i "$D/t*.jpg" -vf "tile=2x$(( (n+1)/2 )):padding=4" "$D/sheet.jpg"
echo "$D/sheet.jpg"
