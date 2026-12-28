// The set kit's PEOPLE LAYER (from video 22's CharLayer, 2026-12-22), for any video whose set is built in Blender:
// the kit's characters, the story's marks and the captions on a transparent background, seen through the engine's own
// camera (camAt + applyCam). The story's three.js set (SetBefore) is drawn as a HOLDOUT: it writes depth and no colour,
// so whatever the Blender picture shows in front of a person cuts that person out, pixel for pixel. Keep set.tsx the
// same shape as the Blender set: the static set from placements.ts (engine/kits/blenderset/placements.tsx) is the
// same on both sides; moving pieces must match by hand. Post: the engine's tone map, vibrance and grade only.
// tools/threejs_set/render.sh renders it (blender_set.json "layer": "../../tools/blender_set_kit/layer"); @story is
// src/videos/$VIDEO. An optional SetMarks export of the story (drawn marks, steam) is drawn too.
import '@fontsource/archivo-black/400.css';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, delayRender, continueRender, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {ToneMappingEffect, ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {GradeEffect} from '../../../../src/engine/look/ink';
import {LOOK_LIGHT, LOOK_CHAR_TINT, LOOK_GRADE, LOOK_COLOUR, LOOK_GAIN, LOOK_DOF, todAt, XV} from '../../../../src/engine/look/look';
import {ColourEffect} from '../../../../src/engine/look/premium';
import {TOTAL, warp} from '../../../../src/engine/core/clock';
import {stage, velocities} from '../../../../src/engine/core/staging';
import {camAt, applyCam, type Cam} from '../../../../src/engine/camera/camera';
import * as CAMERA from '../../../../src/engine/camera/camera';
import {SZ_ON, SZ_SHUTTER} from '../../../../src/engine/look/sz';
import {shotAt} from '../../../../src/engine/core/clock';
import {Character, setCharTint} from '../../../../src/engine/chars/rig';
import {toonAt, type Toon} from '../../../../src/engine/core/toon';
import * as STORY_STAGE from '@story/stage';
import {CardCharacter, cardBack, type CardP, type CardHist} from '../../../../src/engine/chars_card/card';
import {setFaceLight, sunOffset} from '../../../../src/engine/chars/faceLight';
import * as STORY_TL from '@story/timeline';
const {WORDS, CAPS} = STORY_TL;
/** optional timeline export (the reference Shorts study, change 9; engine/tools/timeline.py): the cards of 1-2 words */
const CAPS_SZ = (STORY_TL as unknown as {CAPS_SZ?: [number, number][]}).CAPS_SZ;
import * as STORY_LOOK from '@story/look';
import * as STORY_TAKES from '@story/takes';
/** the engine's opt-in CAPTION_Y(f) (video 22): the caption's centre as a share of the height per shot; null = 0.703 */
const CAPTION_Y = (STORY_TAKES as unknown as {CAPTION_Y?: (f: number) => number | null}).CAPTION_Y;
import * as STORY_SET from '@story/set';
import {SetBefore, useSetData} from '@story/set';
/** optional story export: the drawn marks (laugh lines, stars, steam) the people layer carries */
const SetMarks = (STORY_SET as unknown as {SetMarks?: React.FC<{f: number; cam: THREE.Vector3}>}).SetMarks;
import {setLibraryTextures} from '../../../../src/engine/kits/preload';
// the set is a depth holdout here: load its models without textures (they only write depth)
setLibraryTextures(false);
export {TOTAL};

const SUN_OFF = (STORY_LOOK as unknown as {SUN_OFF?: (f: number) => [number, number, number] | null}).SUN_OFF;
const FACE_SUN_OFF = (STORY_LOOK as unknown as {FACE_SUN_OFF?: (f: number) => [number, number, number] | null}).FACE_SUN_OFF;
const NOINK = 3;
/** the story's cartoon effects on punch words (core/toon.ts), on the rig characters as in the engine's Video */
const TOONS: readonly Toon[] = (STORY_STAGE as unknown as {TOONS?: Toon[]}).TOONS ?? [];
/** props {"debugHold": true}: the holdout drawn in magenta (to check what cuts the people out) */
const DEBUG_HOLD = (getInputProps() as {debugHold?: boolean}).debugHold === true;

// ---------- sub-frame pictures (the reference Shorts study, change 1; BRIEF_CLIP interfaces 1-4) ----------
// props {"sub": K, "captions": false}: the composition is TOTAL x K frames long; composition frame F is whole frame
// k = floor(F / K) at the sub-time t = k + SZ_SHUTTER x ((F mod K + 0.5) / K - 0.5) (a shutter of half a frame, centred
// on the frame). The composite averages the K pictures of a frame: that is the motion blur. The camera at t is the
// blend of the two WHOLE-frame cameras round it (position linear, rotation slerp, field of view linear), exactly as the
// set render blends its own, so people and set stay registered; the people and the marks are staged at the true time t.
// A hard cut is never blended across: for the sub-times before a cut frame, or after a take's last frame, the people
// stay on that frame and the camera carries its own shot's move on over the cut (the set page's `mbcut` rule, page.js
// sampleTime: the two whole frames on the shot's own side, the blend share under 0 or over 1), so a whip that cuts is a
// smear on both sides and set and people smear alike.
const IP = getInputProps() as {captions?: boolean; scene?: boolean; sub?: number};
/** pictures per frame (1 = whole frames, as before; the captions-only pass is always whole frames) */
export const SUB = IP.scene === false ? 1 : Math.max(1, Math.floor(Number(IP.sub) || 1));
const cutAtFn = (CAMERA as unknown as {cutAt?: (k: number) => boolean}).cutAt;
/** true on the first frame of a new camera take after a hard cut (camera.ts cutAt; without it: the take or the staging
 *  shot changes) */
const isCut = (k: number): boolean => {
  if (k <= 0) return true;
  if (cutAtFn) return cutAtFn(k);
  return camAt(k / 30).shot !== camAt((k - 1) / 30).shot || shotAt(Math.round(warp(k / 30) * 30)).name !== shotAt(Math.round(warp((k - 1) / 30) * 30)).name;
};
/** composition frame F -> the whole frame k and the time t (in frames) its picture is taken at */
export function subTime(F: number): {k: number; t: number} {
  const k = Math.floor(F / SUB);
  if (SUB === 1) return {k, t: k};
  const t = k + SZ_SHUTTER * ((F % SUB + 0.5) / SUB - 0.5);
  if (t < k && isCut(k)) return {k, t: k};
  if (t > k && (k + 1 >= TOTAL || isCut(k + 1))) return {k, t: k};
  return {k, t};
}
/** a camera as the canvas takes it: place, rotation, field of view (and the light's anchor) */
type View = {p: THREE.Vector3; q: THREE.Quaternion; fov: number; anchor: THREE.Vector3};
const tmpCam = new THREE.PerspectiveCamera(38, 9 / 16, 0.05, 450);
const viewOfCam = (c: Cam): View => { applyCam(tmpCam, c); return {p: tmpCam.position.clone(), q: tmpCam.quaternion.clone(), fov: c.fov, anchor: c.anchor.clone()}; };
/** which two whole frames carry the camera of composition frame F, and the share u between them (page.js sampleTime):
 *  [k - 1, k, 1 + d] before the frame and [k, k + 1, d] after it; at a cut the pair on the shot's own side with u
 *  under 0 or over 1; a take of one frame: the frame itself */
export function subPair(F: number): [number, number, number] {
  const k = Math.floor(F / SUB);
  if (SUB === 1) return [k, k, 0];
  const d = SZ_SHUTTER * ((F % SUB + 0.5) / SUB - 0.5);
  if (d === 0) return [k, k, 0];
  const before = !isCut(k), after = !(k + 1 >= TOTAL || isCut(k + 1));
  if (d < 0) return before ? [k - 1, k, 1 + d] : after ? [k, k + 1, d] : [k, k, 0];
  return after ? [k, k + 1, d] : before ? [k - 1, k, 1 + d] : [k, k, 0];
}
/** the camera u of the way from whole frame a to whole frame b (interface 2: place and field of view linear, rotation
 *  slerp; u may lie outside 0..1, see subPair) */
export function viewOf(a: number, b: number, u: number): View {
  const A = viewOfCam(camAt(a / 30));
  if (u === 0 || a === b) return A;
  const B = viewOfCam(camAt(b / 30));
  return {p: A.p.lerp(B.p, u), q: A.q.slerp(B.q, u), fov: A.fov + (B.fov - A.fov) * u, anchor: A.anchor.lerp(B.anchor, u)};
}
/** how far (px across, px down) a point on the lens axis at the focus distance travels from one sub-picture to the next
 *  when the camera goes from whole frame a to whole frame b: the gap between the K copies of a whip */
export function subStep(a: number, b: number, h: number): [number, number] {
  if (a === b) return [0, 0];
  const cb = camAt(b / 30), A = viewOfCam(camAt(a / 30)), B = viewOfCam(cb);
  const P = new THREE.Vector3(0, 0, -Math.max(1, cb.focus || 6)).applyQuaternion(B.q).add(B.p);
  const px = (v: View): [number, number] | null => { const q = P.clone().sub(v.p).applyQuaternion(v.q.clone().invert()), fl = h / 2 / Math.tan(v.fov * Math.PI / 360);
    return q.z > -0.01 ? null : [fl * q.x / -q.z, fl * q.y / q.z]; };
  const pa = px(A), pb = px(B);
  if (!pa || !pb) return [0, 0];
  return [Math.abs(pb[0] - pa[0]) * SZ_SHUTTER / SUB, Math.abs(pb[1] - pa[1]) * SZ_SHUTTER / SUB];
}
/** The mean of K sharp copies of a whip is a comb of K people (seen on frame 69: 8 copies 9 px apart), while the set
 *  page smears with one sample per 1.25 px. Each sub-picture is therefore blurred along the camera's travel by a
 *  Gaussian of MB_FILL x the gap (0.42: the comb's ripple falls to 3 %), across and down apart; nothing under half a
 *  pixel, so a held shot stays as sharp as it was. exp 'mbfill=0' switches it off. */
const MB_FILL = XV('mbfill', 0.42), MB_FILL_MAX = 16;

const Rig: React.FC<{c: Cam; v?: View}> = ({c, v}) => {
  const {camera} = useThree(); camera.layers.enable(NOINK);
  if (!v) { applyCam(camera as THREE.PerspectiveCamera, c); return null; }
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.copy(v.p); pc.quaternion.copy(v.q); pc.fov = v.fov; pc.updateProjectionMatrix(); pc.updateMatrixWorld(true);
  return null;
};

// ---------- the holdout: every solid thing under the group writes depth only; see-through things are hidden ----------
const holdMats = new Map<THREE.Material, THREE.Material>(), isHold = new Set<THREE.Material>();
function holdOf(m: THREE.Material): THREE.Material {
  let h = holdMats.get(m);
  if (!h) {
    const s = m as THREE.MeshBasicMaterial;
    h = new THREE.MeshBasicMaterial({colorWrite: DEBUG_HOLD, color: '#ff00ff', side: m.side, ...(m.alphaTest > 0 && s.map ? {map: s.map, alphaTest: m.alphaTest} : {})});
    holdMats.set(m, h); isHold.add(h);
  }
  return h;
}
function toHoldout(g: THREE.Object3D) {
  g.traverse((o) => {
    const x = o as unknown as {isSprite?: boolean; isLine?: boolean; isPoints?: boolean; isLight?: boolean};
    if (x.isSprite || x.isLine || x.isPoints) { o.visible = false; return; }
    if (x.isLight) { o.visible = false; return; }
    const me = o as THREE.Mesh;
    if (!me.isMesh) return;
    me.renderOrder = -1000;   // depth first: a holdout drawn after a person would not erase him
    const one = (m: THREE.Material): THREE.Material | null => isHold.has(m) ? m : (m.transparent || m.depthWrite === false) ? null : holdOf(m);
    if (Array.isArray(me.material)) { const r = me.material.map(one); if (r.some((q) => !q)) me.visible = false; else me.material = r as THREE.Material[]; }
    else { const r = one(me.material); if (!r) me.visible = false; else me.material = r; }
  });
}
const Holdout: React.FC<{children: React.ReactNode}> = ({children}) => {
  const ref = useRef<THREE.Group>(null), {scene} = useThree();
  // three calls scene.onBeforeRender at the start of every render, before it gathers what to draw
  scene.onBeforeRender = () => { if (ref.current) toHoldout(ref.current); };
  return <group ref={ref}>{children}</group>;
};

// ---------- post: the engine's tone map, vibrance and grade (per pixel; alpha passes through) ----------
const Post: React.FC<{tod: ReturnType<typeof todAt>}> = ({tod}) => {
  const fx = useMemo(() => {
    const g = new GradeEffect(LOOK_GRADE.day, 1); g.black = [0, 0, 0]; g.gain = LOOK_GAIN;   // no black lift: it would tint the transparent background
    return {tone: new ToneMappingEffect({mode: ToneMappingMode.NEUTRAL}), grade: g, cv: LOOK_COLOUR ? new ColourEffect(LOOK_COLOUR.day) : null};
  }, []);
  const G = LOOK_GRADE[tod]; fx.grade.set({...G, tintS: [0, 0], vig: [0, G.vig[1]]});
  if (fx.cv && LOOK_COLOUR) fx.cv.set(LOOK_COLOUR[tod]);
  return useMemo(() => (
    <EffectComposer multisampling={8}>
      <primitive object={fx.tone} dispose={null} />{fx.cv ? <primitive object={fx.cv} dispose={null} /> : <></>}<primitive object={fx.grade} dispose={null} />
    </EffectComposer>), [fx]);
};

// ---------- captions ----------
// the reference Shorts study (change 9), with its switch: 1-2 words a card in the script's own case and punctuation (CAPS_SZ),
// on from one frame before its first word, a pop about its centre (1.16, 1.08, 1.00 over the first three frames), a
// 14 px outline (7 px outside the letters) and a soft shadow under it, the line's centre at 0.6984 of the height (the
// letters at y 1308-1365 of 1920). Times in frames, not rounded. Switch off: the engine's Caption, word for word (below).
// The shadow is a drop-shadow of the letters WITH their outline (a text-shadow is cast by the fill alone and stayed
// under the outline: measured 0.09 alpha at its edge): 4 px down, blur 6, alpha 0.6.
export const SZ_CAP = {y: 0.6984, lead: 1, pop: 1.16, popStep: 0.08, stroke: 14, shadow: [XV('capsy', 4), XV('capsb', 6), XV('capsa', 0.6)] as const, hold: 0.6};
/** the first frame time a card is on: its first word's start, one frame early */
export const capStart = (ci: number, cards: [number, number][] = CAPS_SZ ?? CAPS) => WORDS[cards[ci][0]][1] * 30 - SZ_CAP.lead;
/** the card on at frame f (-1: none) and its pop scale */
export function capAt(f: number, cards: [number, number][] = CAPS_SZ ?? CAPS): {ci: number; scale: number} {
  let ci = -1;
  for (let i = 0; i < cards.length; i++) if (capStart(i, cards) <= f) ci = i;
  if (ci < 0) return {ci, scale: 1};
  const end = (WORDS[cards[ci][1]][2] + SZ_CAP.hold) * 30, next = ci + 1 < cards.length ? capStart(ci + 1, cards) : 1e9;
  if (f > end || f >= next) return {ci: -1, scale: 1};
  return {ci, scale: Math.max(1, SZ_CAP.pop - SZ_CAP.popStep * (f - capStart(ci, cards)))};
}
const CaptionSZ: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  const cards = CAPS_SZ ?? CAPS, {ci, scale} = capAt(f, cards);
  if (ci < 0) return null;
  const [a, b] = cards[ci], txt = WORDS.slice(a, b + 1).map((w) => w[0]).join(' ').replace(/["”“]/g, '');
  const k = width / 1080, [sy, sb, sa] = SZ_CAP.shadow;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: height * (CAPTION_Y?.(f) ?? SZ_CAP.y), transform: `translateY(-50%) scale(${scale.toFixed(4)})`, transformOrigin: '50% 50%',
      textAlign: 'center', whiteSpace: 'nowrap', fontFamily: '"Archivo Black", Impact, sans-serif', fontSize: 74 * k, lineHeight: 1.1, color: '#fff', letterSpacing: 0.5 * k,
      WebkitTextStroke: `${SZ_CAP.stroke * k}px #000`, paintOrder: 'stroke fill', filter: `drop-shadow(0 ${sy * k}px ${sb * k}px rgba(0,0,0,${sa}))`, padding: `0 ${50 * k}px`}}>{txt}</div>
  );
};
const Caption: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  if (SZ_ON) return <CaptionSZ f={f} width={width} height={height} />;
  const t = f / 30; let ci = -1;
  for (let i = 0; i < CAPS.length; i++) if (WORDS[CAPS[i][0]][1] <= t) ci = i;
  if (ci < 0) return null;
  const [a, b] = CAPS[ci], end = WORDS[b][2] + 0.6, next = CAPS[ci + 1] ? WORDS[CAPS[ci + 1][0]][1] : 1e9;
  if (t > Math.min(end, next)) return null;
  const txt = WORDS.slice(a, b + 1).map((w) => w[0]).join(' ').replace(/["”“]/g, '').toLowerCase();
  const k = width / 1080;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: height * (CAPTION_Y?.(f) ?? 0.703), transform: 'translateY(-50%)', textAlign: 'center',
      fontFamily: '"Archivo Black", Impact, sans-serif', fontSize: 74 * k, lineHeight: 1.1, color: '#fff', letterSpacing: 0.5 * k,
      WebkitTextStroke: `${11 * k}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${4 * k}px 0 rgba(0,0,0,.5)`, padding: `0 ${50 * k}px`}}>{txt}</div>
  );
};

const fontsReady = typeof document !== 'undefined' ? document.fonts.load('400 80px "Archivo Black"').then(() => document.fonts.ready) : Promise.resolve();
/** props {"scene": false}: the captions alone on a clear background, whole frames (the composition is TOTAL long). It
 *  does not load the set's model library (the full layer does, for the holdout): the same picture, without the wait
 *  (out/NEEDS_B.md 1: the captions pass wrote nothing in 100 s) */
const CaptionsOnly: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  if (!ready) return null;
  return <AbsoluteFill><Caption f={warp(f / 30) * 30} width={width} height={height} /></AbsoluteFill>;
};
export const Layer: React.FC = () => (IP.scene === false ? <CaptionsOnly /> : <FullLayer />);
const FullLayer: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  // the set's model library is loaded here, outside the canvas, as in the engine's Video: inside it, a suspending
  // useLoader (the shared placements' BlendModel) threw away the first render and left its delayRender open forever
  const d = useSetData();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  if (!ready) return null;
  const ip = IP;
  // f is the composition frame: whole frame k at the time t (sub-frame pictures); SUB = 1: k = t = f, as before
  const {k, t} = subTime(f);
  const rt = k / 30, sf = warp(rt) * 30, cc = camAt(rt);
  const pair = subPair(f), view = SUB > 1 ? viewOf(...pair) : undefined, st = SUB > 1 ? warp(t / 30) * 30 : sf;
  const fill = SZ_ON && SUB > 1 ? subStep(pair[0], pair[1], height).map((v) => Math.min(MB_FILL_MAX, v * MB_FILL)) : [0, 0], filled = Math.max(fill[0], fill[1]) >= 0.5;
  // the engine's whip blur, on the 3D picture only (the reference Shorts: none; the blur is the mean of the sub-frame pictures)
  const wb = SZ_ON ? 0 : cc.blur * LOOK_DOF.whip;
  return (
    <AbsoluteFill>
      {filled && <svg width="0" height="0" style={{position: 'absolute'}}><filter id="szmb" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feGaussianBlur stdDeviation={`${fill[0].toFixed(2)} ${fill[1].toFixed(2)}`} edgeMode="duplicate" /></filter></svg>}
      {ip.scene !== false && <div style={{position: 'absolute', inset: 0, filter: filled ? 'url(#szmb)' : wb > 0.5 ? `blur(${wb}px)` : undefined, transform: wb > 0.5 ? `scale(${1 + wb * 0.004})` : undefined}}>
        <ThreeCanvas width={width} height={height} gl={{antialias: false, alpha: true, premultipliedAlpha: true}} camera={{fov: 38, near: 0.05, far: 450}}>
          <Scene f={st} cc={cc} d={d} view={view} k={k} t={t} />
        </ThreeCanvas>
      </div>}
      {ip.captions !== false && <Caption f={sf} width={width} height={height} />}
    </AbsoluteFill>
  );
};
/** the rig characters' light (the engine's LOOK rig without shadows; the card characters carry their own): sky and
 *  ground fill, ambient, the sun from the story's sun offset, a cool rim. The set is not lit here (it is a holdout). */
const PeopleLights: React.FC<{tod: ReturnType<typeof todAt>; sunOff: [number, number, number]; at: THREE.Vector3}> = ({tod, sunOff, at}) => {
  const L = LOOK_LIGHT[tod];
  return (<>
    <ambientLight intensity={L.ambI} color={L.amb} />
    <hemisphereLight args={[L.skyFill, L.groundFill, L.hemiI]} />
    <directionalLight position={[at.x + sunOff[0], at.y + sunOff[1], at.z + sunOff[2]]} intensity={L.sunI} color={L.sun} />
    <directionalLight position={[at.x - 4, 4, at.z - 9]} intensity={L.rimI} color={L.rim} />
  </>);
};
// ---------- acting history (the reference Shorts study, change 12): the grab blend and the turn fade ----------
// A card person is drawn from one frame's marks, so a hand jumped to the point it holds and a face vanished in one frame
// when the head turned away. The layer looks at the whole frames round this one (the same take only, never across a cut):
//  - a hand travels to a point it is about to hold over GRAB_FRAMES frames and arrives on the frame the stage gives it
//    (the prop is never without its hand); after a release it leaves the point over the same time
//  - a face fades over a turn: 1, 0.5, 0.15, then the back view (and back in the same steps)
export const GRAB_FRAMES = 5, TURN_FADE = [0.5, 0.15];
const sm01 = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** how far a held point has the hand: d frames before the hold starts (reach) or after it ends (leave) */
export const grabK = (d: number) => 1 - sm01(d / GRAB_FRAMES);
/** the face's opacity on the run-th whole frame (1, 2, ...) after the head turned away (back) or back to the lens */
export const turnFade = (back: boolean, run: number) => back ? (TURN_FADE[run - 1] ?? 0) : (TURN_FADE[TURN_FADE.length - run] ?? 1);
const wholeStage = new Map<number, ReturnType<typeof stage>>();
const stageAtWhole = (j: number) => {
  let s = wholeStage.get(j);
  if (!s) { s = stage(warp(j / 30) * 30); wholeStage.set(j, s); if (wholeStage.size > 40) wholeStage.delete(wholeStage.keys().next().value as number); }
  return s;
};
const personKey = (list: {who: string}[], i: number) => { const c = list[i] as unknown as CardP; let n = 0; for (let q = 0; q < i; q++) { const o = list[q] as unknown as CardP; if (o.card?.name === c.card.name && o.who === c.who) n++; } return `${c.card.name}|${c.who}|${n}`; };
const findPerson = (list: {who: string}[], key: string): CardP | null => { for (let i = 0; i < list.length; i++) if ((list[i] as unknown as CardP).card && personKey(list, i) === key) return list[i] as unknown as CardP; return null; };
/** the history of every card person of `people` (drawn at whole frame k, time t in frames) seen from cam */
function cardHists(k: number, t: number, people: {who: string}[], cam: THREE.Vector3): (CardHist | undefined)[] {
  const frac = t - k, N = GRAB_FRAMES - 1;
  // whole frames of the same take: back to the take's first frame, forward to its last
  const past: number[] = [], future: number[] = [];
  for (let i = 0; i <= N; i++) { const j = k - i; if (j < 0) break; past.push(j); if (isCut(j)) break; }
  for (let i = 0; i <= N; i++) { const j = k + i; if (j >= TOTAL || (i > 0 && isCut(j))) break; future.push(j); }
  return people.map((p, pi) => {
    const c = p as unknown as CardP; if (!c.card) return undefined;
    const key = personKey(people, pi), h: CardHist = {};
    // the turn: how many whole frames (this one included) the head has shown this side
    const b0 = cardBack(c, cam); let run = 1, known = false;
    for (const j of past.slice(1, 1 + TURN_FADE.length)) { const q = findPerson(stageAtWhole(j).people, key); if (!q) break; if (cardBack(q, cam) !== b0) { known = true; break; } run++; }
    // turned away `run` frames ago: 0.5, 0.15, then no face; turned back: 0.15, 0.5, then the whole face
    if (known) h.faceK = turnFade(b0, run);
    // the hands
    for (const side of ['L', 'R'] as const) {
      if (c.grab?.[side]) continue;
      let best: {at: [number, number, number]; k: number} | undefined;
      for (const j of future) { const d = j - t; if (d <= 0) continue; const g = findPerson(stageAtWhole(j).people, key)?.grab?.[side]; if (g) { best = {at: [g[0], g[1], g[2]], k: grabK(d)}; break; } }
      for (const j of past) { const d = t - j; if (d <= 0) continue; const g = findPerson(stageAtWhole(j).people, key)?.grab?.[side]; if (g) { const kk = grabK(d); if (!best || kk > best.k) best = {at: [g[0], g[1], g[2]], k: kk}; break; } }
      if (best && best.k > 0) h.grab = {...h.grab, [side]: best};
    }
    return h.faceK === undefined && !h.grab ? undefined : h;
  });
}

const Scene: React.FC<{f: number; cc: Cam; d: ReturnType<typeof useSetData>; view?: View; k?: number; t?: number}> = ({f, cc, d, view, k, t}) => {
  const st = stage(f), cam = view ? view.p : cc.p, vel = velocities(f, st), tod = todAt(f);
  const hists = SZ_ON && k !== undefined ? cardHists(k, t ?? k, st.people, cam) : undefined;
  setCharTint(new THREE.Color(LOOK_CHAR_TINT[tod]));
  setFaceLight(tod, 0, sunOffset(FACE_SUN_OFF?.(f) ?? SUN_OFF?.(f) ?? LOOK_LIGHT[tod].sunOff, 0));
  return (<>
    <Rig c={cc} v={view} />
    <Holdout><SetBefore d={d} f={f} st={st} cam={cam} vel={vel} tod={tod} /></Holdout>
    <PeopleLights tod={tod} sunOff={SUN_OFF?.(f) ?? LOOK_LIGHT[tod].sunOff} at={view ? view.anchor : cc.anchor} />
    {st.people.map((p, i) => {   // as the engine's Video: card people by their card look, the rest on the rig
      if ((p as unknown as CardP).card) return <CardCharacter key={i} c={p as unknown as CardP} f={f} cam={cam} h={hists?.[i]} />;
      const tn = TOONS.length ? toonAt(TOONS, p.who, f / 30) : undefined;
      return <Character key={i} c={tn ? {...p, toon: tn} : p} f={f} cam={cam} vel={vel[i]} />;
    })}
    {SetMarks && <SetMarks f={f} cam={cam} />}
    <Post tod={tod} />
  </>);
};
