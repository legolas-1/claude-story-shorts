// ENGINE camera/takes_api: the types a story uses to write its camera TAKES (see camera.ts for how they run).
import type {V3} from '../core/clock';
export type Size = 'ECU' | 'CU' | 'MCU' | 'MS' | 'FS' | 'WS' | 'EWS';
export type Setup = {
  at: number;            // real seconds (absolute) of the cut into this setup; 0 / first = shot start
  sub: string[]; size: Size;
  az: number; el: number; fov: number;   // camera direction from the subject (deg; az 0 = camera on +z looking -z), vertical fov
  push?: number;         // subject scale at the end of the setup (1.1 = 10 % bigger)
  arc?: number; crane?: number; fov1?: number; roll?: number; roll1?: number;
  ease?: 'io' | 'lin' | 'out' | 'in';
  settle?: [number, number];   // quick ease-out push at the cut: [start scale deficit, seconds] (reference: shots open on a short push)
  sx?: number; sy?: number;    // screen placement shift of the framing rect (NDC)
  pan?: boolean;         // keep the position of the setup start, only re-aim at the subject
  ecu?: boolean;         // intentional crop (checker exempt for the head box)
  occOK?: boolean;       // intentional overlap (a row of cars shot down its length)
  dof?: number;          // override blur at infinity (px @1080)
  track?: number;        // subject smoothing half-window in frames (default 10 = +-0.33 s)
  smooth?: number;       // operator smoothing half-window in frames (default 5; 0 for snap moves)
  why?: string;
  // ---- continuous takes (v4): how the camera travels INTO this key from the previous key of the take ----
  move?: Move; lead?: number; dur?: number; bump?: number; blur?: number;
  // ---- the reference Shorts study, change 10 (read only with the look/sz switch on; camera.ts szWhip) ----
  jump?: 1 | -1;         // whip: it hides a change of place (the frame after its rise is a cut, camera.ts cutAt): 1 = the camera turns right, -1 left
  peak?: number;         // whip with a jump: its peak speed, px a frame on every layer (default 180, at most 200)
  stand?: boolean;       // whip: false = travel to the key's own solved place (default: a pan on a tripod where the key before stood); any other move: true = stay on that tripod (pan and zoom only)
  keepFov?: boolean;     // on that tripod: keep the key's own fov (pan and tilt only; default: zoom so the subject keeps its solved size)
  punch?: boolean;       // the move is at full speed on its first frame and eases out (the camera's answer to a hit; there are no kicks)
};
/** the reference Shorts study, change 14 (opt-in: export FRAMING from takes.ts; read with the look/sz switch on): a single
 *  person's face width as a share of the frame's width, per size */
export type Framing = Partial<Record<Size, number>>;
export type Move = 'arc' | 'pullpush' | 'pan' | 'dolly' | 'whip';
const U = (at: number, sub: string | string[], size: Size, az: number, el: number, fov: number, o: Partial<Setup> = {}): Setup =>
  ({at, sub: Array.isArray(sub) ? sub : [sub], size, az, el, fov, ...o});
export const K = U;   // a key of a take (same signature as a setup)
export {U};
export type Take = {name: string; keys: Setup[]; why?: string; hard?: boolean};   // hard: always a hard cut into this take (CAMERA.dissolve otherwise blends it)
/** optional story-wide camera style: export `CAMERA` from takes.ts to opt in (absent = engine v1 behaviour) */
export type CamStyle = {
  creepCap?: number;          // max framing growth over a hold (v1 0.2)
  arcDrift?: number;          // default arc drift over a hold, deg (v1 5)
  dur?: number;               // default travel length, s (v1 0.8)
  leadFrac?: number;          // default lead as a fraction of dur, so the speed peak lands on the word (v1: fixed 0.15 s)
  holdEase?: Setup['ease'];   // ease of the hold creep / arc / roll (v1 'io'; 'lin' never stalls between moves)
  settle?: [number, number];  // first key of a take: [push deficit, seconds] (v1 [0.06, 0.45])
  rollAnim?: boolean;         // animate roll / roll1 through holds and moves (v1 steps)
  movePow?: number;           // travel easing = smoothstep(u^movePow): larger = later speed peak (v1 0.8, peak ~30 % on screen)
  settleEase?: 'out' | 'glide';   // first-key opening push: 'out' is fastest on frame 1 (v1); 'glide' starts at half speed, peaks mid-way
  dissolve?: number;          // cross-dissolve length in frames at every take start not marked `hard` (v1 0 = hard cuts)
  whipDur?: number;           // default length of a whip key, s, with the look/sz switch off (v1 0.3 = 9 frames; kit-docs 44 E2 and the WHIPLEN gate want 12-25 frames: 0.6). With the switch on a whip is 18 frames unless its key sets dur
};
export type Kick = {t: number; a: number; z: number};
export type Whip = {t: number; s: number};
export type Flash = {t: number; a: number};
/** named set props the camera can frame: centre, radius or [half-width, half-height, half-depth] */
export type Props = Record<string, [V3, number | V3]>;
