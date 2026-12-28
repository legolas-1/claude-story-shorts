// ENGINE kits/pirate (from the rebuild study, kit-docs 36/37): a ship's deck (hide parts, tint, sail colour), sea,
// sky and clouds, enemy galleons, the hold, and props (ship cannon, cheese wheel, plank chest with tint, torch, barrels,
// shot pile). Opt-in: no video imports it yet. Colours were sampled for the rebuild; re-pick them for a new story.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {canvasTex, mat, basic, hash, type V3} from '../../stick/util';

const G = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cylLo: new THREE.CylinderGeometry(1, 1, 1, 10),
  sphere: new THREE.SphereGeometry(1, 24, 16), plane: new THREE.PlaneGeometry(1, 1), torus: new THREE.TorusGeometry(1, 0.12, 10, 28),
  cone: new THREE.ConeGeometry(1, 1, 18),
};
export const COL = {
  plank: '#cda86c', plankDark: '#7a4a2e', bulwark: '#8a4434', bulwarkDark: '#5c2a1e', railCap: '#5a2a18', mast: '#a3622f',
  sail: '#efe5cf', rope: '#3b2a1e', iron: '#2a2a31', carriage: '#b8452a', carriageDark: '#7e2a18', cheese: '#f5c443', rind: '#d99a2c',
  cabin: '#6e3a22', window: '#f4d457', hullEnemy: '#2a1c12', hullStripe: '#8a1f1c', sailBlack: '#1e1d22', sea: '#36b2bf', sky: '#3f74cf',
};

// ---------- textures ----------
const plankTex = (rep: [number, number]) => canvasTex('planks4', 512, 512, (g, w, h) => {
  g.fillStyle = COL.plank; g.fillRect(0, 0, w, h);
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const y = (r / rows) * h, off = hash(r) * w;
    const tone = 0.9 + 0.2 * hash(r * 7.3);
    g.fillStyle = `rgba(${Math.round(205 * tone)},${Math.round(166 * tone)},${Math.round(108 * tone)},1)`; g.fillRect(0, y + 2, w, h / rows - 4);
    g.strokeStyle = 'rgba(110,60,30,0.25)'; g.lineWidth = 2;
    for (let k = 0; k < 5; k++) { g.beginPath(); const yy = y + 8 + hash(r * 3 + k) * (h / rows - 16); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 4, w * 0.6, yy - 4, w, yy); g.stroke(); }
    g.fillStyle = COL.plankDark; g.fillRect(0, y, w, 4);
    const j1 = (off) % w, j2 = (off + w * (0.45 + 0.1 * hash(r + 9))) % w;
    g.fillRect(j1, y, 4, h / rows); g.fillRect(j2, y, 4, h / rows);
    g.fillStyle = 'rgba(60,32,16,0.75)'; for (const jx of [j1, j2]) for (const dy of [0.3, 0.7]) { g.beginPath(); g.arc((jx + 9) % w, y + dy * h / rows, 2.2, 0, 7); g.arc((jx - 6 + w) % w, y + dy * h / rows, 2.2, 0, 7); g.fill(); }
  }
}, rep);
const slatePlankTex = (rep: [number, number]) => canvasTex('slatePlanks', 512, 512, (g, w, h) => {
  g.fillStyle = '#5d6178'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) { const y = (r / 8) * h, tone = 0.88 + 0.22 * hash(r * 5.1);
    g.fillStyle = `rgb(${Math.round(93 * tone)},${Math.round(98 * tone)},${Math.round(122 * tone)})`; g.fillRect(0, y + 2, w, h / 8 - 4);
    g.fillStyle = '#2c2e40'; g.fillRect(0, y, w, 3); g.fillRect((hash(r) * w) % w, y, 3, h / 8); }
}, rep);
const bulwarkTex = (rep: [number, number]) => canvasTex('bulwark', 256, 256, (g, w, h) => {
  g.fillStyle = COL.bulwark; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? '#904a38' : '#82402e'; g.fillRect(0, r * h / 4 + 3, w, h / 4 - 3); g.fillStyle = COL.bulwarkDark; g.fillRect(0, r * h / 4, w, 3); }
}, rep);
const cheeseTex = () => canvasTex('cheese4', 256, 256, (g, w, h) => {
  g.fillStyle = COL.cheese; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(160,110,30,0.45)'; g.lineWidth = 1.5; g.beginPath(); const x = hash(i) * w, y = hash(i + 50) * h; g.moveTo(x, y); g.lineTo(x + 6 * (hash(i + 9) - 0.5), y + 6 * (hash(i + 19) - 0.5)); g.stroke(); }
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(190,130,40,0.55)'; g.beginPath(); g.arc(hash(i * 3) * w, hash(i * 5) * h, 2 + 5 * hash(i * 7), 0, 7); g.fill(); }
});
const skullTex = () => canvasTex('skullflag', 512, 512, (g, w, h) => {
  g.fillStyle = '#1b1a1f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#f4f1ea'; g.lineCap = 'round'; g.lineWidth = 44;
  g.beginPath(); g.moveTo(120, 380); g.lineTo(392, 160); g.moveTo(392, 380); g.lineTo(120, 160); g.stroke();
  g.fillStyle = '#f4f1ea'; for (const [x, y] of [[110, 390], [402, 390], [110, 150], [402, 150]]) { g.beginPath(); g.arc(x - 10, y, 26, 0, 7); g.arc(x + 10, y + 10, 26, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(256, 270, 112, 104, 0, 0, 7); g.fill(); g.fillRect(196, 320, 120, 70);
  g.fillStyle = '#1b1a1f'; g.beginPath(); g.ellipse(212, 270, 30, 34, 0, 0, 7); g.ellipse(300, 270, 30, 34, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(256, 300); g.lineTo(244, 326); g.lineTo(268, 326); g.fill();
  for (let i = 0; i < 4; i++) g.fillRect(212 + i * 26, 360, 8, 30);
  // straw hat on the skull
  g.fillStyle = '#f0c24a'; g.beginPath(); g.ellipse(256, 188, 160, 30, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(256, 160, 92, 62, 0, Math.PI, 0); g.fill(); g.fillStyle = '#c8262a'; g.fillRect(166, 168, 180, 20);
});
const skyTex = (night: boolean) => canvasTex(night ? 'sky_n' : 'sky_d', 16, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  if (night) { gr.addColorStop(0, '#0a0a24'); gr.addColorStop(0.42, '#1c1d52'); gr.addColorStop(0.52, '#3a3a78'); gr.addColorStop(1, '#0c0c26'); }   // round 5: near-black navy
  else { gr.addColorStop(0, '#3459ae'); gr.addColorStop(0.38, '#5a82cc'); gr.addColorStop(0.5, '#b9d3ee'); gr.addColorStop(1, '#3459ae'); }   // round 3: paler toward the horizon
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const seaTex = () => canvasTex('sea', 512, 512, (g, w, h) => {
  g.fillStyle = COL.sea; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const x = hash(i) * w, y = hash(i + 100) * h, L = 20 + 50 * hash(i + 7);
    g.strokeStyle = i % 3 ? 'rgba(130,220,225,0.55)' : 'rgba(255,255,255,0.65)'; g.lineWidth = 3 + 3 * hash(i + 3); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y - 5, x + L, y); g.stroke(); }
}, [24, 24]);

/** cream sail cloth with vertical panel seams and a darker hem (round 2: sails read flat from below) */
const sailSeamTex = () => canvasTex('sailseam', 256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,105,85,0.35)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h);
  g.fillStyle = 'rgba(110,95,75,0.45)'; g.fillRect(0, h - 10, w, 10); g.fillRect(0, 0, w, 6);
});

// ---------- sky, clouds, sea ----------
export const Sky: React.FC<{night?: boolean}> = ({night}) => (
  <mesh geometry={G.sphere} scale={380} material={basic('#ffffff', {map: skyTex(!!night), side: THREE.BackSide, fog: false, depthWrite: false})} renderOrder={-10} />);

const CLOUD_RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([150, 255]), 2, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const cloudMats: Record<string, THREE.MeshToonMaterial> = {};
const cloudMat = (night: boolean) => cloudMats[String(night)] ??= new THREE.MeshToonMaterial({color: night ? '#6a6ab0' : '#ffffff', gradientMap: CLOUD_RAMP, emissive: night ? '#1a1a40' : '#a8c4ee', emissiveIntensity: night ? 0.35 : 0.42});
export const Cloud: React.FC<{p: V3; s?: number; night?: boolean}> = ({p, s = 1, night}) => {
  const puffs = useMemo(() => Array.from({length: 7}, (_, i) => ({x: (i - 3) * 1.1 + hash(i + p[0]) * 0.6, y: Math.sin((i / 6) * Math.PI) * 1.3 * hash(i * 3 + p[2]) + 0.3, r: 1.1 + 0.9 * Math.sin((i / 6) * Math.PI)})), [p]);
  const m = cloudMat(!!night);
  return <group position={p} scale={s}>{puffs.map((q, i) => <mesh key={i} geometry={G.sphere} material={m} position={[q.x, q.y, 0]} scale={[q.r, q.r * 0.8, q.r * 0.25]} />)}</group>;   // round 4: flat, two-tone
};

/** col: an opt-in colour multiplied into the day sea (a deeper teal for the battle shots) */
export const Sea: React.FC<{t: number; y?: number; night?: boolean; col?: string}> = ({t, y = -3, night, col}) => {
  const tex = seaTex(); tex.offset.set(t * 0.01, t * 0.004);
  return <mesh geometry={G.plane} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} scale={[900, 900, 1]}
    material={night ? mat('#2a2f78', 0.4, 0, {map: tex, color: '#4a52a8'}) : mat(col ?? '#ffffff', 0.35, 0, {map: tex})} />;
};

// ---------- props ----------
const BARREL = new THREE.CylinderGeometry(0.17, 0.24, 1.7, 28, 1, true);
const SWELL = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 28, 1, true);
const MUZZLE_RING = new THREE.RingGeometry(0.13, 0.22, 28);
const BORE = new THREE.CylinderGeometry(0.13, 0.13, 0.56, 20, 1, true);
const MOULD = new THREE.TorusGeometry(0.225, 0.022, 8, 28);
const LIP = new THREE.TorusGeometry(0.21, 0.045, 14, 32);
/** a ship cannon on a red truck carriage; muzzle toward -z at ry 0 (doc 35: checked in a render); origin on the deck under the carriage centre */
export const Cannon: React.FC<{p: V3; ry?: number; s?: number; elev?: number; recoil?: number}> = ({p, ry = 0, s = 1, elev = 0.05, recoil = 0}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <group position={[0, 0, -recoil]}>
      {/* carriage: two stepped red cheeks + an axle box */}
      {[-1, 1].map((sd) => <group key={sd} position={[sd * 0.32, 0.25, 0]}>
        <mesh geometry={G.box} material={mat(COL.carriage, 0.7)} position={[0, 0, -0.1]} scale={[0.1, 0.34, 1.2]} castShadow />
        <mesh geometry={G.box} material={mat(COL.carriage, 0.7)} position={[0, 0.22, -0.35]} scale={[0.1, 0.2, 0.7]} castShadow />
        <mesh geometry={G.box} material={mat(COL.carriage, 0.7)} position={[0, 0.38, -0.55]} scale={[0.1, 0.16, 0.36]} castShadow />
      </group>)}
      <mesh geometry={G.box} material={mat(COL.carriageDark, 0.7)} position={[0, 0.16, -0.1]} scale={[0.56, 0.12, 1.1]} />
      {[0.38, -0.55].map((z, i) => [-1, 1].map((sd) => <group key={i + '' + sd}><mesh geometry={G.cyl} material={mat('#3a2418', 0.8)} position={[sd * 0.42, 0.14, z]} rotation={[0, 0, Math.PI / 2]} scale={[0.15, 0.08, 0.15]} castShadow /><mesh geometry={G.cyl} material={mat('#8a6a40', 0.6)} position={[sd * 0.47, 0.14, z]} rotation={[0, 0, Math.PI / 2]} scale={[0.05, 0.03, 0.05]} /></group>))}
      {/* barrel: tapered black iron with rings, glossy */}
      <group position={[0, 0.58, -0.1]} rotation={[-Math.PI / 2 + elev, 0, 0]}>
        <mesh geometry={BARREL} material={mat('#474852', 0.58, 0.18)} position={[0, 0.25, 0]} castShadow />   {/* round 7 (designer r6): satin, not mirror-black */}
        <mesh geometry={BARREL} material={basic('#16121a', {side: THREE.BackSide})} position={[0, 0.25, 0]} scale={[1.07, 1.0, 1.07]} />   {/* round 4: satin grey iron with an ink outline */}
        <mesh geometry={SWELL} material={mat(COL.iron, 0.28, 0.35)} position={[0, 1.08, 0]} />
        {/* the open muzzle: a ring face, a dark bore tube and a dark back wall 0.55 m in (doc 35 round 1, S01 / S28) */}
        <mesh geometry={MUZZLE_RING} material={mat(COL.iron, 0.3, 0.35, {side: THREE.DoubleSide})} position={[0, 1.14, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        {/* round 3 (production critic): ring mouldings and a flared lip at the muzzle */}
        <mesh geometry={MOULD} material={mat(COL.iron, 0.45, 0.3)} position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={LIP} material={mat(COL.iron, 0.22, 0.45)} position={[0, 1.13, 0]} rotation={[Math.PI / 2, 0, 0]} />   {/* round 4: the fat tyre lip of the reference's muzzle */}
        <mesh geometry={BORE} material={mat('#0a0a0d', 0.9, 0, {side: THREE.BackSide})} position={[0, 0.86, 0]} />
        <mesh geometry={G.cylLo} material={mat('#050507', 0.95)} position={[0, 0.59, 0]} scale={[0.13, 0.02, 0.13]} />
        <mesh geometry={G.sphere} material={mat(COL.iron, 0.28, 0.35)} position={[0, -0.62, 0]} scale={[0.25, 0.2, 0.25]} />
        {[-0.3, 0.4].map((y) => <mesh key={y} geometry={G.cyl} material={mat(COL.iron, 0.28, 0.35)} position={[0, y, 0]} scale={[0.245 - 0.03 * y, 0.05, 0.245 - 0.03 * y]} />)}
        <mesh geometry={G.cylLo} material={mat(COL.iron, 0.3, 0.3)} position={[0.26, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.05, 0.2, 0.05]} />
      </group>
    </group>
  </group>);

/** a cheese wheel with a wedge cut out (Pac-Man notch); axis along y, origin at the centre */
/** glow: a low gold self-light (0..1) for the hero cheese in shade or in the box */
export const Cheese: React.FC<{p: V3; r?: number; h?: number; rot?: V3; notch?: number; glow?: number}> = ({p, r = 0.35, h = 0.22, rot = [0, 0, 0], notch = 0.9, glow = 0}) => {
  const tex = cheeseTex();
  const geo = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 40, 1, false, notch / 2, Math.PI * 2 - notch), [notch]);
  const cut = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const g2 = Math.max(glow, 0.15);   // round 4: the story prop is always the lightest warm thing in frame
  const top = mat('#ffffff', 0.6, 0, {map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: g2 * 0.45}), side = mat(COL.rind, 0.55, 0, {emissive: '#e8b030', emissiveIntensity: g2 * 0.5});   // round 5 (w5): the top glow follows the scratch map, so a sunlit top keeps its texture
  return (<group position={p} rotation={rot} scale={[r, h, r]}>
    <mesh geometry={geo} material={[side, top, top]} castShadow />
    {notch > 0 && [notch / 2, -notch / 2].map((a, i) => <mesh key={i} geometry={cut} material={mat('#ffffff', 0.6, 0, {map: tex, side: THREE.DoubleSide})}
      position={[Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5]} rotation={[0, a + Math.PI / 2, 0]} />)}
  </group>);
};

/** the locked box: a wooden chest with dark iron bands and a brass padlock; origin on the deck at its centre, front +z */
/** round 6 (production designer r5, w3/w5): the chest is built of planks: boards with dark gaps and grain, iron
 *  straps, and a tint for night (multiplies the wood) */
const chestTex = () => canvasTex('chestPlanks', 256, 128, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) { const y = r * h / 4; g.fillStyle = r % 2 ? '#f1e4d4' : '#fffaf0'; g.fillRect(0, y + 3, w, h / 4 - 3);
    g.strokeStyle = 'rgba(90,50,20,0.25)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, y + 7 + k * 6); g.bezierCurveTo(w * 0.3, y + 4 + k * 6, w * 0.6, y + 10 + k * 6, w, y + 6 + k * 6); g.stroke(); }
    g.fillStyle = '#3a2214'; g.fillRect(0, y, w, 3); }
});
export const Chest: React.FC<{p: V3; ry?: number; open?: number; s?: number; lock?: boolean; glow?: number; tint?: string}> = ({p, ry = 0, open = 0, s = 1, lock = true, glow = 0, tint}) => {
  const wood = (c: string) => mat(tint ?? c, 0.75, 0, {map: chestTex()});
  return (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <mesh geometry={G.box} material={wood('#9a5f34')} position={[0, 0.32, 0]} scale={[1.3, 0.64, 0.85]} castShadow receiveShadow />
    {[-0.45, 0, 0.45].map((x) => <mesh key={x} geometry={G.box} material={mat('#2a2a33', 0.45, 0.3)} position={[x, 0.32, 0]} scale={[0.07, 0.66, 0.87]} />)}
    <mesh geometry={G.box} material={mat('#2a2a33', 0.45, 0.3)} position={[0, 0.03, 0]} scale={[1.32, 0.06, 0.87]} />
    <group position={[0, 0.64, -0.425]} rotation={[-open * 1.9, 0, 0]}>
      <mesh geometry={G.box} material={wood('#a5683a')} position={[0, 0.08, 0.425]} scale={[1.32, 0.16, 0.87]} castShadow />
      {[-0.45, 0, 0.45].map((x) => <mesh key={x} geometry={G.box} material={mat('#2a2a33', 0.45, 0.3)} position={[x, 0.08, 0.425]} scale={[0.07, 0.17, 0.89]} />)}
    </group>
    {lock && open < 0.05 && <group position={[0, 0.55, 0.46]}>
      <mesh geometry={G.box} material={mat('#c9962e', 0.35, 0.6)} scale={[0.16, 0.14, 0.05]} />
      <mesh geometry={G.torus} material={mat('#9a9aa4', 0.3, 0.8)} position={[0, 0.09, 0]} scale={[0.055, 0.06, 0.06]} />
    </group>}
    {glow > 0 && <mesh geometry={G.box} material={basic('#fff2b8', {transparent: true, opacity: glow})} position={[0, 0.66, 0]} scale={[1.2, 0.02, 0.75]} />}
  </group>);
};

export const Barrel: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <mesh geometry={new THREE.CylinderGeometry(0.28, 0.24, 0.75, 20)} material={mat('#8a5530', 0.8)} position={[0, 0.375, 0]} castShadow />
    {[0.12, 0.62].map((y) => <mesh key={y} geometry={G.cyl} material={mat('#2c2a2e', 0.5, 0.3)} position={[0, y, 0]} scale={[0.275, 0.04, 0.275]} />)}
  </group>);

export const ShotPile: React.FC<{p: V3}> = ({p}) => {
  const balls = useMemo(() => { const o: V3[] = []; for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) for (let j = 0; j < 3 - l; j++) o.push([(i - (2 - l) / 2) * 0.17, 0.085 + l * 0.14, (j - (2 - l) / 2) * 0.17]); return o; }, []);
  return <group position={p}>{balls.map((b, i) => <mesh key={i} geometry={G.sphere} material={mat(COL.iron, 0.3, 0.3)} position={b} scale={0.085} castShadow />)}</group>;
};

export const Torch: React.FC<{p: V3; rot?: V3; t: number; lit?: boolean}> = ({p, rot = [0, 0, 0], t, lit = true}) => (
  <group position={p} rotation={rot}>
    <mesh geometry={G.cylLo} material={mat('#7a4a22', 0.8)} position={[0, 0.3, 0]} scale={[0.03, 0.6, 0.03]} />
    <mesh geometry={G.cylLo} material={mat('#3a2a1a', 0.9)} position={[0, 0.63, 0]} scale={[0.05, 0.12, 0.05]} />
    {lit && <group position={[0, 0.8, 0]} scale={[1, 1 + 0.15 * Math.sin(t * 23), 1]}>
      <mesh geometry={G.cone} material={basic('#ff8a1c')} position={[0, 0.08, 0]} scale={[0.1, 0.32, 0.1]} />
      <mesh geometry={G.cone} material={basic('#ffe27a')} position={[0, 0.04, 0.01]} scale={[0.055, 0.2, 0.055]} />
    </group>}
  </group>);

// ---------- our ship ----------
/** a sail: a curved cream sheet; origin at the yard centre, hangs down -y, bellies toward +z */
const Sail: React.FC<{w: number; h: number; belly?: number; col?: string; tex?: THREE.Texture}> = ({w, h, belly = 0.6, col = COL.sail, tex}) => {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(w, h, 12, 8); const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / (w / 2), y = pos.getY(i) / (h / 2); pos.setZ(i, belly * (1 - x * x) * (1 - 0.6 * y * y)); }
    g.translate(0, -h / 2, 0); g.computeVertexNormals(); return g; }, [w, h, belly]);
  const seam = undefined;
  return <mesh geometry={geo} material={mat(tex || seam ? (tex ? '#ffffff' : col) : col, 0.9, 0, {side: THREE.DoubleSide, map: tex ?? seam})} castShadow />;
};

/** a mast with yards and sails; origin at the deck */
const Mast: React.FC<{p: V3; h: number; sails?: number; sailCol?: string; furled?: boolean; flagTex?: THREE.Texture; bare?: boolean; wood?: string}> = ({p, h, sails = 3, sailCol, furled, flagTex, bare, wood = COL.mast}) => (
  <group position={p}>
    <mesh geometry={G.cyl} material={mat(wood, 0.7)} position={[0, h / 2, 0]} scale={[0.28, h, 0.28]} castShadow />
    {Array.from({length: sails}, (_, i) => { const y = h * (0.45 + i * 0.2), w = 6 - i * 1.4; return (<group key={i} position={[0, y, 0.2]}>
      <mesh geometry={G.cyl} material={mat(wood, 0.7)} rotation={[0, 0, Math.PI / 2]} scale={[0.1, w + 0.6, 0.1]} />
      {!furled && !bare && <group rotation={[0, Math.PI / 2, 0]}><Sail w={w} h={h * 0.17} col={sailCol} tex={i === 0 ? flagTex : undefined} /></group>}
      {furled && <mesh geometry={G.cyl} material={mat(sailCol ?? COL.sail, 0.9)} rotation={[0, 0, Math.PI / 2]} position={[0, -0.12, 0]} scale={[0.2, w, 0.2]} />}
    </group>); })}
    <mesh geometry={G.box} material={mat('#5a2e18', 0.7)} position={[0, h * 0.78, 0]} scale={[1.2, 0.12, 1.2]} />
  </group>);

const Rail: React.FC<{z: number; x0: number; x1: number; y?: number; h?: number}> = ({z, x0, x1, y = 0, h = 1.05}) => {
  const n = Math.round((x1 - x0) / 0.5);
  return (<group position={[0, y, z]}>
    <mesh geometry={G.box} material={mat('#ffffff', 0.8, 0, {map: bulwarkTex([(x1 - x0) / 2, 1])})} position={[(x0 + x1) / 2, h * 0.45, 0]} scale={[x1 - x0, h * 0.9, 0.16]} castShadow receiveShadow />
    <mesh geometry={G.box} material={mat(COL.railCap, 0.6)} position={[(x0 + x1) / 2, h, 0]} scale={[x1 - x0, 0.1, 0.26]} castShadow />
    {Array.from({length: n}, (_, i) => <mesh key={i} geometry={G.box} material={mat(COL.railCap, 0.7)} position={[x0 + (i + 0.5) * (x1 - x0) / n, h * 0.5, -Math.sign(z) * 0.12]} scale={[0.07, h, 0.07]} />)}
  </group>);
};

/** our ship's main deck: length along x (bow +x), width z -3.8..3.8, deck at y 0. */
/** hide: deck parts a shot leaves out, e.g. 'hatch', 'cannon:3,1' (the deck cannon at x 3 on the +z rail), 'cannons' */
/** tint: an opt-in colour multiplied into the planks (a cold violet night deck, S15-S18) */
/** slate: the cold slate plank texture of the storm deck (opt-in per shot, scene.deckSlate) */
/** sailCol: an opt-in sail colour for the shot (a backlit grey when the camera looks up at the sails, S32) */
export const Deck: React.FC<{t: number; night?: boolean; cannons?: boolean; hide?: string[]; tint?: string; slate?: boolean; sailCol?: string}> = ({t, night, cannons = true, hide = [], tint, slate, sailCol}) => {
  const shown = (k: string) => !hide.includes(k);
  const pt = slate ? slatePlankTex([10, 3]) : plankTex([10, 3]);
  return (<group>
    {/* the deck boards; with 'hatch-open' they leave a 1.2 x 1.0 hole at the hatch with a ladder down into a dark hold (S08) */}
    {shown('hatch-open') ? <mesh geometry={G.box} material={mat(tint ?? '#ffffff', 0.85, 0, {map: pt})} position={[0, -0.1, 0]} scale={[30, 0.2, 7.8]} receiveShadow />
      : <>{([[-15, -4.8, -3.9, 3.9], [-3.6, 15, -3.9, 3.9], [-4.8, -3.6, -3.9, 0.1], [-4.8, -3.6, 1.1, 3.9]] as [number, number, number, number][]).map(([x0, x1, z0, z1], i) =>
          <mesh key={i} geometry={G.box} material={mat(tint ?? '#ffffff', 0.85, 0, {map: pt})} position={[(x0 + x1) / 2, -0.1, (z0 + z1) / 2]} scale={[x1 - x0, 0.2, z1 - z0]} receiveShadow />)}
        <mesh geometry={G.box} material={mat('#2a160c', 0.95)} position={[-4.2, -1.6, 0.6]} scale={[3, 0.1, 3]} />
        {Array.from({length: 6}, (_, i) => <mesh key={'r' + i} geometry={G.box} material={mat('#7a4826', 0.8)} position={[-4.2, -0.25 - i * 0.24, 0.2 + i * 0.12]} scale={[0.8, 0.05, 0.16]} />)}
        {[-1, 1].map((sd) => <mesh key={'l' + sd} geometry={G.box} material={mat('#5a3219', 0.8)} position={[-4.2 + sd * 0.42, -0.85, 0.5]} rotation={[0.45, 0, 0]} scale={[0.06, 1.7, 0.06]} />)}
      </>}
    {/* hull below the deck, seen from the sea */}
    <mesh geometry={G.box} material={mat('#6e2c1a', 0.8)} position={[0, -1.6, 0]} scale={[30, 3, 7.4]} />
    <mesh geometry={G.box} material={mat('#3a1c12', 0.8)} position={[0, -1.0, 3.75]} scale={[30, 0.3, 0.1]} />
    <Rail z={3.8} x0={-15} x1={15} /><Rail z={-3.8} x0={-15} x1={15} />
    {/* aft cabin wall and the quarterdeck above it */}
    {shown('cabin') && <group position={[-10.5, 0, 0]}>
      <mesh geometry={G.box} material={mat(COL.cabin, 0.8)} position={[0, 1.4, 0]} scale={[0.4, 2.8, 7.6]} castShadow receiveShadow />
      <mesh geometry={G.box} material={mat('#4c2414', 0.8)} position={[0.22, 1.05, -1.4]} scale={[0.05, 2.1, 1.1]} />
      <mesh geometry={G.box} material={basic(night ? '#f6c25a' : COL.window)} position={[0.22, 1.7, 1.3]} scale={[0.05, 0.6, 0.55]} />
      <mesh geometry={G.box} material={mat('#c8a050', 0.4, 0.5)} position={[0.25, 1.2, -0.95]} scale={[0.05, 0.08, 0.08]} />
      <mesh geometry={G.box} material={mat('#ffffff', 0.85, 0, {map: pt})} position={[-2, 2.85, 0]} scale={[4.4, 0.12, 7.6]} receiveShadow />
      <Rail z={0} x0={-4} x1={0.2} y={2.9} h={0.9} />
    </group>}
    {shown('cabin') && <group position={[-10.3, 2.9, 0]} rotation={[0, Math.PI / 2, 0]}><Rail z={0} x0={-3.8} x1={3.8} h={0.9} /></group>}
    {/* masts */}
    {/* at night the sails read dim lavender, not lit cream (S15 worker) */}
    {shown('mainmast') && <Mast p={[-1.5, 0, 0]} h={20} sailCol={sailCol ?? (night ? '#6c6798' : undefined)} />}{shown('foremast') && <Mast p={[6.5, 0, 0]} h={17} sailCol={sailCol ?? (night ? '#6c6798' : undefined)} />}{shown('mizzen') && <Mast p={[-8.5, 0, 0]} h={14} sails={2} sailCol={sailCol ?? (night ? '#6c6798' : undefined)} />}
    {/* shrouds: rope ladders from the rails up the masts */}
    {[-1.5, 6.5].map((mx) => [-1, 1].map((sd) => <group key={mx + '' + sd}>
      {Array.from({length: 5}, (_, i) => { const x0 = mx - 1 + i * 0.5, top: V3 = [mx, 14, 0], bot: V3 = [x0, 1.1, sd * 3.85];
        const d = new THREE.Vector3(top[0] - bot[0], top[1] - bot[1], top[2] - bot[2]), L = d.length(), mid = [(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2, (top[2] + bot[2]) / 2] as V3;
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        return <mesh key={i} geometry={G.cylLo} material={mat(COL.rope, 0.9)} position={mid} quaternion={q} scale={[0.025, L, 0.025]} />; })}
    </group>))}
    {/* hatch */}
    {shown('hatch') && <group position={[-4.2, 0, 0.6]}>
      <mesh geometry={G.box} material={mat('#5a2e18', 0.8)} position={[0, 0.08, 0]} scale={[1.5, 0.16, 1.3]} />
      <mesh geometry={G.box} material={mat('#140c08', 1)} position={[0, 0.165, 0]} scale={[1.2, 0.01, 1.0]} />
    </group>}
    {/* cannons along both rails */}
    {cannons && shown('cannons') && [-6, -3, 3, 9].map((x) => [-1, 1].map((sd) => shown(`cannon:${x},${sd}`) && <Cannon key={x + '' + sd} p={[x, 0, sd * 2.75]} ry={sd > 0 ? 0 : Math.PI} />))}
    <ShotPile p={[1.2, 0, 2.9]} /><ShotPile p={[-4.5, 0, -2.9]} />
    <Barrel p={[10.5, 0, -2.6]} /><Barrel p={[11, 0, -1.9]} s={0.9} /><Barrel p={[-9.6, 0, 2.6]} />
    {/* rope coils */}
    {shown('ropes') && ([[2.2, -2.9], [-7.2, 2.7], [4.6, 0.4]] as [number, number][]).map(([x, z], i) => <mesh key={i} geometry={G.torus} material={mat('#b8945a', 0.9)} position={[x, 0.05, z]} rotation={[Math.PI / 2, 0, 0]} scale={[0.26, 0.26, 0.6]} />)}
    {/* a lantern on the cabin */}
    {shown('cabin') && <group position={[-10.1, 2.4, 2.8]}>
      <mesh geometry={G.box} material={mat('#3a2a1a', 0.6)} scale={[0.22, 0.32, 0.22]} />
      <mesh geometry={G.box} material={basic(night ? '#ffd27a' : '#f2e2a0')} scale={[0.17, 0.24, 0.24]} />
    </group>}
    {/* the C flag on the mainmast top */}
    <mesh geometry={G.plane} position={[-1.5, 20.5, 1.0]} rotation={[0, Math.PI / 2 + 0.2 * Math.sin(t * 2), 0]} scale={[1.8, 1.2, 1]} material={mat('#d7306a', 0.8, 0, {side: THREE.DoubleSide})} />
  </group>);
};

// ---------- the enemy galleon ----------
const hullGeo = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 8, 2, 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const bow = Math.max(0, x - 0.2) / 0.3;           // narrow toward +x
    const w = 1 - 0.85 * bow * bow, under = y < 0 ? 0.75 : 1;
    p.setZ(i, z * w * under); p.setY(i, y + (x > 0.3 ? (x - 0.3) * 0.6 : 0) + (x < -0.4 ? (-0.4 - x) * 0.8 : 0)); }
  g.computeVertexNormals(); return g; })();
/** an enemy galleon: black hull with a red stripe and gun ports, black sails, a skull flag. Length 22 m along x (bow +x),
 *  waterline at y 0, deck at 2.4. */
/** sails = false keeps the masts and yards but drops the sails (a shot that draws its own side-facing skull sail) */
export const Galleon: React.FC<{p: V3; ry?: number; s?: number; t: number; crew?: boolean; firing?: number; sails?: boolean; stays?: boolean; bowWave?: boolean; /** round 5 (w3): sail colour, e.g. weathered white for the far fleet */ sailCol?: string}> = ({p, ry = 0, s = 1, t, firing = -1, sails = true, stays = true, bowWave = false, sailCol = COL.sailBlack}) => {
  const flag = skullTex();
  const rock = Math.sin(t * 0.9 + p[0]) * 0.025;
  return (<group position={p} rotation={[rock, ry, rock * 0.6]} scale={s}>
    <mesh geometry={hullGeo} material={mat(COL.hullEnemy, 0.7)} position={[0, 1.0, 0]} scale={[22, 4.4, 7]} castShadow />
    <mesh geometry={G.box} material={mat(COL.hullStripe, 0.7)} position={[-2.6, 2.3, 0]} scale={[14.2, 0.38, 7.04]} />   {/* stops before the narrowing bow */}
    {[-1, 1].map((sd) => Array.from({length: 7}, (_, i) => <mesh key={sd + '' + i} geometry={G.box} material={basic('#0b0806')} position={[-7.5 + i * 2.2, 1.55, sd * 3.56]} scale={[0.7, 0.6, 0.06]} />))}
    <mesh geometry={G.box} material={mat('#3a2618', 0.8)} position={[-8.5, 4.2, 0]} scale={[5, 2.4, 6]} castShadow />
    <mesh geometry={G.box} material={mat('#2a1a10', 0.8)} position={[-2.6, 3.1, 0]} scale={[13.4, 0.9, 6.2]} />
    {[[-3, 18], [4, 16], [-9, 12]].map(([x, h], i) => <Mast key={i} p={[x, 2.4, 0]} h={h} sails={3} sailCol={sailCol} flagTex={i === 0 ? flag : undefined} bare={!sails} wood={'#4a2c18'} />)}
    {/* bowsprit, gun-port frames, stern windows, rigging */}
    <mesh geometry={G.cylLo} material={mat(COL.mast, 0.7)} position={[13, 4.2, 0]} rotation={[0, 0, -1.2]} scale={[0.18, 7, 0.18]} />
    {[-1, 1].map((sd) => Array.from({length: 7}, (_, i) => <mesh key={'f' + sd + i} geometry={G.box} material={mat('#2a1a10', 0.8)} position={[-7.5 + i * 2.2, 1.55, sd * 3.54]} scale={[0.9, 0.8, 0.06]} />))}
    {[-1, 1].map((sd) => Array.from({length: 3}, (_, i) => <mesh key={'w' + sd + i} geometry={G.box} material={basic('#f2c860')} position={[-10.5 + i * 1.3, 4.6, sd * 3.02]} scale={[0.5, 0.6, 0.05]} />))}
    {stays && [-3, 4].map((x) => [-1, 1].map((sd) => Array.from({length: 4}, (_, i) => { const top: V3 = [x, 15, 0], bot: V3 = [x - 1.5 + i, 3.4, sd * 3.2];
      const d = new THREE.Vector3(top[0] - bot[0], top[1] - bot[1], top[2] - bot[2]), L = d.length();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      return <mesh key={x + '' + sd + i} geometry={G.cylLo} material={mat('#e8e2d2', 0.9)} position={[(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2, (top[2] + bot[2]) / 2]} quaternion={q} scale={[0.03, L, 0.03]} />; })))}
    <mesh geometry={G.plane} position={[-3, 21.6, 0.8]} rotation={[0, Math.PI / 2, 0]} scale={[2.6, 1.8, 1]} material={mat('#ffffff', 0.8, 0, {map: flag, side: THREE.DoubleSide})} />
    <mesh geometry={G.plane} position={[-12.6, 6.5, 0]} rotation={[0, Math.PI / 2, 0]} scale={[2.2, 1.5, 1]} material={mat('#ffffff', 0.8, 0, {map: flag, side: THREE.DoubleSide})} />
    {firing >= 0 && firing < 1 && Array.from({length: 7}, (_, i) => <mesh key={i} geometry={G.sphere} material={basic('#fff3b0', {transparent: true, opacity: 1 - firing})} position={[-7.5 + i * 2.2, 1.55, 3.6 + firing * 1.5]} scale={0.5 + firing * 1.6} />)}
    {/* bow wave */}
    {bowWave && <mesh geometry={G.sphere} material={mat('#ffffff', 0.9)} position={[10.5, 0.1, 0]} scale={[2.2, 0.5, 3.6]} />}
  </group>);
};

// ---------- the cheese hold ----------
/** the hold below deck: shelves of cheese wheels, hanging cheeses, the stairs; origin at the floor centre; at x 100 */
export const Hold: React.FC<{t: number}> = ({t}) => {
  const pt = plankTex([3, 2]);
  const shelves = useMemo(() => { const o: {p: V3; r: number}[] = []; for (const z of [-2.6, 2.6]) for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 6; i++) o.push({p: [-3 + i * 1.2, 0.5 + lvl * 0.9, z], r: 0.28 + 0.08 * hash(i + lvl * 7 + z)}); return o; }, []);
  return (<group position={[100, 0, 0]}>
    <mesh geometry={G.box} material={mat('#ffffff', 0.9, 0, {map: pt, color: '#8a5a34'})} position={[0, -0.1, 0]} scale={[10, 0.2, 7]} receiveShadow />
    <mesh geometry={G.box} material={mat('#4a2a16', 0.9)} position={[0, 3.2, 0]} scale={[10, 0.2, 7]} />
    {[-3.4, 3.4].map((z) => <mesh key={z} geometry={G.box} material={mat('#5a3219', 0.9)} position={[0, 1.6, z]} scale={[10, 3.2, 0.2]} receiveShadow />)}
    <mesh geometry={G.box} material={mat('#4e2a15', 0.9)} position={[-5, 1.6, 0]} scale={[0.2, 3.2, 7]} />
    {[-2.6, 2.6].map((z) => [0.2, 1.1, 2.0].map((y) => <mesh key={z + '' + y} geometry={G.box} material={mat('#6e4022', 0.8)} position={[0, y, z]} scale={[7.6, 0.08, 0.8]} castShadow receiveShadow />))}
    {shelves.map((c, i) => <Cheese key={i} p={[c.p[0], c.p[1] - 0.15, c.p[2]]} r={c.r} h={0.2} rot={[Math.PI / 2, 0, 0]} notch={0} />)}
    {Array.from({length: 6}, (_, i) => <group key={i} position={[-2.5 + i * 1.1, 2.6, (i % 2 ? 1 : -1) * 0.9]} rotation={[0, 0, Math.sin(t * 1.3 + i) * 0.05]}>
      <mesh geometry={G.cylLo} material={mat(COL.rope, 0.9)} position={[0, 0.3, 0]} scale={[0.015, 0.6, 0.015]} />
      <mesh geometry={G.sphere} material={mat('#e2b04a', 0.6)} scale={[0.22, 0.3, 0.22]} />
    </group>)}
    {/* stairs down from the hatch */}
    <group position={[3.6, 0, -0.5]} rotation={[0, -Math.PI / 2, 0]}>
      {Array.from({length: 8}, (_, i) => <mesh key={i} geometry={G.box} material={mat('#7a4826', 0.8)} position={[0, 0.2 + i * 0.38, -i * 0.35]} scale={[1.2, 0.08, 0.36]} castShadow />)}
    </group>
    {/* a light shaft from the hatch */}
    <mesh geometry={G.plane} material={basic('#ffd890', {transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide})} position={[2.6, 1.6, -0.2]} rotation={[0, 0.6, 0.35]} scale={[1.4, 4, 1]} />
  </group>);
};
