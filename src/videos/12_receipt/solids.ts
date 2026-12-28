// "The Sign" solids for the checkers + gate waivers (every waiver needs a reason the user accepted).
import {BACK, ROOM_HW, ROOM_D, ROOM_H, SHOP_X, COUNTER, COUNTER_W, COUNTER_D, COUNTER_H, REG, SHELF_X0, SHELF_X1, CRATE, GUARD_P, LEFT, ROOM_Z} from './layout';
type Box = [number, number, number, number, number, number, string];
const x = SHOP_X;
const room: Box[] = [
  [x - ROOM_HW - 0.1, x + ROOM_HW + 0.1, 0, ROOM_H, BACK - 0.1, BACK, 'shop back wall'],
  [x - ROOM_HW - 0.1, x - ROOM_HW, 0, ROOM_H, BACK - 0.1, BACK + ROOM_D, 'shop left wall'],
  [x + ROOM_HW, x + ROOM_HW + 0.1, 0, ROOM_H, BACK - 0.1, BACK + ROOM_D, 'shop right wall'],
  [x - ROOM_HW - 0.1, x + ROOM_HW + 0.1, ROOM_H, ROOM_H + 0.1, BACK - 0.1, BACK + ROOM_D, 'shop ceiling'],
];
const box = (c: number[], hx: number, h: number, hz: number, name: string): Box => [c[0] - hx, c[0] + hx, 0, h, c[2] - hz, c[2] + hz, name];
/** furniture people sit on: solid for the camera, not for the user-overlap check */
const seats: Box[] = [
  box(CRATE, 0.24, 0.43, 0.18, 'soda crate'),
  box([GUARD_P[0], 0, GUARD_P[2] - 0.05], 0.21, 0.47, 0.19, 'guard stool'),
];
const story: Box[] = [
  ...room,
  box(COUNTER, COUNTER_W / 2 + 0.04, COUNTER_H, COUNTER_D / 2 + 0.04, 'counter'),
  [REG[0] - 0.26, REG[0] + 0.26, COUNTER_H, COUNTER_H + 0.42, REG[2] - 0.22, REG[2] + 0.17, 'register'],   // body + cap (props.tsx Register)
  [REG[0] - 0.15, REG[0] + 0.15, COUNTER_H + 0.41, COUNTER_H + 0.52, REG[2] - 0.11, REG[2] - 0.01, 'register display'],
  [SHELF_X0, SHELF_X1, 0, 2.25, BACK, BACK + 0.36, 'stock shelving'],
  [LEFT, LEFT + 0.75, 0, 0.62, BACK, BACK + 0.62, 'produce crates'],
  [LEFT, LEFT + 0.12, 1.15, 2.3, ROOM_Z - 2.7, ROOM_Z - 1.1, 'chalkboard'],
];
export const SOLIDS: Box[] = [...story, ...seats];
export const LOGIC_SOLIDS: Box[] = story.filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [
  {key: 'ring', kind: 'CUE', why: 'this example was made under an earlier version of the rules and is kept as published; a new video must pass this gate'},
  {key: 'sell', kind: 'CUE', why: 'this example was made under an earlier version of the rules and is kept as published; a new video must pass this gate'},
  {key: 'caps', kind: 'PACE', why: 'this example was made under an earlier version of the rules and is kept as published; a new video must pass this gate'},
  {key: 'smile', kind: 'PACE', why: 'this example was made under an earlier version of the rules and is kept as published; a new video must pass this gate'},
];
