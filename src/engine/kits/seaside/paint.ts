// Seaside kit (kit-docs 40): painted canvas textures and cached flat materials for a bright Victorian seaside town.
// Set pieces are Lambert (no shine, no ink line: SURFACES v11); story props get their line from an inkHero group.
import * as THREE from 'three';

export type V3 = [number, number, number];
export const rnd = (i: number): number => { const s = Math.sin(i * 91.7 + 1.3) * 43758.5453; return s - Math.floor(s); };

const texCache = new Map<string, THREE.CanvasTexture>();
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
/** a canvas texture painted once per key (repeat set per call) */
export function paint(key: string, w: number, h: number, draw: Draw, rep: [number, number] = [1, 1]): THREE.CanvasTexture {
  let t = texCache.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    texCache.set(key, t);
  }
  t.repeat.set(rep[0], rep[1]);
  return t;
}
const matCache = new Map<string, THREE.MeshLambertMaterial>();
/** a cached Lambert material by key */
export function lam(key: string, o: THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial {
  let m = matCache.get(key);
  if (!m) { m = new THREE.MeshLambertMaterial(o); matCache.set(key, m); }
  return m;
}
/** a flat colour, cached */
export const flat = (col: string): THREE.MeshLambertMaterial => lam('flat' + col, {color: col});
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
export const BALL = new THREE.SphereGeometry(1, 20, 14);

/** warm shingle: round pebbles in sand, ochre and grey tones (the quietest texture of the set) */
export const shingle: Draw = (g, w, h) => {
  g.fillStyle = '#e2c98a'; g.fillRect(0, 0, w, h);
  const tones = ['#ecd9a4', '#d9bd7c', '#e8cf95', '#cfb47a', '#f0dfb2'];
  for (let i = 0; i < 520; i++) {
    g.fillStyle = tones[i % tones.length]; g.beginPath();
    g.ellipse(rnd(i) * w, rnd(i + 3) * h, 5 + rnd(i + 5) * 7, 3 + rnd(i + 7) * 4, rnd(i + 9) * 3, 0, 7); g.fill();
  }
};
/** wet sand on the bank: darker, with thin bright streaks where the water ran back */
export const wetSand: Draw = (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dcc083'); gr.addColorStop(0.45, '#c9a96c'); gr.addColorStop(1, '#a98d5e');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,246,214,0.22)'; g.beginPath(); g.ellipse(rnd(i) * w, h * (0.3 + 0.7 * rnd(i + 2)), 30 + rnd(i + 4) * 60, 1.6, 0, 0, 7); g.fill(); }
};
/** chalk: white with pale blue-grey ledges and a few flint lines */
export const chalk: Draw = (g, w, h) => {
  g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const y = rnd(i * 3) * h; g.fillStyle = i % 3 ? 'rgba(150,170,196,0.28)' : 'rgba(110,120,140,0.3)'; g.fillRect(0, y, w, 2 + rnd(i) * 7); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(160,176,200,0.25)'; const x = rnd(i + 50) * w; g.fillRect(x, rnd(i + 60) * h, 3 + rnd(i) * 5, 40 + rnd(i + 70) * 120); }
  g.fillStyle = 'rgba(232,205,150,0.35)'; g.fillRect(0, h * 0.93, w, h * 0.07);
};
/** planks along u */
export const planks = (base: string, alt: string): Draw => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? alt : base; g.fillRect(0, i * h / 8 + 1, w, h / 8 - 2); }
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) g.fillRect(rnd(i) * w, rnd(i + 4) * h, 14, 1);
};
/** vertical stripes of two colours */
export const stripes = (a: string, b: string, n = 8): Draw => (g, w, h) => {
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / n, 0, w / n + 1, h); }
};
/** square paving in two warm tones */
export const paving: Draw = (g, w, h) => {
  g.fillStyle = '#b9a58c'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = ['#e3d2b6', '#d8c5a6', '#ead9bf'][(r * 3 + c) % 3]; g.fillRect(c * w / 8 + 2, r * h / 8 + 2, w / 8 - 4, h / 8 - 4); }
};
/** the sea's surface: soft wave bands with thin bright crests (multiplied with the sea colour) */
export const waves: Draw = (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    const y = rnd(i * 5) * h, ww = 40 + rnd(i + 3) * 200, x = rnd(i + 7) * w, hh = 4 + rnd(i + 11) * 9;
    for (const dx of [-w, 0, w]) {
      g.fillStyle = 'rgba(10,70,110,0.14)'; g.beginPath(); g.ellipse(x + dx, y, ww / 2, hh, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(x + dx - ww * 0.05, y - hh, ww * 0.28, 1.4, 0, 0, 7); g.fill();
    }
  }
};
/** foam: ragged white streaks with a scalloped edge, transparent between */
export const foam: Draw = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  // (video 23 stills review 2026-12-23, B67) soft edges: the crisp arcs read as stair-step blocks at grazing angles
  // sizes scale with the canvas (k = 1 at 512 wide), so a 2048 canvas paints the same foam at 4x the detail
  const k = w / 512;
  // (video 23 round 3, B21 f268) every blob a radial gradient (white core, transparent rim): the solid ellipses read as
  // stair-step blocks near the lens even blurred; more, smaller, irregular blobs read as spray
  const blob = (x: number, y: number, rx: number, ry: number, a: number) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.7})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  g.filter = `blur(${1.5 * k}px)`;
  for (let i = 0; i < 60; i++) {
    const x = rnd(i) * w, y = h * (0.3 + 0.45 * rnd(i + 1)), L = (24 + rnd(i + 2) * 60) * k, hh = (5 + rnd(i + 3) * 5) * k;
    for (const dx of [-w, 0, w]) {
      blob(x + dx, y, L / 2, hh / 2, 0.95);
      for (let j = 0; j < 4; j++) blob(x + dx - L / 2 + (j + 0.5) * L / 4 + (rnd(i * 7 + j) - 0.5) * hh, y - hh * (0.3 + 0.5 * rnd(i * 3 + j)), hh * (0.5 + 0.5 * rnd(i + j)), hh * (0.4 + 0.4 * rnd(i * 5 + j)), 0.8);
    }
  }
};
/** a painted sign: a board colour, a border and lines of lettering (period poster faces, never a real brand) */
export const sign = (lines: string[], bg: string, ink: string, border = ink): Draw => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = border; g.lineWidth = Math.max(4, h * 0.04); g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lh = (h * 0.8) / lines.length;
  lines.forEach((s, i) => {
    let px = Math.min(lh * 0.78, h * 0.42); g.font = `900 ${px}px Georgia, serif`;
    const tw = g.measureText(s).width; if (tw > w * 0.84) { px *= (w * 0.84) / tw; g.font = `900 ${px}px Georgia, serif`; }
    g.fillText(s, w / 2, h * 0.1 + lh * (i + 0.5));
  });
};
/** a sign's material (unlit enough to read in shade) */
export function signMat(key: string, lines: string[], bg: string, ink: string, w = 512, h = 256): THREE.MeshLambertMaterial {
  return lam('sign' + key, {map: paint('sign' + key, w, h, sign(lines, bg, ink)), emissive: '#ffffff', emissiveMap: paint('sign' + key, w, h, sign(lines, bg, ink)), emissiveIntensity: 0.25});
}
