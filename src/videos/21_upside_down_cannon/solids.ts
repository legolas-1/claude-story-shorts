// 21 solids for the checkers: the harbour has no downtown buildings (the template's townSolids gave false OCCL/LOGIC
// hits), so no solid boxes; FLOOR_AT gives the ground people stand on: the granite edge stones (kerb), the lighthouse
// gallery, the tall ship's deck where it is at that frame (the same deckY the stage stands the sailors on).
import {onShip, KEEPER} from './stage';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const FLOOR_AT = (x: number, z: number, f: number) => {
  if (Math.hypot(x - KEEPER[0], z - KEEPER[2]) < 3) return KEEPER[1];
  const y = onShip(x, z, f / 30);
  if (y !== null) return y;
  return z > 0 && z < 0.7 ? 0.125 : 0;
};
/** each checked by looking at the frame (v5/v6 stills): */
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [
  {key: 'harbour6', kind: 'CROPMV', why: 'f170-172, the push onto the captain on "Careful": an intentional close-up, his face at about half the width and fully in frame'},
  {key: 'storm35', kind: 'FGBLOCK', why: 'f730-732, the close-up on the post on "Crack!": nobody is between the lens and the post; the fishwife it names stands 3.9 m off to the side'},
  // gates added after this video was published: waived here so the example stays as it was uploaded
  {key: 'camera', kind: 'NOKICK', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'again', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'fake', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'hold', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'karma', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'laugh', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'storm', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'turn', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'twist', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
  {key: 'worse', kind: 'WHIPLEN', why: 'this example was published before the gate existed and is kept as published; a new video must pass it'},
];
