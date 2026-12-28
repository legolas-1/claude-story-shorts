// LOOK: premium light / colour / atmosphere preset (see review_premium/PREMIUM_REPORT.md for v5 and review_look/LOOK_GUIDE.md for v4).
// Everything that sets the "look" of the short lives here so it can be ported to other videos as one file:
// lighting rig, toon ramp, fog/haze, sky, palette harmonisation, character tint, post (bloom, grade, vignette, grain, DOF).
import * as THREE from 'three';
import {getInputProps} from 'remotion';
import type {GradeParams} from './ink';
import {patchToon, type ColourOpts} from './premium';
import {TOD} from '@story/look';
import * as STORY_LOOK from '@story/look';
import {SZ_ON} from './sz';

/** A/B switch for look experiments: render with --props='{"exp":"noink+nobloom"}'. X('noink') is true for that render only. */
const _exp = (() => { try { return typeof window === 'undefined' ? '' : String((getInputProps() as any)?.exp ?? ''); } catch { return ''; } })().split('+');   // no props outside the browser (gates)
export const X = (k: string) => _exp.includes(k);
export const XV = (k: string, def: number) => { const e = _exp.find((s) => s.startsWith(k + '=')); return e ? +e.slice(k.length + 1) : def; };

/** X('v4') renders the previous (v4) look for A/B comparisons; everything below falls back to the archived v4 values. */
export const V4 = X('v4');
/** X('v5') renders the v5 (premium, before Colour v2) look: one daylight setup, sepia-warm grade, no sky in the wides. */
export const V5 = V4 || X('v5');
/** X('v9') renders the look before LIGHT v10 (2026-12-11, kit-docs 19): even fill, warm shadows, white halos behind heads, light blur. */
export const V9 = V5 || X('v9');
/** SURFACES v11 (2026-12-12, kit-docs 25; the default since the user's OK that day): the ink line only on people and
 *  story things (userData.inkHero; the engine marks everything a story's SetAfter draws), the set told by materials
 *  painted without ink, a soft contact shade under standing things. exp 'nosurf' (or v9) renders the line on everything. */
export const SURF = !(V9 || X('nosurf'));
/** GRADE v12 (2026-12-13, kit-docs 27 fixes 1-2; opt-in): a white point (gain 1 / 0.94 after tone mapping, curve top 1.0)
 *  and no added saturation (grade sat about [0.80, 1.10, 0.85], vibrance 0.12, accent gain 1.0, neutral black point and
 *  AO). On when the story's look.ts exports GRADE_V12 = true, or with exp 'g12'; exp 'nog12' renders the old grade. */
/** BLUR v12 (2026-12-13, kit-docs 28; opt-in): the zebra Short's light blur instead of the reference Shorts blur of LIGHT v10.
 *  Background blur at about a sixth (cInfScale 2.0 -> 0.3: MS 5 px, FS 3.6 px at infinity), the focus slab thicker (far blur
 *  from 1.3 x the focus distance, so a second person up to 30 % deeper stays sharp), no disc over 8 px, no whip motion blur.
 *  On when the story's look.ts exports BLUR_V12 = true, or with exp 'b12'; exp 'nob12' renders the LIGHT v10 blur. */
export const B12 = ((STORY_LOOK as unknown as {BLUR_V12?: boolean}).BLUR_V12 === true || X('b12')) && !X('nob12') && !V9;
/** SEAT v12 (2026-12-13, kit-docs 28 rule 6; opt-in): every person stands on a hard dark ellipse about 1.4 body widths
 *  across (the zebra Short: luma 0.05 on a plank at 0.74), on top of the soft contact patch. On when the story's look.ts
 *  exports SEAT_V12 = true, or with exp 's12'; exp 'nos12' leaves only the soft patch. */
export const S12 = ((STORY_LOOK as unknown as {SEAT_V12?: boolean}).SEAT_V12 === true || X('s12')) && !X('nos12') && !V9;
export const G12 = ((STORY_LOOK as unknown as {GRADE_V12?: boolean}).GRADE_V12 === true || X('g12')) && !X('nog12') && !V9;
/** opt-in story export CARD_INK (the reference Shorts study, change 5): the card cast's ink (line, limbs, hands, face lines);
 *  null = the card's own #1b1412 */
export const CARD_INK: string | null = (STORY_LOOK as unknown as {CARD_INK?: string | null}).CARD_INK ?? null;
const STORY13 = STORY_LOOK as unknown as {BODY_V13?: boolean; SKY_V13?: boolean; HAZE_V13?: boolean; METAL_V13?: boolean; SHADE_V13?: boolean; HEAD_COOL_V13?: boolean};
/** v13 flags (2026-12-14, kit-docs 29; all opt-in, on when the story's look.ts exports the named flag or with the exp key;
 *  the 'no' exp key renders the old look):
 *  BODY13   BODY_V13, exp body13 / nobody13: costumes turn from a warm lit side to a cool shade side (about 0.45) with a
 *           pale sheen band inside the lit edge, worked out in the card shader (faceLight.ts kind 'body')
 *  SKY13    SKY_V13, exp sky13 / nosky13: the painted sky (paint.ts paintedSky: deep gradient, soft three-tone clouds)
 *  HAZE13   HAZE_V13, exp haze13 / nohaze13: the far background in haze (skyline repaint, calm poplars, far town haze,
 *           fog to the new horizon colour)
 *  METAL13  METAL_V13, exp metal13 / nometal13: lookMetal, a painted sky-and-ground matcap for metal and paint in patchToon
 *  SHADE13  SHADE_V13, exp shade13 / noshade13: two-tone hats with a hard edge (and the hero's one gloss arc)
 *  HEADCOOL HEAD_COOL_V13, exp fcool / nofcool: the head's shade side blue-grey (#8da3cc) instead of warm neutral */
const F13 = (k: keyof typeof STORY13, e: string) => (STORY13[k] === true || X(e)) && !X('no' + e) && !V9;
export const BODY13 = F13('BODY_V13', 'body13'), SKY13 = F13('SKY_V13', 'sky13'), HAZE13 = F13('HAZE_V13', 'haze13');
export const METAL13 = F13('METAL_V13', 'metal13'), SHADE13 = F13('SHADE_V13', 'shade13'), HEADCOOL = F13('HEAD_COOL_V13', 'fcool');
/** v14 hybrid (2026-12-14, kit-docs 30): Blender makes the objects and the cast's bodies, three.js does the rest.
 *  BLIB    story BLENDER_LIB = true, exp blib / noblib: the kits draw the Blender library GLBs (public/models/blender,
 *          index.json) with their baked colour, normal and gloss maps, in place of their three.js shapes
 *  BODYGLB story BODY_GLB = true, exp bodyglb / nobodyglb: the cast's coats, arms, legs, feet and hats from Blender
 *          GLBs under the three.js head card (face, expressions, hand cards and the rig unchanged) */
const STORY14 = STORY_LOOK as unknown as {BLENDER_LIB?: boolean; BODY_GLB?: boolean};
export const BLIB = (STORY14.BLENDER_LIB === true || X('blib')) && !X('noblib') && !V9;
export const BODYGLB = (STORY14.BODY_GLB === true || X('bodyglb')) && !X('nobodyglb') && !V9;
/** CHAR v14 (2026-12-14, kit-docs 29 Part 7, the ski-plane commander reference): story CHAR_V14 = true, exp char14 /
 *  nochar14. Heads lit like a ball (warm cream lit side, blue-grey shade side, soft terminator, a thin rim on the shade
 *  edge; replaces HEAD_COOL_V13), bolder faces (thick brows, heavy lids, bigger eyes, a filled outlined moustache, bolder
 *  mouths, one even head outline), the body an egg shaded like the head with the costume drawn on it (lapels, belts,
 *  braid, buttons as ink and flat colour), thick ink arms with small hands, hats sat higher, a little more blur behind
 *  people */
export const CHAR14 = ((STORY_LOOK as unknown as {CHAR_V14?: boolean}).CHAR_V14 === true || X('char14')) && !X('nochar14') && !V9;
/** SHADE v13: the one character whose hat gets the gloss arc (story HERO_HAT_V13, e.g. 'murat') */
export const HERO_HAT13: string | undefined = SHADE13 ? (STORY_LOOK as unknown as {HERO_HAT_V13?: string}).HERO_HAT_V13 : undefined;
/** kit-docs 29 Part 3: the haze colour HAZE v13 fogs and hazes the far set toward - the painted sky's horizon, greyed
 *  (the grade adds saturation: at the sky's own horizon blue the far layer measured sat 0.35 to 0.43, target 0.15) */
export const HORIZON13 = '#b0bfcd';

/** time of day / light setup per story beat (todAt): day street, golden-hour street (later beats), practical-lit workshop interior */
/** indoor (ENGINE v1.1): daylight interior (the grocery) - day rig, calmer colour so teal/blue tiles and shelves do not clip */
export type Tod = 'day' | 'golden' | 'workshop' | 'indoor';

/** soft 5-step toon ramp (linear filtered): deep, slightly cool core shadow -> clean white. Replaces v3 `ramp` (0.47/0.75/1.0 nearest). */
export const LOOK_RAMP = (() => {
  const d = new Uint8Array([
    74, 76, 102, 255,     // core shadow side: ~0.30 of the key, violet-blue bias
    128, 128, 150, 255,
    198, 196, 204, 255,
    240, 238, 238, 255,
    255, 255, 255, 255,
  ]);
  const t = new THREE.DataTexture(d, 5, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

/** lighting rig per time of day. Intensities are three.js physical units as used by the scene (MeshToon). */
const DAY_V4 = {
  sun: '#fff0da', sunI: 4.6, sunOff: [8, 9, 7] as [number, number, number],   // 3/4 side-front, ~40 deg elevation
  skyFill: '#9dbef2', groundFill: '#c9a983', hemiI: 0.8,   // open-sky fill: makes cast shadows blue-violet
  amb: '#c9cfe6', ambI: 0.12,
  rim: '#d8e8ff', rimI: 0.9,                                    // back/rim from the far side of the street
  bounce: '#ffc890', bounceI: 0.28,                             // warm ground bounce
  shadowRadius: XV('shr', 12),
};
/** PREMIUM day rig (review_premium/PREMIUM_REPORT.md): ~38 deg sun whose shadows cover the whole visible street (LOOK_PREM.shadow),
 *  exposure +0.5 stop to pay for the new shadow area / AO, plum (not sky-blue) fill so cast shadows land on RC's plum (a+, b-) */
const DAY_PREM = {
  sun: '#fff0da', sunI: 6.4, sunOff: [8, 8.2, 7.8] as [number, number, number],
  skyFill: '#c2bcc8', groundFill: '#d6aa8a', hemiI: 1.57,   // muted plum: neutral surfaces in shade land on C* ~12 like RC (#322632 / #2e2539), not saturated violet
  amb: '#c9c2cf', ambI: 0.235,
  rim: '#e4e2ee', rimI: 0.9,   // rim has no shadow map and the toon ramp floor is 0.3, so it also fills every shadow: kept neutral and weaker
  bounce: '#ffc890', bounceI: 0.39,
  shadowRadius: XV('shr', 12),
};
/** COLOUR v2 day rig (review_look/LOOK_GUIDE.md "Colour v2"): sun a touch less yellow (lit neutrals were b* +19 vs RC +7.5), fill bluer-violet
 *  so shadows land cool (RC day shadows b* -4..-13, a* +17), ground fill / bounce less orange (they tinted every shadow and the whole frame sepia) */
const DAY_C2 = {
  sun: '#fff3e2', sunI: 6.4 * XV('sun2', 0.88),   /* v20: day sun -12 % */ sunOff: [8, 8.2, 7.8] as [number, number, number],
  skyFill: '#b4b8dc', groundFill: '#c8ae9a', hemiI: 1.57,
  amb: '#c0c2dc', ambI: 0.235,
  rim: '#e4e6f4', rimI: 0.9,
  bounce: '#ffd8b0', bounceI: 0.3,
  shadowRadius: XV('shr', 12),
};
/** LIGHT v10 day rig (kit-docs 19, measured against the reference Shorts every frame): same warm sun, ~30 % less open fill so the world
 *  sits darker than the white heads and light falls off, fill and ambient bluer so shadows go cool (ours were warm: R-B +0.2 in
 *  the darks vs Ricks -0.1..+0.12), weaker and less orange floor bounce (it tinted every shadow). */
const DAY_10 = {...DAY_C2, skyFill: '#a6b2e6', groundFill: '#aaa2a6', hemiI: 1.57 * XV('fill10', 0.7), amb: '#aeb8e2', ambI: 0.235 * XV('fill10', 0.7),
  bounce: '#ffe6cc', bounceI: 0.16};
const GOLDEN_V4 = {
  sun: '#ffc27a', sunI: 3.6, sunOff: [12, 4.5, -6] as [number, number, number],    // low, from behind-side: long shadows + rim
  skyFill: '#8f9ee0', groundFill: '#d49a6a', hemiI: 1.15,
  amb: '#b8a8d8', ambI: 0.14,
  rim: '#ffd0a0', rimI: 1.3,
  bounce: '#ffb070', bounceI: 0.35,
  shadowRadius: XV('shr', 12),
};
/** COLOUR v2 golden hour (story beats from "But then something strange happened", 39.72 s): low (~20 deg) orange sun raking down the street
 *  from the camera side, lavender sky fill so shadows go violet-blue (RC golden: warm 70 %, shadow a* +19 / b* -6), premium exposure */
const GOLDEN_C2 = {
  sun: '#ffb46c', sunI: 6.0, sunOff: [12, 5, 4.5] as [number, number, number],   // v20: deeper orange sun, less pastel fill (was #ffc690 6.6 / #b0b0d8 1.6)
  skyFill: '#9a9ccc', groundFill: '#c89478', hemiI: 1.35,
  amb: '#b8a6cc', ambI: 0.18,
  rim: '#ffd6b0', rimI: 0.8,
  bounce: '#ffb880', bounceI: 0.34,
  shadowRadius: XV('shr', 12),
};
/** LIGHT v10 golden: less lavender fill so the low orange sun reads against deep violet shadows */
const GOLDEN_10 = {...GOLDEN_C2, skyFill: '#8a8ed0', hemiI: 1.35 * XV('fill10', 0.75), ambI: 0.18 * XV('fill10', 0.75)};
const DAY_NOW = V4 ? DAY_V4 : V5 ? DAY_PREM : V9 ? DAY_C2 : DAY_10;
export const LOOK_LIGHT = {
  day: DAY_NOW,
  golden: V5 ? GOLDEN_V4 : V9 ? GOLDEN_C2 : GOLDEN_10,
  indoor: DAY_NOW,
  workshop: DAY_NOW,   // interior scaling + practical lamp: LOOK_PREM.interior (Cart.tsx Lights)
};

/** atmospheric perspective: pale blue haze (day) / peach-lavender haze (golden). fog is linear near..far (m).
 *  Colour v2: haze starts closer and is bluer so the far end of the street, towers and skyline recede (scale instead of a miniature) */
export const LOOK_FOG = V5 ? {
  day: {color: '#c3d6ec', near: 26, far: 175}, golden: {color: '#f2c6a8', near: 22, far: 150}, workshop: {color: '#c3d6ec', near: 26, far: 175},
} : {
  day: {color: '#bcd2ee', near: 16, far: 120}, golden: {color: '#e8b49c', near: 30, far: 170}, workshop: {color: '#bcd2ee', near: 26, far: 175},   // v20: golden haze pushed back (was near 16 far 115 -> milky pastel street)
};

/** painted sky gradient stops (top -> bottom of the sky cylinder; the horizon sits at ~0.86) + distant skyline haze colours.
 *  Colour v2: deeper, cleaner blue zenith, brighter haze band at the horizon, skyline layers in blue haze; golden = lavender -> peach glow */
type Sky = {stops: [number, string][]; cap: string; skyline: [string, string]; cloud: string; cloudShade: string; glow?: [number, string]};
const SKY_V5: Sky = {
  stops: [[0, '#3c7fd6'], [0.42, '#7fb2e8'], [0.74, '#c9dff2'], [0.9, '#e9eef2'], [1, '#f6ead8']],
  cap: '#3c7fd6',
  skyline: ['rgba(150,172,206,.55)', 'rgba(132,150,190,.62)'],
  cloud: 'rgba(255,255,255,.95)', cloudShade: 'rgba(170,182,220,.45)',
};
// @ts-ignore  indoor is added below
export const LOOK_SKY: Record<Tod, Sky> = V5 ? {day: SKY_V5, golden: SKY_V5, workshop: SKY_V5} : {
  day: {stops: [[0, '#2f6fd0'], [0.4, '#5f9ae2'], [0.7, '#a9cdf0'], [0.84, '#d8e8f6'], [0.9, '#e8eff4'], [1, '#dfe6ee']], cap: '#2f6fd0',
    skyline: ['rgba(158,184,222,.75)', 'rgba(138,164,208,.8)'], cloud: 'rgba(255,255,255,.96)', cloudShade: 'rgba(160,178,222,.5)'},
  golden: {stops: [[0, '#3f52b0'], [0.38, '#7a74c0'], [0.62, '#d08aa4'], [0.78, '#f6a070'], [0.88, '#ffc884'], [1, '#eaa888']], cap: '#4f62b8',
    skyline: ['rgba(186,128,150,.55)', 'rgba(150,104,140,.62)'], cloud: 'rgba(255,214,186,.95)', cloudShade: 'rgba(196,128,150,.5)', glow: [0.86, 'rgba(255,226,170,.85)']},
  workshop: {} as Sky,
};
LOOK_SKY.workshop = LOOK_SKY.day;

/** characters are unlit painted billboards: give them the light colour, never a brown cast (heads must stay white). */
export const LOOK_CHAR_TINT: Record<Tod, string> = <any>{day: '#fffdf9', golden: V5 ? '#fff1e2' : '#fff2e6', workshop: V5 ? '#fffdf9' : '#fff6ec'};
/** soft halo behind characters (separates them from busy backgrounds, reads as rim) */
export const LOOK_HALO: Record<Tod, {color: string; opacity: number}> = <any>{day: {color: '#e6f0ff', opacity: 0.16}, golden: {color: '#ffd7a8', opacity: 0.22}, workshop: {color: '#ffe2b8', opacity: 0.16}};
/** LIGHT v10: no white halo. It lit the wall right behind every head; Ricks' white heads pop because the field behind them is darker. */
if (!V9) for (const k of Object.keys(LOOK_HALO)) (LOOK_HALO as any)[k] = {...(LOOK_HALO as any)[k], opacity: XV('halo', 0)};

/**
 * palette harmonisation for every authored material colour: cleans "muddy" mid browns/olives, lifts very dark
 * values to a readable floor, makes creams whiter, and keeps saturated accents (reds, blues, teals) punchy.
 */
/**
 * COLOUR v2 palette harmonisation (authored hex -> harmonised hex), applied to every authored colour that goes through lookColor and to the
 * painted awnings. Rule: warm dominant (brick, terracotta, apricot, ochre, cream) + ONE cool complementary family (teal / powder blue /
 * blue-grey stone) + red accents. Pinks, mint and purples are folded into those families (RC frames hold ~3.7 hue families, v5 4.6-4.9),
 * pale cream walls become denser apricot / sand so sunlit colour has body (sunlit chroma v5 22-25 vs RC 33-36), the far towers go hazy blue-grey.
 */
export const LOOK_PALETTE: Record<string, string> = V5 ? {} : {
  '#e9b0a0': '#e39a6e',   // salmon-pink walls (bakery, jeweler) -> apricot terracotta
  '#a8d0b8': '#6fb0bc',   // mint walls (barber, toys) -> powder teal (cool accent)
  '#f2d27a': '#e8b040',   // pale yellow (radio shop) -> ochre gold
  '#efe0c0': '#e8c49a',   // pale cream walls (drug store, tailor, music) -> warm sand
  '#d8cdb4': '#c4ccd4',   // stone (bank, insurance) -> cool blue-grey stone
  '#d0607a': '#2f7f86',   // pink awning -> teal
  '#8a3a5a': '#2a5f9a',   // plum / purple awning + sign -> blue
  '#5b8fb5': '#2f6f9a',   // pale blue awning -> denser blue
  '#e8c8a8': '#d6c2b6', '#d8dce4': '#b6c6da', '#c8a890': '#c2b2ac', '#e4d8c0': '#c6d0dc', '#b8c4cc': '#a6b8cc',   // towers: hazy, cooler
  '#c9b48e': '#b4ac9c',   // far ground: less yellow
  '#b8ad98': '#b2aca2',   // curbs: less yellow
};
export const lookPal = (c: string) => LOOK_PALETTE[c.toLowerCase()] ?? c;
const _h = {h: 0, s: 0, l: 0};
export function lookColor(c: THREE.ColorRepresentation): THREE.Color {
  const col = new THREE.Color(typeof c === 'string' ? lookPal(c) : c); col.getHSL(_h); let {h, s, l} = _h; const deg = h * 360;
  if (l > 0.82) s *= 0.55;                                              // creams -> clean warm white
  else if (deg > 15 && deg < 60 && s < 0.6 && l < 0.6) { s *= 0.82; l = Math.max(l, 0.3); }   // muddy browns/khaki
  else if (deg >= 60 && deg < 100 && s < 0.5) { h += 20 / 360; s *= 0.8; }  // olive -> fresher green
  else if (s > 0.45) s = Math.min(1, s * (V5 ? 1.08 : G12 ? 1.0 : 1.14));   // accents (Colour v2: 1.08 -> 1.14; GRADE v12: 1.0)
  if (l < 0.16) l = 0.16 + (l - 0.16) * 0.4;                            // value floor (ink is drawn by the ink pass)
  return col.setHSL(h, s, l);
}
export const lookHex = (c: string) => '#' + lookColor(c).getHexString();

/** toon factory for the look: soft ramp + harmonised colour + premium world-space terms (premium.ts). gloss: 0 matte, 1 car paint, 1.5 chrome */
export const lookToon = (o: THREE.MeshToonMaterialParameters, gloss = 0): THREE.MeshToonMaterial => {
  const col = o.color !== undefined ? {color: lookColor(o.color as THREE.ColorRepresentation)} : {};
  if (X('pbr')) { const {gradientMap: _g, ...r} = o as any; return patchToon(new THREE.MeshStandardMaterial({...r, ...col, roughness: gloss > 0 ? 0.35 : 0.8, metalness: 0}), 0) as any; }   // experiment only
  return patchToon(new THREE.MeshToonMaterial({...o, gradientMap: LOOK_RAMP, ...col}), V4 ? 0 : gloss);
};
/** METAL v13 (kit-docs 29 row 4): satin metal / paint (premium.ts METAL_END). k: band strength 0..1 (bronze 0.55, iron 0.35,
 *  painted wood 0.3). Only built when METAL13 is on; else the old shiny toon. */
export const lookMetal = (o: THREE.MeshToonMaterialParameters, k = 0.5): THREE.MeshToonMaterial => {
  if (!METAL13) return lookToon(o, 0.6);
  const col = o.color !== undefined ? {color: lookColor(o.color as THREE.ColorRepresentation)} : {};
  return patchToon(new THREE.MeshToonMaterial({...o, gradientMap: LOOK_RAMP, ...col}), 0,
    [XV('mband', 1) * k, XV('mdown', 0.035), XV('mup', 0.075), XV('mbw', 0.35)]);
};

/** post. Grade = per-zone curve/saturation/tint (v3 GradeEffect). Values tuned against the reference Shorts day frames (see guide). */
const GRADE_V5: Record<'day' | 'golden', GradeParams> = {
  // premium: highlight saturation 1.0 -> 1.2 (sunlit colours stay dense instead of pastel), shadow tint toward plum (Cr) not blue (Cb), vignette 0.4 -> 0.32
  day: V4 ? {ky: [0.0, 0.085, 0.255, 0.56, 0.84, 0.955, 1], sat: [1.15, 1.38, 1.0], tintS: [0.032, 0.012], tintM: [0.004, 0.0], tintH: [-0.004, 0.002], vig: [0.4, 0.42]}
    : {ky: [0.0, 0.085, 0.255, 0.56, 0.84, 0.955, 1], sat: [0.95, 1.38, 1.2], tintS: [0.0, 0.014], tintM: [0.004, 0.0], tintH: [-0.004, 0.002], vig: [0.32, 0.42]},
  golden: {ky: [0.0, 0.12, 0.3, 0.58, 0.83, 0.95, 1], sat: [1.0, 1.12, 1.05], tintS: [0.04, 0.012], tintM: [-0.006, 0.01], tintH: [-0.03, 0.022], vig: [0.34, 0.45]},
};
/** COLOUR v2 grade. Day: no sepia veil (mids/highlights pulled to neutral-cool with +Cb), violet-blue shadows (+Cb +Cr: "warm light, cool
 *  shadows"), saturation moved from a global highlight boost (yellowed the creams) to the hue-aware vibrance of LOOK_COLOUR.
 *  Golden: warm-peach highlights, rose mids, violet shadows. Workshop: calmer saturation, cool shadow corners around the warm lamp pool. */
// @ts-ignore  indoor is added below
export const LOOK_GRADE: Record<Tod, GradeParams> = V5 ? {...GRADE_V5, workshop: GRADE_V5.day} : {
  day: {ky: [0.0, 0.1, 0.25, 0.5, 0.76, 0.905, 0.985], sat: [1.05, 1.4, 1.22], tintS: [XV('tsb', 0.006), 0.01], tintM: [XV('tmb', 0.01), 0.002], tintH: [XV('thb', 0.006), 0.0], vig: [0.32, 0.42]}   /* v18: highlights roll off (no burnt sidewalk), lifted less-blue shadows, richer colour */,
  golden: {ky: [0.0, 0.1, 0.26, 0.51, 0.76, 0.905, 0.985], sat: [1.02, 1.3, 1.15], tintS: [0.014, 0.012], tintM: [0.0, 0.01], tintH: [-0.01, 0.012], vig: [0.34, 0.44]},   // v18
  workshop: {ky: [0.0, 0.08, 0.24, 0.53, 0.82, 0.95, 1], sat: [0.95, 1.05, 1.0], tintS: [0.028, 0.006], tintM: [0.008, 0.002], tintH: [-0.006, 0.006], vig: [0.46, 0.38]},
};
/** COLOUR v2 hue-aware vibrance (premium.ts ColourEffect). vib = [amount, chroma of full gain, fade start, fade end] (BT.709 chroma);
 *  hue = gains for [cool teal..blue, warm orange..yellow, red, pink/magenta]; hue2 = [green, highlight fade-out luma start]. null = off (v5) */
// @ts-ignore  indoor is added below
export const LOOK_COLOUR: Record<Tod, ColourOpts> | null = V5 ? null : {
  day: {vib: [XV('vib', 0.3), 0.08, 0.3, 0.5], hue: [XV('cool', 0.55), XV('warm', 0.05), XV('red', 0.0), XV('pink', -0.45)], hue2: [0.0, XV('hlf', 0.93)]},
  golden: {vib: [0.0, 0.08, 0.3, 0.5], hue: [0.4, -0.12, 0.0, -0.15], hue2: [-0.1, 0.82]},
  workshop: {vib: [0.0, 0.08, 0.3, 0.5], hue: [0.4, -0.42, -0.15, -0.2], hue2: [0.0, 0.84]},
};
/** FLASHBACK grade (story hook FLASHBACK in look.ts): faded sepia - lifted blacks, soft highlights, colour mostly drained
 *  and pushed to warm brown (-Cb +Cr), a strong dark edge. Blended over the day grade by the hook's 0..1. */
export const LOOK_SEPIA: GradeParams = {ky: [0.07, 0.18, 0.33, 0.57, 0.79, 0.89, 0.94], sat: [0.2, 0.24, 0.2],
  tintS: [-0.03, 0.02], tintM: [-0.06, 0.035], tintH: [-0.045, 0.02], vig: [0.62, 0.26]};
export const LOOK_BLACK: [number, number, number] = G12 ? [9 / 255, 9 / 255, 10 / 255] : [10 / 255, 9 / 255, 20 / 255];   // lifted, blue-violet black (GRADE v12: neutral)
/** premium: bloom only on real highlights (threshold .82 -> .92, intensity .55 -> .33). The old bloom was the largest single source of the milky veil. */
export const LOOK_BLOOM = V4 ? {intensity: 0.55, threshold: 0.82, smoothing: 0.25, radius: 0.75} : {intensity: 0.33, threshold: 0.92, smoothing: 0.25, radius: 0.75};
/** LOOK v7: 0.035 -> 0.012. The grain softened every outline and crawled frame to frame; RC frames are clean. */
export const LOOK_NOISE = XV('grain', 0.012);   // overlay grain opacity
/** background blur relative to the camera solver's cInf. Colour v2: 0.6 -> 0.47 (the judge measured the background blur ~22 % above RC) */
/** LOOK v7 (RC: subject, near floor and nearby walls sharp, only the far background a little soft): no blur in front of the focus plane,
 *  far blur starts at farStart x the focus distance, and less of it (0.47 -> 0.3). */
/** LIGHT v10: Ricks measured at about twice our depth blur (sharpest / softest part of the frame 8.9 vs our 3.8, kit-docs 18):
 *  the far blur starts closer (1.6 -> 1.05 x the focus distance) and is 6.7 x as strong (0.3 -> 2.0), so the wall behind a speaker goes soft
 *  (18 v4light at 1.4 / 1.1: DEPTH 4.1 on the render, the wall right behind a close speaker stayed sharp). */
/** (LIGHT v10 also lets the blur grow to 32 px instead of 18, Video.tsx LensBlur maxCoC) */
export const LOOK_DOF = {cInfScale: V5 ? 0.6 : XV('dof', V9 ? 0.3 : B12 ? (CHAR14 ? 0.42 : 0.3) : 2.0), nearScale: XV('dofnear', 0), farStart: XV('dofstart', V9 ? 1.6 : B12 ? 1.3 : 1.05),
  /** largest blur disc in px (BLUR v12: 8, doc 28 "no blur over 8 px in daylight"); whip: the whip's motion blur is multiplied by this */
  maxCoC: V9 ? 18 : XV('coc', B12 ? 8 : 32), whip: B12 ? XV('whip12', 0) : 1};
export const LOOK_BG: Record<Tod, string> = <any>{day: '#c3d6ec', golden: '#f2c6a8', workshop: '#c3d6ec'};


// ---- LIGHT v10 grade (kit-docs 19): mids a little lower so the world sits under the white heads, shadows pushed blue (+Cb): warm
// light (the sun and lamps), cool shadows. Golden keeps its peach highlights and gets bluer shadows.
if (!V9) {
  // the top of the curve and the highlight tint stay as v9: a warm highlight tint and a lower top turned the white heads cream-grey (18 v10b)
  LOOK_GRADE.day = {...LOOK_GRADE.day, ky: [0.0, 0.09, 0.225, 0.465, 0.745, 0.905, 0.985], tintS: [XV('tsb10', 0.022), 0.002], tintM: [0.006, 0.0]};
  LOOK_GRADE.golden = {...LOOK_GRADE.golden, ky: [0.0, 0.09, 0.235, 0.48, 0.745, 0.905, 0.985], tintS: [0.026, 0.008]};
  // lamp-lit rooms keep their colour: the v9 workshop grade and vibrance drained warm and red (a red chair went pink, 18 v10a)
  LOOK_GRADE.workshop = {...LOOK_GRADE.workshop, sat: [1.0, 1.16, 1.05], tintS: [0.032, 0.004], vig: [0.4, 0.4]};
  if (LOOK_COLOUR) LOOK_COLOUR.workshop = {vib: [0.15, 0.08, 0.3, 0.5], hue: [0.4, 0.0, 0.0, -0.2], hue2: [0.0, 0.88]};
}

// ---- ENGINE v1.1 'indoor' = day everywhere except colour: grocery v8 frames had highlight saturation p90 0.92 vs v6 0.78 (Mahdi: "colours overdone")
if (HAZE13) LOOK_FOG.day = {...LOOK_FOG.day, color: HORIZON13};   // HAZE v13: the fog fades to the painted sky's horizon
(LOOK_FOG as any).indoor = (LOOK_FOG as any).day;
LOOK_SKY.indoor = LOOK_SKY.day;
LOOK_CHAR_TINT.indoor = LOOK_CHAR_TINT.day;
LOOK_HALO.indoor = LOOK_HALO.day;
LOOK_BG.indoor = LOOK_BG.day;
LOOK_GRADE.indoor = {...LOOK_GRADE.day, sat: [XV('isat0', 1.0), XV('isat1', 1.12), XV('isat2', 0.88)]};
if (LOOK_COLOUR) LOOK_COLOUR.indoor = {vib: [XV('ivib', 0.0), 0.08, 0.3, 0.5], hue: [XV('icool', 0.0), 0.0, 0.0, -0.45], hue2: [0.0, 0.85]};

// ---- GRADE v12 (kit-docs 27): white reaches white, the grade stops adding saturation
/** linear gain after tone mapping (NEUTRAL maps scene white to 0.94): 1 / 0.94 under GRADE v12, else 1 */
// (the reference Shorts study, change 5; with its switch only) the gain is applied to LINEAR light, and NEUTRAL maps scene
// white to 0.869 linear (0.94 is that value sRGB-encoded): 1 / 0.94 leaves a pure white at 247, so a face cannot reach
// the study's p99 >= 250. With the switch the gain is 1 / 0.8691 (white reaches 255). exp 'gain12=1.0638' = 1 / 0.94.
export const LOOK_GAIN = G12 ? XV('gain12', SZ_ON ? 1 / 0.8691 : 1 / 0.94) : 1;
if (G12) {
  const top = (ky: number[]) => [...ky.slice(0, 6), 1.0];
  const sat12: [number, number, number] = [XV('s12a', 0.8), XV('s12b', 1.1), XV('s12c', 0.85)];
  LOOK_GRADE.day = {...LOOK_GRADE.day, ky: top(LOOK_GRADE.day.ky), sat: sat12};
  LOOK_GRADE.indoor = {...LOOK_GRADE.indoor, ky: top(LOOK_GRADE.indoor.ky), sat: sat12};
  LOOK_GRADE.golden = {...LOOK_GRADE.golden, ky: top(LOOK_GRADE.golden.ky), sat: [0.8, 1.04, 0.85]};
  LOOK_GRADE.workshop = {...LOOK_GRADE.workshop, ky: top(LOOK_GRADE.workshop.ky), sat: [0.85, 1.0, 0.85]};
  if (LOOK_COLOUR) LOOK_COLOUR.day = {...LOOK_COLOUR.day, vib: [XV('vib12', 0.12), 0.08, 0.3, 0.5], hue: [XV('cool12', 0.25), LOOK_COLOUR.day.hue[1], LOOK_COLOUR.day.hue[2], LOOK_COLOUR.day.hue[3]]};
}

/**
 * PREMIUM layer (premium.ts + Cart.tsx Lights/Post). Measured against the reference Shorts (review_premium/PREMIUM_REPORT.md).
 *  shadow   the sun's shadow map covers +-26 m around the subject and the light sits 60 m away along its direction, so buildings,
 *           awnings and cars OFF screen still throw shadows into the frame (v4: +-11 m, light 13 m away -> almost no cast shadows)
 *  cookie   soft broken sun patches (tile = size of one pattern repeat in m) - light pools on facades and street
 *  macro    +-amplitude of low-frequency albedo variation on every toon surface (painted unevenness, no flat fills)
 *  ground   darkening of vertical surfaces toward the ground (0.7 m fade): wall bases, posts, car sills
 *  ao       screen-space AO (depth only, half res, bilateral blur): contact darkness in corners, under awnings / cars / feet
 *  pool     light pool on the subject (+gain at the subject's screen position, gaussian radius in screen heights); edge darkens far from it
 *  ink      world ink fades with distance so the background reads as atmosphere and the subject plane stays crisp
 *  interior practical-lit interiors (workshop): sky / sun scaled down, a lamp spot pool with shadows
 *  asphalt  neutral-warm asphalt base (v4 slate #5c5e6c turned the whole shaded street blue-violet); sidewalk a touch darker/warmer
 *           so sunlit pavement is not a big paper-white area (near-white share 9.8 % -> RC 4.8 %)
 *  macroGround  extra gain of the macro variation on horizontal surfaces (big ground planes need more unevenness than walls)
 */
export const LOOK_PREM = V4 ? {
  shadow: {extent: 11, mapSize: 2048, dist: 0, far: 30}, cookie: {strength: 0, tile: 34}, macro: 0, ground: 0,
  ao: {strength: 0, radius: 0.9, gain: 6, color: '#2a2440', scale: 0.5}, pool: {gain: 0, edge: 0, radius: 0.45},
  ink: {farOpacity: 0.85, fadeNear: 18, fadeFar: 30}, interior: null as null | {sun: number; sky: number; amb: number; rim: number; lamp: number; cool: number}, asphalt: '#5c5e6c', sidewalk: '#b9b3a8', macroGround: 1,
} : {
  shadow: {extent: 26, mapSize: 4096, dist: 60, far: 110}, cookie: {strength: 0.3, tile: 34}, macro: 0.1, ground: 0.2,
  // LOOK v7: AO 1.0 navy -> 0.5 warm brown (it painted dark navy blobs into chair seats and round small props); ink 3.8/2.9 px near-black ->
  // 6/4.2 px warm brown-black, held further out (RC furniture lines are thick and dark brown, like the people's)
  // LIGHT v10: AO a cool dark plum (contact shadows read cool, not brown); a light pool on the subject with falloff to the frame
  // edges (edge 0 -> 0.26), so light has a centre like Ricks' lamp-lit sets
  ao: {strength: XV('ao', 0.5), radius: 0.9, gain: 6, color: V9 ? '#3a2a22' : G12 ? '#2b2926' : '#2e2a3c', scale: XV('aos', 1)},   /* scale 1 (was 0.5): half-res AO crawled on camera moves */ pool: V9 ? {gain: 0.08, edge: 0.0, radius: 0.45} : {gain: XV('poolg', 0.1), edge: XV('pooled', 0.08), radius: XV('poolr10', 0.5)},
  // LIGHT v10 field: what lies behind the subject (from 1.15 to 2 x the focus distance) is darkened by up to 30 %, so the wall behind a
  // white head sits darker than the head (Ricks 0.30-0.53 brightness behind the heads, ours 0.56-0.60). Paper-white heads are left out.
  field: (V9 ? [0, 1.2, 2] : [XV('field', 0.3), XV('fieldn', 1.15), XV('fieldf', 2.0)]) as [number, number, number],
  ink: {farOpacity: 0.75, fadeNear: 12, fadeFar: 30, widthNear: XV('inkw', 6), widthFar: XV('inkwf', 4.2), color: '#2a1d18'}, interior: (V5 ? {sun: 0.45, sky: 0.45, amb: 0.6, rim: 0.4, lamp: 60, cool: 0} : {sun: 0.28, sky: 0.24, amb: 0.34, rim: 0.3, lamp: 70, cool: 24}) as null | {sun: number; sky: number; amb: number; rim: number; lamp: number; cool: number},
  // Colour v2: ground less yellow-grey (part of the sepia veil): asphalt a touch cooler, sidewalk neutral grey-beige
  asphalt: V5 ? '#67616a' : '#5d5862', sidewalk: V5 ? '#b4ada0' : '#a59c92',   /* v18: warmer asphalt, darker warm sidewalk (was #625f6c / #a8a4a2) */ macroGround: 1.6,
};

/** story-driven time of day: the story lists [start seconds, tod] in '@story/look' TOD (the change always happens on a cut).
 *  X('v5') / X('allday'): day throughout; X('allgold'): golden except interiors. */
export const todAt = (f: number): Tod => {
  if (V5 || X('allday')) return 'day';
  const t = f / 30 + 1e-6; let r: Tod = 'day';
  for (const [a, k] of TOD) if (t >= a) r = k;
  if (r === 'workshop') return r;
  return X('allgold') ? 'golden' : r;
};
