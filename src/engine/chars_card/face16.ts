// ENGINE chars_card/face16: CARD v16 faces (kit-docs 42), drawn after the reference's characters. What carries a face there:
//  - small solid black oval eyes (no whites) that turn into a half-lidded smug "D", a ">" "<" squint, closed arcs, or
//    (only for a real shock) round white eyes with a pupil
//  - thick dark brows that do most of the acting: tilted, one raised, a heavy V
//  - many small mouths (smirk, flat line, smile, a grumpy downturned box of teeth, an open shout, a small "o")
//  - an optional small nose hint for the side cast
// The parts are canvas textures in metres on a 0.258 m head (the same frame and anchors as chars_full/charparts, so
// card.tsx places them the same way), canvas y down. Expressions keep the engine's Expr names.
import * as THREE from 'three';
import type {Expr, PartTex, Vis} from '../chars_full/charparts';
import {CARD_INK} from '../look/look';   // opt-in story export (the reference Shorts study): the face lines' ink; absent = #1b1412

export type Eye16 = 'dot' | 'lid' | 'half' | 'happy' | 'closed' | 'squint' | 'wide' | 'pop' | 'blink' | 'wink' | 'tired';
export type Brow16 = 'flat' | 'up' | 'high' | 'worried' | 'angry' | 'smirk' | 'grump' | 'low';
export type Mouth16 = 'line' | 'smile' | 'smirk' | 'grin' | 'frown' | 'grump' | 'shout' | 'o' | 'wavy' | 'pant' | 'teeth';
/** the faces by expression: the eyes, the brows and the mouth (kit-docs 42 table) */
export const EXPR16: Record<Expr, {e: Eye16; b: Brow16; m: Mouth16}> = {
  neutral: {e: 'dot', b: 'flat', m: 'line'}, happy: {e: 'happy', b: 'up', m: 'smile'}, fake: {e: 'happy', b: 'high', m: 'teeth'},
  sad: {e: 'dot', b: 'worried', m: 'frown'}, smirk: {e: 'lid', b: 'smirk', m: 'smirk'}, worried: {e: 'dot', b: 'worried', m: 'wavy'},
  surprised: {e: 'pop', b: 'high', m: 'o'}, closed: {e: 'closed', b: 'flat', m: 'smile'}, wink: {e: 'wink', b: 'smirk', m: 'smirk'},
  angry: {e: 'squint', b: 'grump', m: 'grump'}, smug: {e: 'lid', b: 'low', m: 'smirk'}, tired: {e: 'tired', b: 'worried', m: 'pant'},
  proud: {e: 'lid', b: 'smirk', m: 'smirk'}, rage: {e: 'squint', b: 'angry', m: 'shout'}, grin: {e: 'happy', b: 'up', m: 'grin'},
  shock: {e: 'wide', b: 'high', m: 'shout'},
};
/** where the parts sit on the face plane (metres on a 0.258 m head, up positive) */
export const FACE16 = {eyeY: 0.0, browY: 0.056, mouthY: -0.094, noseY: -0.048};
const INK = CARD_INK ?? '#1b1412', MOUTH_IN = '#5a1622', TONGUE = '#e06a72', TEETH = '#fbf8f2';
const EX = 0.074;   // eye half spacing (glasses and loupes of video 22 sit at +-0.075 to +-0.078)
const PPM = 2600;   // texture pixels a metre: crisp at a full-frame close-up
type G = CanvasRenderingContext2D;

const cache = new Map<string, PartTex>();
function mk(key: string, w: number, h: number, ax: number, ay: number, draw: (g: G) => void): PartTex {
  const hit = cache.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * PPM); c.height = Math.ceil(h * PPM);
  const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(ax * PPM, ay * PPM); g.scale(PPM, PPM); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p = {key: 'f16:' + key, tex: t, w, h, ax, ay}; cache.set(key, p); return p;
}
const oval = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
/** a tapered stroke along a quadratic curve: width w0 at the start, w1 at the end, round ends (brows, closed eyes) */
function taper(g: G, a: [number, number], c: [number, number], b: [number, number], w0: number, w1: number, col = INK) {
  const n = 18, L: [number, number][] = [], R: [number, number][] = [];
  const at = (t: number): [number, number] => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01));
    const dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2;
    L.push([p[0] - dy / d * w, p[1] + dx / d * w]); R.push([p[0] + dy / d * w, p[1] - dx / d * w]);
  }
  g.beginPath(); g.moveTo(...L[0]); for (const p of L.slice(1)) g.lineTo(...p); for (const p of R.reverse()) g.lineTo(...p); g.closePath();
  g.fillStyle = col; g.fill();
  g.beginPath(); g.arc(a[0], a[1], w0 / 2, 0, 7); g.arc(b[0], b[1], w1 / 2, 0, 7); g.fill();
}

// ---------- eyes ----------
/** q: the gaze step (-2..2) toward the look target; solid eyes shift a little, pupils more */
export function eyes16(k: Eye16, q = 0): PartTex {
  q = Math.max(-2, Math.min(2, Math.round(q))); const px = q * 0.0045;
  return mk(`eyes:${k}:${q}`, 0.3, 0.14, 0.15, 0.07, (g) => {
    for (const s of [-1, 1]) {
      const x = s * EX; let kk: Eye16 = k;
      if (k === 'wink') kk = s > 0 ? 'happy' : 'dot';
      g.fillStyle = INK;
      if (kk === 'dot') { oval(g, x + px, 0, 0.017, 0.025); g.fill(); }
      else if (kk === 'pop') { oval(g, x + px, -0.002, 0.019, 0.027); g.fill(); g.fillStyle = '#fff'; oval(g, x + px - 0.006, -0.011, 0.005, 0.006); g.fill(); }
      else if (kk === 'lid' || kk === 'half' || kk === 'tired') {
        // the half-lidded "D": the round bottom of the oval under a flat lid that sinks a little toward the outer corner
        const ly = kk === 'lid' ? -0.004 : 0.003, tilt = 0.004;
        g.save(); g.beginPath(); g.moveTo(x - 0.03, ly - s * tilt); g.lineTo(x + 0.03, ly + s * tilt); g.lineTo(x + 0.03, 0.05); g.lineTo(x - 0.03, 0.05); g.closePath(); g.clip();
        oval(g, x + px, 0.002, 0.019, 0.026); g.fill(); g.restore();
        taper(g, [x - 0.027, ly - s * tilt * 0.85 - 0.0005], [x, ly - 0.0015], [x + 0.027, ly + s * tilt * 0.85 - 0.0005], 0.014, 0.014);
        if (kk === 'tired') taper(g, [x - 0.016, 0.03], [x, 0.036], [x + 0.016, 0.03], 0.0035, 0.0035, 'rgba(27,20,18,0.55)');
      }
      else if (kk === 'happy') taper(g, [x - 0.023, 0.008], [x, -0.03], [x + 0.023, 0.008], 0.013, 0.013);
      else if (kk === 'closed') taper(g, [x - 0.022, -0.004], [x, 0.022], [x + 0.022, -0.004], 0.0125, 0.0125);
      else if (kk === 'squint') { // ">" "<": the point toward the nose
        const ix = x - s * 0.014, ox = x + s * 0.018;
        taper(g, [ox, -0.017], [(ix + ox) / 2, -0.008], [ix, 0.0], 0.0125, 0.0145); taper(g, [ix, 0.0], [(ix + ox) / 2, 0.008], [ox, 0.017], 0.0145, 0.0125);
      }
      else if (kk === 'wide') {
        oval(g, x, 0, 0.026, 0.031); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 0.0075; g.strokeStyle = INK; g.stroke();
        g.fillStyle = INK; oval(g, x + px * 1.6, 0.003, 0.0115, 0.0135); g.fill(); g.fillStyle = '#fff'; oval(g, x + px * 1.6 - 0.004, -0.002, 0.0032, 0.0036); g.fill();
      }
      else if (kk === 'blink') taper(g, [x - 0.02, 0.004], [x, 0.008], [x + 0.02, 0.004], 0.009, 0.009);
    }
  });
}

// ---------- brows: thick blunt slabs, thick at the inner end ----------
export function brows16(k: Brow16, w = 1): PartTex {
  return mk(`brows:${k}:${w.toFixed(2)}`, 0.34, 0.12, 0.17, 0.06, (g) => {
    for (const s of [-1, 1]) {
      const i = s * 0.032, o = s * 0.112, W0 = 0.025 * w, W1 = 0.018 * w;
      const b = (yi: number, cy: number, yo: number, w0 = W0, w1 = W1) => taper(g, [i, yi], [(i + o) / 2, cy], [o, yo], w0, w1);
      if (k === 'flat') b(0.002, -0.004, 0.002);
      else if (k === 'low') b(0.008, 0.004, 0.006);
      else if (k === 'up') b(-0.004, -0.016, -0.002);
      else if (k === 'high') b(-0.016, -0.03, -0.014);
      else if (k === 'worried') b(-0.016, -0.006, 0.01);
      else if (k === 'angry') b(0.016, 0.002, -0.014, W0 * 1.15, W1 * 1.1);
      else if (k === 'grump') b(0.018, 0.006, -0.008, W0 * 1.15, W1 * 1.1);
      else if (k === 'smirk') { if (s > 0) b(-0.01, -0.026, -0.008); else b(0.006, 0.003, 0.006); }
    }
  });
}

// ---------- the nose: a small hook to the side (side cast only) ----------
export function nose16(): PartTex {
  return mk('nose', 0.08, 0.06, 0.04, 0.03, (g) => {
    g.beginPath(); g.moveTo(0.004, -0.014); g.quadraticCurveTo(0.017, 0.004, 0.003, 0.009); g.lineWidth = 0.0075; g.strokeStyle = INK; g.stroke();
  });
}

// ---------- mouths ----------
function teethBox(g: G, w: number, top: number, bot: number, down: number) {
  // a box of teeth whose corners turn down by `down` (the grumpy mouth) or up (negative)
  const P = () => { g.moveTo(-w, top + down); g.quadraticCurveTo(0, top - down * 0.6, w, top + down); g.lineTo(w * 0.9, bot + down * 0.4); g.quadraticCurveTo(0, bot - down * 0.2, -w * 0.9, bot + down * 0.4); g.closePath(); };
  g.beginPath(); P(); g.fillStyle = TEETH; g.fill();
  g.save(); g.beginPath(); P(); g.clip(); g.lineWidth = 0.004; g.strokeStyle = INK; const mid = (top + bot) / 2;
  g.beginPath(); g.moveTo(-w, mid + down * 0.6); g.quadraticCurveTo(0, mid - down * 0.3, w, mid + down * 0.6); g.stroke();
  for (let t = -2; t <= 2; t++) { const x = t * w / 3; g.beginPath(); g.moveTo(x, top - 0.01); g.lineTo(x, bot + 0.01); g.stroke(); }
  g.restore(); g.beginPath(); P(); g.lineWidth = 0.0085; g.strokeStyle = INK; g.stroke();
}
function openMouth(g: G, w: number, h: number, teeth: boolean, round = false) {
  const P = () => { if (round) { oval(g, 0, h / 2 - 0.004, w, h / 2); return; } g.beginPath(); g.moveTo(-w, -0.006); g.quadraticCurveTo(0, -0.014, w, -0.006); g.quadraticCurveTo(w * 0.95, h, 0, h); g.quadraticCurveTo(-w * 0.95, h, -w, -0.006); g.closePath(); };
  P(); g.fillStyle = MOUTH_IN; g.fill();
  g.save(); P(); g.clip(); oval(g, 0, h * 0.98, w * 0.62, h * 0.42); g.fillStyle = TONGUE; g.fill();
  if (teeth) { g.fillStyle = TEETH; g.fillRect(-w, -0.02, w * 2, 0.02 + h * 0.22); }
  g.restore(); P(); g.lineWidth = 0.0085; g.strokeStyle = INK; g.stroke();
}
/** (the reference Shorts study, change 12) the laughing mouth's 5-frame loop: medium, small, medium, wide, wide (sizes 1, 0, 1,
 *  2, 2); the widest mouth is 2.9 x the smallest by area (the study asks 2 to 3) */
export const LAUGH_LOOP: readonly (0 | 1 | 2)[] = [1, 0, 1, 2, 2];
/** [half width, depth] of the open laughing mouth by size (metres on a 0.258 m head) */
export const LAUGH_SIZE: readonly [number, number][] = [[0.032, 0.026], [0.039, 0.038], [0.046, 0.052]];
export function laugh16(size: 0 | 1 | 2): PartTex {
  return mk(`laugh:${size}`, 0.26, 0.16, 0.13, 0.06, (g) => openMouth(g, LAUGH_SIZE[size][0], LAUGH_SIZE[size][1], true));
}
export function mouth16(m: Mouth16, v: Vis): PartTex {
  return mk(`mouth:${m}:${v}`, 0.26, 0.16, 0.13, 0.06, (g) => {
    const line = (a: [number, number], c: [number, number], b: [number, number]) => taper(g, a, c, b, 0.011, 0.011);
    // talking: small open shapes over the base mouth (wide shouts and grins keep their own)
    if (v !== 'M' && m !== 'shout' && m !== 'grin' && m !== 'grump' && m !== 'teeth') {
      if (v === 'A') openMouth(g, 0.03, 0.036, false);
      else if (v === 'E') openMouth(g, 0.034, 0.02, true);
      else { openMouth(g, 0.015, 0.03, false, true); }
      return;
    }
    if (m === 'line') line([-0.022, 0.002], [0.002, 0.004], [0.026, -0.002]);
    else if (m === 'smile') line([-0.026, -0.006], [0.0, 0.018], [0.028, -0.01]);
    else if (m === 'smirk') line([-0.02, 0.004], [0.008, 0.01], [0.03, -0.012]);
    else if (m === 'frown') line([-0.024, 0.01], [0.0, -0.01], [0.024, 0.01]);
    else if (m === 'wavy') { g.beginPath(); g.moveTo(-0.026, 0.004); g.bezierCurveTo(-0.014, -0.008, -0.006, 0.012, 0.004, 0.0); g.bezierCurveTo(0.012, -0.01, 0.02, 0.008, 0.028, 0.0); g.lineWidth = 0.0075; g.strokeStyle = INK; g.stroke(); }
    else if (m === 'o') { oval(g, 0.002, 0.004, 0.011, 0.014); g.fillStyle = MOUTH_IN; g.fill(); g.lineWidth = 0.0065; g.strokeStyle = INK; g.stroke(); }
    else if (m === 'pant') openMouth(g, 0.018, 0.022, false);
    else if (m === 'grin') openMouth(g, v === 'M' ? 0.042 : 0.046, v === 'A' || v === 'O' ? 0.05 : 0.04, true);
    else if (m === 'shout') openMouth(g, v === 'O' ? 0.034 : 0.042, v === 'M' ? 0.05 : 0.056, true);
    else if (m === 'grump') teethBox(g, 0.042, v === 'M' ? -0.006 : -0.01, v === 'M' ? 0.014 : 0.024, 0.012);
    else if (m === 'teeth') teethBox(g, 0.044, -0.01, 0.016, -0.008);
  });
}

// ---------- moustaches: clean bold shapes with an ink edge, a shaded underside and a few strands ----------
export type Mous16 = 'walrus' | 'handlebar' | 'pencil' | 'chevron';
/** where the moustache sits: right under the nose, over the upper lip (metres on a 0.258 m head, up positive) */
export const MOUS_Y = -0.066;
function shadeCol(col: string, k: number) { const c = new THREE.Color(col); c.multiplyScalar(k); return '#' + c.getHexString(); }
export function mous16(style: Mous16, col: string): PartTex {
  return mk(`mous:${style}:${col}`, 0.22, 0.13, 0.11, 0.05, (g) => {
    const half = (sd: number) => {   // one side's outline (x mirrored by sd), from the top middle round to the bottom middle
      g.save(); g.scale(sd, 1);
      if (style === 'walrus') { g.moveTo(0, -0.02); g.bezierCurveTo(0.03, -0.03, 0.06, -0.018, 0.07, 0.006); g.bezierCurveTo(0.076, 0.026, 0.074, 0.044, 0.064, 0.05);
        g.bezierCurveTo(0.054, 0.04, 0.05, 0.028, 0.042, 0.03); g.bezierCurveTo(0.034, 0.034, 0.028, 0.024, 0.02, 0.026); g.bezierCurveTo(0.012, 0.028, 0.006, 0.02, 0, 0.02); }
      else if (style === 'chevron') { g.moveTo(0, -0.014); g.bezierCurveTo(0.02, -0.02, 0.042, -0.014, 0.054, 0.0); g.lineTo(0.06, 0.02); g.bezierCurveTo(0.04, 0.016, 0.02, 0.016, 0, 0.018); }
      else if (style === 'handlebar') { g.moveTo(0, -0.012); g.bezierCurveTo(0.018, -0.018, 0.036, -0.01, 0.05, -0.002); g.bezierCurveTo(0.064, 0.004, 0.076, -0.004, 0.078, -0.018);
        g.bezierCurveTo(0.08, -0.03, 0.07, -0.036, 0.064, -0.03); g.bezierCurveTo(0.072, -0.026, 0.07, -0.014, 0.062, -0.012); g.bezierCurveTo(0.05, -0.008, 0.036, 0.012, 0.0, 0.01); }
      else { g.moveTo(0.004, -0.004); g.bezierCurveTo(0.014, -0.008, 0.03, -0.006, 0.036, 0.0); g.bezierCurveTo(0.03, 0.005, 0.014, 0.004, 0.004, 0.004); }
      g.restore();
    };
    const path = () => { g.beginPath(); half(1); g.closePath(); half(-1); g.closePath(); };
    // fill: a vertical shade from a lighter top to a darker underside (a lit, round shape like the reference's)
    const gr = g.createLinearGradient(0, -0.03, 0, 0.05); gr.addColorStop(0, shadeCol(col, 1.12)); gr.addColorStop(0.55, col); gr.addColorStop(1, shadeCol(col, 0.62));
    path(); g.fillStyle = gr; g.fill();
    if (style !== 'pencil') {   // a few strands, darker, following the hair
      g.save(); path(); g.clip(); g.strokeStyle = shadeCol(col, 0.55); g.lineWidth = 0.0028;
      for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const x = sd * (0.012 + i * 0.011); g.beginPath(); g.moveTo(x * 0.8, -0.01); g.quadraticCurveTo(x * 1.05, 0.01, x * 1.15, 0.03); g.stroke(); }
      g.restore();
    }
    path(); g.lineWidth = style === 'pencil' ? 0.0035 : 0.0065; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
  });
}
