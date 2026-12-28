#!/bin/bash
# Render a video whose set was built in Blender: the set in three.js with Blender's own materials (no Blender render),
# the people layer in Remotion, laid together by the set's composite.py, joined with the video's audio.
#
#   tools/threejs_set/render.sh <video> <label>     ->  out/<video>_<label>.mp4 and out/<video>_<label>_sheet.png
#
# tools/render.sh hands a video here when src/videos/<video>/blender_set.json exists (README.md in this folder).
# Every version is the final picture: 1080 x 1920 at RICKS_SET_SAMPLES (32) samples a frame (the user's pick,
# 2026-12-21). A label ending in "full" (the Sound node's final) reuses the version it names when the set has not
# changed since, instead of rendering the same picture again.
#
# Steps: export the .blend (dump.py, prep_tex.py, bake_sky.py; kept in out/.set_<video>/ until the .blend or the set's
# scene/*.py change), then per CHUNK frames: three.js set and people layer at the same time, a retry for frames a
# crashed browser missed, composite.py, an H.264 part; temporary frames are deleted after each chunk. A stopped render
# resumes from its finished parts. Free disk is read before every chunk: under MIN_FREE_GIB (6) it stops.
# Prints "EXIT ok <file>" at the end, or "EXIT stopped" / "EXIT failed: ...".
# RICKS_SET_STOP_AFTER=<n> stops after n chunks as the watchdog would (a test of the resume).
#
# The SZ switch (the reference Shorts study, kit-docs 43 section 22 and 45): on when the story's look.ts has
# `export const SZ = true;`, or SZ=1 in the environment; SZ=0 turns it off (tools/sz_switch.sh). It is passed on to
# Blender, the page, the people layer and the composite. With it on, per chunk:
#   the set frames with the page's `sz` options (SZ_QUERY; default the set's set.json "page_sz", else "sz=1";
#   out/<export>/take.json is the set's take, so the page can read the cuts and its camera), the people layer as K sub-frame pictures a frame without captions (RICKS_SZ_SUB, 8;
#   props {"sub": K, "captions": false}, composition frames a x K .. (b + 1) x K - 1), one captions-only pass
#   ({"scene": false}), then the composite: set -> black point -> grade -> vignette -> the mean of the K pictures ->
#   bloom -> lift -> sharpen -> captions (bsk/composite.py). One people-layer bundle serves both passes and is deleted
#   at the end; a bundle's public/ is made of clones of the real files (no 439 MB copy on an APFS disk).
#   Set and people render one after the other (SZ_PARALLEL=1: at the same time, as SZ=0 does); chunks are 50 frames.
# SZ=0 renders the picture as it was before the study ("before"): its own export in out/.set_<video>_sz0, the kept
# <blend>.sz0.blend and data/take.sz0.json when the set has them, `sz=0` to the page and {"sz": 0} to the people layer.
# An export folder holding a file "frozen" is never exported again (out/.set_<video>_sz0 is a copy of the old export).
set -uo pipefail
V=${1:?video, e.g. 22_frozen_station_clock}; LABEL=${2:?label, e.g. v1}
HERE=$(cd "$(dirname "$0")" && pwd); RICKS=$(cd "$HERE/../.." && pwd); cd "$RICKS"
PY=${PY:-$RICKS/.venv/bin/python}; BLENDER=${BLENDER:-blender}
CONF=${RICKS_SET_CONF:-src/videos/$V/blender_set.json}   # RICKS_SET_CONF: a test set's own config (blenderset frames)
[ -f "$CONF" ] || { echo "EXIT failed: no $CONF"; exit 2; }
conf() { "$PY" -I -c "import json,sys; v=json.load(open(sys.argv[1])).get(sys.argv[2], sys.argv[3]); print(' '.join(map(str, v)) if isinstance(v, list) else v)" "$CONF" "$1" "$2"; }
. "$RICKS/tools/sz_switch.sh"; sz_export "$V"   # SZ in the environment, else the story's look.ts `export const SZ = true`, else off
SET=$RICKS/$(conf dir ""); BLEND=$SET/$(conf blend "")
[ "$SZ" = 0 ] && [ -f "${BLEND%.blend}.sz0.blend" ] && BLEND=${BLEND%.blend}.sz0.blend   # the kept "before" set
SCENE=$SET/$(conf scene scene); LAYER=$SET/$(conf layer three); COMP=$SET/$(conf composite scene/composite.py)
PRE=(); for p in $(conf pre ""); do PRE+=(-P "$SET/$p"); done
QUERY=$(conf query ""); QUERY=${QUERY:+&$QUERY}   # extra page options of the set, e.g. "kit=1&snow=0" (the set kit)
# the page's switch: SZ_QUERY carries what the page needs with the switch on; the set names its own in set.json
# "page_sz" (video 23: "sz=1&cam=take", the camera read from the take)
if [ "$SZ" = 1 ] && [ -z "${SZ_QUERY:-}" ]; then
  SZ_QUERY=$("$PY" -I -c "import json,sys; print(json.load(open(sys.argv[1])).get('page_sz') or 'sz=1')" "$SET/set.json" 2>/dev/null)
fi
SZ_QUERY=${SZ_QUERY:-sz=1}
if [ "$SZ" = 1 ]; then QUERY="$QUERY&$SZ_QUERY"; else QUERY="$QUERY&sz=0"; fi
[ -f "$BLEND" ] || { echo "EXIT failed: no Blender set $BLEND ($CONF)"; exit 2; }
[ -f "$HERE/node_modules/three/package.json" ] || { echo "EXIT failed: run npm ci in tools/threejs_set (three, puppeteer-core)"; exit 2; }
[ -f "$COMP" ] || { echo "EXIT failed: no composite script $COMP ($CONF)"; exit 2; }
[ -f "$LAYER/src/index_layer.tsx" ] || { echo "EXIT failed: no people layer $LAYER/src/index_layer.tsx ($CONF)"; exit 2; }
N=${RICKS_SET_SAMPLES:-32}; MIN_FREE_GIB=${MIN_FREE_GIB:-6}
K=${RICKS_SZ_SUB:-8}                                   # SZ: people-layer pictures per frame (the motion blur's samples)
if [ "$SZ" = 1 ]; then CHUNK=${CHUNK:-50}; else CHUNK=${CHUNK:-100}; fi   # SZ: K pictures a frame, so smaller chunks
case "$K" in ''|*[!0-9]*|0|1) echo "EXIT failed: RICKS_SZ_SUB must be a whole number of 2 or more, not '$K'"; exit 2;; esac
export VIDEO=$V REMOTION_LOOK=${REMOTION_LOOK:-full}
CHROME=$(ls "$RICKS"/node_modules/.remotion/chrome-headless-shell/*/*/*/chrome-headless-shell 2>/dev/null | head -1)
ENC="-c:v libx264 -pix_fmt yuv420p -color_range tv -crf 14 -preset slow"
TAG=${V}_${LABEL}; OUT=out/$TAG.mp4; SHEET=out/${TAG}_sheet.png; EXP=$RICKS/out/.set_$V
[ "$SZ" = 0 ] && EXP=${EXP}_sz0                        # the "before" export keeps its own folder: both looks stay on disk
WORK=$RICKS/out/.${TAG}_set; PARTS=$WORK/parts; T=$WORK/tmp; PROFILE=$WORK/chrome
mkdir -p out
quiet() { grep -v "npm warn\|DEPRECAT\|ExperimentalWarning\|GLD_\|require(\|trace-dep" || true; }
free_gib() { df -k / | awk 'NR==2{printf "%.2f", $4/1048576}'; }
need_space() { local g; g=$(free_gib)
  awk -v g="$g" -v m="$MIN_FREE_GIB" 'BEGIN{exit !(g >= m)}' || { echo "WATCHDOG: free disk $g GB, need $MIN_FREE_GIB GB to go on (resume with Retry)"; echo "EXIT stopped"; exit 3; }; }
fail() { echo "EXIT failed: $*"; exit 1; }
# the set's stamp: the .blend and its scene scripts; a change exports again and stops a "full" label reusing a version
stamp() { { stat -f "%m %N" "$BLEND" "$CONF"; ls "$SCENE"/*.py 2>/dev/null | xargs stat -f "%m %N"; ls "$SCENE"/*.json 2>/dev/null | xargs stat -f "%m %N" 2>/dev/null; [ "$SZ" = 1 ] && echo "sz"; } | shasum | cut -c1-16; }
STAMP=$(stamp)

# the Sound node's final: the version it names is already the full picture
if [[ "$LABEL" == *full ]]; then
  BASE=${V}_${LABEL%full}
  if [ -s "out/$BASE.mp4" ] && [ -s "out/${BASE}_sheet.png" ] && [ "$(cat "out/.$BASE.set" 2>/dev/null)" = "$STAMP" ]; then
    cp "out/$BASE.mp4" "$OUT" && cp "out/${BASE}_sheet.png" "$SHEET" && echo "$STAMP" > "out/.$TAG.set"
    echo "== $V: $LABEL reuses $BASE (same set, already 1080 x 1920 at $N samples)"; echo "EXIT ok $OUT"; exit 0
  fi
fi
need_space

# 1. the export (about a minute), kept while the set is unchanged. A file "frozen" in the export folder keeps that
# export whatever changed since (the "before" export: a copy of the export made before the study's look went in)
if [ ! -f "$EXP/frozen" ] && [ "$(cat "$EXP/stamp" 2>/dev/null)" != "$STAMP" ]; then
  echo "== export $BLEND"
  TOTAL=$(conf frames "")   # "frames": [first, last] in the config, else the .blend's own range
  [ -n "$TOTAL" ] || TOTAL=$("$BLENDER" -b "$BLEND" --python-expr "import bpy; s=bpy.context.scene; print('FRAMES', s.frame_start, s.frame_end)" 2>/dev/null | awk '$1=="FRAMES"{print $2, $3}')
  [ -n "$TOTAL" ] || fail "could not read the frame range of $BLEND"
  read -r F0 F1 <<< "$TOTAL"
  rm -rf "$EXP"; mkdir -p "$EXP"
  "$BLENDER" -b "$BLEND" -Y ${PRE[@]+"${PRE[@]}"} -P "$HERE/dump.py" -- "$EXP" "$F0" "$F1" "$SCENE" 2>&1 | grep "^D \|Error\|Traceback" || true
  [ -s "$EXP/scene.json" ] || fail "dump.py wrote no scene.json"
  "$BLENDER" -b "$BLEND" -Y ${PRE[@]+"${PRE[@]}"} -P "$HERE/bake_sky.py" -- "$EXP" 2>&1 | grep "Error\|Traceback" || true
  [ -s "$EXP/sky_camera.exr" ] && [ -s "$EXP/sky_light.exr" ] || fail "bake_sky.py wrote no sky"
  "$PY" -I "$HERE/prep_tex.py" "$EXP" || fail "prep_tex.py"
  echo "$STAMP" > "$EXP/stamp"
fi
# SZ: the take next to the export (the page reads /data/take.json for the cuts and, with cam=take, the camera)
if [ "$SZ" = 1 ] && [ -f "$SET/data/take.json" ] && ! cmp -s "$SET/data/take.json" "$EXP/take.json"; then
  cp "$SET/data/take.json" "$EXP/take.json" || fail "could not copy the take to $EXP"
fi
[ "${RICKS_SET_EXPORT_ONLY:-0}" = 1 ] && { echo "EXIT ok $EXP"; exit 0; }   # blenderset frames: the export only
read -r FIRST LAST <<< "$("$PY" -I -c "import json,sys; f=json.load(open(sys.argv[1]))['frames']; print(f[0]['f'], f[-1]['f'])" "$EXP/scene.json")"
[ -n "${RICKS_SET_FRAMES:-}" ] && { FIRST=${RICKS_SET_FRAMES%-*}; LAST=${RICKS_SET_FRAMES#*-}; }   # a test of a few frames, e.g. 380-389

# 2. the audio and the people layer's bundle, once per render. Remotion copies public/ (439 MB) into a bundle: here
# the bundle is made with an empty public folder and gets clones of the real files instead (APFS: no disk, a second;
# a plain copy on another file system). The video's bundle is deleted before the people layer's is made, and that
# one bundle serves every people and captions pass of the render.
mkdir -p "$PARTS" "$WORK/empty_public"
with_public() {   # with_public <bundle dir> <public dir>: the bundle's public/ = the real files; .public_ok marks it whole
  [ -s "$1/index.html" ] || return 1
  rmdir "$1/public" 2>/dev/null
  [ -e "$1/public" ] && rm -rf "$1/public"
  # -L: the files themselves, also where public is a link to another folder (a private copy of the kit)
  cp -cRL "$2/" "$1/public" 2>/dev/null || { rm -rf "$1/public"; cp -RL "$2/" "$1/public"; } || return 1
  [ -d "$1/public" ] && [ ! -L "$1/public" ] || return 1
  : > "$1/.public_ok"
}
SZP=(); [ "$SZ" = 0 ] && SZP=(--props='{"sz":0}')       # SZ=0: the engine's own switch off (src/engine/look/sz.ts)
# (private copy, 2026-12-24) RICKS_SET_KEEP=<dir>: test frames of one batch share the audio and the people layer's bundle
# (a bundle without the cache takes about 2 minutes; the source does not change inside a batch)
KEEP=${RICKS_SET_KEEP:-}
if [ -n "$KEEP" ] && [ -f "$KEEP/layer_bundle/.public_ok" ] && [ -s "$KEEP/audio.wav" ]; then
  mkdir -p "$WORK" && rm -rf "$WORK/layer_bundle" && mv "$KEEP/layer_bundle" "$WORK/layer_bundle" && mv "$KEEP/audio.wav" "$WORK/audio.wav"
fi
W=$WORK/audio.wav
if [ ! -s "$W" ]; then
  npx remotion bundle src/index.ts --out-dir "$WORK/video_bundle" --public-dir "$WORK/empty_public" --bundle-cache=false --log=error 2>&1 | quiet
  with_public "$WORK/video_bundle" "$RICKS/public" || fail "video bundle"
  # props "sound": the sound alone, without the 3D scene (src/engine/render/Video.tsx): all 2400 frames of video 23 then
  # need 9 MB of temporary files and 0.8 GB of memory. The numbers below are from before that switch.
  # the sound of the frames rendered, no more: Remotion lays every sound of the range out as PCM in the temporary
  # folder first. All 1635 frames of video 23 took 5.3 GB there (2026-12-23: free disk 5.6 -> 0.2 GB in a minute);
  # frames 56-58 take a few MB. Free disk is watched while it runs: under AUDIO_FLOOR_GIB (1.5) the sound is stopped.
  # One browser tab (RICKS_AUDIO_CONC): with Remotion's own count the system added a 1 GB swap file during the sound
  # of frames 0-299, with one tab it did not, and the sound took 20 s instead of 30 s (one run each, 2026-12-23).
  ( npx remotion render "$WORK/video_bundle" Video "$W" --codec wav --props='{"sound": true}' --frames="$FIRST-$LAST" --concurrency="${RICKS_AUDIO_CONC:-1}" --log=error 2>&1 | quiet ) &
  AP=$!
  while kill -0 "$AP" 2>/dev/null; do
    if awk -v g="$(free_gib)" -v m="${AUDIO_FLOOR_GIB:-1.5}" 'BEGIN{exit !(g < m)}'; then
      pkill -f -- "$WORK/video_bundle" 2>/dev/null; kill "$AP" 2>/dev/null; wait "$AP" 2>/dev/null
      rm -rf "$WORK/video_bundle" "$W"
      echo "WATCHDOG: free disk fell to $(free_gib) GB while the sound of frames $FIRST-$LAST was rendered (all 1635 frames of video 23 needed 5.3 GB)"
      echo "EXIT stopped"; exit 3
    fi
    sleep 1
  done
  wait "$AP" 2>/dev/null
  rm -rf "$WORK/video_bundle"; [ -s "$W" ] || fail "audio"
fi
B=$WORK/layer_bundle
if [ ! -f "$B/.public_ok" ]; then   # (a bundle without the mark was stopped half-way: made again)
  rm -rf "$B"
  (cd "$LAYER" && npx remotion bundle src/index_layer.tsx --out-dir "$B" --config remotion.config.ts --public-dir "$WORK/empty_public" --bundle-cache=false --log=error 2>&1 | quiet)
  with_public "$B" "$LAYER/public" || fail "people layer bundle"
fi
layer() {   # layer <out dir> <first-last composition frames> [--props=...]: pictures of the people layer's composition
  local out=$1 range=$2; shift 2
  (cd "$LAYER" && npx remotion render "$B" Layer "$out" --sequence --frames="$range" --image-format=png --scale=1 --concurrency="${SZ_LAYER_CONC:-1}" --timeout=240000 --config remotion.config.ts --browser-executable="$CHROME" --log=error "$@" 2>&1 | quiet)
}
if [ "$SZ" = 1 ]; then
  # the people layer must know the sub-frame prop: with it the composition is TOTAL x K frames long. Without this
  # check an older layer would hand back whole frames a x K .. under the sub-frame names.
  TOTAL=$("$PY" -I -c "import json,sys; print(json.load(open(sys.argv[1]))['total'])" "$SET/data/take.json") || fail "no take total in $SET/data/take.json"
  comps=$(cd "$LAYER" && npx remotion compositions "$B" --props="{\"sub\":$K,\"captions\":false,\"sz\":1}" --config remotion.config.ts --browser-executable="$CHROME" --log=info 2>&1 | quiet | grep -E "(^|[^[:alnum:]_])Layer([^[:alnum:]_]|$)" | head -1)
  if [ -n "$comps" ]; then
    echo "$comps" | grep -qE "(^|[^0-9])$(( TOTAL * K ))([^0-9]|$)" || fail "the people layer is not $TOTAL x $K frames long with the sub prop: $comps"
  elif grep -qiw "sub" "$LAYER/src/index_layer.tsx" 2>/dev/null; then
    echo "note: could not read the Layer composition's length; the layer's code has the sub prop, going on"
  else
    fail "the people layer has no sub-frame prop ($LAYER/src/index_layer.tsx)"
  fi
fi

# 3. chunks
missing() {   # frames of a..b without a set picture (the diagram's "paper" frames are not rendered)
  "$PY" -I -c "
import json, os, sys
a, b, d = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
fr = json.load(open(sys.argv[1]))['frames']
print(','.join(str(f['f']) for f in fr if a <= f['f'] <= b and f.get('place') != 'diagram' and not os.path.exists(os.path.join(d, 'f%05d.jpg' % f['f']))))" "$EXP/scene.json" "$1" "$2" "$3"; }
t_all=$(date +%s)
echo "== $V $LABEL: frames $FIRST-$LAST, 1080 x 1920, $N samples, chunks of $CHUNK$([ "$SZ" = 1 ] && echo ", sz: $K people pictures a frame, page $SZ_QUERY" || echo ", sz off")"
TAKE=(); [ "$SZ" = 1 ] && [ -f "$EXP/take.json" ] && TAKE=(--take "$EXP/take.json")   # served as /data/take.json
set_frames() {   # set_frames <frames> <log, appended>: the three.js set pictures into $T/bg
  (node "$HERE/render.mjs" --data "$EXP" --out "$T/bg" --profile "$PROFILE" ${TAKE[@]+"${TAKE[@]}"} --query "frames=$1&n=$N$QUERY" 2>&1 | grep -E "renderMs|rror" | tr -d '\n') >> "$2"
}
pattern() {   # pattern <dir>: the printf pattern of Remotion's picture names there (element-%0Nd.png)
  local first num; first=$(ls "$1" | head -1); num=${first#element-}; num=${num%.png}; echo "element-%0${#num}d.png"
}
for a in $(seq "$FIRST" "$CHUNK" "$LAST"); do
  b=$(( a + CHUNK - 1 )); [ "$b" -gt "$LAST" ] && b=$LAST
  part=$PARTS/p$(printf %05d "$a").mp4; [ -s "$part" ] && continue
  need_space; t0=$(date +%s); rm -rf "$T"; mkdir -p "$T/bg" "$T/layer" "$T/f"
  if [ "$SZ" = 1 ]; then
    mkdir -p "$T/caps"
    if [ "${SZ_PARALLEL:-0}" = 1 ]; then set_frames "$a-$b" "$T/three.log" & P3=$!; else set_frames "$a-$b" "$T/three.log"; P3=; fi
    layer "$T/layer" "$(( a * K ))-$(( (b + 1) * K - 1 ))" --props="{\"sub\":$K,\"captions\":false,\"sz\":1}"
    layer "$T/caps" "$a-$b" --props='{"scene":false,"sz":1}'
    [ -n "$P3" ] && wait "$P3"
  else
    set_frames "$a-$b" "$T/three.log" &
    P3=$!
    layer "$T/layer" "$a-$b" ${SZP[@]+"${SZP[@]}"}
    wait $P3
  fi
  for try in 1 2 3; do   # a crashed browser: render the frames it did not finish
    miss=$(missing "$a" "$b" "$T/bg"); [ -z "$miss" ] && break
    echo "retry $try: $(echo "$miss" | tr ',' '\n' | wc -l | tr -d ' ') frames"
    pkill -f -- "--user-data-dir=$PROFILE" 2>/dev/null; sleep 2
    set_frames "$miss" "$T/three.log"
  done
  [ -z "$(missing "$a" "$b" "$T/bg")" ] || fail "three.js frames of $a-$b missing after 3 retries: $(cat "$T/three.log" | tail -c 300)"
  frames=$(seq -s, "$a" "$b" | sed 's/,$//')
  if [ "$SZ" = 1 ]; then
    [ "$(ls "$T/layer" | wc -l)" -ge $(( (b - a + 1) * K )) ] || fail "people layer $a-$b incomplete: $(ls "$T/layer" | wc -l | tr -d ' ') of $(( (b - a + 1) * K )) sub-frame pictures"
    [ "$(ls "$T/caps" | wc -l)" -ge $(( b - a + 1 )) ] || fail "captions $a-$b incomplete"
    "$PY" -I "$COMP" "$T/bg" "$T/layer" "$T/f" --layer-name "$(pattern "$T/layer")" --sub "$K" --captions "$T/caps" --captions-name "$(pattern "$T/caps")" --frames "$frames" >/dev/null || fail "composite $a-$b"
  else
    [ "$(ls "$T/layer" | wc -l)" -ge $(( b - a + 1 )) ] || fail "people layer $a-$b incomplete"
    "$PY" -I "$COMP" "$T/bg" "$T/layer" "$T/f" --layer-name "$(pattern "$T/layer")" --frames "$frames" >/dev/null || fail "composite $a-$b"
  fi
  ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$T/f/f%05d.jpg" -vf "scale=in_range=pc:out_range=tv" $ENC "$part.tmp.mp4" && mv "$part.tmp.mp4" "$part" || fail "encode $a-$b"
  echo "chunk $a-$b: $(( $(date +%s) - t0 )) s ($(cat "$T/three.log"))"
  rm -rf "$T"; CHUNKS_DONE=$(( ${CHUNKS_DONE:-0} + 1 ))
  if [ -n "${RICKS_SET_STOP_AFTER:-}" ] && [ "$CHUNKS_DONE" -ge "$RICKS_SET_STOP_AFTER" ] && [ "$b" -lt "$LAST" ]; then
    echo "stopped after $CHUNKS_DONE chunk(s) (RICKS_SET_STOP_AFTER)"; echo "EXIT stopped"; exit 3
  fi
done

# 4. join with the audio, sheet, the kit's measures
ls "$PARTS"/p*.mp4 | sed "s|^|file '|; s|$|'|" > "$WORK/parts.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$WORK/parts.txt" -i "$W" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k $([ -z "$KEEP" ] && echo -shortest) -movflags +faststart "$OUT" || fail "join"
NF=$(( LAST - FIRST + 1 )); ROWS=$(( (NF / 30 + 12) / 12 ))
ffmpeg -v error -y -i "$OUT" -vf "fps=1,scale=216:-1,tile=12x$ROWS" -frames:v 1 "$SHEET" || fail "sheet"
echo "$STAMP" > "out/.$TAG.set"
if [ -n "$KEEP" ]; then mkdir -p "$KEEP" && rm -rf "$KEEP/layer_bundle" && mv "$WORK/layer_bundle" "$KEEP/layer_bundle" && mv "$W" "$KEEP/audio.wav"; fi
rm -rf "$WORK"
echo "== $V $LABEL: $(( $(date +%s) - t_all )) s"
"$PY" tools/check_light.py "$OUT" || echo "LIGHT: see kit-docs 19 before sending this version"   # reported, the render stays
"$PY" tools/check_motion.py "$OUT" || true
[ "$SZ" = 1 ] && { "$PY" -I tools/check_sz.py frame "$OUT" || true; }   # the study's measures on the finished clip, reported
echo "EXIT ok $OUT"
