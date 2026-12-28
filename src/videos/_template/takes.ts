// TEMPLATE camera: one continuous take per beat; keys name a subject + size + angle, the engine solves the framing.
// the reference Shorts study (kit-docs 20): frame 0 is the act, close (MCU or closer), with the danger in view; the odd object
// gets a CU / ECU whip push on its word in the first 1-2 s (dof for blur behind it); beats inside one place dissolve in 0.2 s
// (CAMERA.dissolve 6) on a story word (then, so, meanwhile, but, now). The gates warn as FRAME0, HERO and DISSWORD.
import {K, type Take, type Kick, type Whip, type Flash, type Props, type CamStyle} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
/** the always-moving camera of 12_receipt: 0.2 s dissolves between takes, the camera moving through them.
 *  A whip travels 18 frames (kit-docs 44 E2, the WHIPLEN gate wants 12-25): with the look switch on (look.ts SZ) by
 *  itself, and whipDur 0.6 gives the same length with the switch off. A change of time or place is hidden in a whip,
 *  never a bare cut: give the whip key `jump: 1` (the camera turns right) or `-1` and keep both places in ONE take
 *  (kit-docs 45); without the switch, start a new take marked `hard` on the whip. A hit gets `punch: true` on the
 *  key (the move is at full speed on its first frame and eases out), never a camera kick. */
export const CAMERA: CamStyle = {creepCap: 0.4, arcDrift: 5, dur: 1.15, leadFrac: 0.47, holdEase: 'lin', settle: [0.14, 0.9], rollAnim: true, movePow: 1.0, settleEase: 'glide', dissolve: 6, whipDur: 0.6};
export const TAKES: Take[] = [
  {name: 'intro', why: 'two people on the downtown sidewalk, push in on him', keys: [
    K(R.intro, ['youngman', 'grandma'], 'FS', 20, 8, 44, {push: 1.05}),
    K(T('intro', 'test'), 'youngman', 'MS', 15, 4, 40, {move: 'arc', lead: 0.3, dur: 0.8, push: 1.05})]},
  {name: 'wave', why: 'cut: close on the wave', keys: [K(R.wave, 'youngman', 'MCU', -20, 2, 40, {push: 1.06})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
