// AIR (2026-12-13, kit-docs 28 Part 2): the quiet particle layer that says "this is air". Opt-in: nothing is drawn
// unless a story mounts these pieces in its SetAfter; exp 'noair' hides them all for an A/B.
//   Motes    20-30 white dust motes, fixed in the world between the lens and the subject (placed per take from the
//            take's first camera, so the camera's own move carries them), a slow swirl, 2-8 px, sharp; about one in
//            four a soft 12-25 px disc at a third of the contrast (a mote near the lens)
//   Embers   orange sparks rising steadily from a torch or a fire
//   Drift    a few flecks drifting slowly down through a box (straw chaff, ash, pollen)
//   Glints   white glints that twinkle on a water plane
// Every piece is a pure function of the clock and a seed (stills, renders and the flicker gate agree). Points are drawn
// with a fixed size in screen pixels, on the NOINK layer (no ink line), and write depth only where they are hard, so the
// lens blur keeps the small ones as sharp as anything else at their depth.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {NOINK} from '../look/ink';
import {X} from '../look/look';
import {camAt, CUTS, ASPECT, stretchAt} from '../camera/camera';
import {SZ_ON} from '../look/sz';
import {rnd} from './fx';
import type {V3} from '../core/clock';

const OFF = X('noair');

/** a round point sprite: hard (a disc with a thin soft rim) or soft (a gaussian) */
const sprite = (soft: boolean) => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (soft) { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.72, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};
let hardTex: THREE.Texture | null = null, softTex: THREE.Texture | null = null;
const tex = (soft: boolean) => soft ? (softTex ??= sprite(true)) : (hardTex ??= sprite(false));

type PtsP = {pts: V3[]; size: number; col: string; opacity: number; soft?: boolean; order?: number};
/** points of one size and colour, `size` px across at any distance */
export const AirPoints: React.FC<PtsP> = ({pts, size, col, opacity, soft = false, order = 20}) => {
  const mat = useMemo(() => new THREE.PointsMaterial({size, sizeAttenuation: false, map: tex(soft), color: col, transparent: true, opacity,
    alphaTest: soft ? 0 : 0.4, depthWrite: !soft, fog: false}), [size, col, opacity, soft]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  if (OFF || !pts.length) return null;
  return <points geometry={geo} material={mat} layers={NOINK} renderOrder={order} frustumCulled={false} />;
};

const SIZES = [3, 4, 6, 8];
/** the take that holds real time rt starts at this time */
const takeStart = (rt: number) => CUTS.reduce((a, c) => (c <= rt + 1e-6 ? Math.max(a, c) : a), 0);

type MotesP = {n?: number; near?: number; far?: number; col?: string; seed?: number; opacity?: number; f?: number};
/** dust motes for the shot on screen: `n` points in the take's first view, `near`-`far` metres from the lens */
// (the reference Shorts) f: the frame to draw (the people layer's sub-frame pictures run on another frame count than the
// video's, so a story passes its own); with the look/sz switch a whip that hides a cut begins a new view too, and
// the motes are placed in the view the whip lands on
export const Motes: React.FC<MotesP> = ({n = 24, near = 0.8, far = 4.5, col = '#ffffff', seed = 1, opacity = 0.85, f}) => {
  const cf = useCurrentFrame(), rt = (f ?? cf) / 30, sv = SZ_ON ? stretchAt(rt) : null, t0 = sv ? sv.t0 : takeStart(rt), tv = sv ? sv.view : t0 + 1 / 60;
  const groups = useMemo(() => {
    const c = camAt(tv), fwd = c.l.clone().sub(c.p).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, fwd);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * ASPECT, s = seed + Math.round(t0 * 7);
    return Array.from({length: n}, (_, i) => {
      const d = near + (far - near) * rnd(s, i) ** 0.8, u = (rnd(s, i + 40) * 2 - 1) * 0.92, v = (rnd(s, i + 80) * 2 - 1) * 0.92;
      const w = c.p.clone().addScaledVector(fwd, d).addScaledVector(right, u * tx * d).addScaledVector(up, v * ty * d);
      return {w, ph: rnd(s, i + 120) * 6.28, big: i % 4 === 3, size: SIZES[Math.floor(rnd(s, i + 160) * SIZES.length)]};
    });
  }, [t0, tv, n, near, far, seed]);
  // the slow swirl: a few centimetres round each mote's home
  const at = (g: (typeof groups)[number]): V3 => [g.w.x + 0.06 * Math.sin(rt * 0.5 + g.ph), g.w.y + 0.05 * Math.sin(rt * 0.7 + g.ph * 1.3), g.w.z + 0.06 * Math.cos(rt * 0.45 + g.ph)];
  return (<>
    {SIZES.map((sz) => <AirPoints key={sz} pts={groups.filter((g) => !g.big && g.size === sz).map(at)} size={sz} col={col} opacity={opacity} />)}
    <AirPoints pts={groups.filter((g) => g.big).map(at)} size={20} col={col} opacity={opacity / 3} soft order={19} />
  </>);
};

/** sparks rising steadily from p: n at a time, each lives `life` s, rises `rise` m and wanders sideways */
export const Embers: React.FC<{p: V3; t: number; n?: number; rise?: number; life?: number; col?: string; seed?: number}> = ({p, t, n = 10, rise = 0.9, life = 1.1, col = '#ffa040', seed = 3}) => {
  const pts = Array.from({length: n}, (_, i): V3 => {
    const u = ((t + rnd(seed, i) * life) / life) % 1, k = Math.floor((t + rnd(seed, i) * life) / life);
    const a = rnd(seed + k, i + 20) * 6.28, r = 0.05 + 0.18 * u;
    return [p[0] + Math.cos(a) * r + 0.05 * Math.sin(t * 5 + i), p[1] + rise * u, p[2] + Math.sin(a) * r];
  });
  return (<><AirPoints pts={pts.filter((_, i) => i % 2 === 0)} size={4} col={col} opacity={0.95} /><AirPoints pts={pts.filter((_, i) => i % 2)} size={3} col="#ffd070" opacity={0.95} /></>);
};

/** flecks drifting down through a box [x0, x1, y0, y1, z0, z1], wrapping at the bottom */
export const Drift: React.FC<{box: [number, number, number, number, number, number]; t: number; n?: number; fall?: number; col?: string; size?: number; seed?: number}> = ({box, t, n = 8, fall = 0.12, col = '#ecc860', size = 4, seed = 5}) => {
  const [x0, x1, y0, y1, z0, z1] = box, h = y1 - y0;
  const pts = Array.from({length: n}, (_, i): V3 => {
    const y = y1 - ((rnd(seed, i) * h + t * fall * (0.7 + 0.6 * rnd(seed, i + 9))) % h);
    return [x0 + (x1 - x0) * rnd(seed, i + 30) + 0.08 * Math.sin(t * 1.3 + i), y, z0 + (z1 - z0) * rnd(seed, i + 60) + 0.08 * Math.cos(t * 1.1 + i)];
  });
  return <AirPoints pts={pts} size={size} col={col} opacity={0.9} />;
};

/** glints that twinkle on water at height y over [x0, x1] x [z0, z1]: each is lit for a short part of its own cycle */
export const Glints: React.FC<{y: number; area: [number, number, number, number]; t: number; n?: number; seed?: number}> = ({y, area, t, n = 40, seed = 7}) => {
  const [x0, x1, z0, z1] = area;
  const pts = Array.from({length: n}, (_, i): V3 | null => {
    const ph = (t * (0.6 + rnd(seed, i)) + rnd(seed, i + 5)) % 1;
    if (ph > 0.35) return null;
    const k = Math.floor(t * (0.6 + rnd(seed, i)) + rnd(seed, i + 5));
    return [x0 + (x1 - x0) * rnd(seed + k, i + 10), y, z0 + (z1 - z0) * rnd(seed + k, i + 50)];
  }).filter((q): q is V3 => q !== null);
  return (<><AirPoints pts={pts.filter((_, i) => i % 2 === 0)} size={5} col="#ffffff" opacity={0.95} /><AirPoints pts={pts.filter((_, i) => i % 2)} size={3} col="#ffffff" opacity={0.95} /></>);
};
