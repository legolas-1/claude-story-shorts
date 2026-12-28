#!/bin/bash
# Tile chosen frames of an mp4, or the jpg/png files of a folder, into ONE downscaled contact sheet an agent can read
# for ~1.6k tokens instead of reading many full-size pictures (each full read stays in context for every later call).
#
# usage: tools/sheet.sh <mp4 | folder | file,file,...> <out.jpg> [frames or seconds] [cols=4] [tile_w=270]
#   mp4:    third argument = frame numbers "0,45,128" (30 fps), or seconds with an s suffix "1.5s,4s"; none = 12 evenly spaced
#   folder: third argument = a glob pattern inside it ("f00*.jpg"); none = all jpg/png, sorted
# Tiles keep the aspect ratio (height from the first picture), get the frame number as a label when ffmpeg has drawtext,
# and the sheet is capped at 1568 px on the long side (the size the image reader keeps anyway).
set -e
SRC=${1:?source}; OUT=${2:?out.jpg}; SEL=${3:-}; COLS=${4:-4}; TW=${5:-270}
TMPD=$(mktemp -d); trap 'rm -rf "$TMPD"' EXIT
FILES=()
if [ -f "$SRC" ] && [[ "$SRC" == *.mp4 || "$SRC" == *.mov || "$SRC" == *.webm ]]; then
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$SRC"); FPS=30
  if [ -z "$SEL" ]; then
    SEL=$(awk -v d="$DUR" 'BEGIN{for(i=0;i<12;i++) printf "%s%.2fs", (i?",":""), d*(i+0.5)/12}')
  fi
  n=0
  for s in ${SEL//,/ }; do
    if [[ "$s" == *s ]]; then t=${s%s}; else t=$(awk -v f="$s" -v p=$FPS 'BEGIN{printf "%.3f", f/p}'); fi
    o="$TMPD/$(printf %03d $n)_${s}.jpg"
    ffmpeg -v error -y -ss "$t" -i "$SRC" -frames:v 1 -q:v 3 "$o" && FILES+=("$o"); n=$((n+1))
  done
elif [ -d "$SRC" ]; then
  while IFS= read -r f; do FILES+=("$f"); done < <(ls "$SRC"/${SEL:-*} 2>/dev/null | grep -iE '\.(jpg|jpeg|png)$' | grep -v 'sheet' | sort)
else
  IFS=, read -ra FILES <<< "$SRC"
fi
N=${#FILES[@]}; [ "$N" -gt 0 ] || { echo "no pictures"; exit 1; }
ROWS=$(( (N + COLS - 1) / COLS ))
# tile height from the first picture's aspect
read W H < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "${FILES[0]}" | tr x ' ')
TH=$(( TW * H / W / 2 * 2 ))
ARGS=(); i=0; FIL=""
for f in "${FILES[@]}"; do ARGS+=(-i "$f"); FIL+="[$i:v]scale=$TW:$TH:force_original_aspect_ratio=decrease,pad=$TW:$TH:(ow-iw)/2:(oh-ih)/2[v$i];"; i=$((i+1)); done
IN=""; for ((j=0;j<N;j++)); do IN+="[v$j]"; done
LAY=""; for ((j=0;j<N;j++)); do LAY+="$(( (j%COLS)*TW ))_$(( (j/COLS)*TH ))"; if [ $j -lt $((N-1)) ]; then LAY+="|"; fi; done
FIL+="${IN}xstack=inputs=$N:layout=$LAY:fill=black,scale='if(gt(iw,ih),min(iw,1568),-2)':'if(gt(iw,ih),-2,min(ih,1568))'"
ffmpeg -v error -y "${ARGS[@]}" -filter_complex "$FIL" -frames:v 1 -q:v 4 "$OUT"
echo "sheet: $OUT ($N tiles, ${COLS}x${ROWS}, $(du -k "$OUT" | cut -f1) KB)"
ls_names=""; for f in "${FILES[@]}"; do ls_names+="$(basename "$f" | sed -E 's/^[0-9]{3}_//; s/\.(jpg|png)$//') "; done; echo "order: $ls_names"
