// 21 set: the approved harbour world (harbour.tsx, as is) in the state of each moment (stage.ts harbourAt), plus the
// story pieces and the contact effects of the production table (props21.tsx, engine fx): dust off the wheels, the
// drops, the worm, the core and the bonk, the binocular view, spray, splinters, the loop and its rope, the weight,
// the sun rays, the foundry and the modern dock.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {Puff, StepDust, Chips, Sparks, Stars} from '../../engine/fx/fx';
import type {Stage} from './stage';
import {harbourAt, postK, eastPoint, eastTie, EAST_CLEATS, KARMA_CLEATS, deckY, rollGun, heapCount, coreAt, loopAt, railTie, shipAt, onDeck, polishHand, bakerHand, cartZ, popAt, MODERN_PHONES, phoneAt, heroApple, CANNON1_NECK, HERO_CAP, POST_T, youngSpot, youngHand, queueCoil, KARMA_QUEUE, BAKER_AT, BOW_BITT_H, LOOP_Y, LOOP_R, KEEPER, TWIST_SWAP} from './stage';
import {Harbour, Asset, CX, POSTX, SEA_Y, type ShipRig} from './harbour';
import {Gun, Heap, HEAP0, Worm, AppleCore, Loop, RopeCurve, sagPts, LaughLines, TensionLines, Glint, Loaf, Rag, Weight, Phone, BinoMask, StormWall, SunRays, Foundry, FOUNDRY, HitLines, GroundPuffs, WaveCrest, TinyShips, LightningFork, ModernPost, Car, textMat, RainNear, FloatPost, Rope21} from './props21';
import {CAM_PATH} from './takes';
import {C, R, seg, sm, lerp, stormAt, inFoundry, isModern} from './cues';

type V3 = [number, number, number];
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '21_upside_down_cannon/voice.wav', bed: null};
export const useSetData = () => null;
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
/** the ship's masts, yards and half-spans (public/models/kits/harbour21/manifest.json), as in the look sheet */
export const RIG: ShipRig = {masts: [
  {x: 7.80, yards: [7.71, 16.40, 16.79, 20.74], w: [7.33, 5.35, 3.33, 2.38], top: 23.11},
  {x: -1.09, yards: [8.26, 19.72, 20.23, 25.45], w: [9.45, 6.89, 4.30, 3.08], top: 30.14},
  {x: -10.81, yards: [10.59, 18.95], w: [5.88, 4.19], top: 22.28}]};

/** hook: the wheels' dust, the gouge the cart leaves, the drop into the hole */
const HookFx: React.FC<{t: number; cam: THREE.Vector3}> = ({t, cam}) => (<>
  <StepDust at={(te) => [16.3 + (Math.round(te * 10) % 2 ? 0.85 : -0.85), 0.05, cartZ(te) + 0.55]} t={t} from={0} to={1.2} every={0.09} size={0.12} n={3} life={0.4} seed={4} />
  <GroundPuffs p={[CX[0], 0.02, 1.0]} age={t - C.down0} r={0.4} />
  <HitLines p={[CX[0], 0.25, 1.0]} age={t - C.down0} cam={cam} size={0.35} />
  <Chips p={[CX[0], 0.05, 1.0]} age={t - C.down0} n={9} col="#9a8f7e" size={0.07} speed={2.0} life={1.6} seed={3} />
</>);
/** the gouge and wheel tracks behind the cart (S18: drag marks stay where the cart has been) */
const Gouge: React.FC<{t: number}> = ({t}) => { const z1 = cartZ(Math.min(t, 1.25)) + 1.5, z0 = 12.4, len = z0 - z1; if (len <= 0.05) return null;
  return (<group userData={{inkOff: true}}>{[-0.85, 0, 0.85].map((dx) => <mesh key={dx} position={[16.3 + dx, 0.012, z1 + len / 2]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[dx ? 0.09 : 0.16, len]} /><meshBasicMaterial color={dx ? '#6e6456' : '#4a3a2c'} transparent opacity={dx ? 0.45 : 0.7} depthWrite={false} /></mesh>)}</group>); };

/** again: the second gun's drop (dust, jumping setts) and the four pops */
const AgainFx: React.FC<{t: number; cam: THREE.Vector3}> = ({t, cam}) => (<>
  <GroundPuffs p={[CX[1], 0.02, 1.0]} age={t - C.another} />
  <HitLines p={[CX[1], 0.3, 1.0]} age={t - C.another} cam={cam} size={0.35} />
  <Chips p={[CX[1], 0.05, 1.0]} age={t - C.another} n={8} col="#9a8f7e" size={0.07} speed={2.0} life={1.4} seed={13} />
  {[0, 1, 2, 3].map((i) => { const t0 = [C.four, C.nose, C.all, C.way][i]; return <React.Fragment key={i}>
    <GroundPuffs p={[CX[i + 2], 0.02, 1.0]} age={t - t0} r={0.5} n={7} k={2} />
    {popAt(i, t) > 0 && popAt(i, t) < 1 && <Puff p={[CX[i + 2], 1.6, 1.0]} age={0.05} n={3} size={0.2} life={0.3} col="smoke" seed={30 + i} />}
  </React.Fragment>; })}
</>);

/** the storm's contacts: the wave crest on the slam, splinters, setts and a splash off each post, spray at the bow
 *  on "dead", the rope's puff; warm lantern pools; a cold lightning rim on each hit word */
const StormFx: React.FC<{t: number; cam: THREE.Vector3; flash: number; s: number}> = ({t, cam, flash, s}) => { const sh = shipAt(t), bowZ = -8.2 + sh.dz;
  const wave = Math.max(Math.sin(Math.PI * seg(t, C.slam - 0.3, C.slam + 0.6)), 0.6 * Math.sin(Math.PI * seg(t, C.dock - 0.25, C.dock + 0.45)));
  const deck = onDeck(8.5, 5.0, 1.0, sh);
  return (<>
    <WaveCrest x0={12.5} x1={20} z={-0.95} k={wave} t={t} />
    <Chips p={[16.5, 0.3, -0.4]} age={t - C.slam} n={26} col="#f4f8ff" size={0.07} speed={4.5} dir={[0, 1.4, 0.6]} floor={0.02} life={0.9} seed={41} />
    {POSTX.map((x, i) => { const t0 = POST_T[i]; return <React.Fragment key={'p' + i}>
      <Chips p={[x, 0.1, 0.85]} age={t - t0 - 0.2} n={10} col="#a87a4a" size={0.03} speed={3} dir={[0, 1, -0.5]} life={1.5} seed={60 + i} />
      <Chips p={[x, 0.05, 0.85]} age={t - t0 - 0.2} n={8} col="#7e7a75" size={0.03} speed={2.6} life={1.5} seed={70 + i} />
      <Puff p={[x + 0.3, SEA_Y + 0.3, -1.2]} age={t - t0 - 0.35} n={7} size={0.6} col="steam" dir={[0, 1.6, 0]} life={0.7} seed={85 + i} alpha={0.6} />
      <HitLines p={[x, 0.9, 0.85]} age={t - t0 - 0.22} cam={cam} size={0.3} /></React.Fragment>; })}
    <Puff p={[19.2, SEA_Y + 0.6, bowZ + 3]} age={t - C.dead} n={9} size={0.7} col="steam" dir={[0.3, 1.5, 0.6]} life={0.9} seed={90} alpha={0.6} />
    <Puff p={[CANNON1_NECK[0], LOOP_Y, CANNON1_NECK[2] - LOOP_R]} age={t - C.snaps} n={7} size={0.25} col="smoke" life={0.6} seed={91} />
    <HitLines p={[CANNON1_NECK[0] + 0.3, CANNON1_NECK[1] + 0.25, CANNON1_NECK[2] + 0.3]} age={t - C.over} cam={cam} size={0.25} />
    {[[20.6, 2.3, 1.9], [30.0, 2.2, 1.9], [38.0, 2.2, 1.9], [deck[0], deck[1] + 2.2, deck[2]]].map((q, i) => <pointLight key={'l' + i} position={q as V3} color="#ffb347" intensity={(t > C.throws - 0.1 && t < C.snaps + 0.6 ? 3 : 7) * s} distance={4.5} decay={1.6} />)}
    {t > C.throws - 0.1 && t < C.snaps - 0.4 && <><RainNear c={[20.6, 1.5, 1.8]} t={t} k={s} cam={cam} /><pointLight position={[22.5, 4, 3.5]} color="#8fb0ff" intensity={10} distance={9} decay={1.4} /></>}
    <DriftPosts t={t} />
    {flash > 0.02 && <pointLight position={[16, 12, -18]} color="#cfdcff" intensity={90 * flash} distance={80} decay={1.2} />}
    {flash > 0.02 && <pointLight position={[34, 10, -12]} color="#cfdcff" intensity={60 * flash} distance={60} decay={1.2} />}
  </>); };

/** the loop: swung overhead in the wind-up, then in flight with its rope trailing back to the young sailor's hand */
const LoopFx: React.FC<{t: number}> = ({t}) => {
  if (t >= C.throws - 0.4 && t < C.throws) { const y = youngSpot(shipAt(t)), a = t * 12, h = youngHand(t);
    return (<>
      <Loop p={[h[0], h[1] - 0.24, h[2]]} r={0.22} rx={0.3 * Math.sin(a)} rz={0.4} t={t} />
      <RopeCurve pts={sagPts([h[0], h[1] - 0.46, h[2]], [y[0] + 0.5, y[1] + 0.12, y[2] - 0.3], 0.25, 10)} />
      <pointLight position={[y[0] + 0.7, y[1] + 1.6, y[2] + 0.9]} color="#ffb347" intensity={4} distance={3} decay={1.5} />
    </>); }
  const lp = loopAt(t); if (!lp || t >= R.karma) return null;
  const flying = t < C.over, a = flying ? lp.hand : railTie(shipAt(t));
  return (<>
    <Loop p={lp.p} r={lp.r} rx={lp.rx} rz={lp.rz} t={t} wob={flying ? 1 : 0} />
    {flying && <RopeCurve pts={[a, [a[0] + 0.25, a[1] - 0.15, a[2] + 0.45], [(a[0] + lp.p[0]) / 2 + 0.2, Math.min(a[1], lp.p[1]) - 0.6, (a[2] + lp.p[2]) / 2], [lp.p[0], lp.p[1] - 0.1, lp.p[2] - 0.3]]} />}
  </>); };

/** the binocular view: the mask on the lens, the far ships, the storm wall racing in, a lightning fork on "hits" */
const BinoFx: React.FC<{t: number; flash: number}> = ({t, flash}) => { const on = sm(seg(t, C.hits - 0.02, C.hits + 0.1)) * (1 - sm(seg(t, C.waves - 0.22, C.waves - 0.12)));
  const c = CAM_PATH(t), u = sm(seg(t, C.hits - 0.2, C.waves)), d = 185 - 95 * u, yFront = 17.6 - d * lerp(0.055, 0.0, u), h = (yFront + 2) / 0.7;   // the bank's scalloped front climbs through the lenses as it races in
  const fork = Math.max(1 - seg(t, C.hits, C.hits + 0.18), 0) * (t >= C.hits ? 1 : 0) + Math.max(0, 1 - Math.abs(t - (C.hits + 0.55)) / 0.08);
  return (<>
    {t > R.storm && t < C.slam && <StormWall c={[72, SEA_Y, -36]} d={d} h={h} w={1400} flash={Math.max(flash, fork)} />}
    {on > 0 && <TinyShips t={t} />}
    {on > 0 && <mesh position={[72, 30, -36 - d - 8]} userData={{inkOff: true}}><planeGeometry args={[900, 140]} /><meshBasicMaterial color="#aeb9cc" fog={false} /></mesh>}
    {on > 0 && <LightningFork p={[66, 36, -150]} k={fork} seed={3} />}
    <BinoMask p={c.p} l={c.l} k={on} fov={c.fov} />
  </>); };

/** the people's head-tops that get laugh lines in the laugh and mock beats (the sailors, the captain, the crowd) */
const LAUGHERS = ['man', 'oldman', 'cop', 'banker'];
const MOCKERS = ['woman', 'kid', 'nurse', 'paperboy', 'mechanic', 'rancher', 'grandma', 'shopper', 'magee', 'teacher', 'elder', 'page'];

/** twist: where the heap lay, dark gun-shaped marks on the setts, one leftover cannonball */
const MARK = new THREE.MeshBasicMaterial({color: '#3e352c', transparent: true, opacity: 0.55, depthWrite: false});
const EmptyHeap: React.FC<{t: number}> = ({t}) => { const c: V3 = [HEAP0[0] + 0.4, 0.012, HEAP0[1] + 0.9], m = MARK;
  return (<group userData={{inkOff: true}}>
    {[[-0.5, -0.3, 0.3], [0.35, 0.15, 0.05], [-0.1, 0.6, 0.6]].map(([x, z, a], i) => <mesh key={i} material={m} position={[c[0] + x, c[1], c[2] + z]} rotation={[-Math.PI / 2, 0, a]}><capsuleGeometry args={[0.16, 1.9, 4, 12]} /></mesh>)}
    <mesh position={[c[0] + 0.6, 0.015, c[2] - 0.6]} rotation={[-Math.PI / 2, 0, 0.2]} material={textMat('0', '#ffffff', null)}><planeGeometry args={[0.5, 0.31]} /></mesh>
    <GroundPuffs p={[c[0], 0.02, c[2]]} age={t - C.out2 + 0.05} r={0.6} n={4} />
  </group>); };

/** fake/hold: the torn wooden posts bobbing behind the drifting ships on their ropes */
const DriftPosts: React.FC<{t: number}> = ({t}) => { if (t > C.throws - 0.5) return null; const sh = shipAt(t), boats = harbourAt(t * 30).boats, bow = railTie(sh), eb = eastPoint(sh, boats, 12, 4.4, -1);
  const lit = t > C.drift - 1.0 && t < R.hold + 0.3, fade = sm(seg(t, C.drift - 1.0, C.drift - 0.2));
  return (<>{lit && <pointLight position={[bow[0] - 0.5, bow[1] + 2.0, bow[2] + 1.5]} color="#ffb347" intensity={35} distance={14} decay={1.3} />}
    {lit && <pointLight position={[eb[0], eb[1] + 1.5, eb[2] + 1.0]} color="#ffb347" intensity={35} distance={14} decay={1.3} />}
    {lit && <pointLight position={[25, 9, -22]} color="#b9cbff" intensity={55 * fade} distance={50} decay={1.1} />}
    {lit && <pointLight position={[24, 14, 6]} color="#9fb8ff" intensity={170 * fade} distance={70} decay={1.1} />}
    {POSTX.map((_, i) => { if (postK(i, t) < 1.5 && t < C.drift - 0.4) return null;
    const a: V3 = i === 0 ? bow : eastTie(sh, boats, i - 1);
    const p: V3 = [a[0] + (i === 0 ? 2.2 : -1.2 - (i - 1) * 0.9), SEA_Y - 0.08, a[2] + 1.3 + (i - 1) * 0.4];   // trailing beside the hull, out at sea
    return <React.Fragment key={i}><FloatPost p={p} t={t} seed={i * 1.7} /><Rope21 a={a} b={[p[0], p[1] + 0.12, p[2]]} sag={1.3} /></React.Fragment>; })}</>); };

/** the iron bollards the lines are made fast to (iron grey, a knot of rope round the top): on the main ship's bow (a
 *  tall bitt, its knot above the rail), the east ship's side, the karma rails; each shown only while a line is on it */
const Cleat: React.FC<{p: V3; h?: number}> = ({p, h = 0.42}) => (<group position={[p[0], p[1] - h, p[2]]} userData={{inkHero: true}}>
  <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.07, 0.09, h, 14]} /><meshLambertMaterial color="#5d626b" /></mesh>
  <mesh position={[0, h - 0.01, 0]}><cylinderGeometry args={[0.1, 0.1, 0.04, 14]} /><meshLambertMaterial color="#5d626b" /></mesh>
  <Loop p={[0, h - 0.08, 0]} r={0.1} rx={Math.PI / 2} rz={0} wob={0} />
  <Loop p={[0, h - 0.15, 0]} r={0.1} rx={Math.PI / 2} rz={0.2} wob={0} />
</group>);
const Cleats: React.FC<{t: number}> = ({t}) => { if (isModern(t) || inFoundry(t)) return null; const sh = shipAt(t), boats = harbourAt(t * 30).boats;
  return (<>{t >= R.laugh - 0.3 && t < R.karma && <Cleat p={railTie(sh)} h={BOW_BITT_H} />}
    {t >= R.laugh - 0.3 && t < C.throws - 0.5 && EAST_CLEATS.map((_, i) => <Cleat key={'e' + i} p={eastTie(sh, boats, i)} />)}
    {t >= R.karma - 0.3 && t < R.twist + 0.5 && KARMA_CLEATS.map(([mx, mz], i) => <Cleat key={'k' + i} p={onDeck(mx, deckY(mx) + 0.42, mz, sh)} />)}</>); };

export const SetBefore: React.FC<P> = ({f, cam, st}) => {
  const t = f / 30, hs = harbourAt(f), s = stormAt(t), modern = isModern(t);
  if (inFoundry(t)) { const age = t - C.cast;
    return (<>
      <Foundry fill={seg(t, C.cast - 0.1, C.newPosts + 0.3)} pour={1} t={t} />
      {[0, 1, 2, 3, 4, 5].map((i) => <Sparks key={i} p={[FOUNDRY[0] - 0.45, 0.6, FOUNDRY[2] + 0.05]} age={(age + i * 0.15) % 0.9} n={18} size={0.7} life={0.45} seed={i + Math.floor((age + i * 0.15) / 0.9) * 7} />)}
    </>); }
  const core = coreAt(t), roll = rollGun(t), mockView = t >= R.mock && t < R.worse;
  const bite = t >= C.kcannons, toss = t - C.kcannons;
  return (<>
    <Harbour st={hs} rig={RIG} cam={cam} />
    {!modern && !mockView && !(t >= C.another + 0.2 && t < R.mock) && !(t >= R.karma && t < TWIST_SWAP) && <Heap n={heapCount(t)} />}
    {t >= TWIST_SWAP && t < C.cast && <EmptyHeap t={t} />}
    {roll && <Gun g={roll} />}
    <Cleats t={t} />
    {t >= R.storm - 0.3 && t < C.waves && <pointLight position={[KEEPER[0] + 1.2, KEEPER[1] + 1.7, KEEPER[2] - 1.2]} color="#ffcf8a" intensity={18} distance={6} decay={1.4} />}
    {!modern && t < R.twist && <Gouge t={t} />}
    {t < R.laugh + 0.5 && <HookFx t={t} cam={cam} />}
    {t >= R.again - 0.2 && t < R.mock + 1 && <AgainFx t={t} cam={cam} />}
    {/* 4: the worm looks up the iron */}
    {t >= R.laugh && t < R.again && <Worm p={[20.18, 0, 1.36]} up={sm(seg(t, C.worm - 0.14, C.worm + 0.06)) * (1 - sm(seg(t, R.again - 0.3, R.again - 0.15)))} look={sm(seg(t, C.worm + 0.12, C.worm + 0.35))} t={t} />}
    {t >= R.laugh && t < R.again && <GroundPuffs p={[20.18, 0.01, 1.36]} age={t - C.worm + 0.14} r={0.1} n={6} />}
    {/* 8: the loaf salute (only once the baker has reached his spot) */}
    {t >= BAKER_AT && t < R.worse && (() => { const h = bakerHand(t); return <Loaf p={h.p} d={h.d} />; })()}
    {t >= R.mock && t < R.worse && <Glint p={(() => { const h = bakerHand(t); return [h.p[0] + h.d[0] * 0.7, h.p[1] + h.d[1] * 0.7, h.p[2] + h.d[2] * 0.7] as V3; })()} cam={cam} k={sm(seg(t, C.genius + 0.05, C.genius + 0.25)) * (1 - seg(t, C.genius + 0.6, C.genius + 0.9))} t={t} />}
    {/* 9: the rag and the gleam; he goes back to it after the bonk */}
    {t >= R.worse && t < R.storm && (t < C.him - 0.06 || t > C.him + 0.74) && <Rag p={polishHand(t)} t={t} />}
    {t >= R.worse && t < R.storm && <Glint p={[19.86, 1.06, 1.24]} cam={cam} k={sm(seg(t, C.polishes + 0.5, C.polishes + 1.0)) * (1 - seg(t, C.captains - 0.5, C.captains - 0.2))} t={t} />}
    {/* 10: the core (in his hand from "captains"), the bonk */}
    {core && <AppleCore p={core.p} spin={core.spin} />}
    <HitLines p={[HERO_CAP[0], HERO_CAP[1] + 0.05, HERO_CAP[2]]} age={t - C.him + 0.06} cam={cam} size={0.3} />
    {t < R.storm && <Stars p={[HERO_CAP[0], HERO_CAP[1] - 0.22, HERO_CAP[2]]} age={t - C.him + 0.06} cam={cam} dur={0.5} n={3} r={0.2} />}
    {/* laugh lines on the laughers (3, 7) */}
    {((t >= C.sailors && t < C.worm - 0.2) || (t >= C.now + 0.6 && t < C.genius - 0.1)) && st.people.filter((p) => LAUGHERS.includes(p.who) || (t >= R.mock && MOCKERS.includes(p.who))).map((p, i) =>
      <LaughLines key={i} p={[p.p[0], p.p[1] + 1.12, p.p[2]]} cam={cam} t={t + i} />)}
    {/* 11-12: binocular view; the storm's contacts and lights */}
    {t >= R.storm && t < C.slam && <BinoFx t={t} flash={hs.flash} />}
    {s > 0.05 && <StormFx t={t} cam={cam} flash={hs.flash} s={s} />}
    {/* 15-18: the loop, the tension lines on the taut rope */}
    <LoopFx t={t} />
    {t >= C.snaps - 0.05 && t < R.karma && <TensionLines a={[CANNON1_NECK[0], LOOP_Y, CANNON1_NECK[2] - LOOP_R]} b={railTie(shipAt(t))} t={t} k={1 - seg(t, C.snaps + 0.05, C.snaps + 0.3)} />}
    {t >= R.hold && t < R.karma && <pointLight position={[20.7, 2.0, 2.0]} color="#ffb347" intensity={(t > C.throws - 0.1 && t < C.snaps + 0.6 ? 2 : 6) * Math.max(s, 0.2)} distance={4} decay={1.5} />}
    {t >= R.karma && t < TWIST_SWAP && <pointLight position={[20.3, 1.6, 0.1]} color="#ffb36b" intensity={3} distance={3} decay={1.5} />}
    {/* 19-21: the sun breaks through; the weight hung on the rope */}
    {t >= C.see - 0.3 && t < C.half + 0.4 && <SunRays k={sm(seg(t, C.see - 0.2, C.see + 0.2)) * (1 - seg(t, C.half, C.half + 0.3))} at={[20, 40, -14]} />}
    {t >= R.turn && t < R.karma && <Weight p={[CX[0], 1.17 + 0.6 * (1 - Math.min(1, (t - C.rock + 0.12) / 0.12)), 1.0]} k={(t - C.rock + 0.12) / 0.12} />}
    {t >= R.turn && t < R.karma && <HitLines p={[CX[0], 1.25, 1.0]} age={t - C.rock} cam={cam} size={0.35} />}
    {/* 22-23: the captains' coils; his apple, bitten on "cannons" and tossed */}
    {t >= R.karma && t < TWIST_SWAP && KARMA_QUEUE.map((q, i) => <Asset key={i} file="rope" p={[q.p[0] + 0.4, 0, q.p[2] + 0.35]} rotY={i} s={0.8} />)}
    {t >= C.tying + 0.2 && t < TWIST_SWAP && <Loop p={[CX[0], LOOP_Y, 1.0]} r={LOOP_R} rx={Math.PI / 2} rz={0} wob={0} />}
    {t >= R.karma && t < TWIST_SWAP && !bite && <AppleCore p={heroApple} spin={0} whole s={1} />}
    {t >= R.karma && t < TWIST_SWAP && bite && toss < 0.9 && <AppleCore p={[heroApple[0] + 1.6 * toss, heroApple[1] + 0.5 + 2.4 * toss - 4.9 * toss * toss, heroApple[2] + 0.8 * toss]} spin={toss * 12} />}
    {/* 27-28: the modern dock: the post painted and lit, a parked car, a bicycle and phones out of the top view */}
    {modern && POSTX.map((x) => <ModernPost key={x} p={[x, 0, 0.85]} />)}
    {modern && <Car p={[31.2, 0, 3.6]} rotY={0.15} col="#e3242b" />}
    {/* no bicycle: it sat inside the top-down frame of the last shot */}
    {modern && <Loop p={[POSTX[0], 0.68, 0.85]} r={0.31} rx={Math.PI / 2} rz={0} wob={0} />}
    {t >= C.newPosts && <Gun g={{p: [POSTX[0] - 1.1, 0, 0.9], rotY: 0, rotZ: 0}} />}
    {modern && MODERN_PHONES.map((m, i) => <Phone key={i} p={phoneAt(i)} rotY={m.face + Math.PI} />)}
    {/* the deck: the young sailor's coil before he throws */}
    {t >= R.hold && t < C.throws && (() => { const y = youngSpot(shipAt(t)); return <Asset file="rope" p={[y[0] + 0.5, y[1], y[2] - 0.3]} s={0.8} />; })()}
  </>);
};
const bumpK = (t: number, c: number) => t < c ? 0 : Math.exp(-(t - c) * 3);
export const SetAfter: React.FC<P> = () => null;
