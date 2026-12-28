// the reference Shorts study effects (kit-docs/references/45_SZ_LOOK_SWITCH.md, section 22, changes 11, 12, 14, 15). A
// story mounts these in its SetMarks behind the look/sz switch; nothing here is drawn by the kit on its own.
//   Splash      the tank recipe (study 20.4, SP1): a column and a crown of soft lit water, then stretched drops with
//               one white dot each whose number falls to nothing over 34 frames, white flecks, flat ripple rings where
//               the drops land, on a patch of foam (FoamPatch; FoamRoll: a small wave of foam along a line)
//   SmokeTrail  smoke born in the WORLD at a moving source (a pipe's bowl) that rises on its own, lit and soft
//   Glint       one timed star on a shiny part: a disc and four thin rays, sized in screen pixels
//   Veil        a cream spray veil over the whole picture that covers a cut
//   easeShare   the eased frames of a grab (5) or a hand-off (7), from core/handoff.ts
// Every piece is a pure function of the frame (a fraction of a frame too: the people layer's sub-frame pictures) and
// a seed. No piece is cut in the middle of its life: each draws nothing before its moment and after its own end.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {NOINK} from '../look/ink';
import type {V3} from '../core/clock';
import {rnd, PuffMaterial, SoftLit} from './fx';

const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const BALL = new THREE.SphereGeometry(1, 14, 10);
const FLAT_RING = new THREE.RingGeometry(0.86, 1, 36);
const QUAD = new THREE.PlaneGeometry(1, 1);
const CLIP = new THREE.PlaneGeometry(2, 2);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const G = 9.8;

// the eased frames of grabs and hand-offs (change 15) are plain numbers: core/handoff.ts
export {EASE5, EASE7, easeShare} from '../core/handoff';

// ------------------------------------------------------------------ the splash (change 11)
/** the frame each of the 35 drops is thrown (after contact) and the frame it falls back into the water: the numbers
 *  of the study's count (3, 5, 7, 8, 15, 20, 25, 30, 35 on frames 2-10; 35 to frame 15; then 30, 30, 25, 25, 20, 20,
 *  15, 15, 12, 8, 6, 5, 3, 2, 2, 2, 2, 1, 0 on frames 16-34) */
const DROP_BORN = [2, 2, 2, 3, 3, 4, 4, 5, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10];
const DROP_DIES = [16, 16, 16, 16, 16, 18, 18, 18, 18, 18, 20, 20, 20, 20, 20, 22, 22, 22, 22, 22, 24, 24, 24, 25, 25, 25, 25, 26, 26, 27, 28, 28, 29, 33, 34];
export const SPLASH_DROPS = DROP_BORN.length;
/** the splash's last frame after contact (the last ripple ring is gone) */
export const SPLASH_FRAMES = 58;
const RING_LIFE = 24;
/** how many drops are in the air fr frames after contact (the study's count; a check reads it) */
export const splashDropsAt = (fr: number): number => DROP_BORN.reduce((n, b, i) => n + (fr >= b && fr < DROP_DIES[drop(i).die] ? 1 : 0), 0);
/** drop i: which death it takes (the first thrown are not the first to fall: a fixed shuffle) */
function drop(i: number): {die: number} { return {die: (i * 12 + 5) % SPLASH_DROPS}; }

// ---- the splash's water (render phase): soft lit balls, never a hard-edged surface ----
const FOAM_HEX = '#f4fbfa', WATER_HEX = '#d7ecee';
const SOFT_DISC_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SOFT_DISC_FRAG = `
uniform vec3 col; uniform float op; uniform float seed; varying vec2 vUv;
void main() {
  vec2 q = vUv * 2.0 - 1.0; float a = atan(q.y, q.x), r = length(q);
  // a ragged edge (three waves round the rim) that falls away over the outer half: foam, not a plate
  float rim = 0.78 + 0.1 * sin(a * 3.0 + seed) + 0.07 * sin(a * 7.0 + seed * 2.3) + 0.05 * sin(a * 13.0 + seed * 4.1);
  float k = 1.0 - smoothstep(rim * 0.45, rim, r);
  gl_FragColor = vec4(col, op * k);
}`;
/** a patch of foam lying on the water at p: a flat disc with a ragged edge that fades out over its outer half
 *  (rx, rz its half sizes in metres) */
export const FoamPatch: React.FC<{p: V3; rx: number; rz?: number; opacity: number; col?: string; seed?: number}> = ({p, rx, rz = rx * 0.7, opacity, col = FOAM_HEX, seed = 1}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: SOFT_DISC_VERT, fragmentShader: SOFT_DISC_FRAG, transparent: true, depthWrite: false,
    uniforms: {col: {value: new THREE.Color(col)}, op: {value: 0}, seed: {value: seed}}}), [col, seed]);
  if (opacity <= 0.003) return null;
  mat.uniforms.op.value = opacity;
  return <mesh geometry={QUAD} material={mat} position={[p[0], p[1] + 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[rx * 2, rz * 2, 1]} layers={NOINK} renderOrder={10} />;
};
/** one soft ball of water: w its radius across, h its radius along `along` (a unit direction; up if absent) */
const Blob: React.FC<{p: [number, number, number]; w: number; h: number; hex: string; op: number; i: number; along?: THREE.Vector3}> = ({p, w, h, hex, op, i, along}) => (
  op <= 0.004 ? null : <mesh geometry={BALL} position={p} quaternion={along ? new THREE.Quaternion().setFromUnitVectors(Y_AXIS, along) : undefined} scale={[w, h, w]} layers={NOINK} renderOrder={13}>
    <SoftLit hex={hex} opacity={op} sun={0.22} k={0.95 + 0.07 * rnd(29, i)} />
  </mesh>);

type SplashP = {p: V3; fr: number; size?: number; dir?: V3; seed?: number; col?: string; pick?: (i: number) => boolean};
const JETS = 11, JET_BALLS = 5, CORE_BALLS = 5, SKIRT_BALLS = 12;
/** the splash of a contact with water at p (a point on the water), fr frames after the contact (study 20.4, the tank
 *  splash). size 1: a crown about 2.6 m across and 2.4 m high. dir leans the throw (x, z).
 *  Frames 1-4 a column and a crown of water stand up: soft, lit, see-through balls (a thick core, eleven jets that lean
 *  out and end at different heights, a low wide skirt), on a patch of foam; by frame 10 they have thinned to nothing
 *  while the drops (stretched, one white dot each; the study's count per frame, DROP_BORN and DROP_DIES) fly from the
 *  crown's rim and fall back; flat ring pairs spread where 25 of them land; gone SPLASH_FRAMES after the contact.
 *  pick: which of the 35 drops this splash throws (two splashes side by side share the count). */
export const Splash: React.FC<SplashP> = ({p, fr, size = 1, dir = [0, 0, 0], seed = 7, col = FOAM_HEX, pick}) => {
  const m = useMemo(() => {
    const water = new THREE.Color(WATER_HEX);
    return {drop: new THREE.MeshLambertMaterial({color: water.clone().multiplyScalar(0.25), emissive: water.clone().multiplyScalar(0.68), transparent: true, opacity: 0.92, depthWrite: false}),
      dot: new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, depthWrite: false})};
  }, []);
  if (fr < 0 || fr > SPLASH_FRAMES) return null;
  const R0 = 0.62 * size, H = 2.4 * size;
  // the crown: up in 4 frames, then it goes on a little higher and wider while it thins to nothing by frame 10
  const grow = cl(fr / 4) ** 0.6, late = cl((fr - 4) / 6), thin = 1 - late, rise = grow + 0.14 * late, wide = 1 + 0.3 * late;
  const balls: React.ReactNode[] = [];
  if (thin > 0) {
    for (let j = 0; j < JETS; j++) {
      const a = (j + 0.6 * (rnd(seed, j + 300) - 0.5)) / JETS * Math.PI * 2, lean = 0.22 + 0.34 * rnd(seed, j + 320), h = H * (0.55 + 0.45 * rnd(seed, j + 340));
      const ca = Math.cos(a), sa = Math.sin(a) * 0.75, along = new THREE.Vector3(ca * lean + dir[0] * 0.3, 1, sa * lean + dir[2] * 0.3).normalize();
      for (let k = 0; k < JET_BALLS; k++) {
        const u = k / (JET_BALLS - 1), out = (R0 + lean * h * u ** 1.3 * grow) * wide, w = size * (0.3 - 0.19 * u) * (0.85 + 0.3 * rnd(seed, j * 7 + k + 360));
        balls.push(<Blob key={'j' + j + '_' + k} i={j * 5 + k} hex={u > 0.55 ? WATER_HEX : col} along={along} w={w} h={w * (1.9 - 0.5 * u) * (0.45 + 0.55 * grow)}
          p={[p[0] + ca * out + dir[0] * u, p[1] + h * u * rise + w * 0.3, p[2] + sa * out + dir[2] * u]} op={0.6 * thin * (1 - 0.4 * u)} />);
      }
    }
    for (let k = 0; k < CORE_BALLS; k++) {
      const u = k / (CORE_BALLS - 1), w = size * (0.52 - 0.3 * u);
      balls.push(<Blob key={'c' + k} i={60 + k} hex={col} w={w} h={w * 1.5 * (0.4 + 0.6 * grow)} op={0.7 * thin}
        p={[p[0] + 0.12 * size * (rnd(seed, k + 400) - 0.5) + dir[0] * u * 0.5, p[1] + H * 0.72 * u * rise + w * 0.4, p[2] + 0.12 * size * (rnd(seed, k + 420) - 0.5) + dir[2] * u * 0.5]} />);
    }
    for (let k = 0; k < SKIRT_BALLS; k++) {
      const a = (k + rnd(seed, k + 440)) / SKIRT_BALLS * Math.PI * 2, out = R0 * (1.3 + 1.0 * rnd(seed, k + 460)) * grow * wide, w = size * (0.3 + 0.2 * rnd(seed, k + 480));
      balls.push(<Blob key={'s' + k} i={70 + k} hex={WATER_HEX} w={w} h={w * 0.5} op={0.42 * thin}
        p={[p[0] + Math.cos(a) * out, p[1] + H * (0.06 + 0.1 * rnd(seed, k + 500)) * grow, p[2] + Math.sin(a) * out * 0.75]} />);
    }
  }
  const drops: React.ReactNode[] = [], rings: React.ReactNode[] = [];
  for (let i = 0; i < SPLASH_DROPS; i++) {
    if (pick && !pick(i)) continue;
    const b = DROP_BORN[i], d = DROP_DIES[drop(i).die], T = (d - b) / 30;
    const a = rnd(seed, i) * Math.PI * 2, out = (1.6 + 2.6 * rnd(seed, i + 40)) * size;
    // it leaves the crown's rim, no higher than a fall of its whole flight allows
    const h0 = Math.min((0.5 + 1.9 * rnd(seed, i + 80)) * size, 0.45 * G * T * T), vy = (0.5 * G * T * T - h0) / T;
    const vx = Math.cos(a) * out + dir[0] * 2, vz = Math.sin(a) * out * 0.7 + dir[2] * 2;
    const x0 = p[0] + Math.cos(a) * R0 * 1.1, z0 = p[2] + Math.sin(a) * R0 * 0.8;
    if (fr >= b && fr < d) {
      const t = (fr - b) / 30, v = new THREE.Vector3(vx, vy - G * t, vz), n = v.clone().normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, n);
      const w = (0.055 + 0.03 * rnd(seed, i + 120)) * Math.sqrt(size), len = (0.2 + 0.2 * rnd(seed, i + 160)) * Math.sqrt(size) * cl(0.5 + v.length() / 8, 0.6, 1.3);
      const pos = new THREE.Vector3(x0 + vx * t, p[1] + h0 + vy * t - 0.5 * G * t * t, z0 + vz * t);
      drops.push(<group key={'d' + i} position={pos} quaternion={q}>
        <mesh geometry={BALL} material={m.drop} scale={[w, len, w]} layers={NOINK} renderOrder={14} />
        <mesh geometry={BALL} material={m.dot} position={[0, len * 0.45, 0]} scale={[w * 0.45, w * 0.45, w * 0.45]} layers={NOINK} renderOrder={15} />
      </group>);
    }
    // where it lands: two flat rings that spread on the water (five drops in seven leave them)
    const ra = fr - d;
    if (i % 7 < 5 && ra >= 0 && ra <= RING_LIFE) {
      const u = ra / RING_LIFE, r = (0.18 + 0.5 * Math.sqrt(u)) * (0.75 + 0.5 * rnd(seed, i + 200)) * Math.sqrt(size), op = 0.8 * (1 - u) ** 1.3;
      rings.push(<group key={'r' + i} position={[x0 + vx * T, p[1] + 0.03, z0 + vz * T]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={FLAT_RING} scale={[r, r, 1]} layers={NOINK} renderOrder={11}><meshBasicMaterial color={col} transparent opacity={op} depthWrite={false} /></mesh>
        <mesh geometry={FLAT_RING} scale={[r * 0.55, r * 0.55, 1]} layers={NOINK} renderOrder={11}><meshBasicMaterial color={col} transparent opacity={op * 0.8} depthWrite={false} /></mesh>
      </group>);
    }
  }
  // white flecks, frames 5 to 11: small bright dots thrown high and wide
  const flecks = fr >= 5 && fr < 12 ? Array.from({length: pick ? 8 : 14}, (_, i) => {
    const a = rnd(seed + 3, i) * Math.PI * 2, t = (fr - 2) / 30, o = (3 + 3 * rnd(seed + 3, i + 20)) * size, vy = (5 + 3 * rnd(seed + 3, i + 40)) * Math.sqrt(size), s = (0.022 + 0.014 * rnd(seed + 3, i + 60)) * Math.sqrt(size);
    return <mesh key={'f' + i} geometry={BALL} material={m.dot} scale={[s, s, s]} layers={NOINK} renderOrder={15}
      position={[p[0] + Math.cos(a) * o * t + dir[0] * t, p[1] + 0.6 * size + vy * t - 0.5 * G * t * t, p[2] + Math.sin(a) * o * 0.7 * t + dir[2] * t]} />;
  }) : null;
  // the foam the splash leaves on the water: it spreads for 20 frames and is gone with the last ring
  const foamR = R0 * (1.5 + 1.6 * cl(fr / 20) ** 0.6), foamOp = 0.62 * cl(fr / 2) * (1 - cl((fr - 26) / (SPLASH_FRAMES - 26))) ** 1.2;
  return (<>
    <FoamPatch p={p} rx={foamR} opacity={foamOp} col={col} seed={seed} />
    {balls}{drops}{flecks}{rings}
  </>);
};

/** a low roll of foam along a line on the water (a small wave running through): n soft lit balls from a to b, each
 *  bobbing, on a ragged foam patch; opacity 0..1 fades the whole roll in and out */
export const FoamRoll: React.FC<{a: V3; b: V3; t: number; opacity: number; n?: number; r?: number; seed?: number}> = ({a, b, t, opacity, n = 16, r = 0.3, seed = 9}) => {
  if (opacity <= 0.01) return null;
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  return (<>
    <FoamPatch p={mid} rx={len * 0.56} rz={r * 3.2} opacity={0.5 * opacity} seed={seed} />
    {Array.from({length: n}, (_, i) => { const u = (i + 0.5 + 0.5 * (rnd(seed, i) - 0.5)) / n, w = r * (0.7 + 0.7 * rnd(seed, i + 30)), bob = 0.5 + 0.5 * Math.sin(t * 5 + i * 1.9);
      return <Blob key={i} i={i} hex={i % 3 ? FOAM_HEX : WATER_HEX} w={w} h={w * (0.45 + 0.25 * bob)} op={0.55 * opacity * (0.75 + 0.25 * bob)}
        p={[a[0] + (b[0] - a[0]) * u, a[1] + w * 0.25, a[2] + (b[2] - a[2]) * u + r * 0.8 * (rnd(seed, i + 60) - 0.5)]} />; })}
  </>);
};

// ------------------------------------------------------------------ smoke born in the world (change 12)
type TrailP = {at: (t: number) => V3 | null; t: number; every?: number; life?: number; rise?: number; drift?: V3; r0?: number; r1?: number; alpha?: number; seed?: number};
/** smoke from a source that moves: a puff is born every `every` seconds where the source was THEN (at(time), null =
 *  no source) and from there it only rises (`rise` m/s) and drifts with the air, growing from r0 to r1 metres and
 *  thinning from `alpha` to nothing over `life` seconds. Lit and soft (fx PuffMaterial 'smoke'). */
export const SmokeTrail: React.FC<TrailP> = ({at, t, every = 2 / 30, life = 1.5, rise = 0.4, drift = [0.07, 0, 0.02], r0 = 0.018, r1 = 0.085, alpha = 0.42, seed = 4}) => {
  const k1 = Math.floor(t / every), k0 = Math.ceil((t - life) / every), out: React.ReactNode[] = [];
  for (let k = k0; k <= k1; k++) {
    const tb = k * every, q = at(tb), age = t - tb, u = age / life;
    if (!q || u < 0 || u >= 1) continue;
    // (render phase) a wisp, not a stack of balls: small puffs two frames apart that overlap, each a little off the
    // line and of its own size, the whole curling as it rises
    const r = (r0 + (r1 - r0) * Math.sqrt(u)) * (0.75 + 0.5 * rnd(seed, k + 60)), w = 0.035 * Math.sin(age * 3.1 + tb * 2.3) * u;
    out.push(<mesh key={k} geometry={BALL} layers={NOINK} renderOrder={12} scale={[r, r * 1.15, r]}
      position={[q[0] + drift[0] * age + w + 0.016 * (rnd(seed, k) - 0.5), q[1] + rise * age, q[2] + drift[2] * age + 0.6 * w + 0.016 * (rnd(seed, k + 30) - 0.5)]}>
      <PuffMaterial col="smoke" opacity={alpha * cl(age / 0.1) * (1 - u) ** 1.3} i={((k % 64) + 64) % 64} />
    </mesh>);
  }
  return <>{out}</>;
};

// ------------------------------------------------------------------ the glint (change 15)
/** the disc's width in pixels on each of the glint's nine frames (study 22.1) */
export const GLINT_PX = [0, 39, 71, 97, 107, 103, 82, 53, 16];
const glintPx = (x: number): number => { if (x <= 0 || x >= GLINT_PX.length) return 0; const i = Math.floor(x), b = i + 1 < GLINT_PX.length ? GLINT_PX[i + 1] : 0; return GLINT_PX[i] + (b - GLINT_PX[i]) * (x - i); };
const GLINT_VERT = `
uniform float sizePx; uniform vec2 res; varying vec2 vQ;
void main() {
  vQ = position.xy * 4.0;                                   // the quad is four discs wide: room for the rays
  vec4 c = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  c.xy += position.xy * 4.0 * sizePx * 2.0 / res * c.w;     // sized in screen pixels at any distance
  gl_Position = c;
}`;
const GLINT_FRAG = `
uniform vec3 core; uniform vec3 halo; uniform float turn; varying vec2 vQ;
float ray(vec2 q) { float l = abs(q.x); return (1.0 - smoothstep(0.0, 0.03 * max(0.0, 1.0 - l / 1.9) + 0.004, abs(q.y))) * step(l, 1.9); }
void main() {
  float cs = cos(turn), sn = sin(turn); vec2 q = vec2(cs * vQ.x - sn * vQ.y, sn * vQ.x + cs * vQ.y);
  float r = length(q);
  float c = 1.0 - smoothstep(0.1, 0.24, r), h = (1.0 - smoothstep(0.12, 0.5, r)) * 0.75, rays = max(ray(q), ray(q.yx)) * 0.9;
  float a = clamp(max(c, max(h, rays)), 0.0, 1.0);
  vec3 col = mix(halo, core, clamp(c + rays * 0.6, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}`;
type GlintP = {p: V3; fr: number; res?: [number, number]; core?: string; halo?: string; turn?: number};
/** one glint on a shiny part at p: fr = frames since it begins (9 frames, GLINT_PX), a pale core, a yellow halo and
 *  four thin tapered rays, always facing the lens, laid over the picture (never hidden by the part itself) */
export const Glint: React.FC<GlintP> = ({p, fr, res = [1080, 1920], core = '#fdfcc6', halo = '#feef9b', turn = 0.3}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: GLINT_VERT, fragmentShader: GLINT_FRAG, transparent: true, depthTest: false, depthWrite: false,
    // its own light over the picture, with its own alpha (the layer is laid over the set's picture afterwards: light
    // added without alpha would be lost where the layer is empty, and the shiny part is in the set)
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {sizePx: {value: 0}, res: {value: new THREE.Vector2(res[0], res[1])}, core: {value: new THREE.Color(core)}, halo: {value: new THREE.Color(halo)}, turn: {value: turn}}}), [core, halo, turn, res[0], res[1]]);
  const px = glintPx(fr);
  if (px <= 0) return null;
  mat.uniforms.sizePx.value = px;
  return <mesh geometry={QUAD} material={mat} position={p} layers={NOINK} renderOrder={40} frustumCulled={false} />;
};

// ------------------------------------------------------------------ the veil over a cut (change 14)
/** the share of the picture the veil covers on each of its frames: frame 1 begins, 80 % and more on frame 2, the cut
 *  on frame 8, three frames held, four clearing (study 22.1); [veil frame, cover] */
const VEIL_KEYS: [number, number][] = [[0.4, 0], [1, 0.46], [2, 0.84], [3, 0.97], [3.6, 1], [10.5, 1], [11, 0.8], [12, 0.5], [13, 0.24], [14, 0.07], [14.6, 0]];
/** the veil's first frame is 7 frames before the cut, its last 6 frames after it */
export const VEIL_LEAD = 7, VEIL_TAIL = 6;
/** the veil's cover (0..1) at frame f for a cut at frame `cut` */
export const veilCover = (f: number, cut: number): number => {
  const v = f - cut + 8;
  if (v <= VEIL_KEYS[0][0] || v >= VEIL_KEYS[VEIL_KEYS.length - 1][0]) return 0;
  for (let i = 1; i < VEIL_KEYS.length; i++) if (v <= VEIL_KEYS[i][0]) { const [a, ca] = VEIL_KEYS[i - 1], [b, cb] = VEIL_KEYS[i]; return ca + (cb - ca) * (v - a) / (b - a); }
  return 0;
};
/** the level of the veil's field g (the ramp from its corner plus the noise, VEIL_FRAG) under which the given share
 *  of the picture lies: the field's deciles over a 9:16 picture, so `cover` is the share that is covered */
const VEIL_LEVEL = [0.177, 0.308, 0.387, 0.439, 0.482, 0.541, 0.587, 0.635, 0.67, 0.723, 0.86];
const VEIL_SOFT = 0.07;
const veilLevel = (c: number): number => { const x = cl(c) * 10, i = Math.min(9, Math.floor(x)); return VEIL_LEVEL[i] + (VEIL_LEVEL[i + 1] - VEIL_LEVEL[i]) * (x - i) + (2 * cl(c) - 1) * VEIL_SOFT * 1.2; };
const VEIL_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const VEIL_FRAG = `
uniform float thr; uniform vec3 col; uniform vec2 from; uniform float seed; varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 3.7) + 0.15 * noise(p * 4.3 + 9.1); }
void main() {
  vec2 uv = vec2(vUv.x, vUv.y * 1.78);
  // the spray comes from one side (from) and billows: a ramp across the picture broken up by soft noise
  float ramp = clamp(distance(uv, vec2(from.x, from.y * 1.78)) / 1.9, 0.0, 1.0);
  float g = 0.55 * ramp + 0.45 * fbm(uv * 2.6);
  float a = clamp((thr - g) / ${(2 * VEIL_SOFT).toFixed(3)} + 0.5, 0.0, 1.0);   // a soft edge where g crosses the level
  a = a * a * (3.0 - 2.0 * a);
  float l = 0.965 + 0.07 * fbm(uv * 5.0 + 11.0);            // a few levels of light and dark inside it: steam, not a card
  gl_FragColor = vec4(col * l, a);
}`;
type VeilP = {cover: number; col?: string; from?: [number, number]; seed?: number};
/** a cream veil of spray over the whole picture, `cover` 0..1 of it (veilCover): it is drawn in front of everything
 *  in the people layer, in the picture's own plane (no place in the world), so the cut under it is never seen */
export const Veil: React.FC<VeilP> = ({cover, col = '#f7e8d0', from = [0, 0], seed = 1}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: VEIL_VERT, fragmentShader: VEIL_FRAG, transparent: true, depthTest: false, depthWrite: false,
    uniforms: {thr: {value: 0}, col: {value: new THREE.Color(col)}, from: {value: new THREE.Vector2(from[0], from[1])}, seed: {value: seed}}}), [col, from[0], from[1], seed]);
  if (cover <= 0) return null;
  mat.uniforms.thr.value = veilLevel(cover);
  return <mesh geometry={CLIP} material={mat} layers={NOINK} renderOrder={60} frustumCulled={false} />;
};
