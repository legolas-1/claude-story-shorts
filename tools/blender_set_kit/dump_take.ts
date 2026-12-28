// The set kit's take dump (2026-12-22): the video's camera exactly as the engine applies it (camAt + applyCam), the sun
// and fill direction, the people's places and sizes, the shot, and the story's optional set hooks, frame by frame, for
// the Blender set (bsk/build.py keys its camera and light from it). Run by `./ricks blenderset take <video>`:
//   npx tsx --tsconfig src/videos/<video>/tsconfig.json tools/blender_set_kit/dump_take.ts <video> <out take.json>
// Optional story hooks (any of the video's files):
//   @story/look        SUN_OFF(f) the sun offset (else the look's), FILL_FROM(f) a point the fill comes from,
//                      PLACE_AT(f) the place name for places.json, BLENDER_TAKE(f) any extra per-frame values set.py reads
//   @story/blendertake BLENDER_TAKE(f) instead, when it needs the kits' .tsx modules (never import those in look.ts)
//   @story/placements  PLACEMENTS: the static set (library GLB name, p, rotY, s, id, hero), drawn by three.js with
//                      engine/kits/blenderset/placements.tsx and built in Blender by bsk/stage.py at the same places
//   @story/layout      its number and array exports (the layout numbers set.py may read as ctx.L)
import * as THREE from 'three';
import fs from 'fs';
import {camAt, applyCam, cutAt, TOTAL} from '../../src/engine/camera/camera';
import {SZ_ON} from '../../src/engine/look/sz';
import {LOOK_DOF, LOOK_LIGHT, todAt} from '../../src/engine/look/look';
import {stage} from '../../src/engine/core/staging';
import {shotAt, warp} from '../../src/engine/core/clock';
import * as STORY_LOOK from '@story/look';

type V3 = [number, number, number];
type Hooks = {SUN_OFF?: (f: number) => V3 | null; FILL_FROM?: (f: number) => V3 | null; PLACE_AT?: (f: number) => string | null;
  BLENDER_TAKE?: (f: number) => Record<string, unknown>};
const H = STORY_LOOK as unknown as Hooks;
const r = (x: number) => Math.round(x * 1e6) / 1e6;
const rnd = (v: unknown): unknown => typeof v === 'number' ? r(v) : Array.isArray(v) ? v.map(rnd)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rnd(x)])) : v;

async function optional(spec: string): Promise<Record<string, unknown>> {
  try { return (await import(spec)) as Record<string, unknown>; } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    if (/Cannot find|ERR_MODULE_NOT_FOUND|Could not resolve/.test(msg)) return {};
    throw e;
  }
}

function person(q: unknown, i: number) {
  const p = q as {who?: string; name?: string; p: V3; scale?: number; card?: {name?: string; scale?: number}};
  return {name: p.card?.name ?? p.who ?? p.name ?? `p${i}`, p: p.p.map(r), scale: p.card?.scale ?? p.scale ?? 1};
}

async function main() {
  const [video, out] = process.argv.slice(2);
  if (!video || !out) throw new Error('usage: dump_take.ts <video> <out take.json>');
  const placements = ((await optional('@story/placements')).PLACEMENTS ?? []) as unknown[];
  const layoutMod = await optional('@story/layout');
  const layout = Object.fromEntries(Object.entries(layoutMod).filter(([, v]) => typeof v === 'number' || Array.isArray(v)));
  // BLENDER_TAKE may also live in @story/blendertake: a story look must not import the kits' .tsx (engine/look imports
  // @story/look, so a kit module that reads the look at load time meets it half-made)
  const takeHook = ((await optional('@story/blendertake')).BLENDER_TAKE ?? H.BLENDER_TAKE) as Hooks['BLENDER_TAKE'];
  const camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.05, 450);
  const frames = [];
  for (let f = 0; f < TOTAL; f++) {
    const t = f / 30, c = camAt(t), sf = warp(t) * 30;
    applyCam(camera, c);
    const st = stage(sf);
    frames.push({
      f, t: r(t), shot: shotAt(Math.round(sf)).name,
      // (the reference Shorts clip, interface 3) the first frame of a new camera take: sub-frame samples never cross it
      ...(SZ_ON ? {cut: cutAt(f)} : {}),
      cam: {m: camera.matrixWorld.elements.map(r), p: c.p.toArray().map(r), l: c.l.toArray().map(r), fov: r(c.fov), roll: r(c.roll),
        focus: r(c.focus), dof: r(c.cInf), blur: r(c.blur * LOOK_DOF.whip)},
      sun: (H.SUN_OFF?.(f) ?? LOOK_LIGHT[todAt(f)].sunOff).map(r),
      fillFrom: H.FILL_FROM?.(f) ?? null,
      place: H.PLACE_AT?.(f) ?? null,
      people: st.people.map(person),
      ...(takeHook ? {extra: rnd(takeHook(f))} : {}),
    });
  }
  const take = {video, total: TOTAL, fps: 30, made: new Date().toISOString(), whip: LOOK_DOF.whip, layout: rnd(layout),
    placements: rnd(placements), frames};
  fs.writeFileSync(out, JSON.stringify(take));
  console.log(`TAKE ${video}: ${TOTAL} frames, ${placements.length} placements, ${Math.max(0, ...frames.map((x) => x.people.length))} people at most -> ${out}`);
}
main().catch((e) => { console.error('TAKE failed:', e); process.exit(1); });
