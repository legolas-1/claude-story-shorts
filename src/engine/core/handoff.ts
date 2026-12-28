// ENGINE core/handoff (the reference Shorts study, change 15; kit-docs/references/45_SZ_LOOK_SWITCH.md.1): the
// eased frames of a grab (5 frames) and of a hand-off (7 frames). No hand jumps to or from what it holds in one frame:
// a story's stage blends the hand's place along these shares (23_sea_train_long_legs/stage.ts letGo). Pure numbers,
// so stage files and node checks can read them without the effects' components.
/** the share of the way a hand has gone after each frame of a hand-off: per-frame shares 4.6, 14.3, 20.8, 22.6, 19.7,
 *  12.0, 6.0 % (the study's measure) */
export const EASE7 = [0.046, 0.189, 0.397, 0.623, 0.82, 0.94, 1];
/** the same bell over the 5 frames of a grab */
export const EASE5 = [0.103, 0.355, 0.662, 0.892, 1];
/** the share covered x frames into the move (x may be a fraction; 0 before, 1 after) */
export const easeShare = (x: number, tab: number[]): number => {
  if (x <= 0) return 0;
  if (x >= tab.length) return 1;
  const i = Math.floor(x), a = i ? tab[i - 1] : 0;
  return a + (tab[i] - a) * (x - i);
};
