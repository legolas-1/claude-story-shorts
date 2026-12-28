// v14 hybrid (kit-docs 30; on with the story's BODY_GLB / exp bodyglb): the cast's coats, arms, legs, feet and hats
// as Blender GLBs (tools/blender/lib_cast.py cast_<who>.glb, lib_objects.py hats) inside the cut-out rig. The head
// card, the face, every expression, the poses and the ground solve stay the rig's own (rig.tsx); these parts replace
// the body card, the limb cards (sleeves with cuffs, breeches, boots or gaiters, shoes), the hand cards (mitten hands
// with a thumb in the same four shapes) and the hat card. The coat keeps the coatee card's outline from the front
// (0.245 m below the hips to 0.56 m above, hem half-width 0.22 x wide) and has real depth, shallow at the neck, so the
// head card and the arms sit just in front of it (GZ below). Each part is its own ink object (inkHero), so the cast keeps its bold outline. Like the
// cards, the parts cast no sun shadow (the rig's seat shade grounds them), so the light stays as before.
import React from 'react';
import * as THREE from 'three';
import type {Who, View, HandK} from './charparts';
import {bodyTex, sackOutline} from './charparts';
import {FACE_U} from './faceLight';
import {XV} from '../look/look';
import {costume14} from './costume14';
import {useBlend, blendNode} from '../kits/napoleonic/blend';
import type {NapoleonicWho} from '../kits/napoleonic/cast';

const BODIES: readonly NapoleonicWho[] = ['murat', 'lannes', 'auguard', 'auguard2', 'autorch', 'augeneral', 'grenadier', 'grenadier2', 'judge', 'judge2',
  'gunner', 'gunner2', 'auclerk'];
/** the Blender hat per character (lib_objects.py hat_*), built for a head of radius 0.31 */
const HATS: Partial<Record<NapoleonicWho, string>> = {murat: 'hat_bicorne_murat', lannes: 'hat_bicorne_lannes', augeneral: 'hat_bicorne_general',
  auguard: 'hat_helmet', auguard2: 'hat_helmet', autorch: 'hat_helmet', grenadier: 'hat_bearskin', grenadier2: 'hat_bearskin',
  gunner: 'hat_felt', gunner2: 'hat_felt'};
export const hasGlbBody = (who: Who) => (BODIES as readonly string[]).includes(who);
export const glbHat = (who: Who): string | undefined => HATS[who as NapoleonicWho];
/** depth offsets of the rig's layers in front of / behind the 3D coat, per view (the cards' ZT is millimetres) */
export const GZ: Record<View, {aL: number; aR: number; head: number}> = {
  front: {aL: 0.16, aR: 0.165, head: 0.13}, back: {aL: 0.16, aR: 0.165, head: 0.13}, side: {aL: -0.3, aR: 0.3, head: 0.22},
};
const INK = {inkHero: true, inkGroup: true};
/** the view's turn of a 3D part inside the camera-facing rig: front faces the lens, side faces the way it walks */
const turnOf = (view: View) => (view === 'side' ? Math.PI / 2 : view === 'back' ? Math.PI : 0);

/** the coat at the hips (the torso group's origin); sy = the breathing stretch; turn = the rig's 3/4 turn of the face
 *  (gaze), which also turns the coat (up to ~30 degrees), so a character looking aside shows the coat three-quarter */
export const GlbBody: React.FC<{who: Who; view: View; sy?: number; turn?: number}> = ({who, view, sy = 1, turn = 0}) => {
  const n = blendNode(useBlend('cast_' + who), 'body');
  return (<group rotation={[0, turnOf(view) + (view === 'side' ? 0 : turn * 0.9), 0]} scale={[1, sy, 1]} userData={INK}>
    {n.meshes.map((m, i) => <mesh key={i} geometry={m.geo} material={m.mat} receiveShadow />)}
  </group>);
};
export type LimbName = 'upper' | 'fore' | 'thigh' | 'shin' | 'foot';
/** one limb segment of the character's own (sleeve, cuff, breeches, boot) hanging from its joint, or the shoe at the
 *  ankle; sy foreshortens it */
export const GlbLimb: React.FC<{who: Who; n: LimbName; view?: View; sy?: number}> = ({who, n, view = 'front', sy = 1}) => {
  const nd = blendNode(useBlend('cast_' + who), n);
  return (<group rotation={[0, n === 'foot' ? turnOf(view) : 0, 0]} scale={[1, sy, 1]} userData={INK}>
    {nd.meshes.map((m, i) => <mesh key={i} geometry={m.geo} material={m.mat} />)}
  </group>);
};
/** a mitten hand with a thumb at the wrist, in the rig's hand shape (fist, open, point, thumb) */
export const GlbHand: React.FC<{who: Who; kind: HandK; view: View}> = ({who, kind, view}) => {
  const nd = blendNode(useBlend('cast_' + who), 'hand_' + kind);
  return (<group rotation={[0, view === 'back' ? Math.PI : 0, 0]} userData={INK}>
    {nd.meshes.map((m, i) => <mesh key={i} geometry={m.geo} material={m.mat} />)}
  </group>);
};
/** the hat on the head card: seat at y (head-centre frame), scaled from the 0.31 m Blender head to rx, tipped by tilt */
/** CHAR v14: hats sized to the head as on the reference (the cap covers the top quarter to third of the head, the brim
 *  never reaches the brows): w = width scale, h = height scale, y = seat (head radii above the centre), z = set back */
export const HAT14: Record<string, {w: number; h: number; y: number; z: number}> = {
  // bicornes sit well back: the head card hides their lower front lip (it showed as a dark crescent across the forehead)
  hat_bicorne_murat: {w: 0.7, h: 0.72, y: 0.74, z: -0.075}, hat_bicorne_lannes: {w: 0.7, h: 0.72, y: 0.74, z: -0.075}, hat_bicorne_general: {w: 0.7, h: 0.72, y: 0.8, z: -0.075},
  hat_helmet: {w: 0.8, h: 0.8, y: 0.7, z: -0.01}, hat_bearskin: {w: 0.78, h: 0.94, y: 0.72, z: -0.02}, hat_felt: {w: 0.78, h: 0.78, y: 0.72, z: -0.01},
};
export const GlbHat: React.FC<{who: Who; view: View; rx: number; y: number; tilt: number; k14?: boolean}> = ({who, view, rx, y, tilt, k14}) => {
  const name = glbHat(who)!, n = useBlend(name), h = k14 ? HAT14[name] : undefined, s0 = rx / 0.31;
  const sc: [number, number, number] = h ? [s0 * h.w, s0 * h.h, s0 * h.w] : [s0, s0, s0];
  // CHAR v14: bicornes tip back a little, so the front corner lifts off the forehead
  const back = h && name.startsWith('hat_bicorne') ? -0.2 : 0;
  return (<group position={[0, y, h ? h.z : 0]} rotation={[0, 0, -tilt]}><group rotation={[back, turnOf(view), 0]} scale={sc} userData={INK}>
    {n.map((nd) => nd.meshes.map((m, i) => <mesh key={nd.name + i} geometry={m.geo} material={m.mat} />))}
  </group></group>);
};

// ---------------------------------------------------------------- CHAR v14: the egg body with the costume drawn on it
// (kit-docs 29 Part 7, the ski-plane commander): the body card's own drawing (collar, lapels, braid, belts, sash,
// buttons as ink lines and flat colour, kits/napoleonic/dress.ts) wrapped on a 3D egg built from the card's silhouette
// (the same outline, the same scale), lit like the head: a warm lit side, a cool darker side (about 1.5:1), a soft
// terminator and a thin rim on the shade edge. Front, side and back each use their own card.
const sackGeo = new Map<string, THREE.BufferGeometry>();
function sackGeometry(who: Who, view: View): THREE.BufferGeometry {
  const key = who + ':' + view;
  let g = sackGeo.get(key);
  if (g) return g;
  const p = bodyTex(who, view), pts = sackOutline(who, view), N = 48, M = 40;
  const R = pts.slice(0, N + 1), Lf = pts.slice(pts.length - N - 1).reverse();
  const pos: number[] = [], uv: number[] = [], rn: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const y = R[i][1], cx = (R[i][0] + Lf[i][0]) / 2, w = Math.max(0.002, (R[i][0] - Lf[i][0]) / 2), u = i / N;
    const front = 0.55 + 0.2 * Math.min(1, u / 0.3), back = 0.55;
    for (let j = 0; j <= M; j++) {
      const a = Math.PI * 2 * j / M, sa = Math.sin(a), ca = Math.cos(a), e = 2 / 2.4;
      const x = cx + w * Math.sign(sa) * Math.abs(sa) ** e;
      const z = w * (ca >= 0 ? front : back) * Math.sign(ca) * Math.abs(ca) ** e;
      pos.push(x, -y, z);
      rn.push(sa, 0, ca);   // a round lighting normal (the egg is flattened front to back; light it as if it were round)
      uv.push((x + p.ax) / p.w, 1 - (y + p.ay) / p.h);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + M + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  // the hem: a flat cap
  const c0 = pos.length / 3, yb = R[N][1];
  pos.push((R[N][0] + Lf[N][0]) / 2, -yb, 0); uv.push(0.5, 1 - (yb + p.ay) / p.h); rn.push(0, -1, 0);
  for (let j = 0; j < M; j++) idx.push(c0, N * (M + 1) + j + 1, N * (M + 1) + j);
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('rn', new THREE.Float32BufferAttribute(rn, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  sackGeo.set(key, g);
  return g;
}
const SACK_VERT = /* glsl */`
attribute vec3 rn;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * rn);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SACK_FRAG = /* glsl */`
uniform sampler2D map; uniform vec3 sun; uniform vec3 litMul; uniform vec3 shadeMul; uniform float rimK; uniform float muteK;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a < 0.5) t.rgb = vec3(0.012, 0.01, 0.012);   // outside the drawing (the egg's top and edge): the ink colour, never the card's empty texels
  // muted costume colours (the reference's coats are greyed), the hero's magenta accent kept loud
  float tl = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722));
  bool accent = t.r > t.g * 2.5 && t.b > t.g * 1.6;
  if (!accent) t.rgb = mix(vec3(tl), t.rgb, muteK);
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (dot(N, V) < 0.0) N = -N;
  // the key light from one side in view space (as on the heads): about half the egg in the cool shade
  vec3 Nv = normalize((viewMatrix * vec4(N, 0.0)).xyz), Lv = normalize((viewMatrix * vec4(sun, 0.0)).xyz);
  Lv.x = sign(Lv.x + 1e-4) * max(abs(Lv.x), 0.8); Lv.z = min(Lv.z, 0.45); Lv = normalize(Lv);
  float lit = smoothstep(-0.14, 0.5, dot(Nv, Lv));
  vec3 col = t.rgb * mix(shadeMul, litMul, lit);
  float fres = 1.0 - max(dot(N, V), 0.0);
  float rim = smoothstep(0.45, 0.8, fres) * (1.0 - lit) * rimK;
  col = mix(col, t.rgb * vec3(0.96, 0.95, 0.94), rim);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const sackMats = new Map<string, THREE.ShaderMaterial>();
function sackMaterial(who: Who, view: View): THREE.ShaderMaterial {
  const key = who + ':' + view;
  let m = sackMats.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({uniforms: {map: {value: costume14(who, view)}, sun: FACE_U.fSun,
      // linear multipliers: lit warm, shade cool and about 1.5 x darker on screen
      litMul: {value: new THREE.Vector3(0.97, 0.93, 0.84)}, shadeMul: {value: new THREE.Vector3(0.36, 0.41, 0.55)},
      rimK: {value: 0.55}, muteK: {value: XV('cmute', 1)}}, vertexShader: SACK_VERT, fragmentShader: SACK_FRAG, side: THREE.DoubleSide});
    sackMats.set(key, m);
  }
  return m;
}
/** CHAR v14: the egg body at the hips with the drawn costume; sy = the breathing stretch */
export const SackBody: React.FC<{who: Who; view: View; sy?: number}> = ({who, view, sy = 1}) => (
  <group scale={[1, sy, 1]} userData={INK}>
    <mesh geometry={sackGeometry(who, view)} material={sackMaterial(who, view)} />
  </group>);
