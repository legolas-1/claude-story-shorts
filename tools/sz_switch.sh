# The reference Shorts look switch of one video, for shell tools (source this file; src/engine/look/sz.ts has the rule).
#   sz_of <video>   prints 1 or 0: SZ=1 / SZ=0 in the environment wins; else 1 when the story's look.ts has the line
#                   `export const SZ = true;`; else 0 (every older video renders as it did)
#   sz_export <video>   sets and exports SZ and REMOTION_SZ (Remotion writes REMOTION_* into a bundle) to that value
sz_of() {
  case "${SZ:-}" in 0|1) echo "$SZ"; return;; esac
  if grep -Eq '^export const SZ(: *boolean)? *= *true *;?' "${RICKS:-.}/src/videos/$1/look.ts" 2>/dev/null; then echo 1; else echo 0; fi
}
sz_export() { SZ=$(sz_of "$1"); REMOTION_SZ=$SZ; export SZ REMOTION_SZ; }
