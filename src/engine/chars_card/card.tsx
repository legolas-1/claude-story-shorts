// ENGINE chars_card: CARD v15 flat 2.5D characters (opt-in per person: a stage person with a `card` look renders here
// instead of the cut-out rig; nothing else changes for videos that do not use it). Built for video 21 (kit-docs 34 study
// of the reference's skis and cheese Shorts and the card-on-a-skeleton process):
//  - a 3D bean body with the costume painted on a wrap-around texture, so the clothes slide as the body turns, and a
//    back-face ink shell for its outline (the outline never changes with the turn: the bean is round in plan)
//  - a lit white head ball, always outlined by a camera-facing ink ring, with the face drawn front-on on a camera-facing
//    plane: the features slide toward the turn and squash (our own eyes, brows and mouths from chars_full/charparts)
//  - ink tube arms and legs through world joints, dark ball hands, small dark boots, a contact shade
//  - every gesture keyed with three beats (core/beats), blinks, visemes, idle breathing; nobody holds still
// Units: metres, about the size of the cut-out rig (top of the head ~1.3 m) so the camera solver can frame a stand-in `who`.
import React from 'react';
import * as THREE from 'three';
import {EXPR, eyesTex, browsTex, mouthTex, type Expr, type PartTex, type Vis} from '../chars_full/charparts';
import {FACE_U} from '../chars_full/faceLight';
import {DIMS15, DIMS16, posePt, cl, lerp, hash, cardPose, cardLimbs, type CardAct, type PoseKey, nameSeed} from './pose';
import {EXPR16, FACE16, eyes16, brows16, mouth16, laugh16, LAUGH_LOOP, nose16, mous16, MOUS_Y, type Mous16} from './face16';
import {Hair16, HuhCap, PompomCap, OfficerCap, SailorCap, SunHat, type HairStyle} from './parts16';
import {X, XV, CARD_INK} from '../look/look';
import {SZ_ON} from '../look/sz';
import * as STORY_LOOK from '@story/look';
/** opt-in (video 21, look.ts CARD_NAN_SAFE): pow() of a base that float error pushes just below 0 (a normal facing the
 *  camera dead on, dot slightly over 1) is NaN in GLSL; the NaN pixel then spreads through the bloom mips into a black
 *  rectangle over the character for one frame. Clamp the bases and drop any NaN colour. */
/** CARD v16 (2026-12-22, kit-docs 42): the engine default, the reference's character build - shaded ball heads lit from one
 *  side of the screen (lit cream side, cool blue shade side, a soft core shadow, a rim), small black eyes, thick acting
 *  brows and many small mouths (face16.ts), hair tufts under every hat (parts16.tsx), slim capsule torsos on longer
 *  stick legs with a neck gap, clothing layers (waistcoat, neckerchief, trouser legs with cuffs), varied side cast.
 *  exp 'card15' (or look.ts CARD_V16 = false) renders the v15 bean cast as before. */
export const V16 = (STORY_LOOK as unknown as {CARD_V16?: boolean}).CARD_V16 !== false && !X('card15');
const D = V16 ? DIMS16 : DIMS15;
const LEG = D.leg, BODY0 = D.body0, BODY1 = D.body1, HEAD_R = D.headR, HEAD_Y = D.headY, SHOULDER_Y = D.shoulderY, SHOULDER_X = D.shoulderX, HIP_X = D.hipX;
const NAN_SAFE = (STORY_LOOK as unknown as {CARD_NAN_SAFE?: boolean}).CARD_NAN_SAFE === true;
/** opt-in (video 22 colour pass 3, look.ts CARD_BOLD): the phone-readable card look of the ChatGPT art-direction review
 *  (reviews/critic-reviews/22_chatgpt/answer_colour_pass2.md P1 2, 4, 7 and P3 16, 17): face marks bigger and in a
 *  dark brown-black, a heavier espresso outline and thicker stick limbs, a warm cream face with a dusty (not periwinkle)
 *  shade and a weak rim, and a tight contact shadow under each foot. CARD_BOLD = true takes BOLD_DEFAULT; an object
 *  overrides some of its fields. Absent (every other video) = every value as before. */
export type CardBold = {
  ink: string;      // outline, stick limbs, hands, costume lines (default look #1b1412)
  mark: string;     // eyes, brows and mouth lines (default look: the charparts ink)
  line: number;     // body and head outline, m (default look 0.014)
  limb: number;     // stick limbs x this, hands x its square root (default look 1)
  face: number;     // face marks x this (default look 1)
  skin: string;     // the face when the look gives no skin (default look #fdf9f6)
  shade: string;    // the face's shade multiplier (default look #aab8d8)
  rim: number;      // rim strength (default look 0.6)
  sky: number;      // sky tint on the face's upper edge (default look 0.3)
  contact: number;  // the tight shadow under each foot, opacity; the body's shade becomes small and soft
};
// input values, tuned so the displayed colours (after the look's grade) land on the review's targets: outline about
// #24161a, marks about #211419, lit face about #f5e5cc, face shade about #a3acca (22_colour/NOTES.md "Pass 3")
const BOLD_DEFAULT: CardBold = {ink: '#3e383a', mark: '#3a3436', line: 0.022, limb: 1.2, face: 1.32, skin: '#fff3e2',
  shade: '#b0bce6', rim: 0.15, sky: 0.1, contact: 0.8};
const BOLD: CardBold | null = (() => {
  const v = (STORY_LOOK as unknown as {CARD_BOLD?: boolean | Partial<CardBold>}).CARD_BOLD;
  return v === true ? BOLD_DEFAULT : v && typeof v === 'object' ? {...BOLD_DEFAULT, ...v} : null;
})();
/** opt-in story export CARD_INK (the reference Shorts study, change 5): the ink's colour; absent = #1b1412, as before */
const INK_COL = BOLD?.ink ?? CARD_INK ?? '#1b1412';
const nanSafe = (src: string) => !NAN_SAFE ? src : src
  .replace('fr = pow(1.0 - nv, 2.2)', 'fr = pow(max(1.0 - nv, 0.0), 2.2)')
  .replace('pow(1.0 - nv, 3.0)', 'pow(max(1.0 - nv, 0.0), 3.0)')
  .replace('pow(1.0 - max(0.0, dot(normalize(vN), vV)), 3.0)', 'pow(clamp(1.0 - dot(normalize(vN), normalize(vV)), 0.0, 1.0), 3.0)')
  .replace('pow(1.0 - max(dot(normalize(vN), V), 0.0), 1.3)', 'pow(clamp(1.0 - dot(normalize(vN), V), 0.0, 1.0), 1.3)')
  .replace(/gl_FragColor = vec4\(c, 1\.0\);/, 'if (any(isnan(c)) || any(isinf(c))) c = vec3(0.5); gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);');

const NOINK = 3;
const FACE_K = BOLD?.face ?? 1;
// the head shader's rim and sky-tint strengths as GLSL text: '0.6' and '0.3' unless CARD_BOLD (the shader is then unchanged)
const RIM_S = BOLD ? BOLD.rim.toFixed(3) : '0.6', SKY_S = BOLD ? BOLD.sky.toFixed(3) : '0.3';
// the cloth shader's shade side (GLOSS): more sky fill, lighter undersides and shade rim under CARD_BOLD, so dark cloth
// keeps its form in shadow (review P1 3, dark cloth 15-25 IRE in shade); the same text as before otherwise
const HEMI_S = BOLD ? '0.620' : '0.5', UNDER_S = BOLD ? '0.780' : '0.66', SHRIM_S = BOLD ? '0.200' : '0.38';
type V3 = [number, number, number];
export type CardHat = 'beanie' | 'captain' | 'sailor' | 'toque' | 'scarf' | 'flatcap' | 'souwester' | 'none'
  | 'tophat' | 'bowler' | 'felt'   // opt-in (video 22 pass 3): an old master clockmaker's hats (hatCol the felt, hatCol2 the band)
  | 'boater'                       // opt-in (video 23, seaside kit): a flat straw boater (hatCol the straw, hatCol2 the ribbon)
  | 'huhcap'                       // CARD v16: the sample hero's peaked cap with the "H" badge (hatCol the cap, hatCol2 the badge ring)
  | 'pompom'                       // CARD v16: a knit cap with a pompom (hatCol the knit, hatCol2 the pompom)
  | 'officer'                      // CARD v16: the officer's peaked cap (hatCol the band, hatCol2 the top, buttonCol the gold)
  | 'sailorcap'                    // CARD v16: a round sailor cap with ribbon tails (hatCol the band and tails, hatCol2 the top)
  | 'sunhat';                      // CARD v16: a wide straw sun hat (hatCol the straw, hatCol2 the ribbon, flowers)
/** one person's look: colours, hat, costume details (painted on the body's wrap texture) */
export type CardLook = {
  name: string; coat: string; trim?: string; pants?: string; boots?: string; hat: CardHat; hatCol?: string; hatCol2?: string;
  hair?: string; beard?: string; moustache?: string; skin?: string;
  costume?: ('lapels' | 'buttons' | 'belt' | 'stripes' | 'apron' | 'vest' | 'sash' | 'scarf' | 'patch' | 'braid' | 'rope' | 'collar' | 'pockets'
    | 'waistcoat' | 'neckerchief'
    // CARD v16 round 2: a striped blazer (trim stripes), a bow tie (bowCol), a cable-knit jumper, an oilskin's toggles,
    // a sailor suit's square collar (trim), the front of a frock coat open on a waistcoat (vestCol) and shirt
    | 'blazer' | 'bowtie' | 'cable' | 'oilskin' | 'sailorsuit' | 'frockfront')[];
  /** CARD v16: the body's cut (a frock coat to the knee, a long dress); absent = the torso */
  cut?: CardCut;
  /** CARD v16: a moustache style (its colour is `moustache`): walrus, handlebar, pencil, chevron */
  mousStyle?: Mous16;
  /** CARD v16: gold epaulettes on the shoulders, this colour */
  epaulettes?: string;
  /** CARD v16: puffed sleeves at the shoulders (the coat's colour) */
  puff?: boolean;
  /** CARD v16: cloth shine 0..1 (oilskin) */
  shine?: number;
  /** CARD v16: the bow tie's colour (costume 'bowtie') */
  bowCol?: string;
  /** CARD v16: the sun hat's flowers */
  flowers?: string[];   // CARD v16: a waistcoat all round (vestCol) open over the shirt; a knotted neckerchief (scarfCol)
  /** CARD v16: the waistcoat's colour (costume 'waistcoat'); the coat is then the shirt */
  vestCol?: string;
  /** CARD v16: the neckerchief's colour (costume 'neckerchief') */
  scarfCol?: string;
  /** CARD v16: the hair under the hat: 'spiky' (the young), 'tufts' (default), 'bob' (ladies), 'none'; the colour is
   *  `hair`, else the sideburns', beard's or moustache's, else a dark brown picked by name */
  hairStyle?: HairStyle;
  /** CARD v16: trouser legs (thick tubes of the pants colour from the hips to below the knee) with turned-up cuffs of
   *  this colour, then the stick shins (the hero) */
  cuffs?: string;
  /** CARD v16: a small nose hint on the face */
  nose?: boolean;
  /** CARD v16: the brows' thickness against the standard (1.3 = a heavy, grumpy brow) */
  browW?: number;
  scale?: number; fat?: number;   // body width factor (1 = default bean)
  /** opt-in (video 22): the buttons' own colour (brass on a coat whose lapels are cloth); absent = the trim, as before */
  buttonCol?: string;
  /** opt-in (video 22): a screwdriver tucked behind the ear on this side (-1 or 1 along the head's own x), its handle colour */
  earTool?: {side: -1 | 1; handle: string};
  /** opt-in (video 22): the beard long, from the cheeks down over the chest to a point, with an ink edge; absent = the
   *  short chin beard, as before */
  beardLong?: boolean;
  /** opt-in (video 22 pass 3): the head's size against the body (the kids: a big head on a small body); absent = 1 */
  headK?: number;
  /** opt-in (video 22 pass 3): the peaked cap's own scale [x, y, z] about its band (a tall rigid cap, a small low one);
   *  absent = as drawn */
  hatK?: [number, number, number];
  /** opt-in (video 22 pass 3): the moustache's width against the standard one (its height grows by the square root) */
  moustacheK?: number;
  /** opt-in (video 23): on a laugh, a grin, a shout or speech the moustache lifts and shortens and an open mouth shows
   *  under it (a big walrus moustache otherwise hides the mouth and its drooping ends read as a frown) */
  mousLift?: boolean;
  /** opt-in (video 23): the hair while the hat is off (`hatOff`), e.g. 'swept' (a full head combed back on the skull);
   *  absent = the under-the-hat tufts as before */
  hatOffHair?: HairStyle;
  /** opt-in (video 22 pass 3): the sash runs diagonally from one shoulder round to the other hip, so it reads from every
   *  side, in place of the band round the belly; absent = the band, as before */
  sashDiag?: boolean;
  /** opt-in (video 22 pass 3): the long beard's length against the standard one (0.6 = a fuller, shorter beard) */
  beardK?: number;
  /** opt-in (video 22 phase 4, the user: "make the beard below so that we can see his mouth"): the long beard starts
   *  UNDER the mouth (its top edge just below the lowest open mouth, rising beside it as a chin strap), so the mouth
   *  shows whole in every expression; a full beard down over the chest (length x beardK); absent = as before */
  beardBelow?: boolean;
  /** opt-in (video 22 pass 3): gloved hands of this colour (a ball with an ink edge) in place of the ink ball hands */
  gloves?: string;
  /** opt-in (video 22 phase 5, the user: the master clockmaker without a beard, still an old clockmaker): a jeweller's
   *  loupe over one eye (side -1 or 1 on the face), its rim colour; the eye shows through its pale glass */
  loupe?: {side: -1 | 1; col: string};
  /** opt-in (video 22 v7): round glasses over both eyes, rims of this colour (absent = none, as before) */
  glasses?: string;
  /** opt-in (video 22 phase 5): bushy brows of this colour over the drawn brows (an old man's) */
  browCol?: string;
  /** opt-in (video 22 phase 5): hair of this colour showing under the hat at the temples and the back (grey sideburns) */
  sideburns?: string;
  /** opt-in (video 22 phase 5): a pocket-watch chain of this colour across the front (painted on the body), with a fob */
  watchChain?: string;
  /** opt-in (video 22 phase 5, the user: "just add a pocket watch"): a big gold pocket watch hanging at the chain's end
   *  on the front of the body, turned to the lens so it reads at phone size; its case colour */
  pocketWatch?: string;
};
export type {CardAct, PoseKey};
export type CardP = {
  card: CardLook; who: string; p: V3;
  face?: number;                 // body facing (radians about +y, 0 = facing +z); default: toward the camera
  cact?: CardAct; expr?: Expr; cfrom?: {act: CardAct; expr?: Expr}; lf?: number; beat?: boolean;   // cact/cfrom: not `act` (the camera solver runs the rig's poses on `act`)
  talk?: boolean; gaze?: V3 | 'cam'; seed?: number; lift?: number;   // lift: raised (carried on shoulders), metres
  back?: boolean;                // force the back view (over-the-shoulder shots)
  bg?: boolean;
  grab?: {L?: V3; R?: V3};       // opt-in (video 21 frame 0): world points the hands hold (a prop), in place of the act's hand pose
  feet?: {L?: V3; R?: V3};       // opt-in (video 22 pass 3): world points the feet stand on, in place of the act's (a foot slipping off an edge)
  leanAdd?: number;              // opt-in: extra forward lean on top of the act's own (radians)
  /** opt-in (video 22, calm acting): no looping wiggle inside an act (no hop, bob, wave or tilt wobble: each act is a
   *  held pose reached by its three beats), no sway, only a slow small breath; absent = as before */
  calm?: boolean;
  /** opt-in (video 22): hold this mouth shape (a laugh's open mouth) in place of the talking visemes; absent = as before */
  vis?: Vis;
  /** opt-in (video 22 phase 6): this frame's key of a pose track (a pose sheet mapped and smoothed): the fields it names
   *  replace the act's (hands, feet, lean, tilt, hop, bob); absent = the act's pose as before */
  track?: PoseKey;
  /** opt-in (video 22 v7): the hat off the head: d = its offset from the head (world m), spin = its tumble (rad) about
   *  its own middle; absent = worn as before */
  hatOff?: {d: V3; spin: number};
};

// ---------- proportions (the reference: the head about as wide as the body, a short bean, thin stick legs) ----------
const LIMB_K = BOLD?.limb ?? 1;
// (the reference Shorts study, change 5, with its switch) thinner limbs: the arm 0.024 -> 0.016, the leg 0.02 -> 0.015
const ARM_R = (SZ_ON ? 0.016 : 0.024) * LIMB_K, LEG_R = (SZ_ON ? 0.015 : 0.02) * LIMB_K, HAND_R = 0.048 * Math.sqrt(LIMB_K), INK = BOLD?.line ?? 0.014;   // INK: the body silhouette, the heaviest line

// ---------- the bean body ----------
const beanPts = (w: number) => {
  const pts: THREE.Vector2[] = [], n = 22;
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = lerp(BODY0, BODY1, t);
    // v15: an egg: full at the belly, rounded at both ends, a little narrower at the shoulders
    // v16: a capsule: a round bottom, near-straight sides with a small belly, round shoulders (the reference's torsos)
    const r = V16 ? D.bodyR * w * capsule(t, w) : 0.235 * w * Math.pow(Math.sin(Math.PI * Math.min(1, t)), 0.33) * (1 - 0.1 * Math.max(0, t - 0.6) / 0.4);
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return pts;
};
/** v16 capsule radius profile (0..1) at t from the bottom (0) to the shoulders (1); a fat body gets more belly */
function capsule(t: number, w: number) {
  const bot = 0.2, top = 0.26, belly = 1 + 0.025 * Math.sin(Math.PI * cl(t / 0.8)) + 0.16 * Math.max(0, w - 1) * Math.sin(Math.PI * cl(t / 0.85));
  const end = t < bot ? Math.sqrt(Math.max(0, 1 - ((bot - t) / bot) ** 2)) : t > 1 - top ? Math.sqrt(Math.max(0, 1 - ((t - 1 + top) / top) ** 2)) * 0.96 + 0.04 : 1;
  return Math.max(0.02, end) * belly;
}
/** CARD v16 cuts: 'frock' (a coat to the knee, its skirts a little flared), 'dress' (a long skirt belled from the
 *  waist to the ankle); absent = the capsule torso */
export type CardCut = 'frock' | 'dress';
const cutPts = (cut: CardCut) => {
  const pts: THREE.Vector2[] = [], n = 30, top = (y: number) => D.bodyR * capsule(cl((y - BODY0) / (BODY1 - BODY0)), 1);
  if (cut === 'dress') {
    const y0 = 0.07, waist = 0.56, rW = D.bodyR * 0.82, rH = D.bodyR * 1.75;
    pts.push(new THREE.Vector2(0.001, y0 - 0.004));
    for (let i = 0; i <= n; i++) { const y = lerp(y0, BODY1, i / n);
      const r = y < waist ? rW + (rH - rW) * Math.pow((waist - y) / (waist - y0), 0.85) : Math.min(top(y), rW + (top(y) - rW) * cl((y - waist) / 0.12));
      pts.push(new THREE.Vector2(Math.max(0.001, r), y)); }
  } else {
    const y0 = 0.17, hip = 0.44;
    pts.push(new THREE.Vector2(0.001, y0 - 0.004));
    for (let i = 0; i <= n; i++) { const y = lerp(y0, BODY1, i / n);
      const r = y < hip ? D.bodyR * (1.02 + 0.22 * (hip - y) / (hip - y0)) : top(y) * (y < BODY0 + 0.1 ? 1.02 : 1);
      pts.push(new THREE.Vector2(Math.max(0.001, r), y)); }
  }
  return pts;
};
const beanGeo = new Map<string, THREE.LatheGeometry>(), shellGeo = new Map<string, THREE.LatheGeometry>();
function bean(w: number, shell: boolean, cut?: CardCut) {
  const k = Math.round(w * 100) + (cut ?? ''), m = shell ? shellGeo : beanGeo; let g = m.get(k);
  if (!g) {
    const pts = (V16 && cut ? cutPts(cut) : beanPts(w)).map((p) => shell ? new THREE.Vector2(p.x + INK, p.y) : p);
    if (shell) { pts[0].y -= INK * 0.8; pts[pts.length - 1].y += INK * 0.8; }
    g = new THREE.LatheGeometry(pts, 48, -Math.PI, Math.PI * 2);   // u = 0.5 at the front (+z)
    if (V16) {   // the costume's v by height (the torso's span), so a long cut's skirts take the bottom of the texture
      const pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setY(i, cl((pos.getY(i) - BODY0) / (BODY1 - BODY0), 0.004, 1));
    }
    m.set(k, g);
  }
  return g;
}
const INK_MAT = new THREE.MeshBasicMaterial({color: INK_COL, side: THREE.BackSide});
const INK_FRONT = new THREE.MeshBasicMaterial({color: INK_COL});
/** the ink edge round a gloved hand (opt-in gloves): the back faces of a slightly bigger ball */
const INK_BACK = new THREE.MeshBasicMaterial({color: INK_COL, side: THREE.BackSide});

// ---------- the costume: painted once per look on a wrap texture (u around the body, v up) ----------
const coatTex = new Map<string, THREE.CanvasTexture>();
function costume(L: CardLook) {
  let t = coatTex.get(L.name); if (t) return t;
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, cx = W / 2, ink = INK_COL;
  g.fillStyle = L.coat; g.fillRect(0, 0, W, H);
  const has = (k: NonNullable<CardLook['costume']>[number]) => L.costume?.includes(k);
  // v runs bottom (0) to top (1): canvas y = (1 - v) * H. The body spans y 0.3-0.86; the belt sits at about 0.42
  const Y = (v: number) => (1 - v) * H;
  if (L.pants && !(V16 && L.cut)) { g.fillStyle = L.pants; g.fillRect(0, Y(0.16), W, H); g.fillStyle = ink; g.fillRect(0, Y(0.16) - 2.5, W, 5); }
  if (has('stripes')) { for (let v = 0.24; v < 0.88; v += 0.1) { g.fillStyle = L.trim ?? '#2f4f8a'; g.fillRect(0, Y(v), W, H * 0.045); g.fillStyle = ink; g.fillRect(0, Y(v) - 1.5, W, 3); g.fillRect(0, Y(v) + H * 0.045 - 1.5, W, 3); } }   // thin outlines on every stripe
  if (has('apron')) { g.fillStyle = L.trim ?? '#f2efe6'; g.beginPath(); g.roundRect(cx - 120, Y(0.78), 240, Y(0.08) - Y(0.78), 26); g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - 80, Y(0.45)); g.lineTo(cx + 80, Y(0.45)); g.stroke(); }
  if (has('vest')) { g.fillStyle = L.trim ?? '#7a2f2a'; g.fillRect(cx - 170, Y(0.94), 340, Y(0.3) - Y(0.94)); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(cx - 170, Y(0.94), 340, Y(0.3) - Y(0.94)); g.fillStyle = L.coat; g.beginPath(); g.moveTo(cx - 40, Y(0.95)); g.lineTo(cx + 40, Y(0.95)); g.lineTo(cx, Y(0.45)); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke(); }
  if (has('waistcoat')) {   // CARD v16: the waistcoat all round, open in a V at the front over the shirt (the coat), buttons below the V
    const vc = L.vestCol ?? '#3f5d6b';
    g.fillStyle = vc; g.fillRect(0, Y(0.99), W, Y(0.17) - Y(0.99));
    g.fillStyle = L.coat; g.beginPath(); g.moveTo(cx - 92, Y(1.0)); g.lineTo(cx + 92, Y(1.0)); g.lineTo(cx, Y(0.5)); g.closePath(); g.fill();
    g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 92, Y(1.0)); g.lineTo(cx, Y(0.5)); g.lineTo(cx + 92, Y(1.0)); g.stroke();
    g.beginPath(); g.moveTo(cx, Y(0.5)); g.lineTo(cx, Y(0.17)); g.stroke();
    g.fillStyle = ink; g.fillRect(0, Y(0.17) - 3, W, 6);
    for (const v of [0.43, 0.33, 0.23]) { g.fillStyle = '#d8c9a2'; g.beginPath(); g.arc(cx + 14, Y(v), 10, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); }
    for (const sd of [-1, 1]) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + sd * 120, Y(0.4)); g.lineTo(cx + sd * 190, Y(0.4)); g.stroke(); }   // welt pockets
  }
  if (has('blazer')) {   // CARD v16: boating-blazer stripes all round
    for (let x = 18; x < W; x += 64) { g.fillStyle = L.trim ?? '#efe6d2'; g.fillRect(x, 0, 24, Y(0.17)); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 1, 0, 2, Y(0.17)); g.fillRect(x + 23, 0, 2, Y(0.17)); }
  }
  if (has('cable')) {   // CARD v16: a cable-knit jumper: ribbed hem and neck, three twisted cables down the front and the back
    g.fillStyle = 'rgba(0,0,0,0.16)'; for (let x = 0; x < W; x += 12) { g.fillRect(x, Y(0.3), 5, Y(0.17) - Y(0.3)); g.fillRect(x, Y(1.0), 5, Y(0.92) - Y(1.0)); }
    for (const c0 of [cx - 120, cx, cx + 120, 120, W - 120]) for (let v = 0.34; v < 0.9; v += 0.07) {
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 5; g.beginPath(); g.ellipse(c0, Y(v), 20, 16, 0.5, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3; g.beginPath(); g.ellipse(c0 - 3, Y(v) - 3, 16, 11, 0.5, 3.5, 5.8); g.stroke(); }
  }
  if (has('oilskin')) {   // CARD v16: an oilskin jacket: a closure down the front with toggles, a dark collar band
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, Y(1.0), W, Y(0.9) - Y(1.0)); g.fillStyle = ink; g.fillRect(0, Y(0.9) - 3, W, 6);
    g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 10, Y(0.9)); g.lineTo(cx + 10, Y(0.17)); g.stroke();
    for (const v of [0.8, 0.64, 0.48, 0.32]) { g.fillStyle = '#d8c9a2'; g.beginPath(); g.roundRect(cx - 14, Y(v) - 8, 48, 16, 8); g.fill(); g.lineWidth = 3.5; g.stroke(); }
  }
  if (has('frockfront')) {   // CARD v16: a frock coat open at the front on a waistcoat and a white shirt with a dark cravat
    const vc = L.vestCol ?? '#6e5a44';
    g.fillStyle = vc; g.fillRect(cx - 88, Y(0.98), 176, Y(0.3) - Y(0.98)); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(cx - 88, Y(0.98), 176, Y(0.3) - Y(0.98));
    g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(cx - 58, Y(1.0)); g.lineTo(cx + 58, Y(1.0)); g.lineTo(cx, Y(0.7)); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#2a2d36'; g.beginPath(); g.moveTo(cx - 18, Y(0.95)); g.lineTo(cx + 18, Y(0.95)); g.lineTo(cx, Y(0.78)); g.closePath(); g.fill();
    for (const v of [0.62, 0.52, 0.42]) { g.fillStyle = '#c9a34a'; g.beginPath(); g.arc(cx, Y(v), 9, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); }
  }
  if (has('sailorsuit')) {   // CARD v16: the sailor suit's square collar (trim) with two white stripes, deep at the back, a V at the front
    const tc = L.trim ?? '#2f3d5c';
    const collar = (pts: [number, number][]) => { g.fillStyle = tc; g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke(); };
    collar([[0, Y(1.0)], [210, Y(1.0)], [210, Y(0.58)], [0, Y(0.58)]]); collar([[W - 210, Y(1.0)], [W, Y(1.0)], [W, Y(0.58)], [W - 210, Y(0.58)]]);
    for (const sd of [-1, 1]) collar([[cx + sd * 150, Y(1.0)], [cx + sd * 30, Y(1.0)], [cx, Y(0.62)], [cx + sd * 40, Y(0.62)]]);
    g.strokeStyle = '#f4f1ea'; g.lineWidth = 7; for (const o of [18, 36]) { g.strokeRect(o, Y(1.0) + o * 0.6, 210 - 2 * o, Y(0.58) - Y(1.0) - o * 1.2); g.strokeRect(W - 210 + o, Y(1.0) + o * 0.6, 210 - 2 * o, Y(0.58) - Y(1.0) - o * 1.2); }
  }
  if (has('lapels')) { g.fillStyle = L.trim ?? '#e8e4da'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, Y(0.62)); g.lineTo(cx + s * 70, Y(0.95)); g.lineTo(cx + s * 22, Y(0.95)); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke(); } g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, Y(0.62)); g.lineTo(cx, Y(0.2)); g.stroke(); }
  if (has('collar')) { for (const s of [-1, 1]) { g.fillStyle = '#f4f2ec'; g.beginPath(); g.moveTo(cx, Y(0.8)); g.lineTo(cx + s * 56, Y(0.97)); g.lineTo(cx + s * 8, Y(0.99)); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.stroke(); }
    g.fillStyle = L.trim === '#d9a441' ? '#2a2f3a' : (L.trim ?? '#2a2f3a'); g.beginPath(); g.moveTo(cx - 12, Y(0.84)); g.lineTo(cx + 12, Y(0.84)); g.lineTo(cx + 9, Y(0.6)); g.lineTo(cx, Y(0.56)); g.lineTo(cx - 9, Y(0.6)); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 4; g.stroke(); }
  if (has('pockets')) { for (const [x, v] of [[cx - 110, 0.5], [cx + 110, 0.5], [cx + 110, 0.76]] as [number, number][]) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 46, Y(v), 92, 9); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(x - 46, Y(v), 92, 9); } }
  if (has('buttons')) { g.fillStyle = L.buttonCol ?? L.trim ?? '#d9a441'; for (const v of [0.55, 0.45, 0.35, 0.25]) for (const s of has('lapels') ? [-1, 1] : [0]) { g.beginPath(); g.arc(cx + s * 34, Y(v), 11, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); } }
  if (L.watchChain) {   // opt-in (video 22 phase 5): a gold chain from a buttonhole down to the pocket watch (pocketWatch) on the chest
    const a: [number, number] = [cx + 4, Y(0.76)], b: [number, number] = [cx + 56, Y(0.67)], m: [number, number] = [cx + 22, Y(0.66)];
    for (const [w, col] of [[13, ink], [7, L.watchChain]] as [number, string][]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); } }
  if (has('belt')) { g.fillStyle = '#3a2a1e'; g.fillRect(0, Y(0.31), W, H * 0.06); g.fillStyle = ink; g.fillRect(0, Y(0.31) - 2.5, W, 5); g.fillRect(0, Y(0.31) + H * 0.06 - 2.5, W, 5); g.fillStyle = '#d9a441'; g.fillRect(cx - 26, Y(0.33), 52, H * 0.08); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(cx - 26, Y(0.33), 52, H * 0.08); g.lineWidth = 3; g.strokeRect(cx - 14, Y(0.33) + 10, 28, H * 0.08 - 20); }
  if (has('sash') && L.sashDiag) {   // opt-in: shoulder to hip, a plane cut through the body, so it crosses the front and the back
    const band = H * 0.11, yAt = (x: number) => Y(0.6 + 0.24 * Math.sin(Math.PI * 2 * (x / W - 0.5)));
    g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, yAt(x) - band / 2); for (let x = W; x >= 0; x -= 8) g.lineTo(x, yAt(x) + band / 2); g.closePath();
    g.fillStyle = L.trim ?? '#e2b23a'; g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke(); }
  else if (has('sash')) { g.fillStyle = L.trim ?? '#e2b23a'; g.fillRect(0, Y(0.34), W, H * 0.08); g.fillStyle = ink; g.fillRect(0, Y(0.34) - 2.5, W, 5); g.fillRect(0, Y(0.34) + H * 0.08 - 2.5, W, 5); }
  if (has('scarf')) { g.fillStyle = L.trim ?? '#e2b23a'; g.fillRect(0, Y(0.98), W, H * 0.09); g.fillStyle = ink; g.fillRect(0, Y(0.98) + H * 0.09 - 2.5, W, 5); g.fillStyle = L.trim ?? '#e2b23a'; g.beginPath(); g.moveTo(cx + 30, Y(0.92)); g.lineTo(cx + 80, Y(0.6)); g.lineTo(cx + 40, Y(0.58)); g.lineTo(cx + 10, Y(0.9)); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.stroke(); }
  if (has('neckerchief')) {   // CARD v16: a cloth knotted at the throat, its point hanging down the chest
    const nc = L.scarfCol ?? '#5d7f9c';
    g.fillStyle = nc; g.fillRect(0, Y(1.0), W, Y(0.9) - Y(1.0)); g.fillStyle = ink; g.fillRect(0, Y(0.9) - 3, W, 6);
    g.fillStyle = nc; g.beginPath(); g.moveTo(cx - 64, Y(0.93)); g.lineTo(cx + 64, Y(0.93)); g.lineTo(cx + 6, Y(0.6)); g.closePath(); g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke();
    g.beginPath(); g.ellipse(cx, Y(0.91), 26, 22, 0, 0, 7); g.fillStyle = nc; g.fill(); g.stroke();
  }
  if (has('bowtie')) {   // CARD v16: a bow tie at the throat
    const bc = L.bowCol ?? '#6a2a3a'; g.fillStyle = bc; g.strokeStyle = ink; g.lineWidth = 5;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx, Y(0.95)); g.lineTo(cx + sd * 46, Y(1.0)); g.lineTo(cx + sd * 46, Y(0.88)); g.closePath(); g.fill(); g.stroke(); }
    g.beginPath(); g.ellipse(cx, Y(0.945), 13, 16, 0, 0, 7); g.fill(); g.stroke();
  }
  if (has('braid')) { for (const v of [0.8, 0.72]) for (const [a, b] of [[cx - 150, cx - 70], [cx + 70, cx + 150]]) { g.fillStyle = L.trim ?? '#d9a441'; g.fillRect(a, Y(v) - 6, b - a, 12); g.strokeStyle = ink; g.lineWidth = 3.5; g.strokeRect(a, Y(v) - 6, b - a, 12); } }   // gold braid, each bar outlined
  if (has('patch')) { g.fillStyle = L.trim ?? '#8a6a45'; g.fillRect(cx + 90, Y(0.5), 70, 60); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(cx + 90, Y(0.5), 70, 60); g.setLineDash([8, 7]); g.lineWidth = 2.5; g.strokeRect(cx + 98, Y(0.5) + 8, 54, 44); g.setLineDash([]); }
  if (has('rope')) { g.lineCap = 'butt'; g.strokeStyle = ink; g.lineWidth = 20; g.beginPath(); g.moveTo(cx - 160, Y(0.9)); g.lineTo(cx + 120, Y(0.3)); g.stroke(); g.strokeStyle = '#c9a76a'; g.lineWidth = 12; g.stroke(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.setLineDash([6, 8]); g.stroke(); g.setLineDash([]); g.lineCap = 'round'; }
  // seams and a little cloth texture so the body is never one flat colour (kit-docs 28: detail in three sizes)
  g.globalAlpha = 0.08; g.fillStyle = '#000'; for (let i = 0; i < 900; i++) g.fillRect(hash(i) * W, hash(i + 0.5) * H, 3, 3); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 256, Y(0.95)); g.lineTo(cx + s * 256, Y(0.2)); g.stroke(); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; coatTex.set(L.name, t); return t;
}
/** CARD v16 key light: from the side of the screen the face sun is on, from above and a little in front, so every head,
 *  body and hat turns from a lit side to a shade side whatever the scene's face light does (23 lights faces from the
 *  lens, which flattened them into discs). World direction out of view space. */
const KEY_GLSL = `vec3 keyW(vec3 sunW){ vec3 s = (viewMatrix * vec4(sunW, 0.0)).xyz; float sx = s.x >= 0.0 ? 1.0 : -1.0;
  vec3 kv = normalize(vec3(0.7 * sx, 0.68, 0.36)); return normalize((vec4(kv, 0.0) * viewMatrix).xyz); }`;
// ---------- GLOSS (rule V9): the reference's shiny cloth: a wrapped sun, a sky/ground fill, a soft specular hotspot,
// a sky-coloured sheen on the upper edges and a darker rim on the shade side ----------
const GLOSS_U = {sun: FACE_U.fSun, sunCol: {value: new THREE.Color('#fff1dc')}, sky: {value: new THREE.Color('#a9cdf0')}, ground: {value: new THREE.Color('#8a7a66')}};
function glossMaterial(o: {map?: THREE.Texture; col?: string; gloss?: number; spec?: number}) {
  return new THREE.ShaderMaterial({
    defines: o.map ? {USE_GMAP: ''} : {},
    uniforms: {...GLOSS_U, gmap: {value: o.map ?? null}, col: {value: new THREE.Color(o.col ?? '#ffffff')}, gloss: {value: o.gloss ?? 1}, spec: {value: o.spec ?? 0.55}},
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: nanSafe(`uniform vec3 sun; uniform vec3 sunCol; uniform vec3 sky; uniform vec3 ground; uniform vec3 col; uniform float gloss; uniform float spec;
      ${KEY_GLSL}
      #ifdef USE_GMAP
      uniform sampler2D gmap;
      #endif
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){
        vec3 base = col;
        #ifdef USE_GMAP
        base *= texture2D(gmap, vUv).rgb;
        #endif
        vec3 N = normalize(vN), L = ${V16 ? 'keyW(sun)' : 'normalize(sun)'}, V = normalize(vV), H = normalize(L + V);
        float d = dot(N, L), diff = ${V16 ? 'smoothstep(-0.2, 0.5, d)' : 'smoothstep(-0.35, 0.65, d)'};
        vec3 hemi = mix(ground, sky, N.y * 0.5 + 0.5);
        vec3 c = base * (${HEMI_S} * hemi + 0.8 * diff * sunCol);   // rule V13 of video 21: bright, never dull
        c *= mix(${UNDER_S}, 1.0, smoothstep(-0.85, 0.35, N.y));                                  // undersides darker (soft occlusion)
        float nv = max(dot(N, V), 0.0), fr = pow(1.0 - nv, 2.2);
        c += sunCol * pow(max(dot(N, H), 0.0), 9.0) * 0.22 * spec * gloss;                  // a broad soft sheen
        c += sunCol * pow(max(dot(N, H), 0.0), 70.0) * 0.3 * gloss;                         // the glint inside it
        c = mix(c, sky * 0.85, fr * 0.5 * gloss * smoothstep(-0.4, 0.8, N.y));             // sky reflected on the edges
        c *= 1.0 - ${SHRIM_S} * pow(1.0 - nv, 3.0) * (1.0 - diff);                               // darker rim on the shade side
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`),
  });
}
const coatMat = new Map<string, THREE.ShaderMaterial>();
const bodyMat = (L: CardLook) => { let m = coatMat.get(L.name); if (!m) { m = glossMaterial({map: costume(L), gloss: V16 ? L.shine ?? 0 : 0}); coatMat.set(L.name, m); } return m; };

// ---------- the head: a lit white ball (warm lit side, cool shade side, a rim), outlined by a camera-facing ring ----------
const headMat = new Map<string, THREE.ShaderMaterial>();
function headMaterial(skin: string) {
  let m = headMat.get(skin); if (m) return m;
  if (V16) { m = headMaterial16(skin); headMat.set(skin, m); return m; }
  m = new THREE.ShaderMaterial({
    uniforms: {sun: FACE_U.fSun, base: {value: new THREE.Color(skin)}, shade: {value: new THREE.Color(BOLD?.shade ?? '#aab8d8')}, rim: {value: new THREE.Color('#fff4e2')}},
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: nanSafe('uniform vec3 sun; uniform vec3 base; uniform vec3 shade; uniform vec3 rim; varying vec3 vN; varying vec3 vV;\n'
      + 'void main(){ float d = dot(normalize(vN), normalize(sun)); float lit = smoothstep(-0.55, 0.6, d);\n'
      + ' vec3 c = mix(base * shade * 1.05, base, lit); float r = pow(1.0 - max(0.0, dot(normalize(vN), vV)), 3.0) * smoothstep(-0.2, 0.5, d);\n'
      + ' c = mix(c, rim, r * ' + RIM_S + '); vec3 V = normalize(vV), H = normalize(normalize(sun) + V); c += vec3(1.0,0.97,0.9) * pow(max(dot(normalize(vN), H), 0.0), 40.0) * 0.28;\n'
      + ' float up = smoothstep(-0.2, 0.9, normalize(vN).y) * pow(1.0 - max(dot(normalize(vN), V), 0.0), 1.3); c = mix(c, vec3(0.62,0.76,0.95), up * ' + SKY_S + ');\n' + ' c *= mix(0.8, 1.0, smoothstep(-0.9, 0.2, normalize(vN).y));\n'
      + ' gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}'),
  });
  headMat.set(skin, m); return m;
}
/** CARD v16 head: a shaded ball (the reference): a warm cream lit side, a clear soft terminator, a cool blue shade side with
 *  a slightly darker core just past the terminator, a warm bounce at the bottom of the shade, a pale rim on the lit edge
 *  and a small soft highlight. Lit by the v16 key (KEY_GLSL) so the turn shows in every shot. */
const FACE_KEY = SZ_ON ? XV('fkey', 1.1) : 1, FACE_HL = SZ_ON ? XV('fhl', 0.2).toFixed(3) : '0.12';
function headMaterial16(skin: string) {
  // round 3 (the user: "fix blue faces"): a cream face whose lit side covers most of it; the shade is a soft,
  // low-saturation cool grey band on one side only, and never darker than SHADE_MAX of the way (a warm floor)
  const base = new THREE.Color(skin), shade = base.clone().multiply(new THREE.Color(BOLD?.shade ?? '#c3c9dc'));
  // (the reference Shorts study, change 5, with its switch) the lit side a little over the paint (FACE_KEY) and a stronger soft
  // highlight (FACE_HL), so a face reaches p95 >= 243 and p99 >= 250 after the grade; the shade side as before
  if (FACE_KEY !== 1) base.multiplyScalar(FACE_KEY);
  return new THREE.ShaderMaterial({
    uniforms: {sun: FACE_U.fSun, base: {value: base}, shade: {value: shade}, rim: {value: new THREE.Color('#fff8ec')}},
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: nanSafe('uniform vec3 sun; uniform vec3 base; uniform vec3 shade; uniform vec3 rim; varying vec3 vN; varying vec3 vV;\n' + KEY_GLSL + '\n'
      + 'vec3 keyH(vec3 sunW){ vec3 s = (viewMatrix * vec4(sunW, 0.0)).xyz; float sx = s.x >= 0.0 ? 1.0 : -1.0;\n'
      + ' vec3 kv = normalize(vec3(0.55 * sx, 0.5, 0.67)); return normalize((vec4(kv, 0.0) * viewMatrix).xyz); }\n'
      + 'void main(){ vec3 N = normalize(vN), V = normalize(vV), L = keyH(sun); float d = dot(N, L);\n'
      + ' float lit = smoothstep(-0.32, 0.22, d); vec3 c = mix(shade, base, max(lit, 0.18));\n'
      + ' float core = smoothstep(-0.55, -0.2, d) * (1.0 - smoothstep(-0.2, 0.0, d)); c *= 1.0 - 0.04 * core;\n'
      + ' float bounce = smoothstep(0.1, -0.85, N.y) * (1.0 - lit); c += vec3(0.07, 0.05, 0.02) * bounce;\n'
      + ' float fr = pow(clamp(1.0 - dot(N, V), 0.0, 1.0), 3.0); c = mix(c, rim, fr * 0.45 * lit);\n'
      + ' vec3 H = normalize(L + V); c += vec3(1.0, 0.97, 0.9) * pow(max(dot(N, H), 0.0), 24.0) * ' + FACE_HL + ';\n'
      + ' gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}'),
  });
}
const sphere = new THREE.SphereGeometry(1, 40, 28);
const ringGeo = new THREE.RingGeometry(0.985, 1 + INK / HEAD_R, 64);

// ---------- face layers on a camera-facing plane (our charparts textures; anchors are their own centres) ----------
const unit = new THREE.PlaneGeometry(1, 1);
const faceMats = new Map<string, THREE.MeshBasicMaterial>();
const fmat = (p: PartTex) => { let m = faceMats.get(p.key); if (!m) { m = new THREE.MeshBasicMaterial({map: p.tex, transparent: true, alphaTest: 0.4, depthWrite: false, toneMapped: false}); if (BOLD) markColour(m, BOLD.mark); faceMats.set(p.key, m); } return m; };
/** CARD_BOLD: the texture's dark lines (linear luma under ~0.03) become `col`, fading back to the texture's own colour by 0.12 */
function markColour(m: THREE.MeshBasicMaterial, col: string) {
  const c = new THREE.Color(col);
  m.onBeforeCompile = (s) => {
    s.uniforms.markCol = {value: c};
    s.fragmentShader = 'uniform vec3 markCol;\n' + s.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n float markL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\n diffuseColor.rgb = mix(markCol, diffuseColor.rgb, smoothstep(0.03, 0.12, markL));');
  };
  m.customProgramCacheKey = () => 'mark' + col;
}
/** (the reference Shorts study, change 12: the turn fade) a face material at opacity op (0..1): a cached copy, its alpha test
 *  scaled with it; op 1 = the material itself */
const fadedMats = new Map<THREE.Material, Map<number, THREE.Material>>();
function faded<M extends THREE.Material>(m: M, op: number): M {
  if (op >= 1) return m;
  let by = fadedMats.get(m); if (!by) { by = new Map(); fadedMats.set(m, by); }
  let f = by.get(op); if (!f) { f = m.clone(); f.transparent = true; f.opacity = m.opacity * op; f.alphaTest = m.alphaTest * op; f.depthWrite = false; by.set(op, f); }
  return f as M;
}
const FacePart: React.FC<{p: PartTex; x?: number; y?: number; sx?: number; sy?: number; z?: number; op?: number}> = ({p, x = 0, y = 0, sx = 1, sy = 1, z = 0, op = 1}) =>
  <mesh geometry={unit} material={faded(fmat(p), op)} position={[(p.w / 2 - p.ax) * sx + x, (p.ay - p.h / 2) * sy + y, z]} scale={[p.w * sx, p.h * sy, 1]} layers={NOINK} renderOrder={20} />;

// ---------- hats (3D volumes on the head, each with an ink shell). One recognisable hat per role (rule V8 of video 21) ----------
const matC = new Map<string, THREE.Material>();
/** hats, boots and small props: the same gloss as the cloth */
const lam = (c: string) => { let m = matC.get(c); if (!m) { m = glossMaterial({col: c, gloss: 0}); matC.set(c, m); } return m; };
const texMats = new Map<string, THREE.Material>();
/** a hat material with a painted pattern (knit ribs, toque pleats, stitching) */
function patMat(key: string, col: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.Material {
  let m = texMats.get(key + col); if (m) return m;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = col; g.fillRect(0, 0, 256, 128); draw(g, 256, 128);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping;
  m = glossMaterial({map: tx, gloss: 0}); texMats.set(key + col, m); return m;
}
const ribs = (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h); };
const pleats = (g: CanvasRenderingContext2D, w: number, h: number) => { g.strokeStyle = 'rgba(120,110,95,0.45)'; g.lineWidth = 3; for (let x = 0; x < w; x += 21) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } };
const stitch = (g: CanvasRenderingContext2D, w: number, h: number) => { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.setLineDash([6, 5]); g.lineWidth = 2; for (const y of [h * 0.3, h * 0.7]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } };
/** false under a hat (video 23 stills review 2026-12-23, B48): a brim's shadow-map texels lay on the forehead as a
 *  jagged grey band in close-ups; the v16 hats in parts16 already cast none */
const CastCtx = React.createContext(true);
const Inked: React.FC<{geo: THREE.BufferGeometry; col?: string; m?: THREE.Material; pos?: V3; rot?: V3; sc?: V3; ink?: number}> = ({geo, col = '#ffffff', m, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1], ink = 1}) => {
  const k = 1 + INK * 3 * ink, cast = React.useContext(CastCtx);
  return <group position={pos} rotation={rot} scale={sc}>
    <mesh geometry={geo} material={m ?? lam(col)} castShadow={cast} layers={NOINK} />
    {ink > 0 && <mesh geometry={geo} material={INK_MAT} scale={[k, k, k]} layers={NOINK} />}
  </group>;
};
/** a lathe from [radius, height] pairs (metres in units of the head radius) */
/** make a geometry's faces point outward (away from its centre line), so the fill shows and the back-face ink shell sits behind */
function outward<T extends THREE.BufferGeometry>(g: T): T {
  if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingBox();
  const cy = (g.boundingBox!.min.y + g.boundingBox!.max.y) / 2, p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  let s = 0; for (let i = 0; i < p.count; i++) s += n.getX(i) * p.getX(i) + n.getY(i) * (p.getY(i) - cy) + n.getZ(i) * p.getZ(i);
  if (s < 0) {
    if (g.index) { const ix = g.index.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = k; } g.index.needsUpdate = true; }
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); n.needsUpdate = true;
  }
  return g;
}
const lathe = (pts: [number, number][], seg = 40) => outward(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg, Math.PI, Math.PI * 2));   // the seam at the back
const G = {
  dome: new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), cyl: new THREE.CylinderGeometry(1, 1, 1, 32), torus: new THREE.TorusGeometry(1, 0.28, 12, 36),
  ball: new THREE.SphereGeometry(1, 16, 12), cone: new THREE.ConeGeometry(1, 1, 24),
  // the sailor's white hat: a round crown with a turned-up brim all round (the classic white sailor hat)
  dixie: lathe([[0.001, 0.62], [0.42, 0.62], [0.62, 0.6], [0.72, 0.52], [0.76, 0.3], [0.8, 0.0]]), dixieBrim: new THREE.TorusGeometry(0.92, 0.15, 12, 40),
  // the captain's cap: a band, then a wide flat white top that overhangs it
  capBand: lathe([[0.9, -0.02], [0.92, 0.22], [0.9, 0.24]]),
  capTop: lathe([[0.001, 0.46], [0.9, 0.45], [1.16, 0.4], [1.2, 0.34], [1.1, 0.26], [0.9, 0.22]]),
  visor: (() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.78, Math.PI * 1.02, Math.PI * 1.98, false); s.absarc(0, 0, 0.5, Math.PI * 1.98, Math.PI * 1.02, true); return new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: false, curveSegments: 20}); })(),
  // the sou'wester: a soft round crown and a brim that slopes down, longer at the back than at the front
  feltCrown: lathe([[0.001, 0.6], [0.35, 0.66], [0.62, 0.6], [0.72, 0.42], [0.76, 0.12], [0.78, 0.0]]),
  swCrown: lathe([[0.001, 0.86], [0.5, 0.82], [0.8, 0.62], [0.96, 0.3], [1.0, 0.05]]),
  swBrim: (() => { const g = lathe([[0.96, 0.04], [1.22, -0.06], [1.5, -0.2], [1.62, -0.28]], 48); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = Math.hypot(p.getX(i), z); if (r > 1) { const back = z < 0 ? 1 + 0.55 * (-z / r) : 1 - 0.35 * (z / r); const k = 1 + (back - 1) * (r - 0.96) / 0.66; p.setX(i, p.getX(i) * k); p.setZ(i, z * k); p.setY(i, p.getY(i) - (z < 0 ? 0.12 * (-z / r) * (r - 0.96) : 0)); } }
    return outward(g); })(),
  // the chef's toque: a pleated tube with a puffed top
  toque: new THREE.CylinderGeometry(0.78, 0.74, 1.15, 24, 1, true), toqueTop: lathe([[0.001, 0.52], [0.6, 0.5], [0.98, 0.32], [1.02, 0.12], [0.8, 0.0]]),
  // the flat cap: a soft wide top pulled forward, with a short peak
  flatTop: lathe([[0.001, 0.46], [0.7, 0.45], [1.12, 0.3], [1.16, 0.14], [1.0, 0.0]]),
  peak: (() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.72, Math.PI * 1.15, Math.PI * 1.85, false); s.absarc(0, 0, 0.45, Math.PI * 1.85, Math.PI * 1.15, true); return new THREE.ExtrudeGeometry(s, {depth: 0.04, bevelEnabled: false, curveSegments: 16}); })(),
  // the watch cap (knit beanie): a tall soft crown with a thick folded cuff
  beanieTop: lathe([[0.001, 0.98], [0.42, 0.96], [0.76, 0.8], [0.98, 0.45], [1.03, 0.2]]), cuff: lathe([[1.05, -0.02], [1.1, 0.04], [1.1, 0.26], [1.04, 0.3]]),
  // the headscarf: a cloth dome over the head with a knot under the chin side
  scarf: lathe([[0.001, 1.02], [0.6, 0.96], [0.98, 0.62], [1.06, 0.1], [1.04, -0.35]]),
};
function Hat({L}: {L: CardLook}) {
  const R = HEAD_R, c = L.hatCol ?? '#d6332b', c2 = L.hatCol2 ?? '#f4efe4', s = (k = 1): V3 => [R * k, R * k, R * k];
  switch (L.hat) {
    case 'beanie': return <group position={[0, R * 0.28, 0]} rotation={[-0.1, 0, 0.05]}>
      <Inked geo={G.beanieTop} m={patMat('rib', c, ribs)} sc={s()} />
      <Inked geo={G.cuff} m={patMat('rib', c, ribs)} sc={s()} /></group>;
    case 'captain': return <group position={[0, R * 0.62, 0]} rotation={[-0.1, 0, 0]} scale={L.hatK ?? [1, 1, 1]}>
      <Inked geo={G.capBand} m={patMat('capband', c, (g, w, h) => { g.fillStyle = (BOLD && L.buttonCol) || '#d9a441'; g.fillRect(0, h * 0.42, w, h * 0.16); g.fillStyle = INK_COL; g.fillRect(0, h * 0.4, w, 3); g.fillRect(0, h * 0.58, w, 3); })} sc={s()} />
      <Inked geo={G.capTop} col={c2} sc={s()} />
      <Inked geo={G.visor} col="#141418" pos={[0, R * 0.04, 0]} rot={[-(Math.PI / 2 - 0.42), 0, 0]} sc={s()} />
      <Inked geo={G.ball} col="#d9a441" pos={[0, R * 0.36, R * 0.98]} sc={[R * 0.17, R * 0.13, R * 0.06]} /></group>;
    case 'sailor': return <group position={[0, R * 0.52, -R * 0.06]} rotation={[-0.32, 0, 0.1]}>
      <Inked geo={G.dixie} col="#f7f6f2" sc={s()} />
      <Inked geo={G.dixieBrim} col="#f2f0ea" pos={[0, R * 0.12, 0]} rot={[Math.PI / 2, 0, 0]} sc={[R, R, R * 1.5]} /></group>;
    // opt-in (video 22 pass 3): a top hat, a bowler, a soft wide-brimmed felt hat, each with a band
    case 'tophat': return <group position={[0, R * 0.55, 0]} rotation={[-0.08, 0, 0]}>
      <Inked geo={G.cyl} col={c} pos={[0, R * 0.62, 0]} sc={[R * 0.68, R * 1.2, R * 0.68]} />
      <Inked geo={G.cyl} col={c2} pos={[0, R * 0.16, 0]} sc={[R * 0.69, R * 0.2, R * 0.69]} ink={0.5} />
      <Inked geo={G.cyl} col={c} pos={[0, R * 0.02, 0]} sc={[R * 1.1, R * 0.06, R * 1.1]} /></group>;
    case 'bowler': return <group position={[0, R * 0.5, 0]} rotation={[-0.08, 0, 0]}>
      <Inked geo={G.dome} col={c} pos={[0, R * 0.08, 0]} sc={[R * 0.82, R * 0.86, R * 0.86]} />
      <Inked geo={G.cyl} col={c2} pos={[0, R * 0.16, 0]} sc={[R * 0.83, R * 0.16, R * 0.87]} ink={0.5} />
      <Inked geo={G.cyl} col={c} pos={[0, R * 0.04, 0]} sc={[R * 1.08, R * 0.05, R * 1.12]} /></group>;
    case 'huhcap': return <group scale={[R, R, R]}><HuhCap col={c} inkCol={L.hatCol2 ?? INK_COL} m={MATS16} /></group>;
    case 'pompom': return <group scale={[R, R, R]}><PompomCap col={c} pom={c2} m={MATS16} /></group>;
    case 'officer': return <group scale={[R, R, R]}><OfficerCap band={c} top={c2} gold={L.buttonCol ?? '#d9a441'} m={MATS16} /></group>;
    case 'sailorcap': return <group scale={[R, R, R]}><SailorCap band={c} top={c2} m={MATS16} /></group>;
    case 'sunhat': return <group scale={[R, R, R]}><SunHat straw={c} ribbon={c2} flowers={L.flowers ?? ['#e8a0b4', '#f2efe6', '#b7a6d8']} m={MATS16} /></group>;
    case 'boater': return <group position={[0, R * 0.52, 0]} rotation={[-0.1, 0, 0.04]}>
      <Inked geo={G.cyl} m={patMat('straw', c, ribs)} pos={[0, R * 0.2, 0]} sc={[R * 0.74, R * 0.36, R * 0.74]} />
      <Inked geo={G.cyl} col={c2} pos={[0, R * 0.1, 0]} sc={[R * 0.75, R * 0.15, R * 0.75]} ink={0.5} />
      <Inked geo={G.cyl} m={patMat('straw', c, ribs)} pos={[0, R * 0.02, 0]} sc={[R * 1.3, R * 0.05, R * 1.3]} /></group>;
    case 'felt': return <group position={[0, R * 0.5, 0]} rotation={[-0.12, 0, 0]}>
      <Inked geo={G.feltCrown} col={c} sc={s()} />
      <Inked geo={G.cyl} col={c2} pos={[0, R * 0.13, 0]} sc={[R * 0.75, R * 0.16, R * 0.75]} ink={0.5} />
      <Inked geo={G.cyl} col={c} pos={[0, R * 0.02, 0]} sc={[R * 1.42, R * 0.05, R * 1.42]} /></group>;
    case 'souwester': return <group position={[0, R * 0.34, -R * 0.02]} rotation={[-0.06, 0, 0]}>
      <Inked geo={G.swCrown} m={patMat('stitch', c, stitch)} sc={s()} />
      <Inked geo={G.swBrim} col={c} sc={s()} /></group>;
    case 'toque': return <group position={[0, R * 0.6, 0]}>
      <Inked geo={G.toque} m={patMat('pleat', '#f8f6f0', pleats)} pos={[0, R * 0.58, 0]} sc={s()} />
      <Inked geo={G.toqueTop} col="#fbfaf6" pos={[0, R * 1.12, 0]} sc={[R * 1.08, R * 1.0, R * 1.08]} />
      <Inked geo={G.cyl} col="#ece8de" pos={[0, R * 0.08, 0]} sc={[R * 0.82, R * 0.16, R * 0.82]} /></group>;
    case 'flatcap': return <group position={[0, R * 0.5, R * 0.1]} rotation={[-0.2, 0, 0]}>
      <Inked geo={G.flatTop} m={patMat('stitch', c, stitch)} sc={[R, R, R * 1.06]} />
      <Inked geo={G.peak} col={c} pos={[0, R * 0.02, R * 0.36]} rot={[-(Math.PI / 2 - 0.62), 0, 0]} sc={[R * 1.1, R * 1.1, R * 1.1]} />
      <Inked geo={G.ball} col={c} pos={[0, R * 0.36, 0]} sc={[R * 0.08, R * 0.05, R * 0.08]} /></group>;
    case 'scarf': return <group position={[0, R * 0.04, -R * 0.03]}>
      <Inked geo={G.scarf} m={patMat('dots', c, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.55)'; for (let x = 6; x < w; x += 22) for (let y = 6; y < h; y += 22) { g.beginPath(); g.arc(x + (y % 44 ? 11 : 0), y, 4, 0, 7); g.fill(); } })} sc={[R * 1.02, R * 1.0, R * 1.02]} />
      <Inked geo={G.ball} col={c} pos={[R * 0.55, R * 0.92, R * 0.35]} sc={[R * 0.2, R * 0.16, R * 0.16]} />
      <Inked geo={G.cone} col={c} pos={[R * 0.78, R * 0.98, R * 0.42]} rot={[0, 0, -1.1]} sc={[R * 0.12, R * 0.32, R * 0.08]} />
      <Inked geo={G.cone} col={c} pos={[R * 0.72, R * 1.12, R * 0.28]} rot={[0.3, 0, -0.5]} sc={[R * 0.1, R * 0.28, R * 0.07]} /></group>;
    default: return L.hair ? <group position={[0, R * 0.45, -0.02]}><Inked geo={G.dome} col={L.hair} sc={[R * 1.03, R * 0.6, R * 1.03]} /></group> : null;
  }
}

/** CARD v16 parts' materials: the same gloss and ink as the hats */
const MATS16 = {mat: (c: string) => lam(c), ink: INK_MAT, inkW: INK};
/** CARD v16: where each hat's lower edge sits on the head ball (height angle, radians): the hair grows below it */
const HAT_LOW: Partial<Record<CardHat, number>> = {beanie: 0.3, huhcap: 0.52, pompom: 0.32, officer: 0.66, sailorcap: 0.58, sunhat: 0.6, captain: 0.62, sailor: 0.5, boater: 0.55, bowler: 0.5,
  tophat: 0.55, felt: 0.5, flatcap: 0.5, souwester: 0.2, toque: 0.62, scarf: -0.2, none: 0.75};
const HAIR_DARK = ['#2a1e1a', '#3b2a20', '#1f1b22', '#4a3222'];
/** the hair colour of a look: its own, else its sideburns', beard's or moustache's, else a dark brown by name */
const hairCol = (L: CardLook) => L.hair ?? L.sideburns ?? L.beard ?? L.moustache ?? HAIR_DARK[Math.floor(hash(L.name.length * 7.3 + L.name.charCodeAt(0)) * HAIR_DARK.length)];
/** opt-in (CardLook.sideburns, video 22 phase 5): grey hair under the hat, a tuft at each temple and a band at the back,
 *  in the head's own frame */
function Sideburns({col}: {col: string}) {
  const R = HEAD_R;
  return <group>
    {[-1, 1].map((sd) => <Inked key={sd} geo={G.ball} col={col} pos={[sd * R * 0.9, R * 0.3, -R * 0.32]} sc={[R * 0.12, R * 0.2, R * 0.2]} />)}
    <Inked geo={G.ball} col={col} pos={[0, R * 0.2, -R * 0.82]} sc={[R * 0.78, R * 0.26, R * 0.3]} />
  </group>;
}
/** opt-in (CardLook.pocketWatch, video 22 phase 5): a gold pocket watch, flat and facing the lens: an ink edge, the gold
 *  case, a crown with its ring on top, a cream dial with twelve ticks and two dark hands */
function PocketWatch({p, q, r, col}: {p: THREE.Vector3; q: THREE.Quaternion; r: number; col: string}) {
  const ink = flatMat(INK_COL), gold = flatMat(col), dial = flatMat('#f6efdc');
  return <group position={p} quaternion={q} scale={[r, r, r]}>
    <mesh geometry={blob} material={ink} scale={1.16} position={[0, 0, 0.001]} layers={NOINK} renderOrder={23} />
    <mesh geometry={blob} material={ink} scale={[0.34, 0.3, 1]} position={[0, 1.12, 0.001]} layers={NOINK} renderOrder={23} />
    <mesh geometry={loupeRing} material={ink} scale={[0.34, 0.34, 1]} position={[0, 1.42, 0.001]} layers={NOINK} renderOrder={23} />
    <mesh geometry={blob} material={gold} scale={[0.24, 0.2, 1]} position={[0, 1.12, 0.002]} layers={NOINK} renderOrder={24} />
    <mesh geometry={blob} material={gold} scale={1.0} position={[0, 0, 0.002]} layers={NOINK} renderOrder={24} />
    <mesh geometry={blob} material={ink} scale={0.8} position={[0, 0, 0.003]} layers={NOINK} renderOrder={25} />
    <mesh geometry={blob} material={dial} scale={0.74} position={[0, 0, 0.004]} layers={NOINK} renderOrder={26} />
    {Array.from({length: 12}, (_, i) => { const a = i * Math.PI / 6;
      return <mesh key={i} geometry={unitBox} material={ink} position={[Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0.005]} rotation={[0, 0, -a]} scale={[0.045, i % 3 ? 0.08 : 0.15, 1]} layers={NOINK} renderOrder={27} />; })}
    <mesh geometry={unitBox} material={ink} position={[0.13, 0.16, 0.006]} rotation={[0, 0, -0.68]} scale={[0.08, 0.42, 1]} layers={NOINK} renderOrder={28} />
    <mesh geometry={unitBox} material={ink} position={[-0.17, 0.06, 0.006]} rotation={[0, 0, 1.24]} scale={[0.07, 0.36, 1]} layers={NOINK} renderOrder={28} />
    <mesh geometry={blob} material={ink} scale={0.08} position={[0, 0, 0.007]} layers={NOINK} renderOrder={29} />
  </group>;
}
const unitBox = new THREE.PlaneGeometry(1, 1);
/** the bushy brow (opt-in browCol): a tuft wider at the outer end, its tip curling down (x > 0 is outward) */
const browGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.045, -0.006); s.bezierCurveTo(-0.03, 0.018, 0.02, 0.024, 0.052, 0.012);
  s.lineTo(0.06, -0.012); s.bezierCurveTo(0.04, -0.004, 0.0, -0.008, -0.045, -0.006); return new THREE.ShapeGeometry(s); })();
const loupeRing = new THREE.RingGeometry(0.78, 1, 40);
const loupeGlass = new THREE.MeshBasicMaterial({color: '#d7e8f0', transparent: true, opacity: 0.28, depthWrite: false});
/** opt-in (CardLook.earTool, video 22): a screwdriver behind the ear, the handle forward and low, the shaft up under
 *  the cap; drawn in the head's own frame so it turns with the head */
function EarTool({side, handle}: {side: -1 | 1; handle: string}) {
  const R = HEAD_R;
  return <group position={[side * R * 0.99, R * 0.02, -R * 0.02]} rotation={[-0.95, 0, side * 0.1]}>
    <Inked geo={G.cyl} col={handle} pos={[0, -0.035, 0]} sc={[0.021, 0.085, 0.021]} />
    <Inked geo={G.cyl} col="#9aa0aa" pos={[0, 0.02, 0]} sc={[0.012, 0.03, 0.012]} ink={0.6} />
    <Inked geo={G.cyl} col="#b9bec8" pos={[0, 0.095, 0]} sc={[0.007, 0.13, 0.007]} ink={0.6} />
  </group>;
}

// ---------- ink tubes ----------
function tube(pts: THREE.Vector3[], r: number) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 16, r, 8, false);
}
const capGeo = new THREE.SphereGeometry(1, 12, 10);
const Stroke: React.FC<{pts: THREE.Vector3[]; r: number; col?: string}> = ({pts, r, col}) => {
  const geo = React.useMemo(() => tube(pts, r), [pts.map((p) => p.toArray().map((v) => v.toFixed(3)).join(',')).join('|'), r]);
  React.useEffect(() => () => geo.dispose(), [geo]);
  const m = col ? lam(col) : INK_FRONT;
  return <>
    <mesh geometry={geo} material={m} castShadow layers={NOINK} />
    <mesh geometry={capGeo} material={m} position={pts[0]} scale={[r, r, r]} layers={NOINK} />
    <mesh geometry={capGeo} material={m} position={pts[pts.length - 1]} scale={[r, r, r]} layers={NOINK} />
  </>;
};

/** CARD v16: a coloured tube with an ink edge (trouser legs, cuffs) */
const InkTube: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r: number; col: string}> = ({a, b, r, col}) => {
  const d = b.clone().sub(a), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return <group position={mid} quaternion={q}>
    <mesh geometry={G.cyl} material={lam(col)} scale={[r, len, r]} castShadow layers={NOINK} />
    <mesh geometry={G.cyl} material={INK_MAT} scale={[r + INK * 0.8, len + INK * 0.6, r + INK * 0.8]} layers={NOINK} />
  </group>;
};
// ---------- poses: chars_card/pose.ts (actPose, the three-beat blend, the track) ----------
const blinkAt = (f: number, s: number) => { const per = 78 + Math.floor(hash(s * 3.1) * 64), ph = (f + Math.floor(hash(s + 9) * per)) % per; return ph < 3; };
const viseme = (f: number, s: number): Vis => { const h = hash(Math.floor((f + s * 7) / 3) * 1.37 + s); return h < 0.15 ? 'M' : h < 0.55 ? 'A' : h < 0.8 ? 'E' : 'O'; };

// ---------- the reference Shorts study (kit-docs 43, section 22): opt-in pieces the people layer switches on ----------
/** opt-in story export CARD_RECOLOUR (change 5): the colour a look names -> the colour the card paints, so the cloth
 *  shows the wanted colour after the layer's grade; absent = the look's own colours, as before */
const RECOLOUR = (STORY_LOOK as unknown as {CARD_RECOLOUR?: Record<string, string> | null}).CARD_RECOLOUR ?? null;
const recoloured = new WeakMap<CardLook, CardLook>();
function recolour(L: CardLook): CardLook {
  if (!RECOLOUR) return L;
  let r = recoloured.get(L); if (r) return r;
  const o: Record<string, unknown> = {...L};
  for (const k of Object.keys(o)) { const v = o[k]; if (k !== 'name' && typeof v === 'string' && v[0] === '#') o[k] = RECOLOUR[v.toLowerCase()] ?? v; }
  r = o as unknown as CardLook; recoloured.set(L, r); return r;
}
/** what the layer knows from the frames round this one (change 12; the card itself sees one frame) */
export type CardHist = {
  /** the face's opacity through a turn (away: 1, 0.5, 0.15, then the back view); absent = 1 or 0 by the view */
  faceK?: number;
  /** per hand: a held point `at` it is travelling to or leaving and how far it has taken the hand over (0..1) */
  grab?: {L?: {at: V3; k: number}; R?: {at: V3; k: number}};
};
/** true when the card shows its back to a camera at cam (the same test CardCharacter draws by) */
export function cardBack(c: CardP, cam: THREE.Vector3): boolean {
  if (c.back) return true;
  const toCam = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), face = c.face ?? toCam;
  let gazeYaw = face; if (c.gaze === 'cam') gazeYaw = toCam; else if (c.gaze) gazeYaw = Math.atan2(c.gaze[0] - c.p[0], c.gaze[2] - c.p[2]);
  const headYaw = lerp(face, gazeYaw, 0.7), rel = Math.atan2(Math.sin(headYaw - toCam), Math.cos(headYaw - toCam));
  return Math.abs(rel) > 2.3;
}
/** the act a card person is in on this frame: the new act from its mark's own frame on (lf >= 0), the old one before */
const actNow = (c: CardP): CardAct => ((c.lf ?? 99) < 0 && c.cfrom ? c.cfrom.act : c.cact ?? 'idle');

// ---------- the character ----------
export const CardCharacter: React.FC<{c: CardP; f: number; cam: THREE.Vector3; h?: CardHist}> = ({c, f, cam, h}) => {
  const L = recolour(c.card), S = L.scale ?? 1, fat = V16 ? 1 + ((L.fat ?? 1) - 1) * 0.6 : L.fat ?? 1, s = c.seed ?? nameSeed(c.card.name);
  const toCam = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  const face = c.face ?? toCam;
  // the pose: from the previous act to this one, along three beats (or a plain ease)
  // (the reference Shorts, with its switch) the stage keys its marks on whole frames (lf an integer), so inside one frame's
  // shutter the gesture stood still: the sub-frame part of f is added to lf for the pose. Drawn face states (the
  // expression, the blink, the mouth shape) change on whole frames only (fi), so no face is a mix of two inside a shutter.
  const fr = SZ_ON ? f - Math.round(f) : 0, fi = SZ_ON ? Math.round(f) : f;
  const {pose, kRaw} = cardPose(fr !== 0 && c.lf !== undefined && c.lf < 99 && Number.isInteger(c.lf) ? {...c, lf: c.lf + fr} : c, f, s);
  // the face changes ON the word (the mark's own frame, lf >= 0); the hands keep their three beats (change 12). Before:
  // at half of the blend, about 3 frames after the word
  const expr = ((SZ_ON ? (c.lf ?? 99) < 0 : kRaw < 0.5) && c.cfrom?.expr) ? c.cfrom.expr : (c.expr ?? 'neutral');
  // breathing and weight shift: nobody holds still (B23)
  // (calm: a slow small breath, about 3 s a breath, and no sway)
  const br = c.calm ? Math.sin(f * 0.07 + s) : Math.sin(f * 0.13 + s);
  const breathe = 1 + (c.calm ? 0.006 : 0.012) * br, sway = c.calm ? 0 : 0.012 * Math.sin(f * 0.07 + s * 2);
  // the face turn relative to the camera: features slide and squash; behind the head, no face
  let gazeYaw = face; if (c.gaze === 'cam') gazeYaw = toCam; else if (c.gaze) gazeYaw = Math.atan2(c.gaze[0] - c.p[0], c.gaze[2] - c.p[2]);
  const headYaw = lerp(face, gazeYaw, 0.7), rel = Math.atan2(Math.sin(headYaw - toCam), Math.cos(headYaw - toCam));
  const back = c.back || Math.abs(rel) > 2.3, turn = cl(Math.sin(rel) * 1.25, -1, 1);
  // (B66, video 23 stills review 2026-12-22) the face is a plane that stays toward the lens, so hair turned with the head
  // swung its side and back spikes in front of it (black shards across every turned face): while the face shows, the
  // hair turns at most 0.4 rad off the lens (its clear front, 110 degrees wide, stays over the face; the fringe stays
  // above the brows); seen from behind it turns with the head
  const hairTurn = back ? 0 : cl(rel, -0.4, 0.4) - rel;
  const e = EXPR[expr], eyeK = blinkAt(fi, s) && e.e !== 'closed' && e.e !== 'happy' ? 'blink' : e.e;
  const e16 = EXPR16[expr], eye16 = blinkAt(fi, s) && !['closed', 'happy', 'squint'].includes(e16.e) ? 'blink' : e16.e;
  const vis: Vis = c.vis ?? (c.talk ? viseme(fi, s) : 'M');
  // (change 12) a laugh or a jeer with a smiling face and no speech: the mouth runs a 5-frame loop (medium, small, medium,
  // wide, wide), its phase by the user's seed; null = no loop (talking, a held mouth, another act or face)
  const laughStep: 0 | 1 | 2 | null = SZ_ON && V16 && !c.talk && c.vis === undefined && !c.calm && (actNow(c) === 'laugh' || actNow(c) === 'jeer') && (e16.m === 'smile' || e16.m === 'grin')
    ? LAUGH_LOOP[(((fi + Math.floor(s * 7)) % 5) + 5) % 5] : null;
  // (change 12) the face through a turn: the layer's history gives its opacity; without it the face is there or not
  const faceK = h?.faceK ?? (back ? 0 : 1);
  const mLift = !!(L.mousLift && L.moustache && (vis !== 'M' || ['smile', 'grin', 'shout', 'teeth', 'pant', 'o'].includes(e16.m)));
  const hk = HEAD_R / 0.258;   // our face textures are drawn for a 0.258 m head
  // world joints from body-frame points
  const yawM = new THREE.Matrix4().makeRotationY(face), lean = pose.lean + (c.leanAdd ?? 0), lift = c.lift ?? 0;
  const base = new THREE.Vector3(c.p[0], c.p[1] + lift + pose.hopY, c.p[2]);
  // (the reference Shorts fix round, with the switch) arms and legs of two bones with fixed lengths, solved in chars_card/pose
  // cardLimbs (the checks read the same joints): the elbow bends, a hand the pose places stops at the arm's reach, a
  // hand on a prop stays on it; a track may also lean the body sideways (roll), slide the hips (shift), raise the
  // shoulders (shrug) and roll the head (headRoll)
  const rig = SZ_ON ? cardLimbs({pose, d: D, S, fat, face, p: c.p, lift, sway, leanAdd: c.leanAdd ?? 0, grab: c.grab, feet: c.feet, hist: h?.grab}) : null;
  const V = (q: V3) => new THREE.Vector3(q[0], q[1], q[2]);
  const roll = rig ? pose.roll ?? 0 : 0, shift = rig ? pose.shift ?? 0 : 0, shrug = rig ? pose.shrug ?? 0 : 0;
  const B = rig ? (x: number, y: number, z: number) => V(rig.B(x, y, z)) : (x: number, y: number, z: number) => {   // body frame -> world (lean about the hips)
    const yy = y - LEG, v = new THREE.Vector3(x + sway, LEG + yy * Math.cos(lean) - z * Math.sin(lean) + (y > LEG ? pose.bob : 0), z * Math.cos(lean) + yy * Math.sin(lean));
    return v.multiplyScalar(S).applyMatrix4(yawM).add(base);
  };
  const shL = rig ? V(rig.shL) : B(-SHOULDER_X * fat, SHOULDER_Y, 0.02), shR = rig ? V(rig.shR) : B(SHOULDER_X * fat, SHOULDER_Y, 0.02);
  // v16 round 3: arms hang a little longer and more relaxed (a hand below the shoulder drops 4.5 cm, a touch out)
  const relax = (q: V3): V3 => (V16 && q[1] < SHOULDER_Y - 0.05 ? [q[0] * 1.06, q[1] - 0.045, q[2]] : q);
  const pl = relax(posePt(pose.hL, D)), pr = relax(posePt(pose.hR, D));   // v16: the act's hands moved to the same landmarks of the slimmer, longer-legged body
  // (change 12) a hand on its way to a point it will hold, or leaving one, is between the act's hand and that point
  const handAt = (g: V3 | undefined, hh: {at: V3; k: number} | undefined, q: V3) => g ? new THREE.Vector3(...g)
    : hh && hh.k > 0 ? B(q[0] * fat, q[1], q[2]).lerp(new THREE.Vector3(...hh.at), cl(hh.k)) : B(q[0] * fat, q[1], q[2]);
  const hL = rig ? V(rig.armL.end) : handAt(c.grab?.L, h?.grab?.L, pl), hR = rig ? V(rig.armR.end) : handAt(c.grab?.R, h?.grab?.R, pr);
  const elbow = (sh: THREE.Vector3, h: THREE.Vector3, side: number) => { if (rig) return V(side < 0 ? rig.armL.mid : rig.armR.mid);
    const m = sh.clone().lerp(h, 0.5); const out = new THREE.Vector3(side * 0.07, -0.05, -0.02).multiplyScalar(S).applyMatrix4(yawM); return m.add(out); };
  const hipL = B(-HIP_X, LEG + 0.02, 0), hipR = B(HIP_X, LEG + 0.02, 0);
  const FX = V16 ? 0.8 : 1, fL0 = new THREE.Vector3(pose.fL[0] * FX, pose.fL[1], pose.fL[2]), fR0 = new THREE.Vector3(pose.fR[0] * FX, pose.fR[1], pose.fR[2]);
  const ftL = c.feet?.L ? new THREE.Vector3(...c.feet.L) : fL0.multiplyScalar(S).applyMatrix4(yawM).add(new THREE.Vector3(c.p[0], c.p[1] + lift + pose.hopY, c.p[2]));
  const ftR = c.feet?.R ? new THREE.Vector3(...c.feet.R) : fR0.multiplyScalar(S).applyMatrix4(yawM).add(new THREE.Vector3(c.p[0], c.p[1] + lift + pose.hopY, c.p[2]));
  const knee = (hp: THREE.Vector3, ft: THREE.Vector3) => rig ? V(hp === hipL ? rig.legL.mid : rig.legR.mid)
    : hp.clone().lerp(ft, 0.5).add(new THREE.Vector3(0, 0, 0.03).multiplyScalar(S).applyMatrix4(yawM));
  const HK = L.headK ?? 1, SH = S * HK;   // headK (opt-in): a bigger head sits higher on the same neck
  const head = B(0, HEAD_Y + (HK - 1) * HEAD_R * 0.85 + (c.calm ? 0.003 : 0.006) * br, 0.02);
  // camera-facing frame for the head ring and the face plane
  const toC = cam.clone().sub(head).normalize(), qFace = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), toC.clone().multiplyScalar(-1), new THREE.Vector3(0, 1, 0)));
  const R = HEAD_R * SH, MK = L.moustacheK ?? 1;
  return (
    <group>
      {/* the contact shade */}
      {!c.lift && !BOLD && !SZ_ON && <mesh position={[c.p[0], c.p[1] + 0.008, c.p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.3 * S * fat, 0.22 * S, 1]} geometry={blob} material={blobMat} />}
      {/* (the reference Shorts study, change 8) a small dark shade tight under the feet, turned with the body: 0.16 S x 0.10 S,
          a hard-ish edge; it shrinks a little while the user is in the air */}
      {!c.lift && !BOLD && SZ_ON && (() => { const air = 1 - 0.5 * cl(pose.hopY / 0.3), at = ftL.clone().add(ftR).multiplyScalar(0.5).add(new THREE.Vector3(0, 0, 0.04 * S).applyMatrix4(yawM));
        return <mesh position={[at.x, c.p[1] + 0.008, at.z]} quaternion={new THREE.Quaternion().setFromRotationMatrix(yawM).multiply(FLAT_Q)} scale={[0.16 * S * fat * air, 0.1 * S * air, 1]} geometry={blob} material={contactMat()} />; })()}
      {!c.lift && BOLD && <>
        <mesh position={[c.p[0], c.p[1] + 0.006, c.p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.16 * S * fat, 0.1 * S, 1]} geometry={blob} material={softShade()} />
        {[ftL, ftR].map((ft, i) => <mesh key={i} position={[ft.x, c.p[1] + 0.008 + 0.0005 * i, ft.z]} quaternion={new THREE.Quaternion().setFromRotationMatrix(yawM).multiply(FLAT_Q)} scale={[0.075 * S, 0.1 * S, 1]} geometry={blob} material={footShade(BOLD.contact)} />)}
      </>}
      {/* legs and boots */}
      <Stroke pts={[hipL, knee(hipL, ftL), ftL.clone().add(new THREE.Vector3(0, 0.05 * S, 0))]} r={LEG_R * S} />
      <Stroke pts={[hipR, knee(hipR, ftR), ftR.clone().add(new THREE.Vector3(0, 0.05 * S, 0))]} r={LEG_R * S} />
      {/* the trouser leg runs from the hip to the bent knee the leg stroke passes through (a straight hip-foot line let
          the bowed leg poke out above the cuff as black shards); the cuff sits round the knee */}
      {V16 && L.cuffs && [[hipL, ftL], [hipR, ftR]].map(([hp, ft], i) => { const kn = knee(hp, ft);
        return <group key={`t${i}`}><InkTube a={hp} b={kn} r={0.042 * S} col={L.pants ?? L.coat} /><InkTube a={hp.clone().lerp(kn, 0.9)} b={kn.clone().lerp(ft, 0.12)} r={0.05 * S} col={L.cuffs!} /></group>; })}
      {[ftL, ftR].map((ft, i) => <group key={i} position={ft.clone().add(new THREE.Vector3(0, 0.035 * S, 0)).add(new THREE.Vector3(0, 0, (V16 ? 0.04 : 0.03) * S).applyMatrix4(yawM))} quaternion={new THREE.Quaternion().setFromRotationMatrix(yawM)}>
        <mesh geometry={capGeo} material={lam(L.boots ?? '#2a1d1a')} scale={V16 ? [0.056 * S, 0.042 * S, 0.088 * S] : [0.05 * S, 0.04 * S, 0.075 * S]} castShadow layers={NOINK} />
        {V16 && <mesh geometry={capGeo} material={INK_BACK} scale={[0.056 * S + INK * 0.7, 0.042 * S + INK * 0.7, 0.088 * S + INK * 0.7]} layers={NOINK} />}</group>)}
      {/* the bean body (clothes slide on it as it turns) with its ink shell */}
      <group position={base.toArray()} rotation={[0, face, 0]} scale={[S * fat * breathe, S, S * fat * breathe]}>
        <group position={[sway + shift, LEG + pose.bob, 0]} rotation={[lean, 0, pose.tilt * 0.4 - roll]}>
          <group position={[0, -LEG, 0]}>
            <mesh geometry={bean(1, false, L.cut)} material={bodyMat(L)} castShadow receiveShadow layers={NOINK} />
            <mesh geometry={bean(1, true, L.cut)} material={INK_MAT} layers={NOINK} />
          </group>
        </group>
      </group>
      {/* v16: a short dark neck in the gap between the body and the head */}
      {V16 && <Stroke pts={[B(0, BODY1 - 0.05, 0.015), B(0, HEAD_Y - HEAD_R * 0.75, 0.02)]} r={0.03 * S} />}
      {/* arms: ink noodles with dark ball hands */}
      <Stroke pts={[shL, elbow(shL, hL, -1), hL]} r={ARM_R * S} />
      <Stroke pts={[shR, elbow(shR, hR, 1), hR]} r={ARM_R * S} />
      {V16 && (L.epaulettes || L.puff) && [-1, 1].map((sd) => { const at = B(sd * (SHOULDER_X * fat + 0.012), SHOULDER_Y + 0.045 + shrug, 0.0), q = new THREE.Quaternion().setFromRotationMatrix(yawM);
        if (roll) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, 0, -roll)));
        return <group key={`sh${sd}`} position={at} quaternion={q}>
          {L.puff && <><mesh geometry={capGeo} material={lam(L.coat)} scale={[0.062 * S, 0.056 * S, 0.062 * S]} castShadow layers={NOINK} />
            <mesh geometry={capGeo} material={INK_BACK} scale={[0.062 * S + INK, 0.056 * S + INK, 0.062 * S + INK]} layers={NOINK} /></>}
          {L.epaulettes && <group position={[sd * 0.01, 0.012, 0]} rotation={[0, 0, -sd * 0.25]}>
            <mesh geometry={capGeo} material={lam(L.epaulettes)} scale={[0.075 * S, 0.022 * S, 0.06 * S]} castShadow layers={NOINK} />
            <mesh geometry={capGeo} material={INK_BACK} scale={[0.075 * S + INK, 0.022 * S + INK, 0.06 * S + INK]} layers={NOINK} />
            <mesh geometry={G.cyl} material={lam(L.epaulettes)} position={[sd * 0.05 * S, -0.02 * S, 0]} scale={[0.03 * S, 0.035 * S, 0.055 * S]} layers={NOINK} /></group>}
        </group>; })}
      {V16 && !L.gloves && [[hL, shL], [hR, shR]].map(([h, sh], i) => { const el = elbow(sh, h, i ? 1 : -1), d = h.clone().sub(el).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
        const thumb = h.clone().add(new THREE.Vector3(0, 1, 0).cross(d).normalize().multiplyScalar((i ? -1 : 1) * 0.026 * S).applyMatrix4(new THREE.Matrix4())).add(up.clone().multiplyScalar(-0.01 * S));
        return <group key={`m${i}`}>   {/* mitten hands (the reference): an oval palm along the forearm and a thumb */}
          <mesh geometry={capGeo} material={INK_FRONT} position={h.clone().add(d.clone().multiplyScalar(0.012 * S))} quaternion={q} scale={[0.04 * S, 0.056 * S, 0.03 * S]} layers={NOINK} />
          <mesh geometry={capGeo} material={INK_FRONT} position={thumb} scale={0.02 * S} layers={NOINK} />
        </group>; })}
      {L.gloves ? [hL, hR].map((h, i) => <group key={i} position={h}>
        <mesh geometry={capGeo} material={lam(L.gloves!)} scale={HAND_R * S * 1.45} layers={NOINK} />
        <mesh geometry={capGeo} material={INK_BACK} scale={HAND_R * S * 1.45 + INK * S} layers={NOINK} /></group>) : <>
      {!V16 && <><mesh geometry={capGeo} material={INK_FRONT} position={hL} scale={[HAND_R * S, HAND_R * S, HAND_R * S]} layers={NOINK} />
      <mesh geometry={capGeo} material={INK_FRONT} position={hR} scale={[HAND_R * S, HAND_R * S, HAND_R * S]} layers={NOINK} /></>}</>}
      {L.pocketWatch && !back && (() => { const r = 0.232 * fat, x = 0.08 * fat, at = B(x, V16 ? BODY0 + (BODY1 - BODY0) * 0.55 : 0.6, (V16 ? D.bodyR * fat : r) * 0.98 + 0.016);
        const front = new THREE.Vector3(0, 0, 1).applyMatrix4(yawM), toW = cam.clone().sub(at).normalize();
        if (front.dot(toW) < 0.15) return null;
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), toW.clone().multiplyScalar(-1), new THREE.Vector3(0, 1, 0)));
        return <PocketWatch p={at} q={q} r={0.085 * S} col={L.pocketWatch} />; })()}
      {/* the head ball, its ring, the hat and the face */}
      {/* (fix round) a track's head roll: the whole head turns about the line to the lens, so the face stays flat to it */}
      <group position={head.toArray()} {...(rig && pose.headRoll ? {quaternion: new THREE.Quaternion().setFromAxisAngle(toC, -pose.headRoll)} : {})}>
        <mesh geometry={sphere} material={headMaterial(L.skin ?? BOLD?.skin ?? (V16 ? '#fbf0e0' : '#fdf9f6'))} scale={[R, R, R]} castShadow layers={NOINK} />
        <mesh geometry={ringGeo} material={INK_FRONT} quaternion={qFace} scale={[R, R, R]} layers={NOINK} />
        <group position={c.hatOff ? c.hatOff.d : [0, 0, 0]}><group position={[0, 0.3 * SH, 0]} rotation={[c.hatOff ? c.hatOff.spin : 0, 0, c.hatOff ? c.hatOff.spin * 0.35 : 0]}><group position={[0, -0.3 * SH, 0]}><group rotation={[0, headYaw, 0]} scale={[SH, SH, SH]}><CastCtx.Provider value={false}><Hat L={L} /></CastCtx.Provider></group></group></group></group><group rotation={[0, headYaw, 0]} scale={[SH, SH, SH]}>{L.earTool && <EarTool side={L.earTool.side} handle={L.earTool.handle} />}{L.sideburns && !V16 && <Sideburns col={L.sideburns} />}
          {V16 && <group rotation={[0, hairTurn, 0]} scale={[HEAD_R, HEAD_R, HEAD_R]}><Hair16 style={L.hairStyle ?? (L.hat === 'scarf' ? 'none' : L.hat === 'none' ? 'mop' : c.hatOff && L.hatOffHair ? L.hatOffHair : 'tufts')} col={hairCol(L)} hatLow={HAT_LOW[L.hat] ?? 0.5} m={MATS16} /></group>}</group>
        {faceK > 0 && <group quaternion={qFace}><group position={[0.17 * turn * hk * SH, 0, R * 0.99]} scale={[hk * SH * FACE_K * (1 - 0.3 * Math.abs(turn)), hk * SH * FACE_K, 1]}>
          {V16 ? <>
            <FacePart op={faceK} p={eyes16(eye16, (c.gaze === 'cam' ? 0 : turn * 1.6))} y={FACE16.eyeY} z={0.001} />
            <FacePart op={faceK} p={brows16(e16.b, L.browW ?? 1)} y={FACE16.browY} z={0.0015} />
            {L.nose && <FacePart op={faceK} p={nose16()} x={0.006} y={FACE16.noseY} z={0.001} />}
            {mLift ? <FacePart op={faceK} p={laughStep !== null ? laugh16(laughStep) : mouth16(e16.m === 'smile' ? 'grin' : e16.m, vis)} y={FACE16.mouthY - 0.01} z={0.001} sx={0.8} sy={0.8} />
              : <FacePart op={faceK} p={laughStep !== null ? laugh16(laughStep) : mouth16(e16.m, vis)} y={FACE16.mouthY} z={0.001} />}
          </> : <>
          <FacePart op={faceK} p={eyesTex(eyeK as never, (c.gaze === 'cam' ? 0 : turn * 1.6))} y={-0.004} z={0.001} />
          <FacePart op={faceK} p={browsTex(e.b as never)} y={0.066} z={0.0015} />
          <FacePart op={faceK} p={mouthTex(e.m, vis)} y={-0.112} z={0.001} /></>}
          {L.moustache && V16 && <FacePart op={faceK} p={mous16(L.mousStyle ?? 'chevron', L.moustache)} y={MOUS_Y + (mLift ? 0.01 : 0)} z={0.0025} sx={1.3 * MK} sy={1.3 * Math.sqrt(MK) * (mLift ? 0.72 : 1)} />}
          {L.moustache && !V16 && <mesh geometry={mousGeo} position={[0, -0.08, 0.0025]} scale={[0.2 * MK, 0.09 * Math.sqrt(MK), 1]} material={faded(flatMat(L.moustache), faceK)} layers={NOINK} renderOrder={21} />}
          {L.browCol && [-1, 1].map((sd) => <group key={`b${sd}`} position={[sd * (V16 ? 0.075 : 0.08), V16 ? FACE16.browY + 0.012 : 0.083, 0.003]} scale={[sd, 1, 1]}>
            <mesh geometry={browGeo} material={faded(flatMat(INK_COL), faceK)} scale={[1.12, 1.3, 1]} position={[0, -0.002, -0.0005]} layers={NOINK} renderOrder={21} />
            <mesh geometry={browGeo} material={faded(flatMat(L.browCol!), faceK)} layers={NOINK} renderOrder={22} /></group>)}
          {L.glasses && <group position={[0, -0.004, 0.004]}>
            {[-1, 1].map((sd) => <group key={`g${sd}`} position={[sd * 0.078, 0, 0]}>
              <mesh geometry={loupeRing} material={faded(flatMat(INK_COL), faceK)} scale={0.058} layers={NOINK} renderOrder={23} />
              <mesh geometry={loupeRing} material={faded(flatMat(L.glasses!), faceK)} scale={[0.05, 0.05, 1]} position={[0, 0, 0.0005]} layers={NOINK} renderOrder={24} />
              <mesh geometry={blob} material={faded(loupeGlass, faceK)} scale={0.044} position={[0, 0, -0.0005]} layers={NOINK} renderOrder={22} /></group>)}
            <mesh geometry={blob} material={faded(flatMat(L.glasses), faceK)} scale={[0.024, 0.006, 1]} position={[0, 0.01, 0.0006]} layers={NOINK} renderOrder={24} /></group>}
          {L.loupe && <group position={[L.loupe.side * 0.075, -0.004, 0.004]}>
            <mesh geometry={loupeRing} material={faded(flatMat(INK_COL), faceK)} scale={0.062} layers={NOINK} renderOrder={23} />
            <mesh geometry={loupeRing} material={faded(flatMat(L.loupe.col), faceK)} scale={[0.054, 0.054, 1]} position={[0, 0, 0.0005]} layers={NOINK} renderOrder={24} />
            <mesh geometry={blob} material={faded(loupeGlass, faceK)} scale={0.046} position={[0, 0, -0.0005]} layers={NOINK} renderOrder={22} />
            <mesh geometry={blob} material={faded(flatMat('#ffffff'), faceK)} scale={[0.009, 0.014, 1]} position={[-0.02, 0.02, 0.001]} rotation={[0, 0, 0.6]} layers={NOINK} renderOrder={25} /></group>}
        </group></group>}
        {!V16 && L.beard && !back && !L.beardLong && <group quaternion={qFace}><mesh geometry={V16 ? beard16Geo : beardGeo} material={lam(L.beard)} position={V16 ? [0.17 * turn * hk * SH * 0.6, -R * 0.36, R * 0.9] : [0.17 * turn * hk * S * 0.6, -R * 0.45, R * 1.02]} scale={V16 ? [R * 0.8 * (1 - 0.25 * Math.abs(turn)), R * 0.86, 1] : [R * 0.82, R * 0.5, 1]} layers={NOINK} renderOrder={19} /></group>}
        {!V16 && L.beard && !back && L.beardLong && L.beardBelow && <group quaternion={qFace}><group position={[0.17 * turn * hk * SH * 0.6, -R * (BEARD_TOP * hk * FACE_K + 0.05), R * 1.04]} scale={[R * (1 - 0.3 * Math.abs(turn)), R, 1]}>
          <mesh geometry={beardBelowGeo(L.beardK ?? 1)} material={flatMat(INK_COL)} scale={[1.08, 1.06, 1]} position={[0, -0.012, -0.004]} layers={NOINK} renderOrder={18} />
          <mesh geometry={beardBelowGeo(L.beardK ?? 1)} material={lam(L.beard)} layers={NOINK} renderOrder={19} /></group></group>}
        {!V16 && L.beard && !back && L.beardLong && !L.beardBelow && <group quaternion={qFace}><group position={[0.17 * turn * hk * S * 0.6, 0, R * 1.04]} scale={[R * (1 - 0.3 * Math.abs(turn)), R * (L.beardK ?? 1), 1]}>
          <mesh geometry={beardLongGeo} material={flatMat('#1b1412')} scale={[1.09, 1.06, 1]} position={[0, -0.03, -0.004]} layers={NOINK} renderOrder={18} />
          <mesh geometry={beardLongGeo} material={lam(L.beard)} layers={NOINK} renderOrder={19} /></group></group>}
      </group>
    </group>
  );
};
const blob = new THREE.CircleGeometry(1, 24);
const blobMat = new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.32, depthWrite: false});
// (the reference Shorts study, change 8) the contact shade: it must SHOW as #1b1f30 at 0.55. The layer's tone map and grade work
// on the picture after it is laid on the clear background (colour x opacity), and the tone map's toe takes dark colours
// to black, so the painted colour is lighter: #3f4047 x 0.55 comes out as #1b1f30 x 0.55 (scratch model of the chain,
// GRADE v12 with the white-point gain). exp 'shadeop=0.4' changes the opacity for a test. Edge: the outer 5 % of the
// radius (the study's limit is 6 px: 5 % is 6.4 px at a close 800 px a metre, 4 px at 500).
let contactTex: THREE.CanvasTexture | null = null, contactM: THREE.MeshBasicMaterial | null = null;
const contactMat = () => {
  if (contactM) return contactM;
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.95, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  contactTex = new THREE.CanvasTexture(c);
  contactM = new THREE.MeshBasicMaterial({color: '#3f4047', alphaMap: contactTex, transparent: true, opacity: XV('shadeop', 0.55), depthWrite: false});
  return contactM;
};
// CARD_BOLD contact shades: a radial falloff (dark core, soft only at the rim) in the ink colour
const FLAT_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
let shadeTex: THREE.CanvasTexture | null = null;
const radialTex = () => {
  if (shadeTex) return shadeTex;
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  shadeTex = new THREE.CanvasTexture(c); return shadeTex;
};
const shadeMats = new Map<string, THREE.MeshBasicMaterial>();
const shadeMat = (key: string, opacity: number) => { let m = shadeMats.get(key); if (!m) { m = new THREE.MeshBasicMaterial({color: INK_COL, alphaMap: radialTex(), transparent: true, opacity, depthWrite: false}); shadeMats.set(key, m); } return m; };
const footShade = (o: number) => shadeMat('foot' + o, o);
const softShade = () => shadeMat('body', 0.22);
/** CARD v16 short beard (head radii, from the cheeks round the chin; the face plane in front keeps the mouth on it) */
const beard16Geo = (() => { const s = new THREE.Shape(); s.moveTo(-0.86, 0.14); s.quadraticCurveTo(-0.5, -0.05, 0, -0.08); s.quadraticCurveTo(0.5, -0.05, 0.86, 0.14);
  s.quadraticCurveTo(0.84, -0.62, 0, -0.98); s.quadraticCurveTo(-0.84, -0.62, -0.86, 0.14); return new THREE.ShapeGeometry(s, 16); })();
const beardGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0.35); s.quadraticCurveTo(0, -0.9, 0.5, 0.35); s.quadraticCurveTo(0, 0.05, -0.5, 0.35); return new THREE.ShapeGeometry(s, 16); })();
/** the beard under the mouth (opt-in beardBelow), in head radii from its top centre: the top edge a shallow curve just
 *  under the lowest open mouth, rising at the sides as a chin strap outside the mouth's corners (|x| > 0.4), then full
 *  and round down to a soft point 1.3 x k below. BEARD_TOP = where the lowest open mouth ends below the head's centre,
 *  in face-texture metres per head radius (mouth at -0.112 m, the open laugh about 0.075 m deep; x FACE_K, x hk) */
const BEARD_TOP = 0.188 / HEAD_R;
const beardBelowGeos = new Map<number, THREE.ShapeGeometry>();
const beardBelowGeo = (k: number) => { let g = beardBelowGeos.get(k); if (g) return g;
  const s = new THREE.Shape(), b = -1.3 * k;
  s.moveTo(-0.72, 0.46); s.quadraticCurveTo(-0.4, 0.0, 0, 0.0); s.quadraticCurveTo(0.4, 0.0, 0.72, 0.46);
  s.quadraticCurveTo(0.88, b * 0.45, 0.26, b * 0.9); s.quadraticCurveTo(0, b * 1.02, -0.26, b * 0.9); s.quadraticCurveTo(-0.88, b * 0.45, -0.72, 0.46);
  g = new THREE.ShapeGeometry(s, 20); beardBelowGeos.set(k, g); return g; };
/** the long beard (opt-in beardLong), in head radii: from the cheeks under the mouth down to a point below the chin */
const beardLongGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.78, -0.12); s.quadraticCurveTo(-0.5, -0.62, 0, -0.64); s.quadraticCurveTo(0.5, -0.62, 0.78, -0.12);
  s.quadraticCurveTo(0.86, -1.2, 0, -2.05); s.quadraticCurveTo(-0.86, -1.2, -0.78, -0.12); return new THREE.ShapeGeometry(s, 16); })();
const mousGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0.25); s.bezierCurveTo(0.25, 0.55, 0.5, 0.3, 0.5, -0.1); s.bezierCurveTo(0.35, 0.1, 0.15, 0.05, 0, -0.05); s.bezierCurveTo(-0.15, 0.05, -0.35, 0.1, -0.5, -0.1); s.bezierCurveTo(-0.5, 0.3, -0.25, 0.55, 0, 0.25); return new THREE.ShapeGeometry(s, 16); })();
const flatMats = new Map<string, THREE.MeshBasicMaterial>();
const flatMat = (c: string) => { let m = flatMats.get(c); if (!m) { m = new THREE.MeshBasicMaterial({color: c, toneMapped: false}); flatMats.set(c, m); } return m; };
