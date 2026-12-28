// TOW RIG (2026-12-12): how a team of horses is roped to a car, built the way a real hitch works, so every rope has
// something to pull on and every part is held up by something:
//
//   car's dumb irons -- two bridle ropes --> iron ring -- staple -- doubletree (the long bar)
//   doubletree's ends -- a chain (or a rope for the horse that walks ahead) --> one singletree (short bar) per horse
//   singletree's two ends -- traces --> through a carrier on the horse's back band --> the hame ring on its collar
//
// Nothing is simulated from frame to frame (a frame renders alone), so the motion is a pure function of what the story
// gives: `pull` (0 standing, 1 leaning into the collar) and the walk phase. Pulling, the whole hitch is one straight
// line of draught from the irons to the collars, the bars surge twice a stride and the singletrees see-saw as the
// shoulders alternate. Standing, the collars come off the shoulders a few centimetres, which is all the slack a hitch
// has: the heavy bars drop and hang in a V between the car and the horses, the ropes stay nearly straight under the
// bars' weight (a light rope does not droop while a heavy bar floats level), and the bars swing a little.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Piece, toon, solid, shiny, tiled} from '../room/room';
import {rope} from './paint';
import {teardrop} from '../loft';
import {deep} from './car';

type V3 = [number, number, number];
const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const SPH = new THREE.SphereGeometry(1, 14, 10);
const LINK = new THREE.TorusGeometry(1, 0.2, 10, 28);
const EYE = new THREE.TorusGeometry(1, 0.42, 14, 28);
const AX: V3 = [0, 0, Math.PI / 2], AZ: V3 = [Math.PI / 2, 0, 0];
/** iron; dark oiled ash (painted raw: the look lifts a mid brown to flesh pink in sunlight); hemp */
const IRON = '#2c2a32', WOOD = '#3c2c24', HEMP = '#d2c6a6';
/** rope texture tiles: one per 0.1 m of rope */
const PITCH = 10;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** the point d along the way from a toward b */
const toward = (a: V3, b: V3, d: number): V3 => { const k = d / Math.max(1e-6, dist(a, b)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
/** the rotation that turns a part built along +x to point from a to b */
const aim = (a: V3, b: V3): V3 => [0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))];

/** the line a rope of length `len` takes between a and b: a parabola whose sag follows from the spare length
 *  (sag = sqrt(3 d (len - d) / 8) for a shallow curve), pushed sideways by `sway`, never under the ground */
export function hang(a: V3, b: V3, len: number, r: number, sway = 0, n = 8): V3[] {
  const d = dist(a, b), sag = Math.sqrt(Math.max(0, 3 * d * (len - d) / 8)), out: V3[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, k = 4 * u * (1 - u);
    out.push([a[0] + (b[0] - a[0]) * u, Math.max(r + 0.004, a[1] + (b[1] - a[1]) * u - sag * k), a[2] + (b[2] - a[2]) * u + sway * k]); }
  return out;
}
/** a tube along the points with the rope's lay running round it (u round the rope, v along it, one tile per 0.1 m) */
function ropeGeo(pts: V3[], r: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), len = curve.getLength();
  const g = new THREE.TubeGeometry(curve, Math.max(6, Math.round(len * 28), pts.length * 5), r, 8, false), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * len * PITCH);
  return g;
}
const ropeMat = () => toon('aropeHemp', {map: tiled(rope(HEMP), 1, 1)});
/** a rope (or, with a material m, a strap) through the points */
export const Rope: React.FC<{pts: V3[]; r?: number; m?: THREE.Material}> = ({pts, r = 0.02, m}) => {
  const key = pts.map((p) => p.map((v) => v.toFixed(4)).join(',')).join(';') + r;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => ropeGeo(pts, r), [key]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={m ?? ropeMat()} castShadow receiveShadow />;
};
/** the strands of a frayed rope end: [lean about x, lean about z, length] */
const FRAY: V3[] = [[0, 0, 0.05], [0.26, 0.12, 0.044], [-0.26, 0.1, 0.042], [0.08, -0.28, 0.046], [-0.06, 0.3, 0.04]];
/** thin things take a half-width line: the rope's frayed tuft, and the iron rings and links (a full line turns a tuft into
 *  black thorns, and on a 5 cm ring it shimmered in the hook's close-up while the rope tightened: flicker gate, 19 v5) */
const FINE = {inkFine: true};
/** how far from a ring's centre a spliced rope proper starts (in rope radii) */
const SPLICE = 5.4;
/** a spliced eye at a rope's end: a loop through the ring at `at`, a whipping where the rope proper starts; the rope
 *  runs off toward `to` and should start at toward(at, to, SPLICE * r) */
const Splice: React.FC<{at: V3; to: V3; r: number}> = ({at, to, r}) => (<group position={at} rotation={aim(at, to)}>
  <Piece m={ropeMat()} g={EYE} p={[r * 1.5, 0, 0]} s={[r * 2.0, r * 1.9, r * 2.2]} r={AZ} sh={false} />
  <Piece m={solid('#6a5640')} g={CYL} p={[r * 4.3, 0, 0]} s={[r * 1.22, r * 2.4, r * 1.22]} r={AX} sh={false} />
</group>);
/** a wooden bar across the road at p, `len` long, turned `yaw` about its middle: rounded ends, an iron band near each
 *  end and one in the middle, a staple with a ring on its car side (back) or its horse side */
const Tree: React.FC<{p: V3; len: number; r: number; yaw?: number}> = ({p, len, r, yaw = 0}) => (<group position={p} rotation={[0, yaw, 0]}>
  <Piece m={deep(WOOD)} g={CYL} p={[0, 0, 0]} s={[r, len, r]} r={AZ} />
  {[-1, 1].map((s) => <Piece key={'e' + s} m={deep(WOOD)} g={SPH} p={[0, 0, s * len / 2]} s={[r, r, r * 0.8]} sh={false} />)}
  {[0, -1, 1].map((s) => <Piece key={s} m={shiny(IRON)} g={CYL} p={[0, 0, s * (len / 2 - 0.045)]} s={[r * 1.1, 0.028, r * 1.1]} r={AZ} sh={false} />)}
</group>);
/** iron chain links from a to b */
const Chain: React.FC<{a: V3; b: V3}> = ({a, b}) => { const d = dist(a, b), n = Math.max(2, Math.round(d / 0.045)), rot = aim(a, b);
  return <>{Array.from({length: n}, (_, i) => { const u = (i + 0.5) / n;
    return <group key={i} position={[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]} rotation={rot}>
      <group userData={FINE}><Piece m={shiny(IRON)} g={LINK} p={[0, 0, 0]} s={[d / n * 0.74, 0.018, 0.03]} r={[i % 2 ? Math.PI / 2 : 0, 0, 0]} sh={false} /></group></group>; })}</>;
};

/** where the trace carrier sits on a harnessed horse's back band, and where the trace meets the hame ring (horse's frame) */
export const TRACE_CARRIER: V3 = [0.2, 0.845, 0.2], TRACE_HAME: V3 = [0.565, 0.94, 0.165];
/** half the length of a singletree, and how far behind its horse's origin it rides */
const SINGLE = 0.28, SINGLE_BACK = 0.97;
export type TowHorse = {p: V3; phase: number};
export type TowRigP = {
  /** the two rope points on the car's dumb irons (world) */
  irons: [V3, V3];
  /** the doubletree's place when the team pulls: x along the road, its height, z */
  bar: V3;
  /** each horse's place (world; the horses face +x) and walk phase */
  team: TowHorse[];
  /** 0 = standing, the ropes slack; 1 = pulling */
  pull: number;
  /** seconds, for the slow swing of the hanging bars */
  t: number;
};
/** the whole hitch from a car to its team. The horses and their collars are drawn by the story (Horse, HorseCollar). */
export const TowRig: React.FC<TowRigP> = ({irons, bar, team, pull, t}) => {
  const ease = pull * pull * (3 - 2 * pull), slack = 1 - ease, mean = team.reduce((s, h) => s + h.phase, 0) / Math.max(1, team.length);
  // pulling: the bars ride on the line of draught and surge with each push; standing: they drop, hang and swing
  const surge = ease * 0.01 * Math.sin(2 * mean), swing = slack * Math.sin(t * 1.7) * 0.012, taut = 1.002 + slack * 0.008, loose = 1.002 + slack * 0.024;
  const D: V3 = [bar[0] - slack * 0.03 + surge + swing, bar[1] - slack * 0.2 + ease * 0.006 * Math.sin(2 * mean + 1), bar[2]];
  const yawD = ease * 0.03 * Math.sin(mean), ring: V3 = [D[0] - 0.105, D[1], D[2]];
  return (<group>
    {/* the car's end: each bridle rope is hitched round a dumb iron (three turns and a knot, a short frayed end) */}
    {irons.map((a, i) => { const s = Math.sign(a[2]) || 1, eye: V3 = [ring[0] - 0.035, ring[1], ring[2] + s * 0.03], from: V3 = [a[0] + 0.06, a[1], a[2] - s * 0.012];
      const flick = ease * 0.014 * Math.sin(2 * mean + i * 1.3) + swing, tip: V3 = [a[0] + 0.045 + flick, a[1] - 0.14, a[2] + s * 0.05 + flick * 0.6];
      const end = toward(eye, from, SPLICE * 0.022);
      return (<group key={'ir' + i}>
        {[-0.045, 0, 0.045].map((dx) => <Piece key={dx} m={ropeMat()} g={EYE} p={[a[0] - 0.05 + dx, a[1], a[2]]} s={[0.05, 0.05, 0.036]} r={[0, Math.PI / 2, 0]} sh={false} />)}
        <Piece m={ropeMat()} g={SPH} p={[a[0] + 0.04, a[1] + 0.005, a[2] - s * 0.012]} s={[0.05, 0.043, 0.047]} />
        <Rope pts={[[a[0] + 0.03, a[1] - 0.03, a[2] + s * 0.03], [a[0] + 0.062 + flick * 0.3, a[1] - 0.06, a[2] + s * 0.05 + flick * 0.15], [a[0] + 0.066 + flick * 0.7, a[1] - 0.105, a[2] + s * 0.058 + flick * 0.4], tip]} r={0.015} />
        <group userData={FINE}>{FRAY.map(([rx, rz, l], q) => <Piece key={'fr' + q} m={solid('#e2d8ba')} g={teardrop()} p={[tip[0], tip[1] + 0.02, tip[2]]} s={[0.021, l * 1.25, 0.021]} r={[rx, 0, rz]} sh={false} />)}</group>
        <Rope pts={hang(from, end, dist(from, end) * (1.002 + slack * 0.035), 0.024, swing * 2 * s)} r={0.024} />
        <Splice at={eye} to={from} r={0.022} />
      </group>); })}
    {/* the ring on its staple, the doubletree */}
    <group userData={FINE}><Piece m={shiny(IRON)} g={LINK} p={ring} s={[0.05, 0.05, 0.05]} /></group>
    <Piece m={shiny(IRON)} g={CYL} p={[D[0] - 0.045, D[1], D[2]]} s={[0.011, 0.05, 0.011]} r={AX} sh={false} />
    <Tree p={D} len={0.86} r={0.032} yaw={yawD} />
    {team.map((h, i) => { const z = h.p[2], yaw = ease * 0.1 * Math.sin(h.phase);
      // the singletree rides behind its horse, a little higher than the doubletree when the hitch hangs slack
      const S: V3 = [h.p[0] - SINGLE_BACK - slack * 0.045 + surge + swing, D[1] + 0.012 + slack * 0.05, z];
      const clevis: V3 = [D[0] + Math.sin(yawD) * z + 0.04, D[1], z], hook: V3 = [S[0] - 0.045, S[1], z], gap = hook[0] - clevis[0];
      return (<group key={'h' + i}>
        {/* a clevis round the doubletree's end, then a chain, or a rope for the horse that walks ahead, to the singletree's staple */}
        <group userData={FINE}><Piece m={shiny(IRON)} g={LINK} p={[clevis[0] - 0.04, clevis[1], z]} s={[0.046, 0.046, 0.05]} sh={false} /></group>
        {gap < 0.4 ? <Chain a={clevis} b={hook} /> : <>
          <group userData={FINE}><Piece m={shiny(IRON)} g={LINK} p={clevis} s={[0.03, 0.03, 0.03]} r={AZ} sh={false} /></group>
          <Splice at={clevis} to={hook} r={0.018} />
          <Rope pts={hang(toward(clevis, hook, SPLICE * 0.018), toward(hook, clevis, SPLICE * 0.018), (gap - 2 * SPLICE * 0.018) * loose, 0.02, swing * 2)} r={0.02} />
          <Splice at={hook} to={clevis} r={0.018} />
          <group userData={FINE}><Piece m={shiny(IRON)} g={LINK} p={hook} s={[0.03, 0.03, 0.03]} r={AZ} sh={false} /></group>
        </>}
        <Piece m={shiny(IRON)} g={CYL} p={[S[0] - 0.03, S[1], z]} s={[0.01, 0.04, 0.01]} r={AX} sh={false} />
        <Tree p={S} len={SINGLE * 2} r={0.026} yaw={yaw} />
        {[-1, 1].map((k) => { const end: V3 = [S[0] + 0.036 + Math.sin(yaw) * k * (SINGLE - 0.045), S[1], z + k * (SINGLE - 0.045)];
          const car = add(h.p, [TRACE_CARRIER[0], TRACE_CARRIER[1], k * (TRACE_CARRIER[2] + 0.012)]), hame = add(h.p, [TRACE_HAME[0], TRACE_HAME[1], k * TRACE_HAME[2]]);
          const a = toward(end, car, SPLICE * 0.015), b = toward(hame, car, SPLICE * 0.015);
          return (<group key={k}>
            {/* a ring on the singletree's end band; the trace runs from it through the carrier and along the flank to the hame ring */}
            <group userData={FINE}><Piece m={shiny(IRON)} g={LINK} p={end} s={[0.026, 0.026, 0.028]} sh={false} /></group>
            <Splice at={end} to={car} r={0.015} />
            <Rope pts={[...hang(a, car, dist(a, car) * loose, 0.016, swing * k, 7), b]} r={0.016} />
            <Splice at={hame} to={car} r={0.015} />
          </group>); })}
      </group>); })}
  </group>);
};
