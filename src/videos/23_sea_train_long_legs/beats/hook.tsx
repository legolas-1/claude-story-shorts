// 23 beat hook (frames 0-150, part hook): the opening act. "He put his brand-new train on stilts as tall as a house, and
// drove it straight into the sea." The builder kneels at the foot of the front leg and does up the last nut (eight clicks,
// a dead stop on 19), drops the spanner on "train", kicks the chock away; the camera climbs the leg on "stilts" and is
// level with the car and the promenade's roofs on "house"; it comes down to the front wheels as they roll
// on "drove" and falls back over the water for the first wave on "sea", with the ticket booth in the frame's edge. The act's numbers and props: hook_props.tsx.
import React from 'react';
import type * as THREE from 'three';
import {T} from '../../../engine/core/clock';
import {RAIL_GAUGE} from '../../../engine/kits/seaside/shore';
import {groundAt, splashAt} from '../layout';
import {act, yawTo, FISHERMEN, INVENTOR, KIDS, type Put, type V3} from './kit';
import {aim, fs, lenses, opens, type Take} from './cam';
import {boothCast} from './stake';
import {Impact, Splash, SPLASH_FRAMES} from './lib';
import {ActProps, builderAt, NUT} from './hook_props';

const W = {stilts: T('hook', 'legs'), house: T('hook', 'house'), drove: T('hook', 'drove'), sea: T('hook', 'sea')};
const HW = RAIL_GAUGE / 2;

/** the beach behind him: two fishermen at the boat drawn up west of the rails, a boy who points up at the train */
const LOOKERS: [V3, number][] = [[groundAt([-3.9, 0, -0.9]), 0], [groundAt([-6.9, 0, 0.6]), 1]];
const BOY = groundAt([-3.0, 0, 0.9]);

export function people(f: number, put: Put): void {
  const t = f / 30, b = builderAt(f);
  put(INVENTOR, 'youngman', b.p, b.o);
  boothCast(f, put);   // the ticket booth's people: they come into the frame's edge by 150
  put(KIDS[0], 'youngwoman', BOY, {face: yawTo(BOY, NUT) + 0.25, ...act(t, [[0, 'hips', 'happy'], [W.stilts, 'point', 'surprised'], [W.sea, 'cheer', 'grin']])});
  LOOKERS.forEach(([p, i]) => put(FISHERMEN[i], i ? 'teacher' : 'woman', p, {face: yawTo(p, NUT), ...act(t, [[0, 'hips', 'neutral'], [W.stilts + 0.1 * i, 'point', 'surprised'], [W.drove + 0.1 * i, 'hips', 'happy'], [W.sea + 0.25 + 0.1 * i, 'point', 'grin']])}));
}

export const marks = (f: number, cam: THREE.Vector3): React.ReactNode => {
  const sp = splashAt(), fr = f - Math.round(W.sea * 30);
  return <>
    <ActProps f={f} cam={cam} />
    {/* the front trucks hit the sea on "sea": one splash at each leg, up to the car's floor; the 35 drops shared */}
    {fr >= 0 && fr <= SPLASH_FRAMES && [HW, -HW].map((x, i) => <Splash key={x} p={[x, sp[1], sp[2]]} fr={fr} size={i ? 2.3 : 3.2} dir={[0.12 * Math.sign(x), 0, -0.25]}
      seed={i ? 19 : 7} pick={(k) => (i ? k % 5 >= 3 : k % 5 < 3)} />)}
    <Impact p={[HW, sp[1] + 0.5, sp[2]]} age={fr / 30} cam={cam} size={0.7} water col="#fdf6df" />
  </>;
};

const C = lenses('hook', {
  // the builder at the truck's side, about half the frame's height; the leg runs up out of the top; the beach and the pier behind
  work: aim([6.1, 0.6, -0.85], [3.2, 0.272, -0.949], 38),
  // level with the car's floor and the promenade's roofs, the whole leg under it
  house: aim([10.2, 5.6, -7.6], [0, 4.55, 1.5], 64),
  // low on the sand beside the front truck as it starts to roll: its wheels a third of the frame, turning
  wheels: aim([5.9, 0.75, -2.9], [2.1, 0.55, -1.35], 46),
  // back over the water's edge as the front wheels meet the wave: the whole car wading in, the ticket booth in the left edge
  ride: aim([16.6, 3.0, -6.7], [3.0, 3.45, -3.5], 68),
});
export const PROPS = C.props;
/** a move that leaves on frame a and lands on frame b */
const mv = (a: number, b: number) => ({move: 'dolly' as const, lead: (b - a) / 30, dur: (b - a) / 30});
/** the wheels' picture: there on "drove", held about half a second, then up and back for the splash */
const SEA_F = Math.round(W.sea * 30), WHEELS_ON = Math.round(W.drove * 30), WHEELS_OFF = WHEELS_ON + 16;
export const TAKES: Take[] = [{name: 'hook', hard: true, keys: [
  C.key(opens('hook'), 'work', {push: 1.0}),
  C.key(W.house, 'house', {...mv(41, 75), push: 1.05}),
  C.key(fs(WHEELS_ON), 'wheels', {...mv(78, WHEELS_ON), push: 1.02}),
  C.key(W.sea, 'ride', {...mv(WHEELS_OFF, SEA_F), push: 0.96}),
]}];
