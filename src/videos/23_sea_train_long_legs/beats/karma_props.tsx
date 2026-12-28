// 23 beat karma's own props: the big notice that rolls open row by row, the official's tall steps, the duty board.
import React from 'react';
import * as THREE from 'three';
import {paint, signMat} from '../../../engine/kits/seaside/paint';
import {cl, type V3} from './kit';

/** the sheet: 2.2 m wide so its letters read from the picture's distance; it hangs from a batten nailed at its left end */
export const NOTICE_W = 2.2, NOTICE_H = 1.95, NOTICE_IN = 0.1, BATTEN_DROP = 0.085;
const TEX_W = 1024, TEX_H = Math.round(TEX_W * NOTICE_H / NOTICE_W);
const PAPER = '#f6ecd0', INK = '#2b2230', SEA = '#2f9fb8', FONT = '"Archivo Black", Impact, sans-serif';
/** how much of the sheet is open (share of its height) after each roll-out: rolled up, the heading (whose law), what
 *  the law calls it (two rows), what it then needs (two rows) */
export const ROWS = [0.05, 0.22, 0.43, 0.62, 0.77, 1];
/** each roll-out takes 5 frames, starts 3 before its word and runs a little past its stop */
const STOPS = [0.35, 0.8, 1.08, 1.03, 1];
const roll = (f: number, on: number): number => { const i = Math.floor(f - Math.round(on) + 3 + 1e-3); return i < 0 ? 0 : STOPS[Math.min(i, STOPS.length - 1)]; };

/** the little painted picture beside "= A SHIP": the car on its long legs, the sea round them */
function drawStiltCar(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  g.lineCap = 'round'; g.strokeStyle = INK; g.fillStyle = INK;
  g.fillRect(x + w * 0.18, y, w * 0.64, h * 0.3); g.fillRect(x + w * 0.1, y + h * 0.3, w * 0.8, h * 0.07);
  g.fillStyle = PAPER; [0.26, 0.44, 0.62].forEach((k) => g.fillRect(x + w * k, y + h * 0.07, w * 0.12, h * 0.13));
  g.lineWidth = w * 0.045; [[0.3, 0.2], [0.7, 0.8]].forEach(([a, b]) => { g.beginPath(); g.moveTo(x + w * a, y + h * 0.37); g.lineTo(x + w * b, y + h * 0.97); g.stroke(); });
  g.strokeStyle = SEA; g.lineWidth = w * 0.04;
  [0.74, 0.9].forEach((k, row) => { g.beginPath(); for (let i = 0; i <= 24; i++) { const px = x + w * i / 24, py = y + h * k + h * 0.035 * Math.sin(i * 1.05 + row * 1.6); if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); } g.stroke(); });
}
function drawNotice(g: CanvasRenderingContext2D, w: number, h: number): void {
  const line = (s: string, cx: number, y: number, px: number, room: number, col: string) => { g.fillStyle = col; g.font = `400 ${px}px ${FONT}`;
    const k = Math.min(1, room / Math.max(1, g.measureText(s).width)); g.font = `400 ${Math.floor(px * k)}px ${FONT}`; g.fillText(s, cx, y); };
  const room = w - 120;
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  g.fillStyle = INK; g.fillRect(0, 0, w, h * ROWS[1]);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  line('THE LAW OF', w / 2, h * 0.062, 78, room, PAPER); line('ENGLAND', w / 2, h * 0.15, 150, room, PAPER);
  line('CARRIES PEOPLE', w / 2, h * 0.285, 104, room, INK); line('BY SEA', w / 2, h * 0.375, 104, room, INK);
  drawStiltCar(g, w * 0.07, h * 0.445, w * 0.27, h * 0.155); line('= A SHIP', w * 0.66, h * 0.527, 150, w * 0.56, INK);
  g.fillStyle = INK; g.fillRect(60, h * ROWS[3] + 4, w - 120, 8);
  line('EVERY SHIP NEEDS', w / 2, h * 0.7, 96, room, INK);
  line('A LICENSED', w / 2, h * 0.83, 104, room, INK); line('SEA CAPTAIN', w / 2, h * 0.93, 128, room, INK);
  g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(20, 20, w - 40, h - 40);
}
const mats = new Map<string, THREE.Material>();
const sheetMat = (): THREE.Material => { const had = mats.get('sheet'); if (had) return had;
  const map = paint('karma23_law', TEX_W, TEX_H, drawNotice), m = new THREE.MeshLambertMaterial({map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25, side: THREE.DoubleSide});
  mats.set('sheet', m); return m; };
/** a plane whose top edge is at 0 and which shows only the top `open` share of the sheet */
function sheetGeo(open: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(NOTICE_W, NOTICE_H * open), uv = g.attributes.uv as THREE.BufferAttribute;
  g.translate(0, -NOTICE_H * open / 2, 0);
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - open + uv.getY(i) * open);
  return g;
}
/** the share of the sheet that is open at frame f; on: the frames of the five words that roll it further */
export const noticeOpen = (f: number, on: number[]): number => cl(on.reduce((open, at, i) => open + (ROWS[i + 1] - ROWS[i]) * roll(f, at), ROWS[0]));
/** the stay: a cord from the batten's free end up to the leg, so the wide sheet hangs level from one nail */
const STAY_UP = 1.25, STAY_ACROSS = NOTICE_W - NOTICE_IN - 0.07;
/** nail: the nail's place, at the batten's left end; the sheet faces +z and reaches to the right (+x). on: the frames
 *  of the words that roll it open, row by row. shake: -1..1, a blow's shiver */
export const Notice: React.FC<{f: number; nail: V3; on: number[]; shake: number}> = ({f, nail, on, shake}) => {
  const shown = noticeOpen(f, on), y = -BATTEN_DROP - NOTICE_H * shown, r = 0.04 + 0.07 * (1 - shown), mid = NOTICE_W / 2 - NOTICE_IN;
  const wood = <meshStandardMaterial color="#8a5f3a" roughness={0.8} />;
  return (<group position={[nail[0], nail[1] + 0.05, nail[2] + 0.05]} rotation={[-0.02, 0, 0.012 * shake]} userData={{inkHero: true}}>
    <mesh position={[mid, -BATTEN_DROP, 0]} geometry={sheetGeo(shown)} material={sheetMat()} castShadow />
    <mesh position={[mid, -0.05, 0.012]} castShadow><boxGeometry args={[NOTICE_W + 0.1, 0.08, 0.04]} />{wood}</mesh>
    <mesh position={[mid, y, r * 0.8]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[r, r, NOTICE_W + 0.04, 18]} /><meshStandardMaterial color="#e6d7ae" roughness={0.9} /></mesh>
    <mesh position={[STAY_ACROSS / 2 + 0.07, STAY_UP / 2 - 0.05, -0.01]} rotation={[0, 0, Math.atan2(STAY_ACROSS, STAY_UP)]}><cylinderGeometry args={[0.012, 0.012, Math.hypot(STAY_ACROSS, STAY_UP), 6]} /><meshStandardMaterial color="#c9b98a" roughness={0.9} /></mesh>
    <mesh position={[0, -0.05, 0.04]}><sphereGeometry args={[0.04, 12, 8]} /><meshStandardMaterial color="#8d959e" metalness={0.8} roughness={0.3} /></mesh>
  </group>);
};
/** wooden steps h metres high standing at p, their treads toward +z: two pairs of rails that lean together to a top board */
export const Ladder: React.FC<{p: V3; h: number}> = ({p, h}) => { const wood = <meshStandardMaterial color="#b07b45" roughness={0.8} />, n = Math.max(3, Math.round(h / 0.32));
  const TOP = 0.06, front = 0.12 + 0.15 * h, back = -(0.1 + 0.12 * h), railTo = (foot: number, s: number, w: number) => { const dz = foot - Math.sign(foot) * TOP;
    return <mesh key={`${s}${foot}`} position={[s * 0.3, h / 2, (foot + Math.sign(foot) * TOP) / 2]} rotation={[-Math.atan2(dz, h), 0, 0]} castShadow><boxGeometry args={[w, Math.hypot(h, dz), w * 1.4]} />{wood}</mesh>; };
  return (<group position={p} userData={{inkHero: true}}>
    {[-1, 1].map((s) => <React.Fragment key={s}>{railTo(front, s, 0.06)}{railTo(back, s, 0.05)}</React.Fragment>)}
    {Array.from({length: n}, (_, i) => { const k = (i + 1) / n, top = i === n - 1; return <mesh key={i} position={[0, h * k - 0.03, top ? 0 : front + (TOP - front) * k + 0.04]} castShadow><boxGeometry args={[0.62, 0.05, top ? 0.36 : 0.18]} />{wood}</mesh>; })}
  </group>); };
/** three more rolled notices lying on the official's chest; p: the chest's top, middle */
export const SpareRolls: React.FC<{p: V3; yaw: number}> = ({p, yaw}) => (<group position={p} rotation={[0, yaw, 0]} userData={{inkHero: true}}>
  {([[-0.12, 0.07, 0.02, 0.05], [0.1, 0.07, -0.03, -0.08], [0, 0.19, 0, 0.02]] as const).map(([z, y, x, turn], i) => <mesh key={i} position={[x, y, z]} rotation={[0, turn, Math.PI / 2]} castShadow>
    <cylinderGeometry args={[0.07, 0.07, 0.86, 14]} /><meshStandardMaterial color="#f1e6c6" roughness={0.9} /></mesh>)}
</group>);
/** the painted board screwed on the front bulwark in the last picture; it faces the way the car goes */
export const DutyBoard: React.FC<{p: V3; yaw: number}> = ({p, yaw}) => (<group position={p} rotation={[0, yaw, 0]} userData={{inkHero: true}}>
  <mesh castShadow material={signMat('duty23', ['CAPT. ON DUTY'], '#f3e6c4', '#1e2842', 1024, 240)}><boxGeometry args={[1.1, 0.26, 0.025]} /></mesh>
  <mesh position={[0, 0, -0.014]}><boxGeometry args={[1.15, 0.31, 0.014]} /><meshStandardMaterial color="#c9a24a" metalness={0.6} roughness={0.4} /></mesh>
</group>);
