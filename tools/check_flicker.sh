#!/usr/bin/env bash
# Flicker gate (2026-12-08). Renders 20-frame windows of a video twice: as the video is made, and with converged ink
# lines (exp inkss=2+inkjit=16 = lines worked out at 2x and averaged over 16 sub-pixel shifted renders). Then
# tools/check_flicker.py scores both and flags only flicker the reference does not have: the aliasing the render adds
# (lines that step, stair steps that crawl, edges that switch on and off).
#
#   tools/check_flicker.sh <video> [first-frame ...]     e.g. tools/check_flicker.sh 05_martian 140 350 500
#   no frames: 6 windows spread over the video
#
# Pass: every window under +10 % flicker over the reference and no tile flagged. Exit 1 on a failed window.
# Disk: ~120 MB per window while it runs (PNG frames), removed after each window.
set -euo pipefail
V=${1:?video name, e.g. 05_martian}; shift
# --exp=a+b: render the checked frames with look switches (diagnosis, e.g. --exp=nosmap); --ref-exp=... the same for the ref
while [ $# -gt 0 ]; do case $1 in --exp=*) MADE_EXP=${1#--exp=}; shift ;; --ref-exp=*) REF_EXP=${1#--ref-exp=}; shift ;; *) break ;; esac; done
cd "$(dirname "$0")/.."
PY=${PY:-$(pwd)/.venv/bin/python}
W=$(mktemp -d "${TMPDIR:-/tmp}/flicker.XXXXXX")
trap 'rm -rf "$W"' EXIT
export VIDEO=$V REMOTION_LOOK=${REMOTION_LOOK:-full}
npx remotion bundle src/index.ts --out-dir "$W/bundle" >/dev/null 2>&1
N=$(npx remotion compositions "$W/bundle" 2>/dev/null | awk '$1=="Video"{print $4}')
[ -n "$N" ] || { echo "could not read the length of $V"; exit 2; }
if [ $# -eq 0 ]; then
  set -- $(for k in 0 1 2 3 4 5; do echo $(( N * (2 * k + 1) / 12 - 10 )); done)
fi
fail=0
for f in "$@"; do
  l=$(( f + 19 )); [ "$l" -lt "$N" ] || l=$(( N - 1 ))
  for kind in made ref; do
    # ref = converged ink AND no shadow maps, contact blobs or AO (exp noshadow, 2026-12-09): shadows that shimmer
    # now count as excess. Before, the ref had the same shadows, so shadow flicker cancelled out and passed.
    ex=${MADE_EXP:-}; [ "$kind" = ref ] && ex=${REF_EXP:-inkss=2+inkjit=16+noshadow}
    npx remotion render "$W/bundle" Video "$W/$kind" --sequence --image-format=png --frames="$f-$l" --concurrency=1 \
      --props="{\"exp\":\"$ex\"}" >/dev/null 2>&1
  done
  echo "== frames $f-$l ($(awk -v a="$f" -v b="$l" 'BEGIN{printf "%.1f-%.1f s", a/30, b/30}'))"
  out=$("$PY" tools/check_flicker.py --seq "$W/made" --ref "$W/ref" --first "$f" --last "$l" --quiet 2>&1) || true
  echo "$out" | sed 's/^/   /'
  ex=$(echo "$out" | sed -n 's/.*excess \([-+0-9]*\) %.*/\1/p')
  spots=$(echo "$out" | sed -n 's/.*flicker spots \([0-9]*\).*/\1/p')
  if [ -z "$ex" ] || [ -z "$spots" ]; then echo "   ERROR: the check did not run (see above)"; fail=1
  elif [ "$ex" -gt 10 ] || [ "$spots" -gt 0 ]; then echo "   FAIL"; fail=1; else echo "   ok"; fi
  rm -rf "$W/made" "$W/ref"
done
exit $fail
