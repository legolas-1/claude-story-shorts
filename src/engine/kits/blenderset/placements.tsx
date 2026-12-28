// The Blender set kit's shared static set (2026-12-22, kit-docs 41). A video whose set is built in Blender lists its
// static library pieces once, in src/videos/<video>/placements.ts (`export const PLACEMENTS: Placement[]`). The take
// dump (tools/blender_set_kit/dump_take.ts) carries the list to Blender, where bsk/stage.py builds each GLB at the same
// place; three.js draws the same list here (in set.tsx's SetBefore), so the people layer's holdout has the same shape
// as the Blender picture. Coordinates are three.js: p in metres, rotY in radians, s a scale.
import React from 'react';
import {BlendModel} from '../napoleonic/blend';

type V3 = [number, number, number];
export type Placement = {
  name: string;          // the library GLB (public/models/blender/<name>.glb, ./ricks blender list)
  id?: string;           // the Blender group name (ink groups and heroes in set.json match it); default <name>_<index>
  p?: V3; rotY?: number; s?: number | V3;
  hero?: boolean;        // the odd object / a hero prop: its maps must be 2048 px (blenderset check)
  ink?: boolean;         // three.js draws its ink line (a story prop)
};

export const KitPlacements: React.FC<{items: readonly Placement[]}> = ({items}) => (<>
  {items.map((it, i) => <BlendModel key={it.id ?? `${it.name}_${i}`} name={it.name} p={it.p} rotY={it.rotY} s={it.s} ink={it.ink} />)}
</>);
