// Contact shade (SURFACES v11, kit-docs 25 section 8): the soft dark patch that seats a standing thing on the ground
// whatever the sun does. The kits' horses, cars, carts and posts draw their own; a set adds one under anything else that
// stands. Off in the old look (exp nosurf) and in the shadow reference of ./ricks surfaces (exp nocontact).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {X, SURF} from '../look/look';
import {NOINK} from '../look/ink';

type V3 = [number, number, number];
const PLANE = new THREE.PlaneGeometry(1, 1);
let shadeMat: THREE.MeshBasicMaterial | null = null;
const OFF = !SURF || X('nocontact') || X('noshadow');
/** w x d metres of soft shade on the ground at p (turned by rotY). Warm brown-black, never grey; no ink. a = strength */
export const GroundShade: React.FC<{p: V3; w: number; d: number; rotY?: number; a?: number}> = ({p, w, d, rotY = 0, a = 1}) => {
  const m = useMemo(() => {
    if (!shadeMat) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
      const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(34,16,10,.62)'); gr.addColorStop(0.55, 'rgba(34,16,10,.3)'); gr.addColorStop(1, 'rgba(34,16,10,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      shadeMat = new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false});
    }
    if (a === 1) return shadeMat;
    const x = shadeMat.clone(); x.opacity = a; return x;
  }, [a]);
  if (OFF) return null;
  return <mesh geometry={PLANE} material={m} position={[p[0], p[1] + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, rotY]} scale={[w, d, 1]} layers={NOINK} renderOrder={1} />;
};
/** userData for a prop drawn as one object: one ink line round it, none between its parts (creases still show) */
export const ONE = {inkGroup: true};
/** the same for a thing that always keeps its line (a horse, a cart, a car people ride): story things by nature */
export const ONE_HERO = {inkGroup: true, inkHero: true};
