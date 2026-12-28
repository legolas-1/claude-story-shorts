// The reference Shorts look (kit-docs/references/45_SZ_LOOK_SWITCH.md; ported from video 23 on 2026-12-27,
// kit-docs 44 F and 45), as one switch. OFF unless the story asks for it, so every older video renders as it did:
//   a story turns it on with `export const SZ = true;` in its look.ts (the template has the line);
//   SZ=1 or SZ=0 in the environment wins over the story (node tools such as dump_take.ts; ./ricks and render.sh set
//   it from the story's look.ts: tools/sz_switch.sh, tools/blender_set_kit/bsk/config.py story_sz), and so does REMOTION_SZ in a Remotion bundle and
//   {"sz": 1 | 0} in the Remotion input props (the people layer).
// A story's look.ts must not import this file (this file reads the story's look.ts): it knows its own SZ.
// With the switch off every file must behave as it did before the study's changes.
import {getInputProps} from 'remotion';
import * as STORY_LOOK from '@story/look';

const flag = (v: unknown): boolean | null => (v === '1' || v === 1 || v === true ? true : v === '0' || v === 0 || v === false ? false : null);
function read(): boolean {
  try { const p = typeof window === 'undefined' ? null : flag((getInputProps() as {sz?: number | boolean}).sz); if (p !== null) return p; } catch { /* not inside Remotion */ }
  try { if (typeof process !== 'undefined' && process.env) { const e = flag(process.env.SZ); if (e !== null) return e; } } catch { /* no process in the browser */ }
  try { const e = flag(process.env.REMOTION_SZ); if (e !== null) return e; } catch { /* Remotion writes REMOTION_* into a bundle as text; elsewhere there may be no process */ }
  return (STORY_LOOK as unknown as {SZ?: boolean}).SZ === true;
}
/** true = the study's changes are on */
export const SZ_ON: boolean = read();
/** shutter as a share of one frame, centred on the frame time (set render and people layer use the same value) */
export const SZ_SHUTTER = 0.5;
/** pick a value by the switch */
export const sz = <T,>(on: T, off: T): T => (SZ_ON ? on : off);
