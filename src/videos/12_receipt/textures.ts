// Canvas textures for "The Sign That Turned Shoppers Into Spies": the hand-lettered register sign, a dollar bill, the
// register's pop-up flags (NO SALE, amounts), the owner's chalkboard (drawn on over the reveal), the convex mirror's
// face, a snore Z and a receipt strip. Every design is original: no real logos.
import * as THREE from 'three';

const INK = '#2a1d18';
const FONT = '"Archivo Black", Impact, sans-serif';

const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
};
const toTex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** write text centred at (x, y), shrinking it until it fits maxW */
const fit = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, maxW: number, col: string) => {
  let fs = size; g.font = `900 ${fs}px ${FONT}`;
  while (g.measureText(t).width > maxW && fs > 8) { fs *= 0.94; g.font = `900 ${fs}px ${FONT}`; }
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y);
};

/** the sign: torn-edge paper, three hand-lettered lines (each a little crooked), FREE underlined in red */
export function receiptSign() {
  const W = 1200, H = 420, [c, g] = canvas(W, H);   // a plain paper card, 2.9 : 1 like the register's front panel
  g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(42,29,24,.25)'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28);
  const line = (t: string, y: number, size: number, col: string, rot: number) => { g.save(); g.translate(W / 2, y); g.rotate(rot); fit(g, t, 0, 0, size, W * 0.86, col); g.restore(); };
  line('NO RECEIPT?', 112, 150, INK, -0.02);
  line('YOUR GROCERIES', 236, 84, INK, 0.012);
  line('ARE FREE!', 336, 118, '#c8232a', -0.015);
  return toTex(c);
}

/** a page of the desk calendar: month band, the day name, the date */
export function deskPage(day: string, date: number) {
  const W = 300, H = 360, [c, g] = canvas(W, H);
  g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#c8302a'; g.fillRect(0, 0, W, 86); fit(g, 'MAY 1951', W / 2, 46, 54, W - 30, '#fbf6e8');
  fit(g, String(date), W / 2, 196, 150, W - 40, INK);
  fit(g, day, W / 2, 312, 64, W - 30, day === 'FRIDAY' ? '#c8302a' : INK);
  g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
  return toTex(c);
}

/** a dollar bill (original design: green border, a "1" in each corner, an oval portrait frame) */
export function bill() {
  const [c, g] = canvas(512, 220);
  g.fillStyle = '#cfe0bf'; g.fillRect(0, 0, 512, 220);
  g.strokeStyle = '#2f5a3a'; g.lineWidth = 12; g.strokeRect(10, 10, 492, 200);
  g.lineWidth = 5; g.strokeRect(28, 28, 456, 164);
  g.fillStyle = '#e6efdc'; g.beginPath(); g.ellipse(256, 110, 62, 74, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2f5a3a'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#2f5a3a'; g.beginPath(); g.arc(256, 92, 22, 0, Math.PI * 2); g.fill(); g.fillRect(226, 118, 60, 44);
  [[64, 62], [448, 62], [64, 160], [448, 160]].forEach(([x, y]) => fit(g, '1', x, y, 58, 60, '#2f5a3a'));
  return toTex(c);
}

/** a register pop-up flag: white card, red or black text */
export function flag(text: string, col = '#c8232a') {
  const [c, g] = canvas(512, 190);
  g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, 512, 190);
  g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(6, 6, 500, 178);
  fit(g, text, 256, 100, 130, 440, col);
  return toTex(c);
}

/** a snore Z (transparent card) */
export function snoreZ() {
  const [c, g] = canvas(256, 256);
  g.clearRect(0, 0, 256, 256);
  g.lineJoin = 'round'; g.font = `900 220px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 26; g.strokeStyle = INK; g.strokeText('Z', 128, 136);
  g.fillStyle = '#fbf4e2'; g.fillText('Z', 128, 136);
  return toTex(c);
}

/** the convex mirror's face: a silver-blue bowl with the shop bent round its edge (shelves, the counter, a light) */
export function mirrorFace() {
  const S = 512, [c, g] = canvas(S, S), r = S / 2;
  const grad = g.createRadialGradient(r * 0.8, r * 0.7, 20, r, r, r);
  grad.addColorStop(0, '#eef4f6'); grad.addColorStop(0.55, '#b9c8d0'); grad.addColorStop(1, '#6f8290');
  g.fillStyle = grad; g.beginPath(); g.arc(r, r, r, 0, Math.PI * 2); g.fill();
  g.save(); g.beginPath(); g.arc(r, r, r - 4, 0, Math.PI * 2); g.clip();
  const band = (y: number, col: string, w: number) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(r, r + y, r * 1.05, r * 0.62, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); };
  band(40, 'rgba(122,74,42,.55)', 26); band(110, 'rgba(192,48,42,.35)', 18); band(170, 'rgba(47,90,138,.35)', 18);
  g.fillStyle = 'rgba(90,50,32,.55)'; g.beginPath(); g.ellipse(r, r + 210, r * 0.9, 70, 0, 0, Math.PI * 2); g.fill();   // the counter, bent
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(r * 0.72, r * 0.55, 46, 24, -0.5, 0, Math.PI * 2); g.fill();   // window glare
  g.restore();
  return toTex(c);
}

/** a shelf-price card / ticket: small text on a coloured card */
export function ticket(text: string, bg: string, fg: string) {
  const [c, g] = canvas(256, 128);
  g.fillStyle = bg; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120);
  fit(g, text, 128, 68, 80, 220, fg);
  return toTex(c);
}

// ---------------------------------------------------------------- the chalkboard
export type BoardState = {title: number; row1: number; cross: number; row2: [number, number, number]};
const CHALK = 'rgba(246,242,228,0.92)', CHALK_Y = 'rgba(248,214,96,0.95)', CHALK_R = 'rgba(240,120,100,0.95)';
const BW = 1200, BH = 840;

/** chalk stroke helper: rough doubled line */
function stroke(g: CanvasRenderingContext2D, pts: [number, number][], col: string, w: number) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const off of [0, 2.5]) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + off, y - off * 0.6) : g.moveTo(x + off, y - off * 0.6))); g.stroke(); }
}
const arrow = (g: CanvasRenderingContext2D, x0: number, x1: number, y: number, col: string) => {
  stroke(g, [[x0, y], [x1, y]], col, 12); stroke(g, [[x1 - 34, y - 26], [x1, y], [x1 - 34, y + 26]], col, 12);
};
/** draw a part of the board only up to `k` of its width (a left-to-right wipe reads as chalk going on) */
function wipe(g: CanvasRenderingContext2D, k: number, x: number, y: number, w: number, h: number, draw: () => void) {
  if (k <= 0) return;
  g.save(); g.beginPath(); g.rect(x, y, w * Math.min(1, k), h); g.clip(); draw(); g.restore();
}
const chalkText = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, col: string) => {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 3; g.strokeStyle = col; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y);
};
function icDollar(g: CanvasRenderingContext2D, x: number, y: number) {
  stroke(g, [[x - 70, y - 40], [x + 70, y - 40], [x + 70, y + 40], [x - 70, y + 40], [x - 70, y - 40]], CHALK, 9);
  chalkText(g, '$', x, y + 4, 70, CHALK);
}
function icPocket(g: CanvasRenderingContext2D, x: number, y: number) {
  stroke(g, [[x - 60, y - 45], [x - 55, y + 30], [x, y + 55], [x + 55, y + 30], [x + 60, y - 45]], CHALK, 9);
  stroke(g, [[x - 60, y - 45], [x + 60, y - 45]], CHALK, 9);
  chalkText(g, '$', x, y + 6, 46, CHALK_Y);
}
function icEye(g: CanvasRenderingContext2D, x: number, y: number) {
  const top: [number, number][] = [], bot: [number, number][] = [];
  for (let i = 0; i <= 12; i++) { const u = -1 + i / 6; top.push([x + u * 75, y - 42 * (1 - u * u)]); bot.push([x + u * 75, y + 42 * (1 - u * u)]); }
  stroke(g, top, CHALK, 9); stroke(g, bot, CHALK, 9);
  g.fillStyle = CHALK; g.beginPath(); g.arc(x, y, 20, 0, Math.PI * 2); g.fill();
}
function icReceipt(g: CanvasRenderingContext2D, x: number, y: number) {
  const zig: [number, number][] = []; for (let i = 0; i <= 6; i++) zig.push([x - 45 + i * 15, y + 62 + (i % 2 ? -10 : 0)]);
  stroke(g, [[x - 45, y + 62], [x - 45, y - 62], [x + 45, y - 62], [x + 45, y + 62]], CHALK, 9); stroke(g, zig, CHALK, 7);
  [-34, -10, 14].forEach((dy) => stroke(g, [[x - 26, y + dy], [x + 26, y + dy]], CHALK, 6));
}
function icDrawer(g: CanvasRenderingContext2D, x: number, y: number) {
  stroke(g, [[x - 75, y - 20], [x + 75, y - 20], [x + 75, y + 45], [x - 75, y + 45], [x - 75, y - 20]], CHALK, 9);
  stroke(g, [[x - 20, y + 12], [x + 20, y + 12]], CHALK, 8);
  [[-50, -45], [-10, -52], [30, -44]].forEach(([dx, dy]) => chalkText(g, '$', x + dx, y + dy, 40, CHALK_Y));
}

/** the chalkboard: a canvas that redraws itself for a board state (each part 0..1 drawn) */
export function boardCanvas() {
  const [c, g] = canvas(BW, BH), tex = toTex(c);
  let last = '';
  const draw = (s: BoardState) => {
    const key = JSON.stringify(s);
    if (key === last) return;
    last = key;
    g.fillStyle = '#2f4a3c'; g.fillRect(0, 0, BW, BH);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 9; i++) g.fillRect(60 + i * 120, 90 + ((i * 53) % 400), 160, 40);   // old chalk smudges
    g.strokeStyle = '#7a4a2a'; g.lineWidth = 34; g.strokeRect(17, 17, BW - 34, BH - 34);
    // what the board said before the reveal: the week's prices, in the corner
    chalkText(g, 'EGGS 25¢', 1010, 760, 34, 'rgba(246,242,228,0.45)');
    wipe(g, s.title, 100, 50, 1000, 120, () => chalkText(g, 'WHY THE SIGN WORKS', 600, 110, 74, CHALK_Y));
    wipe(g, s.row1, 120, 200, 960, 220, () => { icDollar(g, 300, 300); arrow(g, 430, 700, 300, CHALK); icPocket(g, 860, 300); });
    if (s.cross > 0) stroke(g, [[140, 210], [140 + 920 * Math.min(1, s.cross), 210 + 190 * Math.min(1, s.cross)]], CHALK_R, 16);
    wipe(g, s.row2[0], 100, 480, 300, 260, () => { icEye(g, 230, 610); chalkText(g, 'CUSTOMER', 230, 720, 38, CHALK); });
    wipe(g, s.row2[1], 330, 480, 520, 260, () => { arrow(g, 340, 470, 610, CHALK); icReceipt(g, 600, 610); arrow(g, 700, 830, 610, CHALK); });
    wipe(g, s.row2[2], 820, 480, 300, 260, () => { icDrawer(g, 970, 610); chalkText(g, 'DRAWER', 970, 720, 38, CHALK); });
    tex.needsUpdate = true;
  };
  draw({title: 0, row1: 0, cross: 0, row2: [0, 0, 0]});
  return {tex, draw};
}
