// HORSE from Sketchfab (2026-12-13): "Horse" by MAXDESIGN-3D, CC BY 4.0 (public/models/animals/horse_maxdesign, CREDIT.md
// there; the video's description must credit it). The user picked it over the kit's own HorseFine. A skinned,
// textured horse (14,646 triangles as downloaded, 4,012 in the cut version used) with one 31.2 s take that holds
// a gallop, two walks, turns, stands, a paw and a graze.
// Same props and frame as HorseFine (faces local +x, hooves on y = 0, the legs centred on x = 0, withers ~1.1 m), so
// collars, carts and the tow rig keep their anchors. `walk` is a phase in radians: one turn = one walk cycle (the take's
// seamless cycle 3.1-4.467 s); walk === 0 holds the standing pose. `rear` tips the horse up on its hind hooves.
// On when the story's look.ts exports HORSE_GLB = true, or with exp 'glbhorse'; exp 'noglbhorse' turns it off.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useLoader} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as STORY_LOOK from '@story/look';
import {X} from '../../look/look';
import {NOINK} from '../../look/ink';
import {toon} from '../room/room';
import {GroundShade, ONE_HERO} from '../shade';
import type {HorseCoat} from './horse';

type V3 = [number, number, number];
export const HORSE_GLB = ((STORY_LOOK as unknown as {HORSE_GLB?: boolean}).HORSE_GLB === true || X('glbhorse')) && !X('noglbhorse');

/** the user's pick D (2026-12-13, "the horse is too detailed"): the body cut from 12,510 to 1,876 triangles with
 *  meshoptimizer (index buffer only, skin weights exact) and its fur photo flattened to broad colour areas, its normal
 *  map dropped; the mane and tail cards are unchanged. The uncut download is in models_src/sketchfab/animals/horse_maxdesign. */
const URL = 'models/animals/horse_maxdesign/horse_lo.glb';
/** model units are centimetres; 0.68 m per metre of model puts the withers at ~1.1 m and the hooves 0.78 m apart, like HorseFine */
const SCALE = 0.0068;
/** the model faces +z with its hooves centred at z = 30 cm; this shift and a quarter turn put it on HorseFine's frame */
const Z_SHIFT = -30;
/** clip times in the one take (s) */
const WALK_T0 = 3.1, WALK_LEN = 1.3667, STAND_T = 16.0, REAR_T = 3.55;
/** how far `rear` = 1 tips the horse up (rad) and where it pivots (hind hooves, m behind the centre, on the ground);
 *  HarnessFine reads these so the collar rears with this horse */
export const GLB_REAR = {pitch: 0.7, x: -0.4};
const REAR_PITCH = GLB_REAR.pitch, REAR_PIVOT = GLB_REAR.x;
/** the take carries its head low; the neck bone turns about its local x (+x lowers the head). HEAD_LIFT raises it to a
 *  cart horse's carriage, `headUp` (rad, like HorseFine's) adds to it */
const HEAD_LIFT = 0.3, NECK_AXIS = new THREE.Vector3(1, 0, 0), _q = new THREE.Quaternion();
/** the coat tints the model's own chestnut texture (a multiply); bay keeps it */
const TINT: Record<HorseCoat, string> = {bay: '#e6dcd6', brown: '#9a8a84', chestnut: '#ffffff', black: '#4a4446', grey: '#c8c4c4'};

const clipTime = (walk: number) => {
  if (walk === 0) return STAND_T;
  const turn = ((walk / (2 * Math.PI)) % 1 + 1) % 1;
  return WALK_T0 + turn * WALK_LEN;
};

/** body and mane materials per coat: the engine's toon ramp over the model's colour and normal maps */
const materialsFor = (src: THREE.Object3D, coat: HorseCoat) => {
  const out: Record<string, THREE.Material> = {};
  src.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    const s = m.material as THREE.MeshPhysicalMaterial, hair = s.name === 'HorseHair';
    out[s.name] = toon(`glbhorse_${s.name}_${coat}`, {color: TINT[coat], map: s.map, normalMap: s.normalMap,
      // the mane and tail are soft strands (alpha 0.15-0.5 over almost the whole card): blended, not cut
      ...(hair ? {transparent: true, depthWrite: false, side: THREE.DoubleSide} : {})});
  });
  return out;
};

export type HorseGlbP = {p: V3; rotY?: number; walk?: number; rear?: number; headUp?: number; coat?: HorseCoat};

export const HorseGlb: React.FC<HorseGlbP> = ({p, rotY = 0, walk = 0, rear = 0, headUp = 0, coat = 'bay'}) => {
  const gltf = useLoader(GLTFLoader, staticFile(URL));
  const rig = useMemo(() => {
    const scene = cloneSkinned(gltf.scene);
    const mats = materialsFor(gltf.scene, coat);
    scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh) return;
      const name = (m.material as THREE.Material).name;
      m.material = mats[name];
      m.frustumCulled = false; // the bind box does not follow the walk
      // the mane and tail cards: off the ink pass (a card gets no outline)
      if (name === 'HorseHair') m.layers.set(NOINK);
    });
    const mixer = new THREE.AnimationMixer(scene);
    const action = mixer.clipAction(gltf.animations[0]);
    action.play();
    const neck = scene.getObjectByName('Neck_06');
    if (!neck) throw new Error('horse_glb: the model has no Neck_06 bone');
    return {scene, mixer, action, neck};
  }, [gltf, coat]);
  rig.action.time = rear > 0 ? REAR_T : clipTime(walk);
  rig.mixer.update(0);
  rig.neck.quaternion.multiply(_q.setFromAxisAngle(NECK_AXIS, -(HEAD_LIFT + headUp)));
  const pitch = REAR_PITCH * rear;
  return (<group position={p} rotation={[0, rotY, 0]} userData={ONE_HERO}>
    <GroundShade p={[0, 0, 0]} w={1.95} d={0.9} />
    <group position={[REAR_PIVOT, 0, 0]} rotation={[0, 0, pitch]}>
      <group position={[-REAR_PIVOT, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={SCALE}>
        <group position={[0, 0, Z_SHIFT]}>
          <primitive object={rig.scene} />
        </group>
      </group>
    </group>
  </group>);
};
