// Room kit shop goods (2026-12-09): made-up 1950s grocery brands and their printed labels, so shop shelves show real
// products (a name, a picture, what is inside, a price) instead of the same coloured tin copied down the row.
// Every brand here is invented for the kit: no real names, logos or label designs. Labels are drawn in canvas with the
// room ink (bold border, flat colour, a little paper grain), like the posters, so every word is sharp and spelled right.
import * as THREE from 'three';
import {RINK, canvas, memo, rng, tone, speck} from './paint';

type G = CanvasRenderingContext2D;
const BLOCK = '"Archivo Black", Impact, sans-serif';
const SLAB = 'Rockwell, "Rockwell Extra Bold", Georgia, serif';
const SCRIPT = '"Brush Script MT", "Brush Script", Georgia, serif';

/** the shapes goods come in (products.tsx builds each one) */
export type GoodsKind = 'can' | 'tin' | 'cereal' | 'soap' | 'crackers' | 'tea' | 'jar' | 'soda' | 'tall' | 'milk' | 'sack';
export type Icon = 'sun' | 'hen' | 'tomato' | 'peas' | 'dog' | 'cup' | 'bubbles' | 'wheat' | 'peanut' | 'bee' | 'pickle' | 'snow' | 'cherry' | 'cow' | 'leaf' | 'hat' | 'moon' | 'corn';
export type Brand = {
  id: string; kind: GoodsKind; name: string[]; sub: string; bg: string; fg: string; accent: string; icon: Icon;
  font: 'block' | 'slab' | 'script'; price: string; lid?: string; fill?: string;   // fill = what shows through a jar / bottle
};

/** the shop's brands; `kind` picks the package, `lid` the cap / lid colour of jars, bottles and tins */
export const BRANDS: Brand[] = [
  {id: 'sunny', kind: 'cereal', name: ['Sunny', 'Oats'], sub: 'ROLLED OATS', bg: '#f2c230', fg: '#c8302a', accent: '#fbf3e0', icon: 'sun', font: 'script', price: '19¢'},
  {id: 'crackle', kind: 'cereal', name: ['CRACKLE', 'CORN'], sub: 'TOASTED FLAKES', bg: '#2f6aa8', fg: '#fbe9a8', accent: '#e8902a', icon: 'corn', font: 'block', price: '17¢'},
  {id: 'moon', kind: 'cereal', name: ['MOON', 'PUFFS'], sub: 'COCOA CEREAL', bg: '#5a3a8a', fg: '#f6e3a8', accent: '#f2c230', icon: 'moon', font: 'block', price: '21¢'},
  {id: 'redhen', kind: 'can', name: ['RED HEN'], sub: 'BAKED BEANS', bg: '#c8302a', fg: '#fbf3e0', accent: '#f2c230', icon: 'hen', font: 'slab', price: '12¢', lid: '#c9ccd2'},
  {id: 'harvest', kind: 'can', name: ['Hearty', 'Harvest'], sub: 'TOMATO SOUP', bg: '#f6ecd6', fg: '#b8302a', accent: '#c8302a', icon: 'tomato', font: 'script', price: '10¢', lid: '#c9ccd2'},
  {id: 'prairie', kind: 'can', name: ['PRAIRIE'], sub: 'SWEET PEAS', bg: '#4f8a3a', fg: '#fbf3e0', accent: '#f2d27a', icon: 'peas', font: 'slab', price: '11¢', lid: '#c9ccd2'},
  {id: 'oldbarn', kind: 'can', name: ['OLD BARN'], sub: 'GOLDEN CORN', bg: '#f2d27a', fg: '#2e6a3a', accent: '#c8302a', icon: 'corn', font: 'slab', price: '11¢', lid: '#c9ccd2'},
  {id: 'mutt', kind: 'can', name: ['LUCKY', 'MUTT'], sub: 'DOG FOOD', bg: '#2f5a8a', fg: '#f2d27a', accent: '#c8302a', icon: 'dog', font: 'block', price: '9¢', lid: '#c9ccd2'},
  {id: 'drip', kind: 'tin', name: ['Golden', 'Drip'], sub: 'COFFEE', bg: '#3a2418', fg: '#e2b84a', accent: '#c8302a', icon: 'cup', font: 'script', price: '79¢', lid: '#e2b84a'},
  {id: 'suds', kind: 'soap', name: ['BUBBLY', 'SUDS'], sub: 'SOAP FLAKES', bg: '#e86a8a', fg: '#ffffff', accent: '#3aa8b8', icon: 'bubbles', font: 'block', price: '23¢'},
  {id: 'snappy', kind: 'crackers', name: ['SNAPPY'], sub: 'SALTINES', bg: '#e8902a', fg: '#5a2418', accent: '#fbf3e0', icon: 'wheat', font: 'slab', price: '15¢'},
  {id: 'tophat', kind: 'tea', name: ['TOP HAT'], sub: 'TEA', bg: '#2f6a4a', fg: '#f2d27a', accent: '#c8302a', icon: 'hat', font: 'slab', price: '29¢'},
  {id: 'pips', kind: 'jar', name: ["Pip's"], sub: 'PEANUT BUTTER', bg: '#f2d27a', fg: '#7a3a1a', accent: '#c8302a', icon: 'peanut', font: 'script', price: '33¢', lid: '#c8302a', fill: '#b0703a'},
  {id: 'bee', kind: 'jar', name: ['Bee', 'Sweet'], sub: 'PURE HONEY', bg: '#e8b02a', fg: '#3a2418', accent: '#fbf3e0', icon: 'bee', font: 'script', price: '39¢', lid: '#3a2418', fill: '#e8a020'},
  {id: 'dill', kind: 'jar', name: ['DILL HILL'], sub: 'PICKLES', bg: '#2e6a3a', fg: '#f2e6a0', accent: '#c8302a', icon: 'pickle', font: 'slab', price: '25¢', lid: '#e2b84a', fill: '#5a8a3a'},
  {id: 'glacier', kind: 'soda', name: ['GLACIER', 'POP'], sub: 'LEMON-LIME', bg: '#3a8ac8', fg: '#ffffff', accent: '#f2d27a', icon: 'snow', font: 'block', price: '5¢', lid: '#c9ccd2', fill: '#8ad0ea'},
  {id: 'cherry', kind: 'soda', name: ['Cherry', 'Bop'], sub: 'CHERRY SODA', bg: '#c8203a', fg: '#fbe9a8', accent: '#3f7a4a', icon: 'cherry', font: 'script', price: '5¢', lid: '#e2b84a', fill: '#8a1a2a'},
  {id: 'ruby', kind: 'tall', name: ['RUBY RED'], sub: 'KETCHUP', bg: '#fbf3e0', fg: '#c8302a', accent: '#3f7a4a', icon: 'tomato', font: 'slab', price: '18¢', lid: '#fbf3e0', fill: '#b8201a'},
  {id: 'maple', kind: 'tall', name: ['Maple', 'Mama'], sub: 'TABLE SYRUP', bg: '#7a3a1a', fg: '#f6e3a8', accent: '#d0662a', icon: 'leaf', font: 'script', price: '27¢', lid: '#c8302a', fill: '#8a4a1a'},
  {id: 'moo', kind: 'milk', name: ['MOO-MOO'], sub: 'FRESH MILK', bg: '#ffffff', fg: '#2f5a8a', accent: '#c8302a', icon: 'cow', font: 'block', price: '21¢', lid: '#2f5a8a', fill: '#ffffff'},
  {id: 'belle', kind: 'sack', name: ['Sugar', 'Belle'], sub: 'FLOUR  5 LB', bg: '#f6efe0', fg: '#c8486a', accent: '#2f5a8a', icon: 'wheat', font: 'script', price: '45¢'},
];
export const brand = (id: string): Brand => { const b = BRANDS.find((q) => q.id === id); if (!b) throw new Error(`no brand ${id}`); return b; };

/** label canvas size (px) per package: aspect = printed face width / height; cylinder labels wrap all the way round
 *  (the front half is the middle half of the canvas) */
const LABEL: Record<GoodsKind, [number, number]> = {
  can: [720, 200], tin: [800, 260], jar: [640, 200], soda: [520, 200], tall: [560, 240], milk: [600, 260],
  cereal: [320, 500], soap: [460, 320], crackers: [320, 440], tea: [360, 270], sack: [360, 480],
};
const WRAP = (k: GoodsKind) => k === 'can' || k === 'tin' || k === 'jar' || k === 'soda' || k === 'tall' || k === 'milk';

function fitText(g: G, t: string, x: number, y: number, size: number, maxW: number, col: string, font: string, weight = '900', italic = false) {
  let fs = size; const f = () => `${italic ? 'italic ' : ''}${weight} ${fs}px ${font}`; g.font = f();
  while (g.measureText(t).width > maxW && fs > 6) { fs *= 0.94; g.font = f(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (fs >= 26) { g.lineJoin = 'round'; g.lineWidth = fs * 0.12; g.strokeStyle = RINK; g.strokeText(t, x, y); }   // small print stays a plain fill
  g.fillStyle = col; g.fillText(t, x, y);
}
function ink(g: G, fill: string | null, lw: number, path: () => void) {
  g.beginPath(); path(); if (fill) { g.fillStyle = fill; g.fill(); }
  g.lineWidth = lw; g.strokeStyle = RINK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
}
const circ = (g: G, x: number, y: number, r: number) => g.arc(x, y, r, 0, Math.PI * 2);

/** the little picture on a label, centred (cx, cy), half size s */
function icon(g: G, k: Icon, cx: number, cy: number, s: number, b: Brand) {
  const lw = Math.max(3, s * 0.09), a = b.accent;
  switch (k) {
    case 'sun': ink(g, '#f6d24a', lw, () => circ(g, cx, cy, s * 0.5));
      for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; ink(g, null, lw, () => { g.moveTo(cx + Math.cos(t) * s * 0.62, cy + Math.sin(t) * s * 0.62); g.lineTo(cx + Math.cos(t) * s * 0.92, cy + Math.sin(t) * s * 0.92); }); } break;
    case 'moon': ink(g, '#f6e3a8', lw, () => circ(g, cx, cy, s * 0.7));   // crescent: a full moon with a bite of sky taken out
      g.save(); g.beginPath(); circ(g, cx, cy, s * 0.7 + lw); g.clip(); ink(g, b.bg, lw, () => circ(g, cx + s * 0.38, cy - s * 0.22, s * 0.55)); g.restore();
      ink(g, a, lw * 0.7, () => circ(g, cx + s * 0.62, cy + s * 0.5, s * 0.12)); break;
    case 'hen': ink(g, '#fbf3e0', lw, () => g.ellipse(cx, cy + s * 0.15, s * 0.62, s * 0.48, 0, 0, Math.PI * 2));
      ink(g, '#fbf3e0', lw, () => circ(g, cx + s * 0.45, cy - s * 0.4, s * 0.28));
      ink(g, '#c8302a', lw * 0.7, () => { g.moveTo(cx + s * 0.35, cy - s * 0.66); g.lineTo(cx + s * 0.45, cy - s * 0.86); g.lineTo(cx + s * 0.58, cy - s * 0.66); g.closePath(); });
      ink(g, '#f2c230', lw * 0.7, () => { g.moveTo(cx + s * 0.72, cy - s * 0.42); g.lineTo(cx + s * 0.92, cy - s * 0.36); g.lineTo(cx + s * 0.72, cy - s * 0.3); g.closePath(); }); break;
    case 'tomato': ink(g, '#d8302a', lw, () => g.ellipse(cx, cy + s * 0.08, s * 0.72, s * 0.6, 0, 0, Math.PI * 2));
      ink(g, '#3f7a4a', lw * 0.7, () => { for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + (i - 2) * 0.55; g.moveTo(cx, cy - s * 0.45); g.lineTo(cx + Math.cos(t) * s * 0.4, cy - s * 0.45 + Math.sin(t) * s * 0.22 + s * 0.1); } }); break;
    case 'cherry': [[-0.3, 0.3], [0.32, 0.38]].forEach(([dx, dy]) => ink(g, '#c8203a', lw, () => circ(g, cx + dx * s, cy + dy * s, s * 0.34)));
      ink(g, null, lw * 0.8, () => { g.moveTo(cx - s * 0.3, cy); g.quadraticCurveTo(cx - s * 0.1, cy - s * 0.7, cx + s * 0.2, cy - s * 0.85); g.moveTo(cx + s * 0.32, cy + s * 0.05); g.quadraticCurveTo(cx + s * 0.3, cy - s * 0.5, cx + s * 0.2, cy - s * 0.85); });
      ink(g, '#3f7a4a', lw * 0.7, () => g.ellipse(cx + s * 0.45, cy - s * 0.78, s * 0.28, s * 0.12, -0.4, 0, Math.PI * 2)); break;
    case 'peas': ink(g, '#7ab84a', lw, () => g.ellipse(cx, cy, s * 0.9, s * 0.38, -0.25, 0, Math.PI * 2));
      [-0.5, -0.05, 0.4].forEach((d) => ink(g, '#a8d86a', lw * 0.6, () => circ(g, cx + d * s, cy - d * s * 0.25, s * 0.2)));
      break;
    case 'corn': ink(g, '#f2c230', lw, () => g.ellipse(cx, cy, s * 0.32, s * 0.85, 0.35, 0, Math.PI * 2));
      ink(g, '#5a9a3a', lw * 0.8, () => { g.moveTo(cx - s * 0.1, cy + s * 0.9); g.quadraticCurveTo(cx - s * 0.75, cy + s * 0.2, cx - s * 0.45, cy - s * 0.5); g.quadraticCurveTo(cx - s * 0.3, cy + s * 0.2, cx + s * 0.05, cy + s * 0.5); g.closePath(); }); break;
    case 'wheat': for (let i = -1; i <= 1; i++) { const x = cx + i * s * 0.35, r = i * 0.25;
      ink(g, null, lw * 0.8, () => { g.moveTo(cx, cy + s * 0.95); g.lineTo(x, cy - s * 0.2); });
      for (let j = 0; j < 4; j++) ink(g, '#e2b84a', lw * 0.6, () => g.ellipse(x + r * j * s * 0.08, cy - s * 0.25 - j * s * 0.2, s * 0.11, s * 0.17, r, 0, Math.PI * 2)); } break;
    case 'dog': ink(g, '#d8b07a', lw, () => g.ellipse(cx, cy + s * 0.05, s * 0.55, s * 0.6, 0, 0, Math.PI * 2));
      [-1, 1].forEach((sd) => ink(g, '#7a4a2a', lw, () => g.ellipse(cx + sd * s * 0.55, cy - s * 0.05, s * 0.18, s * 0.42, sd * 0.3, 0, Math.PI * 2)));
      ink(g, RINK, lw * 0.5, () => circ(g, cx, cy + s * 0.25, s * 0.11)); [-1, 1].forEach((sd) => ink(g, RINK, lw * 0.4, () => circ(g, cx + sd * s * 0.2, cy - s * 0.1, s * 0.06)));
      ink(g, null, lw * 0.6, () => { g.moveTo(cx - s * 0.15, cy + s * 0.42); g.quadraticCurveTo(cx, cy + s * 0.55, cx + s * 0.15, cy + s * 0.42); }); break;
    case 'cow': ink(g, '#ffffff', lw, () => g.ellipse(cx, cy, s * 0.55, s * 0.62, 0, 0, Math.PI * 2));
      ink(g, '#f2b8b0', lw, () => g.ellipse(cx, cy + s * 0.38, s * 0.42, s * 0.26, 0, 0, Math.PI * 2));
      ink(g, RINK, lw * 0.5, () => g.ellipse(cx - s * 0.22, cy - s * 0.3, s * 0.16, s * 0.12, 0.3, 0, Math.PI * 2));
      [-1, 1].forEach((sd) => { ink(g, '#e9dcb0', lw * 0.7, () => { g.moveTo(cx + sd * s * 0.35, cy - s * 0.5); g.lineTo(cx + sd * s * 0.62, cy - s * 0.88); g.lineTo(cx + sd * s * 0.48, cy - s * 0.48); g.closePath(); });
        ink(g, RINK, lw * 0.4, () => circ(g, cx + sd * s * 0.18, cy - s * 0.02, s * 0.06)); }); break;
    case 'cup': ink(g, '#fbf3e0', lw, () => { g.moveTo(cx - s * 0.55, cy - s * 0.2); g.lineTo(cx + s * 0.45, cy - s * 0.2); g.lineTo(cx + s * 0.35, cy + s * 0.55); g.lineTo(cx - s * 0.45, cy + s * 0.55); g.closePath(); });
      ink(g, null, lw, () => g.ellipse(cx + s * 0.52, cy + s * 0.12, s * 0.2, s * 0.22, 0, -1.4, 1.4));
      for (let i = -1; i <= 1; i++) ink(g, null, lw * 0.7, () => { g.moveTo(cx + i * s * 0.25, cy - s * 0.3); g.bezierCurveTo(cx + i * s * 0.25 - s * 0.15, cy - s * 0.5, cx + i * s * 0.25 + s * 0.15, cy - s * 0.65, cx + i * s * 0.25, cy - s * 0.9); }); break;
    case 'bubbles': [[0, 0.1, 0.45], [-0.55, -0.35, 0.28], [0.5, -0.45, 0.22], [0.55, 0.45, 0.18], [-0.45, 0.6, 0.15]].forEach(([dx, dy, r]) => {
      ink(g, 'rgba(255,255,255,.75)', lw * 0.7, () => circ(g, cx + dx * s, cy + dy * s, r * s)); g.fillStyle = '#ffffff'; g.beginPath(); circ(g, cx + (dx - r * 0.35) * s, cy + (dy - r * 0.35) * s, r * s * 0.22); g.fill(); }); break;
    case 'peanut': ink(g, '#d8a85a', lw, () => { g.ellipse(cx - s * 0.3, cy, s * 0.42, s * 0.36, 0, 0, Math.PI * 2); });
      ink(g, '#d8a85a', lw, () => g.ellipse(cx + s * 0.35, cy, s * 0.42, s * 0.34, 0, 0, Math.PI * 2)); break;
    case 'bee': ink(g, '#f2c230', lw, () => g.ellipse(cx, cy + s * 0.1, s * 0.55, s * 0.38, 0, 0, Math.PI * 2));
      [-0.15, 0.15].forEach((d) => ink(g, null, lw * 1.4, () => { g.moveTo(cx + d * s, cy - s * 0.22); g.lineTo(cx + d * s, cy + s * 0.44); }));
      [-1, 1].forEach((sd) => ink(g, 'rgba(255,255,255,.85)', lw * 0.7, () => g.ellipse(cx + sd * s * 0.25, cy - s * 0.45, s * 0.28, s * 0.18, sd * 0.6, 0, Math.PI * 2))); break;
    case 'pickle': ink(g, '#5a9a3a', lw, () => g.ellipse(cx, cy, s * 0.3, s * 0.85, 0.5, 0, Math.PI * 2));
      for (let i = 0; i < 4; i++) { g.fillStyle = '#a8d86a'; g.beginPath(); circ(g, cx - s * 0.2 + i * s * 0.14, cy + s * 0.4 - i * s * 0.28, s * 0.05); g.fill(); } break;
    case 'snow': for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2, x1 = cx + Math.cos(t) * s * 0.85, y1 = cy + Math.sin(t) * s * 0.85;
      ink(g, null, lw * 1.2, () => { g.moveTo(cx, cy); g.lineTo(x1, y1); });
      const xm = cx + Math.cos(t) * s * 0.55, ym = cy + Math.sin(t) * s * 0.55;
      ink(g, null, lw, () => { g.moveTo(xm + Math.cos(t + 0.8) * s * 0.2, ym + Math.sin(t + 0.8) * s * 0.2); g.lineTo(xm, ym); g.lineTo(xm + Math.cos(t - 0.8) * s * 0.2, ym + Math.sin(t - 0.8) * s * 0.2); }); }
      g.strokeStyle = '#ffffff'; g.lineWidth = lw * 0.5; for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(t) * s * 0.8, cy + Math.sin(t) * s * 0.8); g.stroke(); } break;
    case 'leaf': ink(g, '#d0662a', lw, () => { g.moveTo(cx, cy - s * 0.9); for (let i = 1; i <= 10; i++) { const t = -Math.PI / 2 + i / 10 * Math.PI * 2, r = s * (i % 2 ? 0.45 : 0.85); g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } g.closePath(); });
      ink(g, null, lw * 0.8, () => { g.moveTo(cx, cy - s * 0.3); g.lineTo(cx, cy + s * 0.95); }); break;
    case 'hat': ink(g, RINK, lw, () => { g.rect(cx - s * 0.4, cy - s * 0.7, s * 0.8, s * 0.9); });
      ink(g, '#c8302a', lw * 0.6, () => g.rect(cx - s * 0.4, cy + s * 0.02, s * 0.8, s * 0.16));
      ink(g, RINK, lw, () => g.ellipse(cx, cy + s * 0.25, s * 0.85, s * 0.16, 0, 0, Math.PI * 2)); break;
  }
}

/** the printed label of a brand (front face of a box, or the whole wrap of a can / jar / bottle) */
export function label(b: Brand): THREE.CanvasTexture {
  return memo('label' + b.id, false, () => {
    const [W, H] = LABEL[b.kind], [c, g] = canvas(W, H), wrap = WRAP(b.kind), r = rng(b.id.length * 97 + b.price.length);
    g.fillStyle = b.bg; g.fillRect(0, 0, W, H);
    // the printed face: the whole box front, or the front half of a wrap (the back half repeats a band and the price)
    const fx = wrap ? W * 0.25 : 0, fw = wrap ? W * 0.5 : W, tall = !wrap && H > W * 1.1;
    g.fillStyle = b.accent;
    if (wrap) { g.fillRect(0, H * 0.06, W, H * 0.08); g.fillRect(0, H * 0.86, W, H * 0.08); }
    else { g.fillRect(0, H * (tall ? 0.8 : 0.78), W, H * 0.06); }
    if (wrap) [0.08, 0.92].forEach((u) => { fitText(g, b.price, W * u, H * 0.5, H * 0.3, W * 0.12, '#fbf3e0', BLOCK); });
    const font = b.font === 'script' ? SCRIPT : b.font === 'slab' ? SLAB : BLOCK, italic = false, wt = b.font === 'script' ? '400' : '900';
    const n = b.name.length;
    if (tall) {   // upright box: picture on top, the name across the middle, what it is underneath
      icon(g, b.icon, W / 2, H * 0.24, W * 0.26, b);
      b.name.forEach((t, i) => fitText(g, t, W / 2, H * (0.5 + (i - (n - 1) / 2) * 0.13), H * (b.font === 'script' ? 0.15 : 0.12), W * 0.86, b.fg, font, wt, italic));
      fitText(g, b.sub, W / 2, H * 0.92, H * 0.055, W * 0.84, b.fg, BLOCK);
    } else {      // wide face: picture left, the name right of it, what it is under the name
      const ix = fx + fw * 0.2, tx = fx + fw * 0.6, tw = fw * 0.58;
      icon(g, b.icon, ix, H * (wrap ? 0.46 : 0.42), Math.min(fw * 0.16, H * 0.28), b);
      b.name.forEach((t, i) => fitText(g, t, tx, H * ((wrap ? 0.4 : 0.36) + (i - (n - 1) / 2) * (wrap ? 0.27 : 0.22)), H * (n > 1 ? 0.24 : 0.3) * (b.font === 'script' ? 1.25 : 1), tw, b.fg, font, wt, italic));
      fitText(g, b.sub, wrap ? tx : W / 2, H * (wrap ? 0.73 : 0.9), H * (wrap ? 0.11 : 0.08), wrap ? tw : W * 0.86, b.fg, BLOCK);
    }
    speck(g, W, H, Math.round(W * H / 700), 0.06, r, 2);
    g.lineWidth = wrap ? 4 : 10; g.strokeStyle = RINK;
    if (wrap) { g.beginPath(); g.moveTo(0, 2); g.lineTo(W, 2); g.moveTo(0, H - 2); g.lineTo(W, H - 2); g.stroke(); }
    else g.strokeRect(5, 5, W - 10, H - 10);
    return c;
  });
}

/** a shelf-edge price tag: white card, red price */
export function priceTag(price: string): THREE.CanvasTexture {
  return memo('price2' + price, false, () => {
    const W = 160, H = 96, [c, g] = canvas(W, H);
    g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, W, H);
    const cents = price.endsWith('¢'), num = cents ? price.slice(0, -1) : price;   // the cent sign small and raised, so it never reads as a 0
    fitText(g, num, W / 2 - (cents ? 14 : 0), H / 2 + 4, 66, W - 60, '#c8302a', BLOCK);
    if (cents) { const nw = g.measureText(num).width; g.font = `900 34px ${BLOCK}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#c8302a'; g.fillText('¢', W / 2 - 14 + nw / 2 + 3, H / 2 - 12); }
    g.lineWidth = 8; g.strokeStyle = RINK; g.strokeRect(4, 4, W - 8, H - 8);
    return c;
  });
}
/** the darker shade for a package's sides and back */
export const sideOf = (b: Brand) => tone(b.bg, -0.08);
