// ENGINE look/photo: real photo-scanned materials (2026-12-13, CC0 from Poly Haven, files in public/textures, see
// the README there). Experiment `photo` puts them on the ground and the car's wheels: a colour map plus a normal map
// that the toon ramp lights, so cobbles, ruts and wood grain catch the key light and cast small shadows.
// Loading goes through R3F's useLoader, which suspends the component until every file is in; Remotion's ThreeCanvas
// waits for that Suspense before it draws a frame (a plain TextureLoader finished after the frame and left it black).
import * as THREE from 'three';
import {useLoader} from '@react-three/fiber';
import {staticFile} from 'remotion';
import * as STORY_LOOK from '@story/look';
import {X} from './look';

/** photo-scanned materials on grounds and wheels: on when the story's look.ts exports PHOTO = true (video 19 since
 *  2026-12-13) or with exp 'photo'; exp 'nophoto' renders the painted SURFACES v11 grounds for an A/B */
export const PHOTO = ((STORY_LOOK as unknown as {PHOTO?: boolean}).PHOTO === true || X('photo')) && !X('nophoto');

/** the CC0 materials: file stem in public/textures and the real size one tile covers, in metres */
export const PHOTO_MATS = {
  cobbles: {dir: 'ground', stem: 'cobblestone_square', size: 1},
  dirt: {dir: 'ground', stem: 'dirt_floor', size: 2.07},
  grass: {dir: 'ground', stem: 'leafy_grass', size: 2},
  snow: {dir: 'ground', stem: 'snow_02', size: 2},
  wood: {dir: 'floor', stem: 'plywood', size: 0.5},
} as const;
export type PhotoMat = keyof typeof PHOTO_MATS;

const STEMS = Object.values(PHOTO_MATS).map((m) => `${m.dir}/${m.stem}`);
const URLS = STEMS.flatMap((s) => [staticFile(`textures/${s}_diff.jpg`), staticFile(`textures/${s}_nor.jpg`)]);

/** every photo texture, loaded (suspends until they are); null when the experiment is off. Call it at the top of a
 *  component (PHOTO is fixed for a whole render, so the hook order never changes). */
export function usePhotoTextures(): THREE.Texture[] | null {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return PHOTO ? (useLoader(THREE.TextureLoader, URLS) as THREE.Texture[]) : null;
}

/** a repeating copy of one loaded texture covering w x d metres with tiles `size` metres wide */
function tiledCopy(src: THREE.Texture, srgb: boolean, w: number, d: number, size: number): THREE.Texture {
  const t = src.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / size, d / size);
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/** toon-material parameters for a photo material spread over w x d metres: colour map, normal map, bump strength */
export function photoParams(texs: THREE.Texture[], mat: PhotoMat, w: number, d: number, bump = 1): THREE.MeshToonMaterialParameters {
  const {dir, stem, size} = PHOTO_MATS[mat];
  const i = STEMS.indexOf(`${dir}/${stem}`);
  return {
    map: tiledCopy(texs[2 * i], true, w, d, size),
    normalMap: tiledCopy(texs[2 * i + 1], false, w, d, size),
    normalScale: new THREE.Vector2(bump, bump),
  };
}
