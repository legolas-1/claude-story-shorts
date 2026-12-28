// ENGINE chars_card/parts16: CARD v16 pieces in the head's own frame, in head radii (kit-docs 42):
//  - hair: a scalp under every hat and a jagged dark mass of spikes below its edge; 'spiky' (the young), 'tufts',
//    'mop' (bare-headed: a full jagged head of hair), 'bun' (ladies without a hat), 'bob' (ladies under a hat)
//  - hats by type, each modelled with thickness and an ink line: the sample hero's tangerine "H" ball cap (a
//    real bill, not a round brim), the officer's peaked cap (cream top, navy band, gold braid, chin cord and anchor
//    badge, black glossy visor), the sailor cap with ribbon tails (kids), the knit cap with a pompom, the wide sun
//    hat with a ribbon and flowers (ladies)
// The caller passes its gloss material maker and its ink (back-face) material, so the look matches card.tsx exactly.
import React from 'react';
import * as THREE from 'three';

type V3 = [number, number, number];
export type HairStyle = 'spiky' | 'tufts' | 'mop' | 'bun' | 'bob' | 'swept' | 'none';
type Mats = {mat: (col: string) => THREE.Material; ink: THREE.Material; inkW: number};
const NOINK = 3;
const cone = new THREE.ConeGeometry(1, 1, 10);
const ball = new THREE.SphereGeometry(1, 20, 14);
/** the scalp: hair from the crown down to a hairline at 0.32 head radii (above the brows) */
const scalp = new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, 1.25);
const halfBall = new THREE.SphereGeometry(1, 28, 14, Math.PI - 0.25, Math.PI + 0.5, Math.PI * 0.3, Math.PI * 0.42);   // the back and the sides only

/** a mesh and its ink shell (the shell: the back faces of the same mesh a little bigger) */
const Ink: React.FC<{geo: THREE.BufferGeometry; col: string; m: Mats; pos?: V3; rot?: V3; sc?: V3 | number; k?: number; cast?: boolean}> = ({geo, col, m, pos = [0, 0, 0], rot = [0, 0, 0], sc = 1, k = 1, cast = true}) => {
  const s: V3 = typeof sc === 'number' ? [sc, sc, sc] : sc, f = 1 + m.inkW * 3 * k;
  return <group position={pos} rotation={rot}>
    <mesh geometry={geo} material={m.mat(col)} scale={s} castShadow={cast} layers={NOINK} />
    {k > 0 && <mesh geometry={geo} material={m.ink} scale={[s[0] * f, s[1] * f, s[2] * f]} layers={NOINK} />}
  </group>;
};

// ---------- hair ----------
/** one spike rooted on the head ball: a = the angle round the head (0 = the front, +x to the right), e = the height
 *  on it (radians); it points out and down by `droop` (negative: up); len, wid in head radii */
function spike(a: number, e: number, droop: number, len: number, wid: number) {
  const n = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  const dir = n.clone().multiplyScalar(Math.cos(droop)).add(new THREE.Vector3(0, -Math.sin(droop), 0)).normalize();
  const z = n.clone().sub(dir.clone().multiplyScalar(n.dot(dir))).normalize(), x = new THREE.Vector3().crossVectors(dir, z).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, z));
  const p = n.clone().multiplyScalar(0.88).add(dir.clone().multiplyScalar(len * 0.42));
  return {p: p.toArray() as V3, q, s: [wid, len, wid * 0.7] as V3};
}
const rnd = (i: number) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };
const deg = (d: number) => d * Math.PI / 180;
/** the spikes of a style: a jagged mass below the hat's edge at the sides and back (the front stays clear for the face) */
function spikes(style: HairStyle, hatLow: number) {
  const out: ReturnType<typeof spike>[] = [];
  if (style === 'spiky' || style === 'tufts') {
    const big = style === 'spiky' ? 1.3 : 0.95, n = 17;
    // (video 23 stills review 2026-12-23, B66/B48) the ring starts at 74 deg, not 58: the front-side spikes and their
    // ink shells reached the temples and cheeks as black blotches; the ones next to the face are shorter
    for (let i = 0; i < n; i++) {
      const ad = 74 + i * (212 / (n - 1)), a = deg(ad), j = rnd(i), near = Math.abs(ad - 180) > 80 ? 0.7 : 1;
      out.push(spike(a, hatLow - 0.1 - 0.12 * j, 0.4 + 0.4 * j, (0.42 + 0.2 * j) * big * near, 0.26 * big));
      if (near === 1) out.push(spike(a + 0.1, hatLow - 0.4 - 0.1 * j, 0.85 + 0.25 * j, (0.32 + 0.14 * j) * big, 0.22 * big));
    }
    if (style === 'spiky') for (const [a, l] of [[-0.62, 0.4], [-0.32, 0.36], [0.0, 0.4], [0.3, 0.34], [0.6, 0.38]] as [number, number][])
      out.push(spike(a, 0.62, 1.2, l, 0.26));
  }
  if (style === 'mop') {   // bare-headed: a full jagged head of hair
    for (let i = 0; i < 20; i++) {   // the ring round the hairline (sides and back)
      const a = deg(55 + i * (250 / 19)), j = rnd(i + 3);
      out.push(spike(a, 0.32 - 0.14 * j, 0.35 + 0.4 * j, 0.46 + 0.22 * j, 0.3));
      out.push(spike(a + 0.08, 0.0 - 0.12 * j, 0.8 + 0.3 * j, 0.34 + 0.16 * j, 0.24));
    }
    for (const [a, l] of [[-0.75, 0.42], [-0.45, 0.4], [-0.15, 0.44], [0.15, 0.4], [0.45, 0.42], [0.75, 0.38]] as [number, number][])
      out.push(spike(a, 0.72, 1.05, l, 0.3));   // the fringe over the forehead, above the brows
    for (let i = 0; i < 7; i++) out.push(spike(deg(i * 51 + 20), 1.05 + 0.15 * rnd(i + 9), -0.35, 0.38 + 0.12 * rnd(i), 0.3));   // the top, sticking up
  }
  if (style === 'swept') {   // a hat taken off (video 23): a full head of hair combed back, sitting on the skull, the
    // sides and back short and close (no strand hangs over the temples or the face)
    for (let i = 0; i < 16; i++) {
      const a = deg(85 + i * (190 / 15)), j = rnd(i + 5);
      out.push(spike(a, 0.5 - 0.1 * j, 0.5 + 0.25 * j, 0.32 + 0.12 * j, 0.3));
      if (i > 1 && i < 14) out.push(spike(a + 0.06, 0.22 - 0.06 * j, 0.6 + 0.2 * j, 0.22 + 0.08 * j, 0.24));
    }
  }
  return out;
}
/** the hair: hatLow = the hat's lower edge as a height angle on the head ball (radians) */
export function Hair16({style, col, hatLow, m}: {style: HairStyle; col: string; hatLow: number; m: Mats}) {
  if (style === 'none') return null;
  const k = 1 + m.inkW * 3, list = spikes(style, hatLow);
  return <group>
    {style !== 'bob' && style !== 'swept' && <Ink geo={scalp} col={col} m={m} sc={1.02} />}
    {/* swept: the scalp cap tipped back, so its front edge is a hairline high on the forehead, the crown covered */}
    {style === 'swept' && <Ink geo={scalp} col={col} m={m} sc={1.05} rot={[-0.5, 0, 0]} />}
    {style === 'bun' && <Ink geo={ball} col={col} m={m} pos={[0.8, 0.6, -0.4]} sc={[0.4, 0.38, 0.38]} />}   {/* a bun at the side of the back: its bulge shows beside the head from the front */}
    {style === 'bun' && [-1, 1].map((sd) => <Ink key={sd} geo={ball} col={col} m={m} pos={[sd * 0.88, 0.0, -0.08]} rot={[0, 0, sd * 0.2]} sc={[0.2, 0.38, 0.32]} />)}
    {style === 'bob' && [-1, 1].map((sd) => <Ink key={sd} geo={ball} col={col} m={m} pos={[sd * 0.86, -0.12, -0.12]} rot={[0, 0, sd * 0.25]} sc={[0.26, 0.5, 0.42]} />)}
    {style === 'bob' && <group position={[0, -0.05, -0.12]} rotation={[0.25, 0, 0]}>
      <mesh geometry={halfBall} material={m.mat(col)} scale={[1.1, 1.0, 1.06]} layers={NOINK} />
      <mesh geometry={halfBall} material={m.ink} scale={[1.1 * k, 1.0 * k, 1.06 * k]} layers={NOINK} /></group>}
    {list.map((s, i) => <group key={i} position={s.p} quaternion={s.q}>
      <mesh geometry={cone} material={m.mat(col)} scale={s.s} layers={NOINK} />
      <mesh geometry={cone} material={m.ink} scale={[s.s[0] + m.inkW * 1.6, s.s[1] + m.inkW * 2.2, s.s[2] + m.inkW * 1.6]} layers={NOINK} />
    </group>)}
  </group>;
}

// ---------- shared shapes ----------
/** faces pointing away from the centre line, so the fill shows and the back-face ink shell sits behind (as card.tsx) */
function outward<T extends THREE.BufferGeometry>(g: T): T {
  if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingBox();
  const cy = (g.boundingBox!.min.y + g.boundingBox!.max.y) / 2, p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  let s = 0; for (let i = 0; i < p.count; i++) s += n.getX(i) * p.getX(i) + n.getY(i) * (p.getY(i) - cy) + n.getZ(i) * p.getZ(i);
  if (s < 0) {
    if (g.index) { const ix = g.index.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = k; } g.index.needsUpdate = true; }
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); n.needsUpdate = true;
  }
  return g;
}
const lathe = (pts: [number, number][], seg = 40) => outward(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg, Math.PI, Math.PI * 2));
/** a bill (a ball cap's peak, an officer's visor): forward from the crown's front edge (radius r), hw wide each side
 *  at the root, len out in front; thick; its sides bend down (curve). Lies flat (thickness up), +z forward. */
function billGeo(hw: number, len: number, r: number, thick: number, curve: number) {
  const s = new THREE.Shape(), a0 = Math.acos(Math.min(0.999, hw / r));
  s.moveTo(-hw, -Math.sqrt(r * r - hw * hw)); s.absellipse(0, 0, hw, len, Math.PI + 0.0001, Math.PI * 2 - 0.0001, false);
  s.lineTo(hw, -Math.sqrt(r * r - hw * hw)); s.absarc(0, 0, r, -a0, -(Math.PI - a0), true);
  const g = new THREE.ExtrudeGeometry(s, {depth: thick, bevelEnabled: true, bevelSize: thick * 0.4, bevelThickness: thick * 0.4, bevelSegments: 2, curveSegments: 28});
  g.rotateX(-Math.PI / 2);   // shape -y (forward) -> +z, the thickness up
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - curve * p.getX(i) * p.getX(i));
  g.computeVertexNormals(); return g;
}
const disc = new THREE.CircleGeometry(1, 40);
const flatMats = new Map<string, THREE.MeshBasicMaterial>();
const flat = (c: string) => { let m = flatMats.get(c); if (!m) { m = new THREE.MeshBasicMaterial({color: c, toneMapped: false}); flatMats.set(c, m); } return m; };
const texMats = new Map<string, THREE.MeshBasicMaterial>();
/** a round badge texture drawn once (key), as an unlit material */
function badgeMat(key: string, draw: (g: CanvasRenderingContext2D, n: number) => void) {
  let m = texMats.get(key); if (m) return m;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!; draw(g, n);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  m = new THREE.MeshBasicMaterial({map: t, toneMapped: false, transparent: true, alphaTest: 0.3}); texMats.set(key, m); return m;
}
/** a flat badge facing +z: an ink ring, then the drawn face */
const Badge: React.FC<{mat: THREE.Material; ink: string; r: number; pos: V3; rot: V3}> = ({mat, ink, r, pos, rot}) => <group position={pos} rotation={rot}>
  <mesh geometry={disc} material={flat(ink)} scale={r * 1.16} layers={NOINK} renderOrder={12} />
  <mesh geometry={disc} material={mat} scale={r} position={[0, 0, 0.004]} layers={NOINK} renderOrder={13} />
</group>;

// ---------- the hero's ball cap ----------
const capCrown = lathe([[0.001, 0.9], [0.44, 0.88], [0.8, 0.72], [0.99, 0.44], [1.06, 0.14], [1.08, 0.0]]);
// the bill's root arc (r 0.9) sits inside the crown wall (at 1.04 it lay along the crown's own surface); flat (curve
// 0): bending the extruded shape moved only its outline, so its long flat top triangles shaded as blocky facets
const capBill = billGeo(0.78, 1.62, 0.9, 0.07, 0);
/** a stitched band round the crown's foot: it covers the long grazing line where the crown's flank met the bill's top
 *  (unlined, it rendered as a jagged strip in close-ups) with a clean inked seam */
const capSeam = lathe([[1.06, -0.02], [1.1, 0.0], [1.11, 0.08], [1.1, 0.16], [1.05, 0.19]]);
const huhBadge = () => badgeMat('huh', (g, n) => {
  g.fillStyle = '#fbf3e2'; g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 7); g.fill();
  g.fillStyle = '#1f2b4a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 170px "Arial Black", "Helvetica Neue", Arial, sans-serif'; g.fillText('H', n / 2, n / 2 + 10);   // 'H' since 2026-12-27 (was '?!'): no punctuation marks on clothes (kit-docs 44 C7)
});
/** the sample hero's cap: a crown, a curved bill straight out over the brow, a top button, the "H" badge */
export function HuhCap({col, inkCol, m}: {col: string; inkCol: string; m: Mats}) {
  return <group position={[0, 0.34, 0]} rotation={[-0.16, 0, 0.05]}>
    {/* the crown and bill cast no shadow-map shadow: on the face below in a close-up its texels showed as grey blocks */}
    <Ink geo={capCrown} col={col} m={m} cast={false} />
    <Ink geo={capBill} col={col} m={m} pos={[0, 0.06, 0]} rot={[0.24, 0, 0]} cast={false} />
    {/* (video 23 stills review 2026-12-23, B48) the seam band without its own ink hull: the hull's thin rim crossing
        the bill's root drew a blocky pixel band at the brim */}
    <mesh geometry={capSeam} material={m.mat(col)} layers={NOINK} />
    <mesh geometry={ball} material={m.mat(col)} position={[0, 0.9, 0]} scale={[0.1, 0.06, 0.1]} layers={NOINK} />
    <Badge mat={huhBadge()} ink={inkCol} r={0.28} pos={[0, 0.38, 1.04]} rot={[-0.3, 0, 0]} />
  </group>;
}

// ---------- the officer's peaked cap ----------
const offBand = lathe([[0.93, -0.01], [0.95, 0.02], [0.95, 0.3], [0.93, 0.33]]);
const offTop = lathe([[0.001, 0.62], [0.9, 0.6], [1.26, 0.53], [1.32, 0.46], [1.2, 0.37], [0.95, 0.32]]);
const offBraid = lathe([[0.962, 0.04], [0.972, 0.06], [0.972, 0.12], [0.962, 0.14]]);
const offVisor = billGeo(0.74, 1.24, 0.98, 0.05, 0.1);
const cord = (() => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const t = -0.95 + 1.9 * i / 16; pts.push(new THREE.Vector3(Math.sin(t) * 1.0, 0.03, Math.cos(t) * 1.0)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.028, 6, false); })();
const anchorBadge = (gold: string) => badgeMat('anchor' + gold, (g, n) => {
  g.fillStyle = gold; g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 7); g.fill();
  g.strokeStyle = '#1e2a48'; g.lineWidth = 20; g.lineCap = 'round';
  g.beginPath(); g.arc(n / 2, n * 0.27, 20, 0, 7); g.moveTo(n / 2, n * 0.35); g.lineTo(n / 2, n * 0.8); g.moveTo(n * 0.34, n * 0.45); g.lineTo(n * 0.66, n * 0.45);
  g.moveTo(n * 0.24, n * 0.62); g.quadraticCurveTo(n * 0.3, n * 0.84, n / 2, n * 0.82); g.quadraticCurveTo(n * 0.7, n * 0.84, n * 0.76, n * 0.62); g.stroke();
});
/** the officer's peaked cap: a navy band with a gold braid, a wide cream top that overhangs it, a black glossy visor
 *  angled down, a gold chin cord across it and a gold anchor badge */
export function OfficerCap({band, top, gold, m}: {band: string; top: string; gold: string; m: Mats}) {
  return <group position={[0, 0.56, 0]} rotation={[-0.08, 0, 0]}>
    {/* (video 23 stills review 2026-12-23, B48) no cast shadow-map shadow, as HuhCap and SunHat: the wide top's
        texels lay on the forehead as a jagged grey band */}
    <Ink geo={offBand} col={band} m={m} cast={false} />
    <Ink geo={offBraid} col={gold} m={m} k={0.3} cast={false} />
    <Ink geo={offTop} col={top} m={m} cast={false} />
    <Ink geo={offVisor} col="#17181e" m={m} pos={[0, 0.03, 0]} rot={[0.2, 0, 0]} cast={false} />
    <Ink geo={cord} col={gold} m={m} k={0.6} cast={false} />
    <Badge mat={anchorBadge(gold)} ink="#1b1412" r={0.15} pos={[0, 0.2, 0.975]} rot={[-0.05, 0, 0]} />
  </group>;
}

// ---------- the sailor cap (kids) ----------
const sBand = lathe([[0.9, -0.01], [0.92, 0.02], [0.92, 0.24], [0.9, 0.26]]);
const sTop = lathe([[0.001, 0.44], [0.9, 0.43], [1.14, 0.38], [1.17, 0.32], [1.04, 0.26], [0.92, 0.25]]);
const tail = new THREE.BoxGeometry(1, 1, 1);
/** a round flat sailor cap worn on the back of the head: a navy band, a white top, two ribbon tails at the back */
export function SailorCap({band, top, m}: {band: string; top: string; m: Mats}) {
  return <group position={[0, 0.5, -0.04]} rotation={[-0.32, 0, 0.08]}>
    <Ink geo={sBand} col={band} m={m} cast={false} />
    <Ink geo={sTop} col={top} m={m} cast={false} />
    {[-1, 1].map((sd) => <Ink key={sd} geo={tail} col={band} m={m} pos={[sd * 0.14, -0.26, -0.93]} rot={[0.2, 0, sd * 0.12]} sc={[0.13, 0.62, 0.025]} />)}
  </group>;
}

// ---------- the knit cap with a pompom ----------
const knit = lathe([[0.001, 0.78], [0.4, 0.76], [0.78, 0.6], [1.0, 0.32], [1.05, 0.05]]);
const knitCuff = lathe([[1.06, -0.02], [1.1, 0.02], [1.1, 0.24], [1.05, 0.28]]);
export function PompomCap({col, pom, m}: {col: string; pom: string; m: Mats}) {
  return <group position={[0, 0.3, -0.02]} rotation={[-0.12, 0, 0.06]}>
    <Ink geo={knit} col={col} m={m} />
    <Ink geo={knitCuff} col={col} m={m} />
    <Ink geo={ball} col={pom} m={m} pos={[0, 0.86, 0]} sc={0.2} />
  </group>;
}

// ---------- the ladies' sun hat ----------
const sunCrown = lathe([[0.001, 0.68], [0.45, 0.66], [0.76, 0.52], [0.87, 0.26], [0.88, 0.0]]);
const sunBand = lathe([[0.89, 0.0], [0.9, 0.02], [0.9, 0.16], [0.89, 0.18]]);
/** a smooth round brim lathed from one closed profile (under side out, the rim up, the top side back in) with many
 *  rings, so it bends down evenly; brimGeo's extruded ring had faces only at its two edges and showed a hard crease
 *  and a dark wedge across a sun hat in close-up */
function brimLathe(rIn: number, rOut: number, thick: number, droop: number, n = 14) {
  const y = (u: number) => -droop * u * u, under: [number, number][] = [], top: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, r = rIn + (rOut - rIn) * u; under.push([r, y(u)]); top.unshift([r, y(u) + thick]); }
  const rim: [number, number] = [rOut + thick * 0.45, y(1) + thick * 0.5];
  return new THREE.LatheGeometry([...under, rim, ...top].map(([r, yy]) => new THREE.Vector2(r, yy)), 56, Math.PI, Math.PI * 2);
}
const sunBrim = brimLathe(0.8, 1.72, 0.06, 0.34);
/** a wide straw sun hat tipped a little back off the face: a domed crown, a ribbon round it, a smooth brim that bends
 *  down at its rim, a few flowers at the side */
export function SunHat({straw, ribbon, flowers, m}: {straw: string; ribbon: string; flowers: string[]; m: Mats}) {
  return <group position={[0, 0.5, -0.06]} rotation={[-0.14, 0, 0.08]}>
    {/* no cast shadow (as HuhCap): the brim's shadow-map texels lay on the face as a blocky band in close-ups */}
    <Ink geo={sunCrown} col={straw} m={m} cast={false} />
    <Ink geo={sunBand} col={ribbon} m={m} k={0.5} cast={false} />
    <Ink geo={sunBrim} col={straw} m={m} cast={false} />
    {flowers.map((c, i) => <Ink key={i} geo={ball} col={c} m={m} pos={[0.6 + 0.16 * Math.cos(i * 2.1), 0.14 + 0.1 * Math.sin(i * 2.1), 0.62 + 0.06 * i]} sc={[0.13, 0.11, 0.08]} k={0.6} />)}
    <Ink geo={ball} col="#f4e3a0" m={m} pos={[0.62, 0.16, 0.72]} sc={0.05} k={0} />
  </group>;
}
