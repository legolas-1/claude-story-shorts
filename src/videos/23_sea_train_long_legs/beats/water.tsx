// 23 beats/water: small water marks shared by the beats and set.tsx (shared: ask the lead).
import React from 'react';
import type {V3} from '../world';
/** a flat white ring on the water growing out from p and fading (a ripple, a splash's ring); age in seconds */
export const Ring: React.FC<{p: V3; age: number; r0?: number; r1?: number; life?: number}> = ({p, age, r0 = 0.2, r1 = 1.6, life = 1.2}) => {
  if (age < 0 || age > life) return null;
  const u = age / life, r = r0 + (r1 - r0) * Math.sqrt(u);
  return <mesh position={[p[0], p[1] + 0.03, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r, 1]}>
    <ringGeometry args={[0.82, 1, 40]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85 * (1 - u)} depthWrite={false} /></mesh>;
};
/** foam that stays: a soft white disc on the water, k its strength 0 to 1 */
export const FoamDisc: React.FC<{p: V3; r: number; k: number}> = ({p, r, k}) => (k <= 0 ? null :
  <mesh position={[p[0], p[1] + 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.7, 1]}>
    <circleGeometry args={[1, 28]} /><meshBasicMaterial color="#f4fbfa" transparent opacity={0.55 * k} depthWrite={false} /></mesh>);
