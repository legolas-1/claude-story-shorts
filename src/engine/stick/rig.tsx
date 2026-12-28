// ENGINE stick/rig: RIG v3 stick-and-bean people from primitives (from the rebuild study, kit-docs 36/37, roles/08).
// Opt-in: nothing in the engine imports it; a story draws <Person/> inside SetAfter (or its own canvas).
// A big round head with a drawn face and a cool shade fill, an inverted-hull outline, a bean torso with the costume,
// stick arms with round hands (arm IK, grip 0..1), legs with knees (leg IK to world foot points, so planted feet never
// slide), hip/pelvis/chest offsets, look-at and glance. LOOKS below is the pirate cast of the rebuild: add a Kind and a
// Look for a new cast. FACE.glow / FACE.shade are set per frame by the renderer (day 0.14 / 0.65 in the rebuild).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {canvasTex, mat, basic, type V3} from './util';

export type Expr = 'smug' | 'happy' | 'angry' | 'shock' | 'determined' | 'grin' | 'scared' | 'pain' | 'calm' | 'shout' | 'sleep' | 'sad' | 'openSmile' | 'ring' | 'yell' | 'strain' | 'dotSmile' | 'browUp' | 'peek' | 'scream' | 'dizzy' | 'grit';
export type Kind = 'hero' | 'captain' | 'tall' | 'stripe' | 'brown' | 'cook' | 'green' | 'enemyCap' | 'enemyRed' | 'enemyBlack' | 'beard' | 'greenStripe';
/** arm: a = raise sideways (0 down, 1.57 out), f = swing forward (+) / back (-), e = elbow bend */
export type Arm = {a: number; f: number; e: number};
/** a leg: h = hip flex (+ = thigh forward, rad), k = knee bend (>= 0, the shin folds back), s = sideways spread */
export type LegPose = {h: number; k: number; s?: number};
/** RIG v2 (kit-docs 36, round 4): knees, a spine bend, arm IK and feet held on the ground.
 *  - legL / legR: explicit legs; walk (a phase in radians) drives a full gait with knee bend when no legs are given;
 *    crouch 0..1 bends both knees and the hips.
 *  - spine (+ = bend forward at the hips), spineSide (+ = toward his left), spineTwist (+ = turn to his left).
 *  - reachL / reachR: a world-space point for that hand (two-bone IK); this overrides armL / armR.
 *  - ground (default true): the pelvis drops so the lowest foot stands on p[1] when the knees bend.
 *  Old fields (armL, armR, lean, leanX, jump, lie, legSpread, headTilt, headTurn, squash) work as before. */
export type Pose = {armL?: Arm; armR?: Arm; walk?: number; lean?: number; leanX?: number; jump?: number; legSpread?: number; lie?: number; headTilt?: number; headTurn?: number; squash?: number;
  legL?: LegPose; legR?: LegPose; crouch?: number; spine?: number; spineSide?: number; spineTwist?: number; reachL?: V3; reachR?: V3; ground?: boolean; elbowOut?: number;
  /** RIG v3 (round 5, the user: "move hands, legs, body almost like real"):
   *  - footL / footR: a WORLD point for that foot (leg IK; the knee points forward, kneeOut pushes it outward).
   *    A planted foot is a fixed world point, so it never slides.
   *  - hip: a pelvis offset [side, up, forward] in metres (a weight shift, a hip sway; up < 0 sinks the body).
   *  - pelvis: pelvis rotation [tilt forward, turn, roll] in radians (legs and upper body ride on it).
   *  - chest, chestTwist, chestSide: a second bend at mid-torso, on top of spine (shoulders, arms and head follow).
   *  - lookAt: a WORLD point the head turns to (added to headTilt / headTurn).
   *  - shrugL / shrugR: 0..1, raises that shoulder (up to 0.07 m).
   *  - gripL / gripR: 0 = open flat hand, 1 = fist. */
  footL?: V3; footR?: V3; kneeOut?: number; hip?: V3; pelvis?: V3; chest?: number; chestTwist?: number; chestSide?: number; lookAt?: V3; shrugL?: number; shrugR?: number; gripL?: number; gripR?: number; /** arm length scale (default from the look) */ armK?: number};
/** noJacket: the hero has taken his red coat off (S16 onward until he puts it back): shirt and sash only */
export type CharP = {k: Kind; p: V3; ry?: number; s?: number; expr?: Expr; pose?: Pose; talk?: number; glasses?: boolean; noHat?: boolean; coat?: boolean; noJacket?: boolean; /** RIG v3: eyes slide sideways before the head turns, -1 = his right .. 1 = his left */ glance?: number};

type Look = {skin: string; shade: string; top: string; topDark: string; shirt?: string; stripes?: string; sash?: string; trousers: string; cuff?: string;
  hat: 'cap' | 'bicorne' | 'flatcap' | 'beanie' | 'bandana' | 'cook' | 'straw' | 'none'; hatCol: string; hair: 'spiky' | 'orange' | 'grey' | 'brown' | 'none'; beard?: string; stubble?: boolean; vest?: string; vstripes?: string; legK?: number; armK?: number; belt?: string; buttons?: string; bodyW: number; bodyH: number; headR: number};
const LOOKS: Record<Kind, Look> = {
  hero: {skin: '#f7efe2', shade: '#c2d9e6', top: '#d8302d', topDark: '#9c1d22', shirt: '#f4efe6', sash: '#f2b51c', trousers: '#2f5fb0', cuff: '#f1ede6', hat: 'cap', hatCol: '#ee0072', armK: 1.2, hair: 'spiky', bodyW: 0.21, bodyH: 0.68, headR: 0.34},
  captain: {skin: '#f3ebde', shade: '#c9b8b0', top: '#1f2f5f', topDark: '#121c3c', shirt: '#f1efe8', trousers: '#1f2f5f', hat: 'bicorne', hatCol: '#16161c', hair: 'grey', beard: '#7c8088', buttons: '#e0b13a', bodyW: 0.27, bodyH: 0.78, headR: 0.32},
  tall: {skin: '#f7efe2', shade: '#c2d9e6', top: '#eeeeec', topDark: '#e6e6e2', trousers: '#2b2b30', hat: 'flatcap', hatCol: '#3a5a9c', hair: 'orange', legK: 1.4, belt: '#6b4224', bodyW: 0.28, bodyH: 0.9, headR: 0.36},
  stripe: {skin: '#f7efe2', shade: '#c2d9e6', top: '#f3f3f3', topDark: '#c5ccd8', stripes: '#2f4f9f', trousers: '#2b2b30', hat: 'beanie', hatCol: '#1c2850', hair: 'none', bodyW: 0.26, bodyH: 0.74, headR: 0.34},
  brown: {skin: '#f7efe2', shade: '#a9cbe4', top: '#6a4b2e', topDark: '#463019', shirt: '#e9dfc9', trousers: '#2b2b30', hat: 'none', hatCol: '#000', hair: 'brown', bodyW: 0.26, bodyH: 0.72, headR: 0.33},
  cook: {skin: '#f7efe2', shade: '#c2d9e6', top: '#f2f2ee', topDark: '#c9ccd2', trousers: '#2b2b30', hat: 'cook', hatCol: '#f6f6f2', hair: 'none', bodyW: 0.26, bodyH: 0.72, headR: 0.32},
  green: {skin: '#f7efe2', shade: '#c2d9e6', top: '#2b2b2b', topDark: '#141414', vest: '#5a3a22', stubble: true, trousers: '#2b2b30', hat: 'bandana', hatCol: '#2f7a3a', hair: 'none', bodyW: 0.26, bodyH: 0.62, headR: 0.32},
  enemyCap: {skin: '#f7efe2', shade: '#c2d9e6', top: '#1f2a4a', topDark: '#141c34', stubble: false, beard: '#1a1614', buttons: '#d9b040', trousers: '#2b2b30', hat: 'straw', hatCol: '#f0c24a', hair: 'spiky', bodyW: 0.26, bodyH: 0.62, headR: 0.33},
  enemyRed: {skin: '#f7efe2', shade: '#c2d9e6', top: '#2b2b2b', topDark: '#141414', vest: '#5a3a22', stubble: true, trousers: '#2b2b30', hat: 'bandana', hatCol: '#c22c2c', hair: 'none', bodyW: 0.26, bodyH: 0.62, headR: 0.32},
  enemyBlack: {skin: '#f7efe2', shade: '#c2d9e6', top: '#2b2b2b', topDark: '#141414', vest: '#c42a22', stubble: true, trousers: '#2b2b30', hat: 'bandana', hatCol: '#222226', hair: 'none', bodyW: 0.26, bodyH: 0.62, headR: 0.32},
  greenStripe: {skin: '#f7efe2', shade: '#c2d9e6', top: '#eef0e6', topDark: '#b9c4a8', stripes: '#3d7a3a', trousers: '#2b2b30', hat: 'none', hatCol: '#000', hair: 'none', bodyW: 0.26, bodyH: 0.74, headR: 0.34},
  beard: {skin: '#f7efe2', shade: '#c2d9e6', top: '#a9cbe8', vstripes: '#7ea4ca', topDark: '#5f6c80', trousers: '#2b2b30', hat: 'flatcap', hatCol: '#f2efe6', hair: 'none', beard: '#2a2420', bodyW: 0.27, bodyH: 0.74, headR: 0.34},
};

const INK = '#16121a';
/** the face's self-glow, set per frame by the renderer: 0.42 by day, lower at night so the violet light shows (S19 worker) */
export const FACE = {glow: 0.42, shade: 1};
/** round 7 (lighting r5, r6): the reference's faces are cream where the sun hits and SKY-CYAN (#abc8d8, L77-84) where
 *  it does not. Light alone gave neutral grey (L53-75). The face material swaps its unlit fill for cyan:
 *  indirect light = albedo x #abc8d8, faded out where the direct sun lands. FACE.shade scales it per environment. */
const SHADE_COL = new THREE.Color('#abc8d8');
/** round 8 (lighting r7): the reference's cap is two hard tones, lit #f20574 and shade #54002f. Light, bloom and
 *  tone mapping turned ours pastel (#da3d68), so the cap material picks one of two colours by how much direct
 *  light lands, with a short soft edge, and skips tone mapping. */
const twoToneCache = new Map<string, THREE.MeshStandardMaterial>();
const twoTone = (lit: string, shade: string) => {
  const key = lit + shade; const hit = twoToneCache.get(key); if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({color: lit, roughness: 0.7});
  const uL = new THREE.Color(lit), uS = new THREE.Color(shade);
  m.onBeforeCompile = (sp) => {
    sp.uniforms.uLit = {value: uL}; sp.uniforms.uSh = {value: uS};
    sp.fragmentShader = 'uniform vec3 uLit;\nuniform vec3 uSh;\n' + sp.fragmentShader.replace('#include <opaque_fragment>', `
      { float alb = max(dot(diffuseColor.rgb, vec3(0.3333)), 1e-3);
        float lit = clamp(dot(reflectedLight.directDiffuse, vec3(0.3333)) / alb / 0.45, 0.0, 1.0);
        outgoingLight = mix(uSh, uLit, smoothstep(0.25, 0.55, lit)) + reflectedLight.directSpecular * 0.25; }
      #include <opaque_fragment>`);
  };
  m.toneMapped = false; m.customProgramCacheKey = () => 'twoTone';
  twoToneCache.set(key, m); return m;
};
const faceMatCache = new Map<string, THREE.MeshStandardMaterial>();
const faceMat = (tex: THREE.Texture, glow: number) => {
  const sh = Math.round(FACE.shade * 20) / 20, key = tex.uuid + '_' + glow.toFixed(2) + '_' + sh;
  const hit = faceMatCache.get(key); if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.6, map: tex, emissive: '#bcd8ea', emissiveMap: tex, emissiveIntensity: glow});
  m.onBeforeCompile = (sp) => {
    sp.uniforms.uShade = {value: SHADE_COL}; sp.uniforms.uShadeK = {value: sh};
    sp.fragmentShader = 'uniform vec3 uShade;\nuniform float uShadeK;\n' + sp.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float alb = max(dot(diffuseColor.rgb, vec3(0.3333)), 1e-3);
        float lit = clamp(dot(reflectedLight.directDiffuse, vec3(0.3333)) / alb / 0.5, 0.0, 1.0);
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb * uShade, uShadeK * (1.0 - lit)); }`);
  };
  m.customProgramCacheKey = () => 'faceShade';
  faceMatCache.set(key, m); return m;
};
/** the bean torso: a lathe, wider at the hips than the shoulders, unit width and height (scale by bodyW, bodyH) */
const BEAN_PTS = [[0, -0.5], [0.55, -0.47], [0.86, -0.38], [0.99, -0.22], [1.0, -0.05], [0.95, 0.12], [0.86, 0.28], [0.72, 0.4], [0.48, 0.48], [0.001, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
const BEAN = new THREE.LatheGeometry(BEAN_PTS, 32);
/** an open jacket over the shirt: the same bean with a gap at the front (+z) */
const JACKET = new THREE.LatheGeometry(BEAN_PTS.slice(1, -1), 32, 0.3, Math.PI * 2 - 0.6);
const OPEN = new Set<Kind>(['hero', 'brown']);
/** the bicorne's half-moon: a flat half disc (flat edge down) and its gold rim */
const HALFMOON = new THREE.CylinderGeometry(1, 1, 1, 32, 1, false, -Math.PI / 2, Math.PI);
const HALFMOON_RIM = new THREE.TorusGeometry(1, 0.035, 8, 32, Math.PI);
const inkMat = basic(INK, {side: THREE.BackSide});
const G = {
  sphere: new THREE.SphereGeometry(1, 40, 28), sphereLo: new THREE.SphereGeometry(1, 16, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12), capsule: new THREE.CapsuleGeometry(1, 1, 10, 24),
  halfSphere: new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), box: new THREE.BoxGeometry(1, 1, 1),
  disc: new THREE.CylinderGeometry(1, 1, 1, 32), cone: new THREE.ConeGeometry(1, 1, 16), torus: new THREE.TorusGeometry(1, 0.1, 10, 32),
};

// ---------- the face, drawn into an equirect canvas so it wraps the head (front = u 0.25) ----------
function drawFace(g: CanvasRenderingContext2D, w: number, h: number, L: Look, expr: Expr, talk: number, glasses: boolean, glance = 0) {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#fbeedc'); grd.addColorStop(0.48, L.skin); grd.addColorStop(0.8, L.shade);   // round 5: warm cream, a gentle cool fall-off at the chin only grd.addColorStop(1, L.shade);
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const cx = w * 0.25, cy = h * 0.5, u = h / 3.14159;   // px per radian
  const P = (ax: number, ay: number): [number, number] => [cx + ax * u, cy + ay * u];
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = INK;
  const line = (pts: [number, number][], wpx: number) => { g.lineWidth = wpx; g.beginPath(); pts.forEach(([x, y], i) => { const [X, Y] = P(x, y); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); };
  const ell = (x: number, y: number, rx: number, ry: number, fill = INK) => { const [X, Y] = P(x, y); g.fillStyle = fill; g.beginPath(); g.ellipse(X, Y, rx * u, ry * u, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = INK; };
  const ex = 0.22, ey = -0.04, bw = 14;   // round 1 (character critic): eyes and brows about 1.5x, to read on a phone
  // brows
  const brow = (s: number, inner: number, outer: number, thick = bw) => line([[s * 0.09, ey - 0.17 + inner], [s * 0.33, ey - 0.18 + outer]], thick);
  switch (expr) {
    case 'angry': case 'grit': brow(-1, 0.06, -0.04, 11); brow(1, 0.06, -0.04, 11); break;   // grit (round 11, w2): open eyes, V brows, gritted teeth
    case 'shout': brow(-1, 0.09, -0.05, 18); brow(1, 0.06, -0.02, 15); break;   // heavier, uneven
    case 'yell': brow(-1, 0.1, -0.05, 17); brow(1, 0.1, -0.05, 17); break;
    case 'scared': case 'sad': brow(-1, -0.06, 0.02); brow(1, -0.06, 0.02); break;
    case 'shock': case 'dizzy': break;   // round 8 (w6): the reference's shocked faces have no brows, just big eyes
    case 'scream': brow(-1, 0.05, -0.08, 16); brow(1, 0.05, -0.08, 16); break;
    case 'determined': brow(-1, 0.02, 0.0, 14); brow(1, 0.02, 0.0, 14); break;
    case 'smug': brow(-1, 0.0, -0.03); brow(1, 0.03, 0.03); break;
    case 'browUp': brow(-1, -0.1, -0.07, 15); brow(1, -0.1, -0.07, 15); break;   // round 6 (w6): the hero's deadpan raised brows
    default: brow(-1, -0.02, -0.02); brow(1, -0.02, -0.02);
  }
  // eyes (RIG v3: a glance slides the whole eye shape sideways)
  g.save(); g.translate(glance * 0.06 * u, 0);
  switch (expr) {
    case 'dotSmile': ell(-ex, ey, 0.035, 0.045); ell(ex, ey, 0.035, 0.045); break;
    case 'dizzy': for (const sx of [-1, 1]) line(Array.from({length: 22}, (_, i) => { const a = i * 0.62 * sx, rr = 0.008 + i * 0.006; return [sx * ex + Math.cos(a) * rr, ey + Math.sin(a) * rr] as [number, number]; }), 14); break;   // round 8 (w3): spiral eyes after a knock
    case 'peek': line([[-ex - 0.06, ey - 0.03], [-ex + 0.05, ey], [-ex - 0.06, ey + 0.03]], 8); ell(ex, ey, 0.05, 0.065); break;   // round 6 (w3): one eye squeezed, one peeking
    case 'scream': line([[-ex - 0.07, ey - 0.05], [-ex + 0.05, ey], [-ex - 0.07, ey + 0.05]], 9); line([[ex + 0.07, ey - 0.05], [ex - 0.05, ey], [ex + 0.07, ey + 0.05]], 9); break;
    case 'happy': line([[-ex - 0.06, ey + 0.02], [-ex, ey - 0.03], [-ex + 0.06, ey + 0.02]], 8); line([[ex - 0.06, ey + 0.02], [ex, ey - 0.03], [ex + 0.06, ey + 0.02]], 8); break;
    case 'grin': ell(-ex, ey + 0.02, 0.06, 0.04); ell(ex, ey + 0.02, 0.06, 0.04); line([[-ex - 0.08, ey - 0.005], [-ex + 0.08, ey - 0.005]], 10); line([[ex - 0.08, ey - 0.005], [ex + 0.08, ey - 0.005]], 10); break;   // half-lid eyes over the teeth (round 2)
    case 'sleep': line([[-ex - 0.06, ey], [-ex + 0.06, ey]], 8); line([[ex - 0.06, ey], [ex + 0.06, ey]], 8); break;
    case 'strain': case 'pain': line([[-ex - 0.06, ey - 0.04], [-ex + 0.05, ey], [-ex - 0.06, ey + 0.04]], 8); line([[ex + 0.06, ey - 0.04], [ex - 0.05, ey], [ex + 0.06, ey + 0.04]], 8); break;
    case 'openSmile': ell(-ex, ey, 0.06, 0.08); ell(ex, ey, 0.06, 0.08); break;
    case 'yell': ell(-ex, ey + 0.01, 0.075, 0.08, '#ffffff'); ell(ex, ey + 0.01, 0.075, 0.08, '#ffffff'); ell(-ex + 0.02, ey + 0.015, 0.035, 0.04); ell(ex + 0.02, ey + 0.015, 0.035, 0.04); break;   // open glaring eyes (round 3)
    case 'ring': case 'shock': case 'scared': ell(-ex, ey, 0.1, 0.12, '#ffffff'); ell(ex, ey, 0.1, 0.12, '#ffffff');
      g.lineWidth = 9; for (const s of [-1, 1]) { const [X, Y] = P(s * ex, ey); g.beginPath(); g.ellipse(X, Y, 0.1 * u, 0.12 * u, 0, 0, Math.PI * 2); g.stroke(); }
      ell(-ex, ey + 0.015, 0.036, 0.044); ell(ex, ey + 0.015, 0.036, 0.044); break;
    case 'smug': case 'calm': ell(-ex, ey + 0.015, 0.062, 0.045); ell(ex, ey + 0.015, 0.062, 0.045); line([[-ex - 0.085, ey - 0.012], [-ex + 0.085, ey - 0.012]], 9); line([[ex - 0.085, ey - 0.012], [ex + 0.085, ey - 0.012]], 9); break;
    case 'determined': case 'angry': case 'shout': line([[-ex - 0.06, ey + 0.005], [-ex + 0.05, ey + 0.02]], 10); line([[ex + 0.06, ey + 0.005], [ex - 0.05, ey + 0.02]], 10); break;
    default: ell(-ex, ey, 0.05, 0.065); ell(ex, ey, 0.05, 0.065);
  }
  g.restore();
  if (glasses) { g.lineWidth = 7; for (const s of [-1, 1]) { const [X, Y] = P(s * ex, ey); g.beginPath(); g.arc(X, Y, 0.11 * u, 0, Math.PI * 2); g.stroke(); } line([[-ex + 0.11, ey], [ex - 0.11, ey]], 6); }
  // mouth
  const my = 0.2, o = talk;
  switch (expr) {
    case 'happy': case 'dotSmile': line([[-0.08, my - 0.02], [0, my + 0.03], [0.08, my - 0.02]], 7); break;
    case 'openSmile': { const [X, Y] = P(0, my - 0.01); g.fillStyle = INK; g.beginPath(); g.ellipse(X, Y, 0.11 * u, 0.08 * u, 0, 0, Math.PI); g.fill(); ell(0, my + 0.04, 0.05, 0.02, '#d2475a'); break; }
    case 'ring': ell(0, my + 0.01, 0.025, 0.02); break;
    case 'strain': case 'grin': case 'grit': { const [X, Y] = P(-0.12, my - 0.04); g.fillStyle = '#ffffff'; g.fillRect(X, Y, 0.24 * u, 0.07 * u); g.lineWidth = 6; g.strokeRect(X, Y, 0.24 * u, 0.07 * u);
      for (let i = 1; i < 6; i++) line([[-0.12 + i * 0.04, my - 0.04], [-0.12 + i * 0.04, my + 0.03]], 3); break; }
    case 'shock': case 'scared': ell(0, my + 0.01, 0.06 + 0.05 * o, 0.07 + 0.08 * o); break;   // round 5 (w6): a scream reads at full talk
    case 'scream': ell(0, my + 0.05, 0.14, 0.15); ell(0, my + 0.13, 0.07, 0.04, '#d2475a'); break;
    case 'peek': line([[-0.05, my], [0.05, my + 0.01]], 7); break;
    case 'yell': case 'shout': { // round 2: a wide yell with teeth and tongue
      // round 8 (w6): yell mouth about a third of the head width, top teeth and tongue (rounds 7-8 hid the teeth behind a comment)
      ell(0, my + 0.05, 0.2, 0.15 + 0.04 * o); const [X, Y] = P(-0.13, my - 0.06); g.fillStyle = '#ffffff'; g.fillRect(X, Y, 0.26 * u, 0.045 * u);
      ell(0, my + 0.12 + 0.02 * o, 0.09, 0.04, '#d2475a'); break; }
    case 'angry': case 'sad': line([[-0.07, my + 0.03], [0, my - 0.01], [0.07, my + 0.03]], 7); break;
    case 'smug': line([[-0.09, my + 0.01], [0.05, my], [0.11, my - 0.045]], 7); break;   // round 7 (w6): a wider smirk
    case 'determined': ell(0, my, 0.065, 0.02 + 0.03 * o); break;
    case 'pain': line([[-0.08, my], [-0.04, my - 0.02], [0, my], [0.04, my - 0.02], [0.08, my]], 6); break;
    default: o > 0.15 ? ell(0, my, 0.04, 0.025 + 0.035 * o) : line([[-0.05, my], [0.05, my]], 7);
  }
  if (L.stubble) { g.fillStyle = 'rgba(40,34,30,0.55)'; for (let i = 0; i < 70; i++) { const a = (i * 2.39996) % (Math.PI), rr = 0.12 + 0.12 * ((i * 7) % 10) / 10;
    const [X, Y] = P(Math.cos(a) * rr * 1.4, my + 0.04 + Math.sin(a) * rr * 0.55); g.beginPath(); g.arc(X, Y, 2.2, 0, 7); g.fill(); } g.fillStyle = INK; }
  if (L.beard) { g.fillStyle = L.beard; const [X, Y] = P(0, my + 0.1); g.beginPath(); g.ellipse(X, Y, 0.26 * u, 0.15 * u, 0, 0, Math.PI); g.fill(); g.fillStyle = INK; }
}
const faceTex = (k: Kind, expr: Expr, talk: number, glasses: boolean, glance = 0) => {
  const q = Math.round(talk * 3) / 3, gq = Math.round(Math.max(-1, Math.min(1, glance)) * 4) / 4;
  return canvasTex(`face_${k}_${expr}_${q}_${glasses}_${gq}`, 1024, 512, (g, w, h) => drawFace(g, w, h, LOOKS[k], expr, q, glasses, gq));
};
const capTex = () => canvasTex('cap_C3', 256, 256, (g) => {
  g.lineCap = 'butt';
  g.strokeStyle = '#1a1418'; g.lineWidth = 64; g.beginPath(); g.arc(128, 128, 70, 0.7, Math.PI * 2 - 0.7); g.stroke();
  g.strokeStyle = '#f7f0dc'; g.lineWidth = 46; g.beginPath(); g.arc(128, 128, 70, 0.76, Math.PI * 2 - 0.76); g.stroke();
});
const vstripeTex = (col: string, base: string) => canvasTex(`vstripe_${col}`, 256, 64, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = col; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h); });
const stripeTex = (col: string, base: string) => canvasTex(`stripe_${col}`, 64, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = col; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 15); });
const coatTex = (L: Look, k: Kind) => canvasTex(`coat_${k}`, 512, 256, (g, w, h) => {
  // u around the body (front = u 0.25 for the capsule, like the sphere), v up
  g.fillStyle = L.top; g.fillRect(0, 0, w, h);
  if (L.shirt && (k === 'hero' || k === 'brown')) { g.fillStyle = L.shirt; g.beginPath(); g.moveTo(w * 0.25 - 26, 0); g.lineTo(w * 0.25 + 26, 0); g.lineTo(w * 0.25 + 10, h); g.lineTo(w * 0.25 - 10, h); g.fill();
    g.strokeStyle = '#a99c8a'; g.lineWidth = 3; for (let y = 30; y < h - 20; y += 30) { g.beginPath(); g.moveTo(w * 0.25 - 8, y); g.lineTo(w * 0.25 + 8, y + 10); g.stroke(); } }
  if (k === 'captain') { g.fillStyle = L.shirt!; g.beginPath(); g.moveTo(w * 0.25 - 22, 0); g.lineTo(w * 0.25 + 22, 0); g.lineTo(w * 0.25, 70); g.fill();
    g.fillStyle = L.buttons!; for (let y = 90; y < h - 30; y += 38) { g.beginPath(); g.arc(w * 0.25 - 14, y, 6, 0, 7); g.arc(w * 0.25 + 14, y, 6, 0, 7); g.fill(); } }
});

const Ink: React.FC<{g: THREE.BufferGeometry; s: V3; w?: number}> = ({g, s, w = 0.035}) => <mesh geometry={g} material={inkMat} scale={[s[0] + w, s[1] + w, s[2] + w]} />;

/** one arm: shoulder at the group origin, hanging along -y */
/** a hand: an open flat mitten (grip 0) or a round fist (grip 1) */
const Hand: React.FC<{col: string; grip?: number; y: number}> = ({col, grip = 0.6, y}) => (
  <mesh geometry={G.sphereLo} material={mat(col, 0.6)} position={[0, y, 0]} scale={[0.045 + 0.012 * (1 - grip) + 0.012 * Math.max(0, grip - 0.7), 0.045 + 0.018 * (1 - grip) + 0.01 * Math.max(0, grip - 0.7), 0.045 - 0.014 * (1 - grip) + 0.012 * Math.max(0, grip - 0.7)]} />);   /* round 6 (w2): a full fist reads ~25 % bigger at close-up */
const ArmM: React.FC<{arm: Arm; side: 1 | -1; col: string; sleeve: string; r: number; grip?: number; k?: number}> = ({arm, side, col, sleeve, r, grip, k = 1}) => (
  <group rotation={[-arm.f, 0, side * arm.a]}>
    {sleeve !== 'none' && <mesh geometry={G.cyl} material={mat(sleeve, 0.8)} position={[0, -0.07, 0]} scale={[r * 2.2, 0.14, r * 2.2]} />}
    <mesh geometry={G.cyl} material={mat(col, 0.7)} position={[0, -0.13 * k, 0]} scale={[r, 0.26 * k, r]} />
    <group position={[0, -0.26 * k, 0]} rotation={[-arm.e, 0, 0]}>
      <mesh geometry={G.cyl} material={mat(col, 0.7)} position={[0, -0.12 * k, 0]} scale={[r, 0.24 * k, r]} />
      <Hand col={col} grip={grip} y={-0.25 * k} />
    </group>
  </group>);

const TH = 0.36, SH = 0.36, FOOT = 0.02, UA0 = 0.26, FA0 = 0.25;
/** a leg with a knee (RIG v2): hip at the group origin, thigh TH then shin SH, the foot kept flat */
const Leg2: React.FC<{lp: LegPose; side: 1 | -1; L: Look}> = ({lp, side, L}) => (
  <group position={[side * 0.08, 0, 0]} rotation={[-lp.h, 0, side * (lp.s ?? 0.04)]}>
    {L.cuff ? <>
      <mesh geometry={G.capsule} material={mat(L.trousers, 0.8)} position={[0, -TH * 0.5, 0]} scale={[0.075, TH / 3, 0.075]} />
      <mesh geometry={G.capsule} material={inkMat} position={[0, -TH * 0.5, 0]} scale={[0.088, TH / 3 + 0.01, 0.088]} />
    </> : <mesh geometry={G.cyl} material={mat(INK, 0.6)} position={[0, -TH * 0.5, 0]} scale={[0.018, TH, 0.018]} />}
    <group position={[0, -TH, 0]} rotation={[lp.k, 0, 0]}>
      {L.cuff ? <>
        <mesh geometry={G.cyl} material={mat(L.trousers, 0.8)} position={[0, -0.06, 0]} scale={[0.072, 0.14, 0.072]} />
        <mesh geometry={G.cyl} material={mat(L.cuff, 0.8)} position={[0, -0.14, 0]} scale={[0.082, 0.04, 0.082]} />
        <mesh geometry={G.cyl} material={mat(INK, 0.6)} position={[0, -0.26, 0]} scale={[0.026, 0.22, 0.026]} />
      </> : <><mesh geometry={G.sphereLo} material={mat(INK, 0.6)} scale={0.02} /><mesh geometry={G.cyl} material={mat(INK, 0.6)} position={[0, -SH * 0.5, 0]} scale={[0.018, SH, 0.018]} /></>}
      <group position={[0, -SH, 0]} rotation={[lp.h - lp.k, 0, 0]}>
        <mesh geometry={G.sphereLo} material={mat('#2a221e', 0.5)} position={[0, 0, 0.04]} scale={[0.05, 0.04, 0.085]} />
      </group>
    </group>
  </group>);
/** how far below the hip the foot reaches for a leg pose */
const legDrop = (lp: LegPose) => TH * Math.cos(lp.h) + SH * Math.cos(lp.k - lp.h);

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
/** a two-bone IK arm (RIG v2): shoulder at the group origin, the hand reaches the local target t; elbows point back,
 *  down and a little out (out = extra outward pole) */
const ArmIK: React.FC<{t: THREE.Vector3; side: 1 | -1; col: string; sleeve: string; r: number; out?: number; grip?: number; k?: number}> = ({t, side, col, sleeve, r, out = 0, grip, k = 1}) => {
  const UA = UA0 * k, FA = FA0 * k;
  const d = Math.min(Math.max(t.length(), 0.06), UA + FA - 0.002);
  const dir = t.lengthSq() > 1e-8 ? t.clone().normalize() : DOWN.clone();
  const a1 = Math.acos(Math.max(-1, Math.min(1, (UA * UA + d * d - FA * FA) / (2 * UA * d))));
  const pole = new THREE.Vector3(side * (0.35 + out), -0.6, -1).normalize();
  const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (perp.lengthSq() < 1e-6) perp.set(0, 0, -1);
  perp.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(a1)).add(perp.multiplyScalar(Math.sin(a1)));
  const f = dir.clone().multiplyScalar(d).sub(u.clone().multiplyScalar(UA)).normalize();
  const q1 = new THREE.Quaternion().setFromUnitVectors(DOWN, u);
  const q2 = new THREE.Quaternion().setFromUnitVectors(DOWN, f.applyQuaternion(q1.clone().invert()));
  return (<group quaternion={q1}>
    {sleeve !== 'none' && <mesh geometry={G.cyl} material={mat(sleeve, 0.8)} position={[0, -0.07, 0]} scale={[r * 2.2, 0.14, r * 2.2]} />}
    <mesh geometry={G.cyl} material={mat(col, 0.7)} position={[0, -UA / 2, 0]} scale={[r, UA, r]} />
    <group position={[0, -UA, 0]} quaternion={q2}>
      <mesh geometry={G.sphereLo} material={mat(col, 0.7)} scale={0.022} />
      <mesh geometry={G.cyl} material={mat(col, 0.7)} position={[0, -FA / 2, 0]} scale={[r, FA * 0.96, r]} />
      <Hand col={col} grip={grip} y={-FA} />
    </group>
  </group>);
};

/** a two-bone IK leg (RIG v3): hip at the group origin, the foot reaches the local target t, the knee points forward
 *  (kneeOut pushes it out to the side), the foot is kept flat */
const LegIK: React.FC<{t: THREE.Vector3; side: 1 | -1; L: Look; kneeOut?: number}> = ({t, side, L, kneeOut = 0}) => {
  const d = Math.min(Math.max(t.length(), 0.08), TH + SH - 0.002);
  const dir = t.lengthSq() > 1e-8 ? t.clone().normalize() : DOWN.clone();
  const a1 = Math.acos(Math.max(-1, Math.min(1, (TH * TH + d * d - SH * SH) / (2 * TH * d))));
  const pole = new THREE.Vector3(side * kneeOut, 0, 1).normalize();
  const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (perp.lengthSq() < 1e-6) perp.set(0, 0, 1);
  perp.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(a1)).add(perp.multiplyScalar(Math.sin(a1)));
  const f = dir.clone().multiplyScalar(d).sub(u.clone().multiplyScalar(TH)).normalize();
  const q1 = new THREE.Quaternion().setFromUnitVectors(DOWN, u);
  const q2 = new THREE.Quaternion().setFromUnitVectors(DOWN, f.clone().applyQuaternion(q1.clone().invert()));
  const q3 = q1.clone().multiply(q2).invert();
  return (<group quaternion={q1}>
    {L.cuff ? <>
      <mesh geometry={G.capsule} material={mat(L.trousers, 0.8)} position={[0, -TH * 0.5, 0]} scale={[0.075, TH / 3, 0.075]} />
      <mesh geometry={G.capsule} material={inkMat} position={[0, -TH * 0.5, 0]} scale={[0.088, TH / 3 + 0.01, 0.088]} />
    </> : <mesh geometry={G.cyl} material={mat(INK, 0.6)} position={[0, -TH * 0.5, 0]} scale={[0.018, TH, 0.018]} />}
    <group position={[0, -TH, 0]} quaternion={q2}>
      {L.cuff ? <>
        <mesh geometry={G.cyl} material={mat(L.trousers, 0.8)} position={[0, -0.06, 0]} scale={[0.072, 0.14, 0.072]} />
        <mesh geometry={G.cyl} material={mat(L.cuff, 0.8)} position={[0, -0.14, 0]} scale={[0.082, 0.04, 0.082]} />
        <mesh geometry={G.cyl} material={mat(INK, 0.6)} position={[0, -0.26, 0]} scale={[0.026, 0.22, 0.026]} />
      </> : <><mesh geometry={G.sphereLo} material={mat(INK, 0.6)} scale={0.02} /><mesh geometry={G.cyl} material={mat(INK, 0.6)} position={[0, -SH * 0.5, 0]} scale={[0.018, SH, 0.018]} /></>}
      <group position={[0, -SH, 0]} quaternion={q3}>
        <mesh geometry={G.sphereLo} material={mat('#2a221e', 0.5)} position={[0, 0, 0.04]} scale={[0.05, 0.04, 0.085]} />
      </group>
    </group>
  </group>);
};

const Hat: React.FC<{L: Look; r: number}> = ({L, r}) => {
  switch (L.hat) {
    case 'cap': return (<group position={[0, r * 0.3, -r * 0.02]} rotation={[-0.18, 0, 0.08]}>
      <mesh geometry={G.halfSphere} material={L.hatCol === '#ee0072' ? twoTone('#f20574', '#54002f') : mat(L.hatCol, 0.62)} scale={[r * 1.1, r * 0.86, r * 1.1]} />   {/* round 7 (lighting r6): matte, so the cap is #fb0078 lit and #ae004a in shade, not a pastel sheen */}
      <Ink g={G.halfSphere} s={[r * 1.1, r * 0.86, r * 1.1]} w={0.03} />
      <mesh geometry={G.cyl} material={twoTone('#d0035f', '#3e0022')} position={[0, 0.01, 0]} scale={[r * 1.12, 0.05, r * 1.12]} />
      {/* brim turned to his right side, a little back */}
      <group rotation={[0, 1.95, 0]}><group position={[0, -0.01, r * 1.08]} rotation={[0.12, 0, 0]}>
        <mesh geometry={G.disc} material={twoTone('#d0035f', '#3e0022')} scale={[r * 0.78, 0.016, r * 0.6]} />
        <mesh geometry={G.disc} material={inkMat} scale={[r * 0.81, 0.03, r * 0.63]} /></group></group>
      <mesh position={[0, r * 0.44, r * 0.98]} rotation={[-0.42, 0, 0]} material={basic('#ffffff', {map: capTex(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2})}><planeGeometry args={[r * 0.9, r * 0.9]} /></mesh>
    </group>);
    case 'bicorne': return (<group position={[0, r * 0.62, 0]}>
      <mesh geometry={G.halfSphere} material={mat(L.hatCol, 0.5)} scale={[r * 0.85, r * 0.45, r * 0.85]} />
      <mesh geometry={HALFMOON} material={mat(L.hatCol, 0.5)} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 1.75, 0.08, r * 0.85]} />
      <mesh geometry={HALFMOON_RIM} material={mat('#e0b13a', 0.35, 0.5)} scale={[r * 1.75, r * 0.85, r * 2.2]} />
    </group>);
    case 'flatcap': return (<group position={[0, r * 0.6, 0]} rotation={[-0.12, 0, 0]}>   {/* round 8 (w2): a flat beret that covers the crown */}
      <mesh geometry={G.sphere} material={mat(L.hatCol, 0.75)} scale={[r * 1.2, r * 0.5, r * 1.22]} />
      <Ink g={G.sphere} s={[r * 1.2, r * 0.5, r * 1.22]} w={0.03} />
    </group>);
    case 'beanie': return (<group position={[0, r * 0.25, 0]}>
      <mesh geometry={G.halfSphere} material={mat(L.hatCol, 0.85)} scale={[r * 1.05, r * 0.95, r * 1.05]} />
      <mesh geometry={G.cyl} material={mat(L.hatCol, 0.85)} position={[0, 0.02, 0]} scale={[r * 1.08, r * 0.22, r * 1.08]} />
    </group>);
    case 'bandana': return (<group position={[0, r * 0.3, 0]}>
      <mesh geometry={G.halfSphere} material={mat(L.hatCol, 0.8)} scale={[r * 1.04, r * 0.82, r * 1.04]} />
      <mesh geometry={G.sphereLo} material={mat(L.hatCol, 0.8)} position={[r * 0.3, r * 0.1, -r * 0.95]} scale={[0.07, 0.05, 0.05]} />
    </group>);
    case 'cook': return (<group position={[0, r * 0.6, 0]}>
      <mesh geometry={G.cyl} material={mat(L.hatCol, 0.8)} position={[0, r * 0.25, 0]} scale={[r * 0.75, r * 0.7, r * 0.75]} />
      <mesh geometry={G.sphere} material={mat(L.hatCol, 0.8)} position={[0, r * 0.75, 0]} scale={[r * 0.95, r * 0.45, r * 0.95]} />
    </group>);
    case 'straw': return (<group position={[0, r * 0.5, 0]}>
      <mesh geometry={G.disc} material={mat(L.hatCol, 0.8)} scale={[r * 1.7, 0.03, r * 1.7]} />
      <mesh geometry={G.halfSphere} material={mat(L.hatCol, 0.8)} scale={[r * 0.95, r * 0.75, r * 0.95]} />
      <mesh geometry={G.cyl} material={mat('#c8262a', 0.7)} position={[0, 0.05, 0]} scale={[r * 0.97, 0.08, r * 0.97]} />
    </group>);
    default: return null;
  }
};

const SIDE_TUFTS = [1.55, 1.85, 2.15, 2.45, -1.55, -1.85, -2.15, -2.45];   // round 4: behind the ears, never on the cheek
const Hair: React.FC<{L: Look; r: number}> = ({L, r}) => {
  if (L.hair === 'none') return null;
  const col = L.hair === 'spiky' ? '#141218' : L.hair === 'orange' ? '#c8642c' : L.hair === 'brown' ? '#5a3a22' : '#c9cacd';
  const spikes = useMemo(() => Array.from({length: 13}, (_, i) => { const a = Math.PI + (i / 12 - 0.5) * Math.PI * 1.25; return {a, y: -0.05 + 0.12 * Math.sin(i * 1.7) ** 2}; }), []);
  return (<group>
    {spikes.map((s, i) => <mesh key={i} geometry={G.cone} material={mat(col, 0.7)} position={[Math.sin(s.a) * r * 0.92, r * s.y, Math.cos(s.a) * r * 0.92]}
      rotation={[Math.cos(s.a) * 1.7, 0, -Math.sin(s.a) * 1.7]} scale={[0.06, 0.15, 0.06]} />)}
    <mesh geometry={G.sphere} material={mat(col, 0.8)} position={[0, r * 0.1, L.hair === 'spiky' ? -r * 0.24 : -r * 0.16]} scale={L.hair === 'spiky' ? [r * 1.03, r * 0.9, r * 0.86] : [r * 1.0, r * 0.84, r * 0.9]} />   {/* round 3: a solid hair mass on the back of the head */}
    {L.hair === 'spiky' && SIDE_TUFTS.map((a, i) => <mesh key={'t' + i} geometry={G.cone} material={mat(col, 0.7)}
      position={[Math.sin(a) * r * 0.98, r * (0.18 - 0.05 * (i % 3)), Math.cos(a) * r * 0.98]} rotation={[Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9]} scale={[0.1, 0.3, 0.05]} />)}
  </group>);
};

/** one person (RIG v2); the origin is on the ground between the feet, facing +z (ry turns them) */
export const Person: React.FC<{c: CharP; t: number}> = ({c, t}) => {
  const L = LOOKS[c.k], P = c.pose ?? {}, s = c.s ?? 1, r = L.headR;
  const walk = P.walk ?? 0, sw = walk ? Math.sin(walk) : 0;
  // legs: explicit, or a walk gait (knee bends in the swing, a soft knee in the stance), or a crouch, or soft knees
  const cr = P.crouch ?? 0;
  const gait = (ph: number): LegPose => ({h: 0.42 * Math.sin(ph) + 1.15 * cr, k: 0.12 + 0.95 * Math.pow(Math.max(0, Math.cos(ph)), 1.6) + 2.2 * cr, s: P.legSpread});
  const still: LegPose = {h: 1.15 * cr, k: 0.06 + 2.2 * cr, s: P.legSpread};   // crouch 1 = a deep squat (pelvis ~0.35 m)
  const legL = P.legL ?? (walk ? gait(walk) : still), legR = P.legR ?? (walk ? gait(walk + Math.PI) : still);
  const ground = P.ground !== false && !P.lie;
  const lk = L.legK ?? 1;   // round 4: the tall sailor's legs are ~1.5x his torso in the reference
  const feetIK = !!(P.footL || P.footR);
  const ak = P.armK ?? L.armK ?? 1;   // RIG v3: arm length (round-5 worker: the hero's 0.51 m reach cannot hold a wheel overhead)
  const hip = P.hip ?? [0, 0, 0], pel = P.pelvis ?? [0, 0, 0];
  let hipH = (feetIK ? (TH + SH) * 0.96 + FOOT : ground ? Math.max(legDrop(legL), legDrop(legR)) + FOOT : TH + SH + FOOT) * lk;
  const chestY = L.bodyH * 0.45, chest = P.chest ?? 0, chestTwist = P.chestTwist ?? 0, chestSide = P.chestSide ?? 0;
  const armL = P.armL ?? {a: 0.22, f: -0.6 * sw, e: 0.25 + 0.15 * Math.abs(sw)}, armR = P.armR ?? {a: 0.22, f: 0.6 * sw, e: 0.25 + 0.15 * Math.abs(sw)};
  const spine = (P.spine ?? 0) + (walk ? 0.06 : 0) + 0.4 * cr, twist = (P.spineTwist ?? 0) + (walk ? 0.08 * sw : 0), side = P.spineSide ?? 0;
  const breathe = 1 + 0.012 * Math.sin(t * 3.1 + c.p[0]);
  const sq = P.squash ?? 1;
  const face = faceTex(c.k, c.expr ?? 'calm', c.talk ?? 0, !!c.glasses, c.glance ?? 0);
  const torso = L.stripes ? stripeTex(L.stripes, L.top) : L.vstripes ? vstripeTex(L.vstripes, L.top) : coatTex(L, c.k);
  const shY = L.bodyH * 0.78, shX = L.bodyW * 0.92, headY = L.bodyH + r * 0.72;
  // RIG v3: one matrix chain, the same transforms the groups below apply, for arm IK, leg IK and the head look-at
  const base = () => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(c.p[0], c.p[1] + (P.jump ?? 0), c.p[2]), _q.setFromEuler(new THREE.Euler(0, c.ry ?? 0, 0)), new THREE.Vector3(s, s * sq, s));
    m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((P.lean ?? 0) + (P.lie ?? 0), 0, P.leanX ?? 0)));
    m.multiply(new THREE.Matrix4().makeTranslation(hip[0], hipH + hip[1], hip[2]));
    m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pel[0], pel[1], pel[2])));
    return m;
  };
  const upper = () => {
    const m = base();
    m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(spine, twist, side)));
    m.multiply(new THREE.Matrix4().makeTranslation(0, chestY, 0));
    m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(chest, chestTwist, chestSide)));
    m.multiply(new THREE.Matrix4().makeTranslation(0, -chestY, 0));
    return m;
  };
  const toLocal = (m: THREE.Matrix4, target: V3) => _v.set(...target).applyMatrix4(m.invert()).clone();
  const ik = (target: V3 | undefined, sd: 1 | -1): THREE.Vector3 | null => {
    if (!target) return null;
    const m = upper(); m.multiply(new THREE.Matrix4().makeTranslation(sd * shX, shY + 0.07 * ((sd < 0 ? P.shrugL : P.shrugR) ?? 0), 0));
    return toLocal(m, target);
  };
  const footIK = (target: V3 | undefined, sd: 1 | -1): THREE.Vector3 | null => {
    if (!target) return null;
    const m = base(); m.multiply(new THREE.Matrix4().makeScale(1, lk, 1)); m.multiply(new THREE.Matrix4().makeTranslation(sd * 0.08, 0, 0));
    const v = toLocal(m, target); v.y += FOOT; return v;
  };
  // planted feet out of reach: sink the hips until the farther foot reaches (never a foot hanging short of the deck)
  if (feetIK) {
    const reach = (TH + SH) * 0.995;
    let drop = 0;
    for (const v of [footIK(P.footL, -1), footIK(P.footR, 1)]) if (v && v.length() > reach) drop = Math.max(drop, -v.y - Math.sqrt(Math.max(0, reach * reach - v.x * v.x - v.z * v.z)));
    hipH -= Math.min(drop, 0.3 * reach) * lk;   // at most a 30 % sink: a foot set farther than that stays short (fix the pose)
  }
  const tL = ik(P.reachL, -1), tR = ik(P.reachR, 1), fL = footIK(P.footL, -1), fR = footIK(P.footR, 1);
  let lookYaw = 0, lookPitch = 0;
  if (P.lookAt) { const m = upper(); m.multiply(new THREE.Matrix4().makeTranslation(0, headY, 0)); const v = toLocal(m, P.lookAt);
    lookYaw = Math.max(-1.3, Math.min(1.3, Math.atan2(v.x, v.z))); lookPitch = Math.max(-0.8, Math.min(0.8, -Math.atan2(v.y, Math.hypot(v.x, v.z)))); }
  const sleeve = c.k === 'hero' ? 'none' : L.topDark;
  return (
    <group position={[c.p[0], c.p[1] + (P.jump ?? 0), c.p[2]]} rotation={[0, c.ry ?? 0, 0]} scale={[s, s * sq, s]}>
      <group rotation={[(P.lean ?? 0) + (P.lie ?? 0), 0, P.leanX ?? 0]}>
        <group position={[hip[0], hipH + hip[1], hip[2]]} rotation={[pel[0], pel[1], pel[2]]}>
          {/* legs with knees: IK to a planted world point, or joint angles */}
          <group scale={[1, lk, 1]}>
            {fL ? <group position={[-0.08, 0, 0]}><LegIK t={fL} side={-1} L={L} kneeOut={P.kneeOut} /></group> : <Leg2 lp={legL} side={-1} L={L} />}
            {fR ? <group position={[0.08, 0, 0]}><LegIK t={fR} side={1} L={L} kneeOut={P.kneeOut} /></group> : <Leg2 lp={legR} side={1} L={L} />}
          </group>
          {/* the upper body bends at the hips */}
          <group rotation={[spine, twist, side]}>
            <group position={[0, L.bodyH * 0.5, 0]} scale={[1, breathe, 1]}>
              <mesh geometry={BEAN} material={L.stripes || L.vstripes ? mat('#ffffff', 0.8, 0, {map: torso}) : mat(L.shirt && OPEN.has(c.k) ? L.shirt : L.top, 0.8)} scale={[L.bodyW, L.bodyH, L.bodyW * 0.92]} />
              {L.vest && <mesh geometry={JACKET} material={mat(L.vest, 0.75, 0, {side: THREE.DoubleSide})} scale={[L.bodyW * 1.04, L.bodyH * 0.9, L.bodyW * 0.96]} position={[0, -L.bodyH * 0.03, 0]} />}
              {OPEN.has(c.k) && !c.noJacket && <mesh geometry={JACKET} material={mat(L.top, 0.75, 0, {side: THREE.DoubleSide})} scale={[L.bodyW * 1.04, L.bodyH * 0.98, L.bodyW * 0.96]} position={[0, -L.bodyH * 0.01, 0]} />}
              {OPEN.has(c.k) && [0, 1, 2, 3].map((i) => <mesh key={i} geometry={G.box} material={mat('#9a8c78', 0.8)} position={[0, L.bodyH * (0.28 - i * 0.1), L.bodyW * 0.9]} rotation={[0, 0, i % 2 ? 0.5 : -0.5]} scale={[L.bodyW * 0.3, 0.012, 0.01]} />)}
              {L.shirt && c.k === 'captain' && <mesh geometry={G.cone} material={mat(L.shirt, 0.8)} position={[0, L.bodyH * 0.32, L.bodyW * 0.78]} rotation={[Math.PI - 0.3, 0, 0]} scale={[0.07, 0.16, 0.03]} />}
              {L.buttons && [0, 1, 2].map((i) => [-1, 1].map((sd) => <mesh key={i + '' + sd} geometry={G.sphereLo} material={mat(L.buttons!, 0.35, 0.6)} position={[sd * L.bodyW * 0.3, L.bodyH * (0.12 - i * 0.14), L.bodyW * 0.9]} scale={0.022} />))}
              <mesh geometry={BEAN} material={inkMat} scale={[L.bodyW + 0.028, L.bodyH + 0.03, L.bodyW * 0.92 + 0.028]} />
              {L.sash && <><mesh geometry={G.torus} material={mat(L.sash, 0.55)} position={[0, -L.bodyH * 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[L.bodyW * 0.98, L.bodyW * 0.9, 0.9]} />
                <mesh geometry={G.sphereLo} material={mat(L.sash, 0.6)} position={[L.bodyW * 0.82, -L.bodyH * 0.17, L.bodyW * 0.45]} scale={[0.08, 0.07, 0.06]} />
                <mesh geometry={G.capsule} material={mat(L.sash, 0.6)} position={[L.bodyW * 0.85, -L.bodyH * 0.42, L.bodyW * 0.45]} rotation={[0.15 + 0.3 * sw, -0.6, 0.1]} scale={[0.07, 0.22, 0.035]} />
                <mesh geometry={G.capsule} material={mat('#e6a414', 0.6)} position={[L.bodyW * 0.72, -L.bodyH * 0.33, L.bodyW * 0.62]} rotation={[0.15 - 0.3 * sw, -0.6, -0.2]} scale={[0.05, 0.13, 0.03]} /></>}
              {L.belt && <mesh geometry={G.cyl} material={mat(L.belt, 0.6)} position={[0, -L.bodyH * 0.18, 0]} scale={[L.bodyW * 1.02, 0.05, L.bodyW * 0.95]} />}
              {c.k === 'captain' && <>{[-1, 1].map((sd) => <mesh key={sd} geometry={G.sphereLo} material={mat('#e0b13a', 0.4)} position={[sd * L.bodyW * 0.95, L.bodyH * 0.32, 0]} scale={[0.1, 0.03, 0.1]} />)}</>}
            </group>
            {/* the chest bends again at mid-torso (RIG v3): shoulders, arms and head ride on it */}
            <group position={[0, chestY, 0]} rotation={[chest, chestTwist, chestSide]}><group position={[0, -chestY, 0]}>
            {/* arms: IK to a target, or angles; a shrug raises the shoulder */}
            <group position={[-shX, shY + 0.07 * (P.shrugL ?? 0), 0]}>{tL ? <ArmIK t={tL} side={-1} col={INK} sleeve={sleeve} r={0.018} out={P.elbowOut} grip={P.gripL} k={ak} /> : <ArmM arm={armL} side={-1} col={INK} sleeve={sleeve} r={0.018} grip={P.gripL} k={ak} />}</group>
            <group position={[shX, shY + 0.07 * (P.shrugR ?? 0), 0]}>{tR ? <ArmIK t={tR} side={1} col={INK} sleeve={sleeve} r={0.018} out={P.elbowOut} grip={P.gripR} k={ak} /> : <ArmM arm={armR} side={1} col={INK} sleeve={sleeve} r={0.018} grip={P.gripR} k={ak} />}</group>
            {/* head: tilt / turn plus the look-at */}
            <group position={[0, headY, 0]} rotation={new THREE.Euler((P.headTilt ?? 0) + lookPitch, (P.headTurn ?? 0) + lookYaw, 0, 'YXZ')}>
              <mesh geometry={G.sphere} material={faceMat(face, FACE.glow)}   /* round 6 (lighting r5): the face glow is sky-cyan, so the shade side reads #abc8d8 like the reference while the lit side stays cream */ scale={[r * 1.04, r, r]} />
              <Ink g={G.sphere} s={[r * 1.04, r, r]} w={0.04} />
              {/* round 4 (character critic r3): a real beard mass round the chin; the painted one did not read */}
              {L.beard && <mesh geometry={G.sphere} material={mat(L.beard, 0.85)} position={[0, -r * 0.66, r * 0.5]} scale={[r * 0.58, r * 0.3, r * 0.4]} />}
              <Hair L={L} r={r} />
              {!c.noHat && <Hat L={L} r={r} />}
            </group>
            </group></group>
          </group>
        </group>
      </group>
    </group>);
};

/** where a hand of this person is in the world for a reach target: the target itself (IK lands on it unless out of
 *  reach). Props held in a hand should be placed at the same point the hand reaches for. */
export const handAt = (target: V3): V3 => target;

/** helper poses */
export const ARM = {
  down: {a: 0.2, f: 0, e: 0.2} as Arm, out: {a: 1.4, f: 0, e: 0.1} as Arm, up: {a: 2.6, f: 0, e: 0.1} as Arm,
  fwd: {a: 0.15, f: 1.3, e: 0.2} as Arm, reach: {a: 0.1, f: 1.6, e: 0} as Arm, hip: {a: 0.7, f: 0, e: 1.9} as Arm,
  hold: {a: 0.35, f: 0.9, e: 1.2} as Arm, raise: {a: 0.4, f: 2.6, e: 0.3} as Arm, cross: {a: 0.3, f: 1.0, e: 2.0} as Arm,
};
