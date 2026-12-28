// CHAR v14 (kit-docs 30, CHAR v14 section): the costume drawn clean and large on the egg body, as on the ski-plane
// reference (big lapel shapes, a collar, pocket flaps, a belt with a buckle, frogging as a few bold bars, buttons as
// flat brass dots with an outline, every line the same even ink). Drawn on its own canvas in the body card's frame
// (same size and anchor as bodyTex, so the egg's UVs fit) and clipped to the body outline. Colours are muted per colour:
// blues, greens and greys a little greyer, whites warm; gold stays ochre and the hero magenta stays loud.
import * as THREE from 'three';
import {LOOKS, bodyTex, sackOutline, type Who, type View} from './charparts';

type G = CanvasRenderingContext2D;
type Cut = 'tails' | 'hussar' | 'skirt' | 'robe' | 'short';
const INK = '#141012';
const LINE = 0.0075;                  // detail ink (m): one even width everywhere
const BRASS = '#d0a84a';
export const BRAID = '#c9a258';   // warm brass-ochre braid and belts (gold, never silver)
const PPM = 1800;
const HERO = '#d02a7a';

/** per-colour mute: greys the cool and dark cloth a little, keeps gold ochre and the hero magenta loud */
function mute(hex: string): string {
  const c = new THREE.Color(hex), hsl = {h: 0, s: 0, l: 0};
  c.getHSL(hsl);
  if (hex.toLowerCase() === HERO) return hex;
  const gold = hsl.h > 0.08 && hsl.h < 0.17;
  const blue = hsl.h > 0.5 && hsl.h < 0.75;
  // navy coats: a clear mid French blue that reads as blue at a glance (lightness at least 0.33), a little less
  // saturated than the dye; gold stays warm ochre; other cloth greys a little
  const k = gold ? 0.85 : hsl.l > 0.85 ? 1 : blue ? 0.7 : 0.62;
  c.setHSL(hsl.h, hsl.s * k, blue ? Math.max(hsl.l, 0.25) : hsl.l);
  return '#' + c.getHexString();
}

function cutOf(who: Who): Cut {
  if (who === 'murat') return 'hussar';
  if (who === 'lannes' || who.startsWith('grenadier')) return 'tails';
  if (who.startsWith('gunner')) return 'short';
  if (who.startsWith('judge') || who === 'auclerk') return 'robe';
  return 'skirt';
}

/** the outline's centre and half width at height y (card y grows downward) */
function profile(pts: [number, number][]) {
  const N = 48, R = pts.slice(0, N + 1), Lf = pts.slice(pts.length - N - 1).reverse();
  return (y: number): [number, number] => {
    let i = 0;
    while (i < N && R[i + 1][1] < y) i++;
    const j = Math.min(N, i + 1), t = R[j][1] === R[i][1] ? 0 : Math.max(0, Math.min(1, (y - R[i][1]) / (R[j][1] - R[i][1])));
    const r = R[i][0] + (R[j][0] - R[i][0]) * t, l = Lf[i][0] + (Lf[j][0] - Lf[i][0]) * t;
    return [(r + l) / 2, (r - l) / 2];
  };
}

const stroke = (g: G, w = LINE) => { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
const fillStroke = (g: G, col: string, w = LINE) => { g.fillStyle = col; g.fill(); stroke(g, w); };
function poly(g: G, p: [number, number][]) { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
function button(g: G, x: number, y: number, r = 0.0105) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); fillStroke(g, BRASS, 0.0035); }
function belt(g: G, at: (y: number) => [number, number], y: number, col: string, buckle = true) {
  const [c, w] = at(y), h = 0.036;
  g.beginPath(); g.rect(c - w - 0.02, y - h / 2, 2 * w + 0.04, h); fillStroke(g, col);
  if (buckle) { g.beginPath(); g.rect(c - 0.026, y - h / 2 - 0.006, 0.052, h + 0.012); fillStroke(g, BRASS, 0.0045); g.beginPath(); g.rect(c - 0.012, y - 0.008, 0.024, 0.016); g.fillStyle = mute(col); g.fill(); stroke(g, 0.003); }
}
function sash(g: G, at: (y: number) => [number, number], y: number, col: string, col2?: string) {
  const [c, w] = at(y), h = 0.05;
  g.beginPath(); g.rect(c - w - 0.02, y - h / 2, 2 * w + 0.04, h); fillStroke(g, col);
  if (col2) { g.beginPath(); g.rect(c - w - 0.02, y - 0.006, 2 * w + 0.04, 0.012); g.fillStyle = col2; g.fill(); }
  // the knot and two hanging ends on the left hip
  const kx = c - w * 0.62;
  g.beginPath(); g.ellipse(kx, y, 0.026, 0.03, 0, 0, Math.PI * 2); fillStroke(g, col);
  // one short hanging end (two long ends against the coat measured as BUSY on the bridge shots)
  poly(g, [[kx - 0.016, y + 0.02], [kx - 0.026, y + 0.1], [kx + 0.004, y + 0.1], [kx + 0.008, y + 0.024]]); fillStroke(g, col);
}
function pocket(g: G, x: number, y: number, col: string) {
  g.beginPath(); g.moveTo(x - 0.05, y); g.lineTo(x + 0.05, y); g.lineTo(x + 0.044, y + 0.03); g.quadraticCurveTo(x, y + 0.042, x - 0.044, y + 0.03); g.closePath();
  fillStroke(g, col); button(g, x, y + 0.022, 0.0085);
}

function drawFront(g: G, who: Who, at: (y: number) => [number, number], top: number, bot: number) {
  const L = LOOKS[who], cut = cutOf(who), main = mute(L.main), face = mute(L.second ?? L.main), pants = mute(L.pants ?? '#f6f1e6');
  const collarY = top + 0.1, waist = -0.06, [c0] = at(waist);
  // the collar: a band across the top in the facing colour
  { const [c, w] = at(collarY); poly(g, [[c - w - 0.02, top - 0.02], [c + w + 0.02, top - 0.02], [c + w * 0.55, collarY], [c, collarY + 0.04], [c - w * 0.55, collarY]]); fillStroke(g, face); }
  if (cut === 'tails') {
    // the open skirts below the waist show the breeches (a big clean inverted V)
    const [, wb] = at(bot - 0.02);
    poly(g, [[c0 - 0.03, waist], [c0 + 0.03, waist], [c0 + wb * 0.62, bot + 0.02], [c0 - wb * 0.62, bot + 0.02]]); fillStroke(g, pants);
    const lapel = mute((L as {lapel?: string}).lapel ?? L.main);
    if (who === 'lannes') {
      // the gold waistcoat between the open lapels, its buttons, then the blue lapels edged in gold
      poly(g, [[c0 - 0.07, collarY + 0.02], [c0 + 0.07, collarY + 0.02], [c0 + 0.06, waist], [c0 - 0.06, waist]]); fillStroke(g, mute(L.second ?? '#c0a050'));
      for (let i = 0; i < 4; i++) button(g, c0, collarY + 0.07 + i * 0.075, 0.009);
      for (const s of [-1, 1]) { poly(g, [[c0 + s * 0.07, collarY + 0.01], [c0 + s * 0.15, collarY + 0.04], [c0 + s * 0.12, waist + 0.02], [c0 + s * 0.06, waist]]); fillStroke(g, main); }
    } else {
      for (const s of [-1, 1]) {
        poly(g, [[c0 + s * 0.02, collarY + 0.02], [c0 + s * 0.13, collarY + 0.03], [c0 + s * 0.11, waist + 0.01], [c0 + s * 0.02, waist]]); fillStroke(g, lapel);
        for (let i = 0; i < 3; i++) button(g, c0 + s * 0.095, collarY + 0.08 + i * 0.09, 0.009);
      }
    }
    if (who.startsWith('grenadier')) {
      // white cross belts, a brass plate where they cross
      const belts = mute((L as {belts?: string}).belts ?? '#fbf8f0');
      for (const s of [-1, 1]) { const [, w] = at(collarY + 0.03); poly(g, [[c0 + s * w * 0.95, collarY + 0.0], [c0 + s * w * 0.95 + -s * 0.05, collarY - 0.02], [c0 - s * at(waist + 0.08)[1], waist + 0.08], [c0 - s * at(waist + 0.08)[1] + s * 0.05, waist + 0.1]]); fillStroke(g, belts); }
      g.beginPath(); g.rect(c0 - 0.03, -0.24, 0.06, 0.05); fillStroke(g, BRASS, 0.0045);
    }
  } else if (cut === 'hussar') {
    // Murat: the hussar dolman, three bold brass bars across the chest, a button at each end and in the middle
    const gold = BRAID;   // warm brass braid (the loud colour on Murat is his magenta)
    for (let i = 0; i < 3; i++) {
      const y = collarY + 0.085 + i * 0.11, [c, w] = at(y), bw = w * 0.62;
      g.beginPath(); g.roundRect(c - bw, y - 0.019, 2 * bw, 0.038, 0.019); fillStroke(g, gold);
      button(g, c - bw, y, 0.0095); button(g, c + bw, y, 0.0095); button(g, c, y, 0.0085);
    }
    const [, wb] = at(bot - 0.02);
    poly(g, [[c0 - 0.05, waist + 0.02], [c0 + 0.05, waist + 0.02], [c0 + wb * 0.7, bot + 0.02], [c0 - wb * 0.7, bot + 0.02]]); fillStroke(g, HERO);
    belt(g, at, waist + 0.01, '#2a2030', true);   // a dark belt with the brass buckle (one fewer gold edge)
  } else {
    // closed coats: a front edge with brass buttons to the waist, pocket flaps on the skirts
    g.beginPath(); g.moveTo(c0, collarY + 0.04); g.lineTo(c0, cut === 'short' ? waist + 0.08 : bot + 0.02); stroke(g);
    const n = cut === 'short' ? 4 : 5;
    for (let i = 0; i < n; i++) button(g, c0 + 0.018, collarY + 0.08 + i * ((waist - collarY - 0.08) / (n - 1)), 0.0095);
    if (cut === 'short') {
      const [, wb] = at(bot - 0.02);
      poly(g, [[c0 - at(waist + 0.09)[1] - 0.02, waist + 0.09], [c0 + at(waist + 0.09)[1] + 0.02, waist + 0.09], [c0 + wb + 0.02, bot + 0.02], [c0 - wb - 0.02, bot + 0.02]]); fillStroke(g, pants);
      g.beginPath(); g.moveTo(c0, waist + 0.12); g.lineTo(c0, bot + 0.02); stroke(g);
    } else {
      for (const s of [-1, 1]) pocket(g, c0 + s * at(0.06)[1] * 0.55, 0.06, main);
    }
    // the cross belt (guards, gunners) from the right shoulder to the left hip
    const belts = (L as {belts?: string}).belts ?? (who.startsWith('auguard') || who === 'autorch' ? '#efe6cf' : undefined);
    if (belts) { const [, w] = at(collarY + 0.04); poly(g, [[c0 + w * 0.9, collarY], [c0 + w * 0.9 - 0.06, collarY - 0.01], [c0 - at(waist + 0.05)[1], waist + 0.05], [c0 - at(waist + 0.05)[1] + 0.06, waist + 0.07]]); fillStroke(g, mute(belts)); }
  }
  // the waist: a sash (marshal, general, sergeant, judge) or a plain belt with its buckle
  const sashCol = (L as {sash?: string}).sash, sash2 = (L as {sash2?: string}).sash2;
  if (cut !== 'hussar') {
    if (sashCol) sash(g, at, waist, sashCol === HERO ? HERO : mute(sashCol), sash2 && sashCol !== HERO ? mute(sash2) : undefined);   // the hero magenta sash plain (no gold stripe)
    else belt(g, at, waist, mute(cut === 'robe' ? L.main : '#3a2a22'), true);
  }
}

function drawSideBack(g: G, who: Who, view: View, at: (y: number) => [number, number], top: number, bot: number) {
  const L = LOOKS[who], face = mute(L.second ?? L.main), waist = -0.06;
  { const [c, w] = at(top + 0.08); g.beginPath(); g.rect(c - w - 0.02, top - 0.02, 2 * w + 0.04, 0.1); fillStroke(g, face); }
  const [c0, w0] = at(waist);
  if (view === 'side') for (let i = 0; i < 4; i++) button(g, c0 + w0 * 0.72, top + 0.16 + i * 0.08, 0.009);
  if (view === 'back' && cutOf(who) !== 'short') { g.beginPath(); g.moveTo(c0, waist + 0.02); g.lineTo(c0, bot + 0.02); stroke(g); button(g, c0 - 0.03, waist + 0.03, 0.009); button(g, c0 + 0.03, waist + 0.03, 0.009); }
  belt(g, at, waist, mute((L as {sash?: string}).sash ?? '#3a2a22'), false);
}

const cache = new Map<string, THREE.Texture>();
/** the CHAR v14 body texture: the same frame as bodyTex (so it maps onto the egg the same way) */
export function costume14(who: Who, view: View): THREE.Texture {
  const key = `${who}:${view}`, hit = cache.get(key);
  if (hit) return hit;
  const p = bodyTex(who, view), pts = sackOutline(who, view) as [number, number][], at = profile(pts);
  const L = LOOKS[who], top = pts[0][1], bot = pts[48][1];
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(p.w * PPM); cv.height = Math.ceil(p.h * PPM);
  const g = cv.getContext('2d')!;
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(p.ax * PPM, p.ay * PPM); g.scale(PPM, PPM);
  poly(g, pts); g.fillStyle = mute(L.main); g.fill();
  g.save(); poly(g, pts); g.clip();
  if (view === 'front') drawFront(g, who, at, top, bot); else drawSideBack(g, who, view, at, top, bot);
  g.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

/** the coat colour as drawn (for the arm's light rim over dark coats, hose14.tsx) */
export const coatTone14 = (who: Who): string => mute(LOOKS[who].main);
