// 23 beats/lib: the marks library (shared: do not edit from a beat, ask the lead). Everything is drawn by the people
// layer over the picture; put them in your beat's marks(f, cam). Frames are whole frames of the film (word seconds x 30).
// Labels are canvas letters at 2 to 4 texture pixels per screen pixel, so they are sharp at 1080 x 1920.
// Caption band: keep labels and faces between y 100 and y 1150 of 1920.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {NOINK} from '../../../engine/look/ink';
import {paint, signMat} from '../../../engine/kits/seaside/paint';
import {ASPECT_9_16, BAND} from './screen';
import {SteelWrench} from './tools23';
export {Splash, SmokeTrail, FoamRoll, SPLASH_FRAMES} from '../../../engine/fx/sz';
export {Puff, Impact, Sparks, Chips} from '../../../engine/fx/fx';
export {GroundShade} from '../../../engine/kits/shade';
export {BAND};

type V3 = [number, number, number];
const INKED = {inkHero: true};
const CREAM = '#fbf0d2', EDGE = '#2b2230', RED = '#d92b2b', WHITE = '#f6f3ea';
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const v = (p: V3) => new THREE.Vector3(...p);

// ---------------------------------------------------------------- labels
/** the study's label pop: six frames in, three out (the study counted them on the reference Shorts) */
export const POP_IN = [0.67, 1.03, 1.15, 1.12, 1.05, 1.0], POP_OUT = [0.75, 0.5, 0.25];
/** a label's scale at frame f when it lands on frame `on` and starts to leave on frame `off` (0 = not there) */
export const popScale = (f: number, on: number, off = 1e9): number => {
  const a = Math.floor(f - Math.round(on) + 1e-3), b = Math.floor(f - Math.round(off) + 1e-3);
  return a < 0 || b >= POP_OUT.length ? 0 : b >= 0 ? POP_OUT[b] : POP_IN[Math.min(a, POP_IN.length - 1)];
};
const FONT = '"Archivo Black", Impact, sans-serif', PX_H = 176;   // the tag's texture height, px
const overlay = (map: THREE.Texture) => new THREE.MeshBasicMaterial({map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false});
const mats = new Map<string, {m: THREE.MeshBasicMaterial; w: number}>();
let ruler: CanvasRenderingContext2D | null = null;
const measure = (text: string, px: number): number => { ruler ??= document.createElement('canvas').getContext('2d')!; ruler.font = `400 ${px}px ${FONT}`; return ruler.measureText(text).width; };
/** the tag's painted card: cream, a thin dark edge, dark capitals. w = its width over its height */
function tagMat(text: string, bg: string, ink: string): {m: THREE.MeshBasicMaterial; w: number} {
  const key = [text, bg, ink].join('|'), had = mats.get(key);
  if (had) return had;
  const w = Math.ceil(measure(text, 112) + 84), t = paint('tag23' + key, w, PX_H, (g) => {
    g.fillStyle = ink; g.beginPath(); g.roundRect(2, 2, w - 4, PX_H - 4, 26); g.fill();
    g.fillStyle = bg; g.beginPath(); g.roundRect(10, 10, w - 20, PX_H - 20, 19); g.fill();
    g.fillStyle = ink; g.font = `400 112px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, PX_H / 2 + 6);
  });
  const o = {m: overlay(t), w: w / PX_H}; mats.set(key, o); return o;
}
/** a place on the picture for the lens `cam` draws with: x, y from -1 to 1 (y up), d metres ahead of it */
type Lens = THREE.PerspectiveCamera;
type TagP = {f: number; on: number; off?: number; p: V3; text: string; size?: number; dy?: number; bg?: string; ink?: string; tilt?: number};
/** A label pinned to a world point: it faces the lens, is always the same size on the picture and pops on frame `on`.
 *  size: its height as a share of the picture's height (0.04 = 77 px). dy: moved up from the point by this many of its
 *  own heights (the default stands it on the point). It is drawn over everything.
 *    <Tag f={f} on={F_ONE - 5} off={F_ONE + 60} p={boothPt(0, 3.3, 0.5)} text="ONE BOOTH" />  */
export const Tag: React.FC<TagP> = ({f, on, off, p, text, size = 0.04, dy = 0.7, bg = CREAM, ink = EDGE, tilt = 0}) => {
  const k = popScale(f, on, off), {m, w} = tagMat(text, bg, ink);
  if (k <= 0) return null;
  // sizeAttenuation is done by hand: the mesh is scaled by its distance as it is drawn, so any camera gets it right
  return <mesh material={m} layers={NOINK} renderOrder={60} frustumCulled={false} onBeforeRender={function (this: THREE.Mesh, _g, _s, c) {
    const L = c as Lens, at = v(p), h = size * 2 * Math.tan(L.fov * Math.PI / 360) * at.clone().applyMatrix4(L.matrixWorldInverse).z * -1;
    const q = L.getWorldQuaternion(new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    this.matrixWorld.compose(at.addScaledVector(up, dy * h), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt)), new THREE.Vector3(h * w * k, h * k, 1));
    this.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse, this.matrixWorld);
  }}><planeGeometry args={[1, 1]} /></mesh>;
};
type PanelP = {f: number; on: number; off?: number; cells: string[]; lit: number; litOn?: number; y?: number; size?: number};
/** A strip of cells fixed in the upper picture, one of them lit in yellow. lit: the cell's index (-1 = none); it pops on
 *  frame litOn. y: the strip's middle, -1 (bottom) to 1 (top). size: its height as a share of the picture's height.
 *    <Panel f={f} on={F_MILE1 - 4} cells={['MILE 1', 'MILE 2', 'MILE 3']} lit={0} litOn={F_MILE1} />  */
export const Panel: React.FC<PanelP> = ({f, on, off, cells, lit, litOn = on, y = 0.78, size = 0.036}) => {
  const k = popScale(f, on, off);
  if (k <= 0) return null;
  const ms = cells.map((c, i) => tagMat(c, i === lit && f >= Math.round(litOn) ? '#ffd23e' : i < lit ? '#d9cfb4' : CREAM, EDGE)), gap = 0.12;
  const total = ms.reduce((a, m) => a + m.w, 0) + gap * (cells.length - 1);
  let x = -total / 2;
  return <>{ms.map(({m, w}, i) => { const cx = x + w / 2; x += w + gap; const kk = k * (i === lit ? popScale(f, litOn) || 1 : 1);
    return <mesh key={cells[i]} material={m} layers={NOINK} renderOrder={61} frustumCulled={false} onBeforeRender={function (this: THREE.Mesh, _g, _s, c) {
      const L = c as Lens, d = 1, H = 2 * Math.tan(L.fov * Math.PI / 360) * d, h = Math.min(size, 0.94 * ASPECT_9_16 / total) * H;   // never wider than 94 % of the picture
      const q = L.getWorldQuaternion(new THREE.Quaternion()), at = new THREE.Vector3(cx * h, y * H / 2, -d).applyQuaternion(q).add(L.getWorldPosition(new THREE.Vector3()));
      this.matrixWorld.compose(at, q, new THREE.Vector3(h * w * kk, h * kk, 1));
      this.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse, this.matrixWorld);
    }}><planeGeometry args={[1, 1]} /></mesh>; })}</>;
};

// ---------------------------------------------------------------- the red arrow
type ArrowP = {f: number; on: number; off?: number; from: V3; to: V3; cam: THREE.Vector3; curl?: number; r?: number; col?: string};
/** A red hand-drawn arrow from one world point to another with one loop in its middle; it draws itself on over 8 frames
 *  from `on`, the head coming last. curl: the loop's radius as a share of the length (0 = a plain bow). r: the line's
 *  half width in metres (default 1.2 % of the length). Pass the marks' `cam`: the loop lies flat to the lens.
 *    <CurlyArrow f={f} on={F_NEXT} from={[12, 3, -6]} to={[40, 3, -14]} cam={cam} />  */
export const CurlyArrow: React.FC<ArrowP> = ({f, on, off = 1e9, from, to, cam, curl = 0.13, r, col = RED}) => {
  const u = cl((f - Math.round(on) + 1) / 8);
  if (f < Math.round(on) || f >= Math.round(off)) return null;
  const A = v(from), B = v(to), d = B.clone().sub(A), len = d.length(), x = d.clone().normalize(), eye = cam.clone().sub(A.clone().lerp(B, 0.5)).normalize();
  const y = eye.clone().cross(x).normalize(), rad = r ?? 0.012 * len, N = 90, pts: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) { const s = i / N, loop = cl((s - 0.3) / 0.4), a = loop * 2 * Math.PI;
    // a bow with one turn in its middle, and a small wobble so the line reads as drawn by hand
    const px = len * (s < 0.3 ? s * 5 / 3 : s > 0.7 ? 0.5 + (s - 0.7) * 5 / 3 : 0.5) + (curl ? curl * len * Math.sin(a) : (s - (s < 0.3 ? s * 5 / 3 : s > 0.7 ? 0.5 + (s - 0.7) * 5 / 3 : 0.5)) * len);
    const py = 0.16 * len * Math.sin(Math.PI * px / len) + curl * len * (1 - Math.cos(a)) + 0.006 * len * Math.sin(s * 23);
    pts.push(A.clone().addScaledVector(x, px).addScaledVector(y, py)); }
  const n = Math.max(2, Math.round(u * N)), shown = pts.slice(0, n + 1), tip = shown[shown.length - 1], dir = tip.clone().sub(shown[Math.max(0, shown.length - 5)]).normalize();
  const side = dir.clone().cross(eye).normalize(), head = rad * 9;
  const mat = <meshBasicMaterial color={col} depthTest={false} transparent fog={false} toneMapped={false} />;
  const barb = (sg: number) => { const e = tip.clone().addScaledVector(dir, -head).addScaledVector(side, sg * head * 0.62);
    return <mesh key={sg} layers={NOINK} renderOrder={58}><tubeGeometry args={[new THREE.LineCurve3(e, tip), 1, rad, 8]} />{mat}</mesh>; };
  return <><mesh layers={NOINK} renderOrder={58}><tubeGeometry args={[new THREE.CatmullRomCurve3(shown), Math.max(4, n), rad, 8]} />{mat}</mesh>
    {u >= 0.85 && [barb(-1), barb(1)]}
    <mesh layers={NOINK} renderOrder={58} position={tip} scale={rad}><sphereGeometry args={[1, 10, 8]} />{mat}</mesh></>;
};

// ---------------------------------------------------------------- things
/** A red-and-white striped pole standing on the sea bed at p (its foot), one stripe a foot (0.305 m), a notch and the
 *  number every 5 ft. ft: its height in feet; make it taller than the water so its head shows.
 *    <DepthPole p={[46, bedAt(46, LANE_Z), LANE_Z + 5]} ft={13} />  */
export const DepthPole: React.FC<{p: V3; ft?: number; r?: number; yaw?: number}> = ({p, ft = 13, r = 0.11, yaw = 0}) => (
  <group position={p} rotation={[0, yaw, 0]} userData={INKED}>
    {Array.from({length: ft}, (_, i) => <mesh key={i} position={[0, (i + 0.5) * 0.3048, 0]} castShadow><cylinderGeometry args={[r, r, 0.3048, 18]} />
      <meshStandardMaterial color={i % 2 ? WHITE : RED} roughness={0.6} /></mesh>)}
    {Array.from({length: Math.floor(ft / 5)}, (_, i) => <mesh key={'m' + i} position={[0, (i + 1) * 5 * 0.3048, r + 0.02]} material={signMat('pole23_' + (i + 1) * 5, [String((i + 1) * 5)], CREAM, EDGE, 128, 128)}>
      <boxGeometry args={[0.34, 0.34, 0.02]} /></mesh>)}
    <mesh position={[0, ft * 0.3048 + r * 0.7, 0]}><sphereGeometry args={[r * 1.3, 16, 12]} /><meshStandardMaterial color={RED} roughness={0.5} /></mesh>
  </group>);
type PropP = {p: V3; rot?: V3; s?: number};
/** A red-and-white lifebelt, 0.76 m across, lying in its own x-y plane (its hole looks along z). Flat on the ground: rot
 *  [-PI/2, 0, 0]; on a wall that faces z: [0, 0, 0].
 *    <Lifebelt p={at} rot={[f * 0.3, 0, f * 0.2]} />  */
export const Lifebelt: React.FC<PropP> = ({p, rot, s = 1}) => (<group position={p} rotation={rot} scale={s} userData={INKED}>
  {Array.from({length: 8}, (_, i) => <mesh key={i} rotation={[0, 0, i * Math.PI / 4]} castShadow><torusGeometry args={[0.29, 0.09, 14, 12, Math.PI / 4]} />
    <meshStandardMaterial color={i % 2 ? RED : WHITE} roughness={0.55} /></mesh>)}
  <mesh><torusGeometry args={[0.385, 0.012, 8, 40]} /><meshStandardMaterial color="#b38a52" roughness={0.9} /></mesh>
</group>);
/** The captain's joke (script v4): a painted board "FOR SALE / SCRAP IRON" on a rope loop. The loop (0.3 m radius) lies in
 *  the x-y plane round the origin, like the Lifebelt's ring, so it hooks over a tube or drops round a neck the same way;
 *  the board (0.62 x 0.42 m) hangs under it, its face to +z.
 *    <ScrapSign p={at} rot={[0, yaw, swing]} />  */
export const ScrapSign: React.FC<PropP & {hook?: boolean}> = ({p, rot, s = 1, hook}) => (<group position={p} rotation={rot} scale={s} userData={INKED}>
  {hook && <group position={[0, 0.3, -0.03]}><mesh><boxGeometry args={[0.035, 0.09, 0.09]} /><meshStandardMaterial color="#2f343b" metalness={0.8} roughness={0.4} /></mesh>
    <mesh position={[0, -0.05, 0.035]}><boxGeometry args={[0.035, 0.035, 0.05]} /><meshStandardMaterial color="#2f343b" metalness={0.8} roughness={0.4} /></mesh></group>}
  <mesh><torusGeometry args={[0.3, 0.014, 8, 40]} /><meshStandardMaterial color="#b38a52" roughness={0.9} /></mesh>
  <mesh position={[0, -0.52, 0]} castShadow material={signMat('scrap23b', ['SCRAP IRON', 'FOR SALE'], '#f3e6c4', '#b2342c', 256, 176)}><boxGeometry args={[0.62, 0.42, 0.025]} /></mesh>
  <mesh position={[0, -0.52, -0.014]}><boxGeometry args={[0.66, 0.46, 0.012]} /><meshStandardMaterial color="#7a5a36" roughness={0.85} /></mesh>
</group>);
/** A big steel spanner 0.62 m long (the Meshy wrench, tools23.tsx): its handle runs down -y from the jaw at the origin,
 *  the jaw opens up +y, the flat faces z. Put p on the nut and turn rot to work it; the hand's hold is at
 *  spannerGrip(p, rot). HexNut (tools23.tsx) at the same p, rot and s sits in its jaw.
 *    <Spanner p={nut} rot={[0, 0, angle]} />  */
export const Spanner: React.FC<PropP> = (props) => <SteelWrench {...props} />;
/** the world point `down` metres down the spanner's handle from its jaw (the near hand about 0.5, the far one 0.35) */
export const spannerGrip = (p: V3, rot: V3, down = 0.5, s = 1): V3 => v([0, -down * s, 0]).applyEuler(new THREE.Euler(...rot)).add(v(p)).toArray() as V3;
const wedge = (): THREE.ExtrudeGeometry => { const h = new THREE.Shape(); h.moveTo(-0.24, 0); h.lineTo(0.24, 0); h.lineTo(0.24, 0.26); h.lineTo(-0.24, 0.03); h.closePath();
  return new THREE.ExtrudeGeometry(h, {depth: 0.3, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2}); };
let chockGeo: THREE.ExtrudeGeometry | null = null;
/** oak for the chock (review: the flat orange wedge read as crude 3D art): a painted grain of long streaks,
 *  a knot and end checks, wrapped at 0.5 m a repeat on the extrusion's own metre UVs */
let chockMat: THREE.MeshStandardMaterial | null = null;
const oak = (): THREE.MeshStandardMaterial => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!;
  g.fillStyle = '#8b5a2b'; g.fillRect(0, 0, 512, 512);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) { const y = rnd() * 512, w = 0.6 + rnd() * 2.6, dark = rnd() < 0.62;
    g.strokeStyle = dark ? `rgba(58,32,12,${0.18 + rnd() * 0.3})` : `rgba(206,150,92,${0.12 + rnd() * 0.22})`; g.lineWidth = w; g.beginPath();
    const ph = rnd() * 6.3, am = 1.5 + rnd() * 5; g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + am * Math.sin(x / 512 * Math.PI * 2 + ph)); g.stroke(); }
  for (const [kx, ky, kr] of [[150, 200, 20], [390, 380, 13]]) for (let q = kr; q > 2; q -= 3) { g.strokeStyle = `rgba(48,26,10,${0.25 + 0.5 * (1 - q / kr)})`; g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(kx, ky, q * 1.7, q, 0, 0, Math.PI * 2); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({map: t, roughness: 0.78, metalness: 0});
};
/** A wooden wedge 0.48 m long, 0.26 m high and 0.3 m wide on its base at p, its tall end toward its own +x.
 *    <Chock p={[HW, railTop, wheelZ]} rot={[0, Math.PI / 2, 0]} />  */
export const Chock: React.FC<PropP> = ({p, rot, s = 1}) => (<group position={p} rotation={rot} scale={s} userData={INKED}>
  <mesh position={[0, 0, -0.15]} geometry={(chockGeo ??= wedge())} castShadow material={(chockMat ??= oak())} />
  {[-0.1, 0.1].map((z) => <mesh key={z} position={[0.243, 0.13, z]}><boxGeometry args={[0.012, 0.27, 0.035]} /><meshStandardMaterial color="#3a3f46" metalness={0.8} roughness={0.4} /></mesh>)}
</group>);
/** A cloth with capitals between two striped posts that stand on a and b (their feet), the cloth's middle sagging and
 *  stirring a little. h: the posts' height, d: the cloth's depth, metres. The letters read from the side where a is at
 *  the left; the back shows the plain cloth.
 *    <Banner a={[3.5, -3, -26]} b={[3.5, -3, -9]} text="RACE DAY" t={t} />  */
export const Banner: React.FC<{a: V3; b: V3; text: string; t: number; h?: number; d?: number; bg?: string; ink?: string}> = ({a, b, text, t, h = 7, d = 1.5, bg = CREAM, ink = RED}) => {
  const A = v(a), B = v(b), w = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), top = Math.max(a[1], b[1]) + h, N = 24;
  const geo = useMemo(() => new THREE.PlaneGeometry(w, d, N, 1), [w, d]);
  const mat = useMemo(() => signMat('banner23' + text, [text], bg, ink, 1024, Math.round(1024 * d / w / 32) * 32 || 96), [text, bg, ink, w, d]);
  const back = useMemo(() => new THREE.MeshLambertMaterial({color: bg, side: THREE.BackSide}), [bg]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= N; i++) for (const row of [0, 1]) { const u = i / N, sag = 0.12 * d * Math.sin(Math.PI * u), k = row * (N + 1) + i;
    pos.setXYZ(k, (u - 0.5) * w, (row ? -d / 2 : d / 2) - sag, 0.05 * Math.sin(t * 2.6 + u * 9) * Math.sin(Math.PI * u)); }
  pos.needsUpdate = true;
  return (<group userData={INKED}>
    <group position={[(A.x + B.x) / 2, top - d / 2 - 0.15, (A.z + B.z) / 2]} rotation={[0, yaw, 0]}><mesh geometry={geo} material={mat} /><mesh geometry={geo} material={back} /></group>
    {[A, B].map((P, i) => <group key={i} position={[P.x, 0, P.z]}>
      <mesh position={[0, (P.y + top) / 2, 0]} castShadow><cylinderGeometry args={[0.09, 0.11, top - P.y, 14]} /><meshStandardMaterial color={WHITE} roughness={0.7} /></mesh>
      <mesh position={[0, top + 0.12, 0]}><sphereGeometry args={[0.17, 16, 12]} /><meshStandardMaterial color={RED} roughness={0.5} /></mesh></group>)}
  </group>);
};
const dropMat = () => new THREE.MeshStandardMaterial({color: '#bfe9f2', roughness: 0.15, transparent: true, opacity: 0.9});
let drips: THREE.MeshStandardMaterial | null = null;
/** Drops that let go one after another from each world point and fall to `floor`, faster as they fall. every: seconds
 *  between two drops of one point; r: a drop's radius.
 *    <Drips t={t} points={[carPoint(f, 1.7, 3, -2.6)]} floor={levelAt(f)} />  */
export const Drips: React.FC<{t: number; points: V3[]; floor: number; every?: number; r?: number}> = ({t, points, floor, every = 0.5, r = 0.035}) => { drips ??= dropMat();
  return <>{points.flatMap((p, i) => { const fall = Math.sqrt(2 * Math.max(0.01, p[1] - floor) / 9.8), n = Math.ceil(fall / every);
    return Array.from({length: n}, (_, j) => { const a = ((t + i * 0.37 * every) % every) + j * every;
      return a > fall ? null : <mesh key={i + '_' + j} material={drips!} layers={NOINK} position={[p[0], p[1] - 4.9 * a * a, p[2]]} scale={[r, r * (1 + 3 * a), r]}><sphereGeometry args={[1, 10, 8]} /></mesh>; }); })}</>;
};
/** A painted line of capitals on a hull or a wall: a thin board at p facing yaw, w x h metres.
 *    <Plate p={steamerPoint(f, 5, 1.7, 2.45)} yaw={0} text="NEEDS 6 FT" w={2.6} h={0.55} />  */
export const Plate: React.FC<{p: V3; yaw?: number; rot?: V3; text: string; w: number; h: number; bg?: string; ink?: string}> = ({p, yaw = 0, rot, text, w, h, bg = CREAM, ink = EDGE}) => (
  <mesh position={p} rotation={rot ?? [0, yaw, 0]} userData={INKED} material={signMat('plate23' + text, text.split('\n'), bg, ink, 512, Math.round(512 * h / w))}><boxGeometry args={[w, h, 0.02]} /></mesh>);
