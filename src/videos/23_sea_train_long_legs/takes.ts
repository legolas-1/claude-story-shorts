// 23 camera: collects the beats' takes. Each beat writes its own (beats/<beat>.tsx TAKES and PROPS, with beats/cam.ts);
// here they are joined into one film: moves inside a take, a blurred whip that hides the cut between two takes.
import type {CamStyle, Flash, Framing, Kick, Props, Take, Whip} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {BEAT_LIST} from './beats';
import {joinTakes} from './beats/cam';

export const TAKES: Take[] = joinTakes(BEAT_LIST.flatMap((b) => b.TAKES));
/** the boxes the keys aim at, named <beat>_<name> */
export const PROPS: Props = Object.assign({}, ...BEAT_LIST.map((b) => b.PROPS)) as Props;
/** a single person's face width as a share of the frame's width, per size (keys that name a person) */
export const FRAMING: Framing = {MS: 0.16, MCU: 0.19, CU: 0.25, ECU: 0.35};
export const CAMERA: CamStyle = {creepCap: 0.4, arcDrift: 5, dur: 1.15, leadFrac: 0.47, holdEase: 'lin', settle: [0.14, 0.9], rollAnim: true, movePow: 1.0, settleEase: 'glide', dissolve: 6};
// (storm builder) one small shake as the car hits the surf
export const KICKS: Kick[] = [{t: T('storm', 'flat') + 1 / 30, a: 1, z: 0}];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
