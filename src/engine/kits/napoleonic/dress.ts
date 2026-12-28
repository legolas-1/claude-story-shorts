// Napoleonic kit dress (2026-12-13, first used by 20_napoleon_bridge_bluff): the uniform coat and the three hats of
// 1805, drawn into the character cards. Both copies of the character code call these (engine/chars and
// engine/chars_full); the drawing helpers come in as `P` (no import of the character code, so no import cycle).
//   outfit 'coatee'  a uniform coat: standing collar (second), plastron lapels (lapel) or a closed front with one row of
//                    buttons (accent), cut away below the waist over the breeches (pants), tails to the knee; on top of
//                    it hussar braid across the chest (braid), white cross belts (belts), a waist sash (sash, sash2 =
//                    its stripe) and fringed epaulettes (epaulet, drawn by napoleonEpaulets after the outline)
//   hat 'bicorne'    worn athwart (points to the sides), lace edge (hatBand), a French tricolour cockade (cockade),
//                    a fan of feathers on top (plume, plume2 = their tips, plumeH = their length in metres)
//   hat 'bearskin'   a grenadier's tall black fur cap: lighter fur strokes, red cords (hatBand), a brass front plate,
//                    a red plume up its left side (plume)
//   hat 'helmet'     the Austrian leather helmet: a dome cap, a tall front plate with a brass rim and badge, a woollen
//                    crest over the top (hatBand, with black bars), a short peak
import type {View} from '../../chars_full/charparts';

type G = CanvasRenderingContext2D;
/** the extra look fields of the kit (both Look types carry them) */
export type NapFields = {
  lapel?: string; braid?: string; belts?: string; sash?: string; sash2?: string; epaulet?: string;
  plume?: string; plume2?: string; plumeH?: number; cockade?: boolean;
};
/** the part of a Look the drawings read */
type NapLook = NapFields & {main: string; second: string; accent: string; pants?: string; hat?: string; hatCol?: string; hatBand?: string; wide?: number};
/** the character code's drawing helpers */
export type Pen = {
  fillInk: (g: G, col: string, w?: number) => void;
  inkS: (g: G, w?: number, col?: string) => void;
  inkUnder: (g: G, path: () => void, k?: number) => void;
  shineOn: (g: G, path: () => void, k?: number) => void;
  ell: (g: G, x: number, y: number, rx: number, ry: number, rot?: number) => void;
};
type LineP = (pts: [number, number][], w?: number, col?: string) => void;

export const NAP_HATS = ['bicorne', 'bearskin', 'helmet'] as const;
export const isNapHat = (h?: string) => !!h && (NAP_HATS as readonly string[]).includes(h);
/** hats that need the tall hat card (their top stands more than ~0.45 m above the head centre) */
export const napTallHat = (L: NapLook) => L.hat === 'bearskin' || L.hat === 'helmet' || (L.hat === 'bicorne' && (L.plumeH ?? 0) > 0.05);

/** one feather: a fluffy teardrop from its quill at (x, y) along angle a (0 = straight up), len long, tip coloured */
function feather(g: G, P: Pen, x: number, y: number, a: number, len: number, col: string, tip: string | undefined) {
  const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx, w = len * 0.26;
  const C = () => {
    g.moveTo(x, y);
    g.quadraticCurveTo(x + dx * len * 0.35 + nx * w * 1.3, y + dy * len * 0.35 + ny * w * 1.3, x + dx * len, y + dy * len);
    g.quadraticCurveTo(x + dx * len * 0.35 - nx * w * 1.3, y + dy * len * 0.35 - ny * w * 1.3, x, y);
    g.closePath();
  };
  g.beginPath(); C(); P.fillInk(g, col, 0.008);
  if (tip) { g.save(); g.beginPath(); C(); g.clip(); g.beginPath(); P.ell(g, x + dx * len * 0.92, y + dy * len * 0.92, w * 1.4, len * 0.3, a); g.fillStyle = tip; g.fill(); g.restore(); g.beginPath(); C(); P.inkS(g, 0.008); }
  // the fluff: short strokes off both edges
  g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.35)';
  for (let k = 1; k < 5; k++) { const u = k / 5, px = x + dx * len * u, py = y + dy * len * u;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px + s * nx * w * 0.4, py + s * ny * w * 0.4); g.lineTo(px + s * nx * w * 0.9 + dx * 0.012, py + s * ny * w * 0.9 + dy * 0.012); g.stroke(); } }
}
/** a fan of feathers rising from (x, y) */
function plumeFan(g: G, P: Pen, L: NapLook, x: number, y: number, narrow: number) {
  const n = 5, H = L.plumeH ?? 0.18, col = L.plume ?? '#fbf7ee';
  for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; feather(g, P, x + u * 0.05 * narrow, y, u * 1.25 * narrow, H * (1 - Math.abs(u) * 0.45), col, L.plume2); }
}

/** the kit's hats in the hat card (anchor = head centre, y down); by = the brim line, sd = 1 in side view */
export function napoleonHat(g: G, L: NapLook, view: View, d: {rx: number; by: number; sd: number}, P: Pen) {
  const {rx, by, sd} = d, col = L.hatCol ?? '#1e1a1c', band = L.hatBand ?? col;
  if (L.hat === 'bicorne') {
    // athwart: a wide half-moon with lifted points (front / back); edge-on in the side view
    const hw = sd ? rx * 0.62 : rx * 1.55, top = by - (sd ? 0.24 : 0.21);
    if ((L.plumeH ?? 0) > 0) plumeFan(g, P, L, 0, top + 0.03, sd ? 0.6 : 1);
    const C = () => { g.moveTo(-hw, by - 0.05); g.quadraticCurveTo(-hw * 0.55, by + 0.035, 0, by + 0.03); g.quadraticCurveTo(hw * 0.55, by + 0.035, hw, by - 0.05);
      g.quadraticCurveTo(hw * 0.78, by - 0.08, hw * 0.55, top + 0.06); g.quadraticCurveTo(0, top - 0.035, -hw * 0.55, top + 0.06); g.quadraticCurveTo(-hw * 0.78, by - 0.08, -hw, by - 0.05); g.closePath(); };
    P.inkUnder(g, C, 0.6);
    g.beginPath(); C(); g.fillStyle = col; g.fill();
    if (band !== col) { g.save(); g.beginPath(); C(); g.clip(); g.beginPath(); C(); g.lineWidth = 0.034; g.strokeStyle = band; g.stroke(); g.restore(); }
    P.shineOn(g, C, 0.8); g.beginPath(); C(); P.inkS(g);
    if (L.cockade && view === 'front') {   // the French tricolour cockade on the turned-up front, with a gold loop over it
      const cx = rx * 0.58, cy = by - 0.085;
      for (const [r, c] of [[0.05, '#2a4aa8'], [0.034, '#f8f6f0'], [0.018, '#d0302a']] as [number, string][]) { g.beginPath(); P.ell(g, cx, cy, r, r); P.fillInk(g, c, 0.006); }
      g.beginPath(); g.moveTo(cx, cy - 0.05); g.lineTo(cx, by - 0.2); g.lineWidth = 0.016; g.strokeStyle = band === col ? '#e8c050' : band; g.stroke();
    }
    return;
  }
  if (L.hat === 'bearskin') {
    const top = by - 0.36, w0 = rx * 1.02, w1 = rx * 1.16;
    const C = () => { g.moveTo(-w0, by + 0.035); g.bezierCurveTo(-w1 * 1.05, by - 0.12, -w1 * 1.02, top + 0.04, -w1 * 0.55, top);
      g.quadraticCurveTo(0, top - 0.05, w1 * 0.55, top); g.bezierCurveTo(w1 * 1.02, top + 0.04, w1 * 1.05, by - 0.12, w0, by + 0.035);
      g.quadraticCurveTo(0, by + 0.06, -w0, by + 0.035); g.closePath(); };
    P.inkUnder(g, C, 0.6);
    g.beginPath(); C(); g.fillStyle = col; g.fill();
    g.save(); g.beginPath(); C(); g.clip();
    // fur: short soft strokes, lighter than the cap, in loose rows
    g.lineWidth = 0.007; g.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const u = ((i * 0.618) % 1) - 0.5, v = (i * 0.137) % 1, x = u * w1 * 2, y = top + 0.02 + v * (by - top);
      g.strokeStyle = i % 3 ? 'rgba(120,110,120,.35)' : 'rgba(200,190,200,.25)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 0.01, y + 0.015, x + 0.004, y + 0.03); g.stroke(); }
    if (!sd && view !== 'back') {   // the red cords swagged across the front, and a small brass plate at the foot
      g.lineWidth = 0.014; g.strokeStyle = band;
      for (const k of [0, 1]) { g.beginPath(); g.moveTo(-w1 * 0.95, by - 0.2 + k * 0.05); g.quadraticCurveTo(0, by - 0.08 + k * 0.05, w1 * 0.95, by - 0.2 + k * 0.05); g.stroke(); }
      g.beginPath(); g.moveTo(-rx * 0.42, by + 0.03); g.lineTo(-rx * 0.36, by - 0.06); g.quadraticCurveTo(0, by - 0.1, rx * 0.36, by - 0.06); g.lineTo(rx * 0.42, by + 0.03); g.closePath(); P.fillInk(g, '#e0b040', 0.006);
    }
    g.restore();
    P.shineOn(g, C, 0.8); g.beginPath(); C(); P.inkS(g);
    if (L.plume && view !== 'back') {   // a red plume standing up the left side
      const px = sd ? -rx * 0.15 : -w1 * 0.92, B = () => { g.moveTo(px, by - 0.08); g.quadraticCurveTo(px - 0.05, by - 0.26, px, top - 0.03); g.quadraticCurveTo(px + 0.05, by - 0.26, px, by - 0.08); g.closePath(); };
      g.beginPath(); B(); P.fillInk(g, L.plume, 0.008);
    }
    return;
  }
  if (L.hat === 'helmet') {
    // the crest first (behind the plate): a fat woollen roll over the top in hatBand with black bars
    const crest = sd ? () => { g.moveTo(-rx * 0.95, by - 0.06); g.bezierCurveTo(-rx * 0.95, by - 0.36, rx * 0.5, by - 0.4, rx * 0.62, by - 0.2); g.quadraticCurveTo(rx * 0.1, by - 0.24, -rx * 0.75, by - 0.02); g.closePath(); }
      : () => { g.moveTo(-rx * 0.34, by - 0.12); g.bezierCurveTo(-rx * 0.42, by - 0.36, rx * 0.42, by - 0.36, rx * 0.34, by - 0.12); g.closePath(); };
    g.beginPath(); crest(); P.fillInk(g, band, 0.009);
    g.save(); g.beginPath(); crest(); g.clip(); g.lineWidth = 0.026; g.strokeStyle = '#1e1a1c';
    for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * 0.07 - 0.06, by); g.lineTo(k * 0.07 + 0.06, by - 0.4); g.stroke(); }
    g.restore(); g.beginPath(); crest(); P.inkS(g, 0.009);
    // the leather dome
    const D = () => { g.moveTo(-rx * 1.0, by + 0.03); g.bezierCurveTo(-rx * 1.08, by - 0.15, rx * 1.08, by - 0.15, rx * 1.0, by + 0.03); g.quadraticCurveTo(0, by + 0.05, -rx * 1.0, by + 0.03); g.closePath(); };
    P.inkUnder(g, D, 0.6); g.beginPath(); D(); g.fillStyle = col; g.fill(); P.shineOn(g, D, 0.8); g.beginPath(); D(); P.inkS(g);
    if (!sd && view !== 'back') {   // the tall front plate with a brass rim and badge
      const F = () => { g.moveTo(-rx * 0.6, by + 0.03); g.lineTo(-rx * 0.48, by - 0.19); g.quadraticCurveTo(0, by - 0.27, rx * 0.48, by - 0.19); g.lineTo(rx * 0.6, by + 0.03); g.closePath(); };
      g.beginPath(); F(); P.fillInk(g, col);
      g.save(); g.beginPath(); F(); g.clip(); g.beginPath(); F(); g.lineWidth = 0.03; g.strokeStyle = '#d8a838'; g.stroke(); g.restore(); g.beginPath(); F(); P.inkS(g);
      g.beginPath(); P.ell(g, 0, by - 0.1, 0.045, 0.05); P.fillInk(g, '#e0b040', 0.006);
    } else if (sd) {
      g.beginPath(); g.moveTo(rx * 0.55, by + 0.03); g.lineTo(rx * 0.62, by - 0.2); g.lineTo(rx * 0.72, by - 0.19); g.lineTo(rx * 0.7, by + 0.03); g.closePath(); P.fillInk(g, col);
    }
    // the short black peak
    g.beginPath(); g.moveTo(-rx * 0.7, by + 0.03); g.quadraticCurveTo(sd ? rx * 0.5 : 0, by + 0.075, sd ? rx * 1.2 : rx * 0.7, by + 0.03); g.quadraticCurveTo(0, by + 0.045, -rx * 0.7, by + 0.03); g.closePath(); P.fillInk(g, '#151214', 0.008);
  }
}

/** the uniform coat inside the clipped body sack (y down, hips at 0, top = -SK.TOP, bot = the hem) */
export function napoleonBody(g: G, L: NapLook, view: View, top: number, bot: number, thin: number, lineP: LineP, P: Pen) {
  const side = view === 'side', back = view === 'back', waist = -0.19, acc = L.accent;
  const dot = (x: number, y: number, r: number, c: string) => { g.beginPath(); g.arc(x, y, r, 0, 7); P.fillInk(g, c, 0.004); };
  const strap = (pts: [number, number][], w: number, c: string) => { lineP(pts, w + 0.012); lineP(pts, w, c); };
  if (back) {
    lineP([[0, waist], [0, bot]], 0.006, 'rgba(36,23,38,.6)');   // the tails' vent
    for (const x of [-0.05, 0.05]) dot(x, waist, 0.012, acc);
    if (L.belts) { strap([[-0.15, top + 0.03], [0.16, -0.02]], 0.03, L.belts); strap([[0.15, top + 0.03], [-0.16, -0.02]], 0.03, L.belts); }
    if (L.sash) sashBand(g, L, waist, lineP);
    g.fillStyle = L.second; g.fillRect(-0.5, top - 0.02, 1, 0.06); lineP([[-0.5, top + 0.04], [0.5, top + 0.04]]);   // the collar
    return;
  }
  if (side) {
    const fx = 0.1;
    g.beginPath(); g.moveTo(fx + 0.02, waist); g.lineTo(0.5, waist); g.lineTo(0.5, bot + 0.1); g.lineTo(fx + 0.1, bot + 0.1); g.closePath(); P.fillInk(g, L.pants ?? L.main, thin);
    if (L.lapel) { g.beginPath(); g.moveTo(fx - 0.03, top + 0.04); g.lineTo(0.5, top + 0.04); g.lineTo(0.5, waist); g.lineTo(fx, waist); g.closePath(); P.fillInk(g, L.lapel, thin); }
    for (const y of [top + 0.12, top + 0.2, top + 0.28, top + 0.36]) dot(fx - 0.015, y, 0.011, acc);
    if (L.braid) for (let y = top + 0.1; y < waist - 0.02; y += 0.055) lineP([[fx - 0.12, y], [fx + 0.02, y]], 0.014, L.braid);
    if (L.belts) strap([[-0.12, top + 0.03], [0.14, -0.02]], 0.03, L.belts);
    if (L.sash) sashBand(g, L, waist, lineP);
    g.fillStyle = L.second; g.fillRect(-0.5, top - 0.02, 1, 0.07); lineP([[-0.5, top + 0.05], [0.5, top + 0.05]]);
    return;
  }
  // front: the breeches between the cut-away skirts, edged with the facing colour (turnbacks)
  g.beginPath(); g.moveTo(-0.075, waist); g.lineTo(0.075, waist); g.lineTo(0.16, bot + 0.1); g.lineTo(-0.16, bot + 0.1); g.closePath(); P.fillInk(g, L.pants ?? L.main, thin);
  for (const s of [-1, 1]) { lineP([[s * 0.083, waist], [s * 0.168, bot + 0.1]], 0.022, L.second); lineP([[s * 0.095, waist], [s * 0.18, bot + 0.1]], thin); }
  if (L.lapel) {   // the plastron: two lapels meeting down the middle, buttons down both edges
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 0.006, top + 0.05); g.lineTo(s * 0.1, top + 0.04); g.lineTo(s * 0.118, top + 0.2); g.lineTo(s * 0.09, waist); g.lineTo(s * 0.006, waist); g.closePath(); P.fillInk(g, L.lapel, thin);
      for (const y of [top + 0.1, top + 0.17, top + 0.24, top + 0.31]) dot(s * 0.08, y, 0.0105, acc);
    }
  } else {   // a closed coat: piping down the front and one row of buttons
    lineP([[0, top + 0.05], [0, waist]], 0.016, L.second); lineP([[0, top + 0.05], [0, waist]], 0.004);
    for (const y of [top + 0.1, top + 0.17, top + 0.24, top + 0.31]) dot(0.028, y, 0.0105, acc);
  }
  if (L.braid) for (let y = top + 0.1; y < waist - 0.03; y += 0.052) {   // hussar braid: gold bars with a loop at each end
    lineP([[-0.135, y], [0.135, y]], 0.016, L.braid); lineP([[-0.135, y + 0.009], [0.135, y + 0.009]], 0.003, 'rgba(36,23,38,.45)');
    for (const s of [-1, 1]) dot(s * 0.145, y, 0.012, L.braid);
  }
  if (L.belts) {   // cross belts from each shoulder to the other hip, a brass plate where they cross
    strap([[-0.16, top + 0.03], [0.17, -0.02]], 0.032, L.belts); strap([[0.16, top + 0.03], [-0.17, -0.02]], 0.032, L.belts);
    const cy = top + 0.03 + (-0.02 - top - 0.03) * 0.485; g.beginPath(); g.rect(-0.022, cy - 0.018, 0.044, 0.036); P.fillInk(g, '#e0b040', 0.005);
  }
  if (L.sash) sashBand(g, L, waist, lineP);
  // the standing collar
  g.beginPath(); g.moveTo(-0.09, top - 0.01); g.lineTo(0.09, top - 0.01); g.lineTo(0.085, top + 0.05); g.lineTo(-0.085, top + 0.05); g.closePath(); P.fillInk(g, L.second, thin);
}
/** the waist sash: a band (sash), a stripe (sash2), a knot and two fringed ends at the left hip */
function sashBand(g: G, L: NapLook, waist: number, lineP: LineP) {
  const y0 = waist - 0.04, y1 = waist + 0.03, c = L.sash!;
  g.fillStyle = c; g.fillRect(-0.5, y0, 1, y1 - y0); lineP([[-0.5, y0], [0.5, y0]]); lineP([[-0.5, y1], [0.5, y1]]);
  if (L.sash2) lineP([[-0.5, (y0 + y1) / 2], [0.5, (y0 + y1) / 2]], 0.014, L.sash2);
  for (const [dx, a] of [[-0.02, 0.15], [0.025, -0.1]] as [number, number][]) {
    const x = -0.13 + dx; g.beginPath(); g.moveTo(x - 0.022, y1); g.lineTo(x + 0.022, y1); g.lineTo(x + 0.03 + a * 0.2, y1 + 0.13); g.lineTo(x - 0.03 + a * 0.2, y1 + 0.13); g.closePath();
    g.fillStyle = c; g.fill(); g.lineWidth = 0.0075; g.strokeStyle = '#2b2920'; g.stroke();
    lineP([[x - 0.03 + a * 0.2, y1 + 0.12], [x + 0.03 + a * 0.2, y1 + 0.12]], 0.012, L.sash2 ?? '#e8c050');
  }
  g.beginPath(); g.ellipse(-0.13, (y0 + y1) / 2, 0.035, 0.03, 0, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 0.0075; g.strokeStyle = '#2b2920'; g.stroke();
}
/** fringed epaulettes on both shoulders, drawn over the body outline; half = the sack's half-width at the shoulders */
export function napoleonEpaulets(g: G, L: NapLook, view: View, top: number, half: number, P: Pen) {
  if (!L.epaulet) return;
  const xs = view === 'side' ? [0.0] : [-half + 0.015, half - 0.015], c = L.epaulet;
  for (const x of xs) {
    g.lineWidth = 0.006; g.strokeStyle = '#2b2920';
    for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + k * 0.011, top + 0.03); g.lineTo(x + k * 0.013, top + 0.085); g.lineWidth = 0.011; g.strokeStyle = '#2b2920'; g.stroke(); g.lineWidth = 0.006; g.strokeStyle = c; g.stroke(); }
    g.beginPath(); P.ell(g, x, top + 0.025, 0.05, 0.024); P.fillInk(g, c, 0.007);
  }
}
