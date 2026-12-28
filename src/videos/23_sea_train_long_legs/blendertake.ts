// Per frame for sets/23_sea_train_long_legs/set.py (read by tools/blender_set_kit/dump_take.ts as @story/blendertake):
// the car's frame (its group keyed whole), which of the two cars stands (the first legs or the longer ones, the tall one
// lifted as its legs grow), how far it has rolled along its rails (set.py turns the trucks' wheels by it), the sea's level
// and surf line, the ship's wheel at the end, the squall, and the moving Meshy models with the steamer among them. Kept out of look.ts: the engine's look imports @story/look, and the seaside kit's
// .tsx modules read the engine's look when they load.
import {trainFrame} from '../../engine/kits/seaside/train';
import {seasideMovers} from '../../engine/kits/seaside/places';
import {waterlineZ} from '../../engine/kits/seaside/shore';
import {carAt, levelAt, LEGS, LEGS2, steamerAt, steamerRot} from './world';
import {STEAMER_FILE, STEAMER_SCALE} from './steamer';
import {lightAt} from './look';

/** the old story's coach stays under the world */
const PARKED = {p: [0, -400, 0], rotY: 0, sold: false, swing: 0, bob: 0};
/** where the car stands on the beach rails on frame 0 (world z): its roll is counted from there */
const ROLL_Z0 = carAt(0).z;
export const BLENDER_TAKE = (f: number) => {
  const c = carAt(f), level = levelAt(f), tall = c.legs > LEGS + 0.01, fr = trainFrame(c), st = steamerAt(f);
  // the tall car is built on LEGS2: while its legs grow it is lowered by the length still to grow
  const drop = tall ? -(LEGS2 - c.legs) : 0;
  return {
    train: {p: [fr.p[0], fr.p[1] + drop, fr.p[2]], r: fr.r},
    car: tall ? 1 : 0,
    // metres rolled along the rails, forward positive: down the beach line from frame 0's place (its front is world -z),
    // along the coast line from the race's start line (world x). It is the car's PLACE on the rails, so it changes only
    // when the car rolls (not when it sways, tips over, sinks or grows), and a cut to a new mile sets it for that place
    roll: c.coast ? c.z : ROLL_Z0 - c.z,
    level, waterZ: waterlineZ(level),
    coach: PARKED,
    wheel: !!c.wheel,
    squall: lightAt(f).storm,
    // set.py builds the movers from frame 0's list and keys p, rotY and rot: ids must be the same on every frame
    movers: [...seasideMovers(f / 30, level, lightAt(f).storm),
      {id: 'steamer', file: STEAMER_FILE, hue: 0, p: st.p, rotY: st.rotY, rot: steamerRot(st), s: STEAMER_SCALE}],
  };
};
