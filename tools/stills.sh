#!/bin/bash
# Render checkpoint stills of one video from a single bundle and tile them into a contact sheet.
# usage: VIDEO=02_pudding tools/stills.sh <outdir> <frames comma> [comp=Preview]
set -e
OUT=$1; FR=$2; C=${3:-Preview}; B=$(mktemp -d)/bundle
mkdir -p "$OUT"
npx remotion bundle src/index.ts --out-dir "$B" >/dev/null 2>&1 || { npx remotion bundle src/index.ts --out-dir "$B" 2>&1 | grep -i error | head; exit 1; }
for fr in ${FR//,/ }; do
  npx remotion still "$B" "$C" "$OUT/f$(printf %04d $fr).jpg" --frame=$fr --timeout=240000 2>&1 | grep -iE "error" | head -3 || true
done
rm -rf "$(dirname "$B")"
ffmpeg -v error -y -pattern_type glob -i "$OUT/f*.jpg" -vf "scale=270:480,tile=7x2" -frames:v 1 "$OUT/sheet.jpg"
echo "sheet: $OUT/sheet.jpg"
