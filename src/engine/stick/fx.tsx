// ENGINE stick/fx: contact effects (from the rebuild study, kit-docs 36/37, roles/09). Opt-in. Toon smoke puffs
// (white option), muzzle flash with a glow ring, sparks, rain (thin option), dust, deck cracks with splinters, hit star
// with a dark outline, wave crash, splinters, spark fountain. Each is a pure function of time t and its start t0.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {basic, mat, canvasTex, hash, cl, type V3} from './util';

const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 20, 14), PLANE = new THREE.PlaneGeometry(1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 6);
/** round 4 (the user: "the dust bubbles look like actual dust bubbles"): cartoon puffs are cel-shaded in three tones
 *  (lit, mid, shade), not smooth plastic balls */
const TOON_RAMP = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toonCache = new Map<string, THREE.MeshToonMaterial>();
const toon = (col: string, op: number, self = 0) => { const k = col + op + '_' + self; let m = toonCache.get(k);
  if (!m) { m = new THREE.MeshToonMaterial({color: col, gradientMap: TOON_RAMP, transparent: op < 1, opacity: op, depthWrite: op >= 1, emissive: col, emissiveIntensity: self}); toonCache.set(k, m); } return m; };
const glowTex = () => canvasTex('glow', 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(0.3, 'rgba(255,240,170,0.85)'); r.addColorStop(0.65, 'rgba(255,200,80,0.3)'); r.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const ringTex = () => canvasTex('ring2', 256, 256, (g) => { g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 24; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke(); });
/* round 9 (w5, VFX r7): the reference's hit star is yellow with a dark outline, not grey-white */
const starTex = () => canvasTex('star3', 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 8, 128, 128, 120); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.35, '#ffe066'); gr.addColorStop(1, '#ffc21a'); g.fillStyle = gr; g.strokeStyle = '#2a1a0a'; g.lineWidth = 9; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 50 : 122; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); });
const crackTex = () => canvasTex('crack', 512, 512, (g) => { g.strokeStyle = 'rgba(40,20,12,0.95)'; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { let x = 256, y = 256, a = (i / 14) * Math.PI * 2 + hash(i) * 0.3; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (hash(i * 9 + k) - 0.5) * 0.7; const L = 22 + 14 * hash(i + k * 3); x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineWidth = Math.max(1.5, 7 - k); g.lineTo(x, y); } g.stroke(); } });

const crackBoldTex = () => canvasTex('crackBold', 512, 512, (g) => { g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 12; i++) { let x = 256, y = 256, a = (i / 12) * Math.PI * 2 + hash(i) * 0.4;
    g.strokeStyle = pass ? 'rgba(25,12,18,0.95)' : 'rgba(255,230,200,0.55)'; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (hash(i * 9 + k) - 0.5) * 0.8; const L = 26 + 16 * hash(i + k * 3); x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineWidth = Math.max(3, 16 - 2 * k) + (pass ? 0 : 6); g.lineTo(x + (pass ? 0 : 2), y + (pass ? 0 : 2)); } g.stroke(); } });

/** a camera-facing sprite plane (the caller passes the camera position) */
const Sprite: React.FC<{p: V3; s: number; tex: THREE.Texture; cam: THREE.Vector3; op?: number; col?: string; add?: boolean}> = ({p, s, tex, cam, op = 1, col = '#ffffff', add}) => {
  const q = useMemo(() => new THREE.Quaternion(), []);
  const m = new THREE.Matrix4().lookAt(cam, new THREE.Vector3(...p), new THREE.Vector3(0, 1, 0)); q.setFromRotationMatrix(m);
  return <mesh geometry={PLANE} position={p} quaternion={q} scale={s} renderOrder={add ? 1000 : 20}
    material={basic(col, {map: tex, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false})} />;
};

/** a puff of round smoke balls bursting out along dir from p at t0 */
/** round 2 (VFX critic): a puff is many small shaded balls (2.2x the count asked for, 0.55x the size), tinted warm
 *  beige by default, gone within about 0.9 s unless the shot asks for a longer life */
export const Smoke: React.FC<{p: V3; dir: V3; t: number; t0: number; n?: number; s?: number; col?: string; life?: number; /** round 5: self-light 0..1 so white smoke stays white in shade (0.35 is a good start) */ white?: number}> = ({p, dir, t, t0, n = 9, s = 1, col = '#f4f0ea', life = 0.9, white = 0}) => {
  const u = (t - t0) / life; if (u < 0 || u > 1) return null;
  const N = Math.round(n * 2.2);
  const balls = useMemo(() => Array.from({length: N}, (_, i) => ({d: 0.3 + 1.1 * hash(i + p[0]), sx: (hash(i * 3) - 0.5) * 1.6, sy: (hash(i * 5) - 0.3) * 1.2, sz: (hash(i * 7) - 0.5) * 1.6, r: (0.35 + 0.35 * hash(i * 11)) * 0.75})), [N, p]);   // round 5 (VFX r4): a lumpy mass that grows, not beads
  const e = 1 - Math.pow(1 - cl(u * 1.6), 3);
  const fade = Math.round(cl(1.25 - Math.pow(u, 1.4)) * 5) / 5;   // round 4 (VFX r3): puffs fade out, they do not pop off
  return (<group position={p}>{balls.map((b, i) => <mesh key={i} geometry={SPH} material={toon(col, fade, white)}
    position={[(dir[0] * b.d + b.sx * 0.6) * e * 2 * s, (dir[1] * b.d + b.sy * 0.6) * e * 2 * s + u * 0.6 * s, (dir[2] * b.d + b.sz * 0.6) * e * 2 * s]}
    scale={b.r * s * (0.3 + 1.6 * e) * (1 - Math.pow(u, 4))} />)}</group>);
};

/** a muzzle flash: a glow, a white ring, a yellow star burst; 0.35 s */
export const Flash: React.FC<{p: V3; t: number; t0: number; cam: THREE.Vector3; s?: number; big?: boolean}> = ({p, t, t0, cam, s = 1, big}) => {
  const u = (t - t0) / (big ? 0.6 : 0.4); if (u < 0 || u > 1) return null;
  return (<>
    {big && <Sprite p={p} s={s * (6 + 5 * u)} tex={glowTex()} cam={cam} op={(1 - u) * 0.9} col={'#fff6c8'} add />}
    {big && <Sprite p={p} s={s * (3.5 + 2 * u)} tex={glowTex()} cam={cam} op={1 - u * u} add />}
    <Sprite p={p} s={s * (2.0 + 2.2 * u)} tex={glowTex()} cam={cam} op={(1 - u) * 0.8} add />
    <Sprite p={p} s={s * (1.2 + 4.5 * u)} tex={ringTex()} cam={cam} op={1 - u} />
    <Sprite p={p} s={s * (1.6 + 1.2 * u)} tex={starTex()} cam={cam} op={cl(1.4 - 1.6 * u)} />
    {/* round 3 (VFX critic r2): a white-hot core and a saturated yellow body inside the glow */}
    <Sprite p={p} s={s * (0.75 + 0.5 * u)} tex={glowTex()} cam={cam} op={(1 - u) * 0.55} col={'#ffd02a'} add />
    <Sprite p={p} s={s * (0.7 + 0.35 * u)} tex={glowTex()} cam={cam} op={1 - u * u} col={'#ffffff'} add />   {/* round 4: a white core inside a ring, not a yellow screen */}
    <Sparks p={p} t={t} t0={t0 + 0.05} dur={0.45} n={44} s={s * 2.2} thin />
  </>);
};

/** a glow sprite (lantern, torch, box glow) */
/** light: also cast a warm point light of this strength from the glow (a lantern or torch lights what is near it) */
export const Glow: React.FC<{p: V3; s: number; cam: THREE.Vector3; op?: number; col?: string; light?: number}> = ({p, s, cam, op = 1, col, light}) => (<>
  <Sprite p={p} s={s} tex={glowTex()} cam={cam} op={op} col={col} add />
  {light ? <pointLight position={p} color={col ?? '#ffb860'} intensity={light} distance={s * 4} decay={1.6} /> : null}
</>);

/** a hit star on a slap or impact */
export const HitStar: React.FC<{p: V3; t: number; t0: number; cam: THREE.Vector3; s?: number}> = ({p, t, t0, cam, s = 1}) => {
  const u = (t - t0) / 0.35; if (u < 0 || u > 1) return null;
  return <Sprite p={p} s={s * 0.55 * (0.6 + 0.7 * Math.sin(u * Math.PI))} tex={starTex()} cam={cam} op={1 - u * u} />;
};

/** sparks flying from p for dur seconds (fuse, impact) */
export const Sparks: React.FC<{p: V3; t: number; t0: number; dur?: number; n?: number; s?: number; thin?: boolean}> = ({p, t, t0, dur = 1, n = 16, s = 1, thin}) => {
  if (t < t0 || t > t0 + dur) return null;
  return (<group position={p}>{Array.from({length: n}, (_, i) => { const ph = ((t - t0) * 3 + hash(i)) % 1, a = hash(i * 3) * Math.PI * 2, el = 0.3 + hash(i * 5) * 1.0;
    const d = ph * 0.6 * s, dir = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    return <mesh key={i} geometry={CYL} quaternion={q} position={[dir.x * d, dir.y * d - ph * ph * 0.2, dir.z * d]} scale={[(thin ? 0.003 : 0.008) * s, 0.09 * s, (thin ? 0.003 : 0.008) * s]} material={basic(i % 3 ? '#ffd23a' : '#fff6c0', {toneMapped: false})} />; })}</group>);
};

/** rain streaks around the camera */
/** n and op are settable per shot (scene.rain): a face ECU wants ~80 streaks at 0.15 */
/** thin (round 5, w3): finer, shorter streaks for drizzle and the storm close-ups */
export const Rain: React.FC<{t: number; cam: THREE.Vector3; n?: number; op?: number; thin?: boolean}> = ({t, cam, n = 650, op = 0.42, thin}) => (
  <group>{Array.from({length: n}, (_, i) => { const x = cam.x + (hash(i) - 0.5) * 22, z = cam.z + (hash(i + 500) - 0.5) * 22, ph = (t * 1.6 + hash(i + 900)) % 1;
    return <mesh key={i} geometry={CYL} position={[x, cam.y + 7 - ph * 14, z]} rotation={[0.15, 0, 0.12]} scale={thin ? [0.005, 0.3, 0.005] : [0.009, 0.55, 0.009]} material={basic('#c8d0ff', {transparent: true, opacity: op, depthWrite: false})} />; })}</group>);

/** deck cracks: a dark radial crack decal lying on the deck at p, growing in over 0.15 s */
/** bold: thick ridged cracks with a lit edge (the reference's storm-deck cracks) */
export const Cracks: React.FC<{p: V3; t: number; t0: number; s?: number; ry?: number; bold?: boolean; split?: boolean}> = ({p, t, t0, s = 1, ry = 0, bold, split}) => {
  if (t < t0) return null; const k = cl((t - t0) / 0.15);
  const decal = <mesh geometry={PLANE} position={[p[0], p[1] + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, ry]} scale={s * (0.4 + 0.6 * k)} renderOrder={2}
    material={basic('#ffffff', {map: bold === false ? crackTex() : crackBoldTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})} />;
  if (bold === false || split === false) return decal;
  return <>{decal}<Splits p={p} k={k} s={s} ry={ry} /></>;
};

/** round 6 (production designer r5, workers w3/w6): cracks are splintered GAPS, not lines. Dark gaps open along the
 *  boards, cream splinter edges catch the light along them, and 3 broken boards tilt up at the centre. */
const SPLIT_N = 6;
/* round 7 (designer r6): the round-6 gaps were black voids over a third of the deck. The reference keeps a golden
 * deck with THIN dark cracks and thin straw splinters, so gaps are 1-1.5 cm and the broken boards small. */
const Splits: React.FC<{p: V3; k: number; s: number; ry: number}> = ({p, k, s, ry}) => (
  <group position={[p[0], p[1], p[2]]} rotation={[0, ry, 0]} scale={s}>
    {Array.from({length: SPLIT_N}, (_, i) => {
      const a = (i / SPLIT_N) * Math.PI * 2 + hash(i * 3.1) * 0.6, len = (0.18 + 0.16 * hash(i * 7.7)) * k, w = 0.01 + 0.006 * hash(i * 5.3);
      const cx = Math.cos(a) * (0.06 + len / 2), cz = Math.sin(a) * (0.06 + len / 2);
      return <group key={i} position={[cx, 0.006, cz]} rotation={[0, -a, 0]}>
        <mesh geometry={BOX} material={basic('#1e120a')} scale={[len, 0.01, w]} />
        <mesh geometry={BOX} material={mat('#f0d9a4', 0.7)} position={[len * 0.05, 0.01, w * 0.9]} rotation={[0.3, 0, 0]} scale={[len * 0.6, 0.006, 0.007]} />
      </group>;
    })}
    {[0, 1].map((i) => { const a = i * 2.6 + 0.4;
      return <mesh key={'b' + i} geometry={BOX} material={mat('#c99a5c', 0.75)} position={[Math.cos(a) * 0.06, 0.015 * k, Math.sin(a) * 0.06]}
        rotation={[(0.18 + 0.08 * i) * k * (i % 2 ? 1 : -1), a, 0.06 * i]} scale={[0.14, 0.014, 0.035]} />; })}
  </group>);

/** a wave of white foam balls crashing over the rail at t0 (storm) */
export const WaveCrash: React.FC<{p: V3; t: number; t0: number; dir: V3; s?: number; col?: string}> = ({p, t, t0, dir, s = 1, col = '#dfe6ff'}) => (
  <Smoke p={p} dir={dir} t={t} t0={t0} n={22} s={s * 1.8} col={col} life={1.4} />);

/** splinters flying from an impact */
export const Splinters: React.FC<{p: V3; t: number; t0: number}> = ({p, t, t0}) => {
  const u = (t - t0) / 0.7; if (u < 0 || u > 1) return null;
  return <group position={p}>{Array.from({length: 10}, (_, i) => { const a = hash(i * 13) * Math.PI * 2, v = 1.5 + hash(i) * 1.5;
    return <mesh key={i} geometry={new THREE.BoxGeometry(1, 1, 1)} material={mat('#d8a060', 0.8)} position={[Math.cos(a) * v * u, 1.8 * u - 3 * u * u + 0.1, Math.sin(a) * v * u]} rotation={[u * 9 + i, u * 7, 0]} scale={[0.04, 0.12, 0.02]} />; })}</group>;
};

/** a tall fountain of sparks rising from a touch hole or fuse (S30: the reference's spark columns behind each breech) */
export const SparkFountain: React.FC<{p: V3; t: number; t0: number; dur?: number; h?: number; n?: number}> = ({p, t, t0, dur = 1.2, h = 1.6, n = 40}) => {
  if (t < t0 || t > t0 + dur) return null;
  return (<group position={p}>{Array.from({length: n}, (_, i) => { const ph = ((t - t0) * 2.2 + hash(i * 1.7)) % 1, a = hash(i * 5) * Math.PI * 2, sp = 0.15 + 0.35 * hash(i * 3);
    const x = Math.cos(a) * sp * ph, z = Math.sin(a) * sp * ph, y = h * (ph * 1.4 - ph * ph * 0.6);
    return <mesh key={i} geometry={CYL} position={[x, y, z]} rotation={[Math.cos(a) * 0.3 * ph, 0, Math.sin(a) * 0.3 * ph]} scale={[0.01, 0.12, 0.01]} material={basic(i % 4 ? '#ffd23a' : '#fff6c0', {toneMapped: false})} />; })}</group>);
};
