// Seaside kit (kit-docs 40): the whole seaside town in one component. A story hands it a SeasideState per frame (the
// clock, the tide, the storm, the sun, where the sea train and the beach coach are) and gets one continuous bright
// world: sky, sea, shingle beach, chalk cliffs, promenade with its house row, pier, bathing huts, rails into the sea,
// boats, gulls, flags, and the life of a summer day.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BlendModel} from '../napoleonic/blend';
import type {GlbSkyKind} from '../alpine/sketchfab';
import {Birds} from '../../fx/fx';
import type {V3} from './paint';
import type {BlendLibrary} from '../preload';
import {SeasideModels} from './meshy';
import {SZ_ON} from '../../look/sz';
/** where the second bathing machine stands: with the look switch on it is moved clear of the ticket booth */
export const MACHINE_1: {x: number; z: number; rotY: number} = SZ_ON ? {x: 21.5, z: 0.7, rotY: -0.08} : {x: 11.2, z: 0.6, rotY: -0.08};
import {SeasideSky, Sea, Beach, Cliffs, Promenade, Pier, Huts, Rails, BathingHut, PierFlag, tideAt, waterlineZ, groundY, PROM_Y, BEACH_Z1, CLIFF_X, SHELF_Y, PIER_X, COAST_Z} from './shore';
import {SeaTrain, ShipWheel, type SeaTrainP} from './train';
import {BeachCoach, ABoard, Hoarding, TicketHut, Rowboat, SailBoats, Gulls, Kite, BeachSet, Parasol, Pipe, FishingGear, Squall, Breakers} from './props';

/** where the beach coach waits under the cliffs (on the sand shelf the tide covers), facing the town */
export const COACH_HOME: V3 = [CLIFF_X + 17, SHELF_Y, -6];
export type SeasideState = {
  t: number;                 // seconds: everything that moves runs on it
  tide: number;              // 0 low water .. 1 high water
  storm?: number;            // 0 calm .. 1 the squall
  clearSea?: boolean;        // false: an opaque sea (no see-through shallows; default true)
  sky?: GlbSkyKind;
  sun: V3;                   // the direction to the sun (the look's SUN_OFF)
  train?: Omit<SeaTrainP, 't' | 'level'> | null;
  coach?: {p: V3; rotY?: number; sold?: boolean; soldAge?: number} | null;
  pipe?: {p: V3; rot?: V3} | null;
  parasols?: {p: V3; col: string}[];
  boards?: {p: V3; rotY?: number; lines: string[]; ink?: string}[];
  loose?: {wheel?: V3; wheelYaw?: number};      // the ship's wheel stood on its own (the look sheet's line-up)
  fill?: {from: V3; at: V3; k: number};          // a soft light from the lens side while the sun is in the picture
};
export const BOATS: [number, number, string, number][] = [[-21, 8.6, '#3f9fd8', 0.5], [-24.5, 7.4, '#f4d24a', 0.2], [27, 5.4, '#5fbf7a', -0.4], [31.8, 9.5, '#f2a03a', 0.3], [-27, 5.6, '#ef7fa6', 0.1]];
/** the beach sets (two deck chairs under a parasol): x, z, turn (their open side to the sea) */
export const CHAIRS: [number, number, number][] = [[21.4, 8.9, Math.PI + 0.2], [25.4, 8.7, Math.PI - 0.25], [-23.2, 10.1, Math.PI + 0.1]];

/** libPieces false: the story draws the Blender library pieces itself (placements.ts = places.ts SEASIDE_LIB, kit-docs 41) */
/** children: a story's own Meshy pieces (`<Meshy k=...>` needs the models' context) */
export const Seaside: React.FC<{st: SeasideState; cam: THREE.Vector3; lib?: BlendLibrary | null; libPieces?: boolean; children?: React.ReactNode}> = ({st, cam, lib = null, libPieces = true, children}) => {
  const {t, storm = 0, sky = 'day', sun} = st, level = tideAt(st.tide), wz = waterlineZ(level), calm = storm < 0.3;
  const fillT = useMemo(() => new THREE.Object3D(), []);
  const coach = st.coach === undefined ? {p: COACH_HOME, rotY: Math.PI} : st.coach;
  /** the coach floats a hand's breadth when the tide is over its axles */
  const coachBob = coach && level > coach.p[1] + 1.0 ? 0.04 * Math.sin(t * 1.3) : 0;
  return (<SeasideModels lib={lib}>
    <SeasideSky t={t} sky={sky} sun={sun} cam={cam} squall={storm} />
    {st.fill && <><primitive object={fillT} position={st.fill.at} /><directionalLight target={fillT} position={st.fill.from} intensity={st.fill.k} color="#fff2dc" /></>}
    <Sea t={t} level={level} storm={storm} clear={st.clearSea ?? true} />
    <Breakers t={t} level={level} k={storm} x={-4} />
    <Beach /><Cliffs t={t} /><Promenade t={t} /><Pier t={t} /><Huts /><Rails />
    {/* two bathing machines wheeled down to the water */}
    <BathingHut p={[16, groundY(0.8) + 0.02, 0.8]} v={3} rotY={0.1} /><BathingHut p={[MACHINE_1.x, groundY(MACHINE_1.z) + 0.02, MACHINE_1.z]} v={1} rotY={MACHINE_1.rotY} />
    {/* the head of the rails: ticket hut, posters, flags */}
    <TicketHut p={[4.2, 0, 11.4]} rotY={-Math.PI / 2} t={t} />
    <Hoarding p={[13.35, PROM_Y, BEACH_Z1 + 3.6]} rotY={Math.PI} lines={['DADDY', 'LONG', 'LEGS']} s={0.9} />
    <Hoarding p={[-9.5, 0, 12.8]} rotY={Math.PI} lines={['TO THE SEA', 'TRAIN DAILY']} bg="#8fd8c4" />
    {[[-5, 13.4], [5, 13.4]].map(([x, z], i) => <PierFlag key={'rf' + i} p={[x, 0, z]} t={t + i * 0.7} col={i ? '#3f9fd8' : '#f4d24a'} h={3.4} s={1.2} />)}
    {/* boats: pulled up on the shingle, and afloat off the beach */}
    {BOATS.map(([x, z, , r], i) => <Rowboat key={'b' + i} p={[x, 0, z]} rotY={r} v={i} t={t} />)}
    {[-17, -24, 21, 36].map((x, i) => <Rowboat key={'a' + i} p={[x, level, wz - 5 - 3 * (i % 2)]} rotY={0.6 + i} v={i + 1} t={t * (1 + storm)} afloat />)}
    <FishingGear p={[-17, 0, 10]} t={t} /><FishingGear p={[30, 0, 10.4]} rotY={0.5} t={t} />
    {CHAIRS.map(([x, z, r], i) => <BeachSet key={'d' + i} p={[x, 0, z]} rotY={r} v={i} />)}
    {/* library pieces: benches and a stall on the promenade, crates, barrels and rope by the boats */}
    {libPieces && <>
    {[-22, -2, 24].map((x, i) => <BlendModel key={'bn' + i} name="bench21" p={[x, PROM_Y, BEACH_Z1 + 2.2]} rotY={Math.PI} />)}
    <BlendModel name="stall21" p={[-12, PROM_Y, BEACH_Z1 + 5.4]} rotY={Math.PI} /><BlendModel name="stall21" p={[25, PROM_Y, BEACH_Z1 + 5.6]} rotY={Math.PI + 0.15} />
    {[[-22.6, 7.2], [-23.4, 6.4], [28.4, 6.6]].map(([x, z], i) => <BlendModel key={'cr' + i} name="crate21" p={[x, 0, z]} rotY={i * 0.7} shade={[1, 1]} />)}
    {[[-25.8, 9.2], [29.6, 7.4]].map(([x, z], i) => <BlendModel key={'tb' + i} name="tar_barrel" p={[x, 0, z]} rotY={i} shade={[0.9, 0.9]} />)}
    <BlendModel name="rope_coil" p={[-19.6, 0, 7.6]} /><BlendModel name="rope_coil" p={[26.2, 0, 8.2]} rotY={1} />
    </>}
    {/* the life in the air and far out */}
    <SailBoats t={t} level={level} n={calm ? 6 : 2} />
    <Gulls at={[-4, 8, -8]} t={t} n={calm ? 6 : 3} r={9} /><Gulls at={[PIER_X, 11, -40]} t={t + 3} n={5} r={8} /><Gulls at={[CLIFF_X + 20, 9, -8]} t={t + 7} n={5} r={10} />
    {/* two gulls low over the shelf's rails (video 23's "covers the sand": nothing moved in the shelf shot) */}
    <Gulls at={[CLIFF_X + 12, SHELF_Y + 2.6, COAST_Z - 1]} t={t + 11} n={2} r={3} />
    <Birds area={[-120, 120, 34, -170]} t={t} n={7} size={0.9} col="#5a6478" seed={3} />
    {calm && <Kite from={[19.5, 1.1, 7.2]} t={t} />}
    {calm && <Kite from={[-19, PROM_Y + 1.1, BEACH_Z1 + 3]} t={t + 2} col="#ef7fa6" h={11} />}
    <Squall t={t} k={storm} cam={cam} />
    {/* the story's own things */}
    {st.train && <SeaTrain {...st.train} t={t} level={level} />}
    {coach && <BeachCoach p={coach.p} rotY={coach.rotY} sold={coach.sold} soldAge={coach.soldAge} t={t} bob={coachBob} />}
    {st.pipe && <Pipe p={st.pipe.p} rot={st.pipe.rot} t={t} />}
    {st.parasols?.map((q, i) => <Parasol key={'pa' + i} p={q.p} t={t + i} col={q.col} />)}
    {st.boards?.map((b, i) => <ABoard key={'ab' + i} p={b.p} rotY={b.rotY} lines={b.lines} ink={b.ink} />)}
    {st.loose?.wheel && <ShipWheel p={st.loose.wheel} rotY={st.loose.wheelYaw} />}
    {children}
  </SeasideModels>);
};
