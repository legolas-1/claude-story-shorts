#!/bin/bash
# Render one video in the Full light: two muted halves, the audio once, joined with ffmpeg, then a contact sheet.
#
#   tools/render.sh <video> <label>        e.g. tools/render.sh 12_receipt v2  ->  out/12_receipt_v2.mp4
#
# A video with src/videos/<video>/blender_set.json goes to tools/threejs_set/render.sh instead (full size always), when
# its .blend is there; without the .blend (the sea train example ships without it) it renders the normal way.
#
# Size (kit-docs 32): test renders are half size (540 x 960) by default; RICKS_SCALE=1 renders the final at full
# size (1080 x 1920). ./ricks render <video> <label> --full sets it.
#
# Disk: needs 3.5 GB free to start; a watchdog stops the render under 1.2 GB (renders fill the disk via swap).
# Prints "EXIT ok <file>" at the end, or "EXIT stopped" / "EXIT failed: ...".
set -u
V=${1:?video, e.g. 12_receipt}; LABEL=${2:?label, e.g. v1}
cd "$(dirname "$0")/.."
[ -d "src/videos/$V" ] || { echo "EXIT failed: no src/videos/$V"; exit 2; }
# a set built in Blender (src/videos/<video>/blender_set.json): three.js renders it with Blender's own materials, always
# at full size (tools/threejs_set/README.md); RICKS_SET_RENDER=0 renders the Remotion scene as before, and so does a
# video whose .blend is not there (RICKS_SET_RENDER=1 insists on the Blender route and stops without it)
SET_CONF=src/videos/$V/blender_set.json
if [ -f "$SET_CONF" ] && [ "${RICKS_SET_RENDER:-1}" != 0 ]; then
  BLEND=$("${PY:-.venv/bin/python}" -I -c 'import json, sys; c = json.load(open(sys.argv[1])); print(c["dir"] + "/" + c["blend"])' "$SET_CONF") || { echo "EXIT failed: cannot read $SET_CONF"; exit 2; }
  if [ -f "$BLEND" ] || [ "${RICKS_SET_RENDER:-}" = 1 ]; then exec tools/threejs_set/render.sh "$V" "$LABEL"; fi
  echo "NOTE: $BLEND is not in this folder, so this render goes the normal way, with flatter light (kit-docs 41)"
fi
export VIDEO=$V REMOTION_LOOK=${REMOTION_LOOK:-full}
SCALE=${RICKS_SCALE:-0.5}
MIN_START_KB=3670016; MIN_RUN_KB=1258291
free_kb() { df -k / | awk 'NR==2{print $4}'; }
[ "$(free_kb)" -ge "$MIN_START_KB" ] || { echo "EXIT failed: only $(( $(free_kb) / 1024 )) MB free, need 3.5 GB"; exit 3; }

OUT=out/${V}_${LABEL}.mp4; TAG=${V}_${LABEL}
A=out/.${TAG}_a.mp4; B=out/.${TAG}_b.mp4; W=out/.${TAG}_audio.wav; L=out/.${TAG}_concat.txt
STOP=out/.${TAG}.stop; DONE=out/.${TAG}.done; BUNDLE=out/.${TAG}_bundle
mkdir -p out; rm -rf "$A" "$B" "$W" "$L" "$STOP" "$DONE" "$BUNDLE"
( while [ ! -e "$DONE" ]; do
    if [ "$(free_kb)" -lt "$MIN_RUN_KB" ]; then
      echo "WATCHDOG: free disk $(( $(free_kb) / 1024 )) MB, stopping render"; touch "$STOP"
      pkill -f "remotion render"; pkill -f "remotion/renderer"; break
    fi
    sleep 10
  done ) &
WD=$!
finish() { touch "$DONE"; kill $WD 2>/dev/null; wait $WD 2>/dev/null; rm -rf "$A" "$B" "$W" "$L" "$BUNDLE" "$DONE"; }
step() { [ -e "$STOP" ] && { echo "EXIT stopped"; finish; exit 1; }; "$@" || { echo "EXIT failed: $*"; finish; exit 1; }; }

# opt-in encode quality for a final (defaults unchanged): RICKS_CRF (e.g. 14) and RICKS_PRESET (e.g. slow, veryslow);
# the pixel format stays Remotion's yuv420p and the fps the engine's
ENC=()
# optional look switches for this render (opt-in): RICKS_EXP=a+b renders with --props exp, e.g. RICKS_EXP=toon22
PROPS=(); [ -n "${RICKS_EXP:-}" ] && PROPS=(--props="{\"exp\":\"$RICKS_EXP\"}")
[ -n "${RICKS_CRF:-}" ] && ENC+=(--crf "$RICKS_CRF")
[ -n "${RICKS_PRESET:-}" ] && ENC+=(--x264-preset "$RICKS_PRESET")
step npx remotion bundle src/index.ts --out-dir "$BUNDLE" --log=error
N=$(npx remotion compositions "$BUNDLE" 2>/dev/null | awk '$1=="Video"{print $4}')
[ -n "$N" ] || { echo "EXIT failed: could not read the length of $V"; finish; exit 1; }
H=$(( N / 2 ))
echo "== $V: $N frames at scale $SCALE, encode ${ENC[*]:-default} ($(awk -v n="$N" 'BEGIN{printf "%.1f", n/30}') s), halves 0-$((H - 1)) and $H-$((N - 1))"
step npx remotion render "$BUNDLE" Video "$A" --codec h264 --concurrency=1 --frames=0-$((H - 1)) --scale="$SCALE" --muted --log=error ${ENC[@]+"${ENC[@]}"} ${PROPS[@]+"${PROPS[@]}"}
step npx remotion render "$BUNDLE" Video "$B" --codec h264 --concurrency=1 --frames=$H-$((N - 1)) --scale="$SCALE" --muted --log=error ${ENC[@]+"${ENC[@]}"} ${PROPS[@]+"${PROPS[@]}"}
step npx remotion render "$BUNDLE" Video "$W" --codec wav --props='{"sound": true}' --concurrency=1 --log=error
# a recording that the scene does not play would give a silent video without a word
if [ -f "public/$V/voice.wav" ] && ffmpeg -hide_banner -i "$W" -af volumedetect -vn -f null - 2>&1 | grep -qE "max_volume: -(9[0-9]|inf)"; then
  echo "NOTE: this video is SILENT: public/$V/voice.wav exists, but AUDIO.voice in src/videos/$V/set.tsx is not '$V/voice.wav'"
fi
printf "file '%s'\nfile '%s'\n" "$(basename "$A")" "$(basename "$B")" > "$L"
step ffmpeg -loglevel error -y -f concat -safe 0 -i "$L" -i "$W" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$OUT"
ROWS=$(( (N / 30 + 12) / 12 ))
step ffmpeg -loglevel error -y -i "$OUT" -vf "fps=1,scale=216:-1,tile=12x$ROWS" -frames:v 1 "out/${TAG}_sheet.png"
finish
"${PY:-.venv/bin/python}" tools/check_light.py "$OUT" || echo "LIGHT: see kit-docs 19 before sending this version"   # reported, the render stays
"${PY:-.venv/bin/python}" tools/check_motion.py "$OUT" || true   # kit-docs 23: how much the picture changes; a measure, not a gate
echo "EXIT ok $OUT"
