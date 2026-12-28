// ENGINE stick/lens (from the rebuild study, kit-docs 36/37, roles/03 and roles/09). Opt-in: nothing imports it yet.
// - CamKey tracks and camAt(): a hand-keyed camera, [t, position, look-at, fov, ease, roll].
// - LENS + lensPose(): the camera of THIS frame. Anything glued to the lens (grade cards, veils, wipes) places itself
//   from the pose the frame is drawn with, never from useThree().camera, which still holds the last frame at a cut.
// - dissolveWindows() + dissolveAlpha(): cross-fades drawn as a second canvas at the incoming camera on top of the
//   outgoing one, fading up over [a, b]. Plan every dissolve; a hard cut is the default.
// - Grade: a multiply card in front of the lens that pulls a night shot toward one hue. It is a plane: draw it
//   double-sided (one-sided cards that face away grade nothing, kit-docs 37 C2).
// - LiftSat: a lift-and-saturation post pass (runs in linear light: small lifts only, 0.004 not 0.07).
import React from 'react';
import * as THREE from 'three';
import {Effect} from 'postprocessing';
import {track3, type V3, type Ease} from './util';

/** [t, position, look-at, vertical fov, ease into this key, roll in radians (+ = counter-clockwise)] */
export type CamKey = [number, V3, V3, number?, Ease?, number?];
export type LensPose = {p: V3; l: V3; fov: number; roll: number};

export const camAt = (keys: CamKey[], t: number): LensPose => {
  const p = track3(t, keys.map((k) => [k[0], k[1], k[4]] as [number, V3, Ease?]));
  const l = track3(t, keys.map((k) => [k[0], k[2], k[4]] as [number, V3, Ease?]));
  const f = track3(t, keys.map((k) => [k[0], [k[3] ?? 46, k[5] ?? 0, 0] as V3, k[4]] as [number, V3, Ease?]));
  return {p, l, fov: f[0], roll: f[1]};
};

/** set by the renderer before any scene draws */
export const LENS: LensPose = {p: [0, 0, 0], l: [0, 0, -1], fov: 46, roll: 0};

/** a point d metres in front of the lens (x/y metres right/up) and the lens rotation, so a plane there faces the camera */
export const lensPose = (d: number, x = 0, y = 0, cam: LensPose = LENS): {p: V3; q: THREE.Quaternion} => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...cam.p), new THREE.Vector3(...cam.l), new THREE.Vector3(0, 1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), cam.roll));
  const v = new THREE.Vector3(x, y, -d).applyQuaternion(q).add(new THREE.Vector3(...cam.p));
  return {p: [v.x, v.y, v.z], q};
};

export type Dissolve = {a: number; b: number};
/** dissolve windows from shots ({a} = start) and their scenes' dissolveIn (seconds before the cut) and dissolves ([a, b]) */
export const dissolveWindows = (shots: {id: string; a: number}[], scenes: Record<string, {dissolveIn?: number; dissolves?: [number, number][]} | undefined>): Dissolve[] => {
  const out: Dissolve[] = [];
  for (const sh of shots) {
    const sc = scenes[sh.id]; if (!sc) continue;
    if (sc.dissolveIn) out.push({a: sh.a - sc.dissolveIn, b: sh.a});
    for (const [a, b] of sc.dissolves ?? []) out.push({a, b});
  }
  return out;
};
/** the active window at t and the incoming canvas's opacity (null = no dissolve now) */
export const dissolveAlpha = (wins: Dissolve[], t: number): {win: Dissolve; alpha: number} | null => {
  const win = wins.find((d) => t >= d.a && t < d.b);
  return win ? {win, alpha: Math.min(1, Math.max(0, (t - win.a) / (win.b - win.a)))} : null;
};

/** a multiply card 0.2 m in front of the lens: every surface toward one hue; bloom after it keeps lamps bright */
export const Grade: React.FC<{cam?: LensPose; col: string}> = ({cam = LENS, col}) => {
  const {p, q} = lensPose(0.2, 0, 0, cam);
  return <mesh position={p} quaternion={q} renderOrder={999} scale={2}><planeGeometry args={[1, 1]} />
    <meshBasicMaterial color={col} blending={THREE.MultiplyBlending} transparent depthTest={false} depthWrite={false} toneMapped={false} premultipliedAlpha side={THREE.DoubleSide} /></mesh>;
};

/** col = lift + col * (1 - lift), then saturation toward luma; use with <primitive object={new LiftSat(...)} /> */
export class LiftSat extends Effect {
  constructor(lift = 0.004, sat = 0.97) {
    super('LiftSat', `uniform float lift; uniform float sat;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = lift + inputColor.rgb * (1.0 - lift); float l = dot(c, vec3(0.299, 0.587, 0.114));
        outputColor = vec4(mix(vec3(l), c, sat), inputColor.a); }`,
      {uniforms: new Map([['lift', new THREE.Uniform(lift)], ['sat', new THREE.Uniform(sat)]])} as never);
  }
}
