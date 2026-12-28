// Room kit painters (LOOK v7, 2026-12-07): canvas textures for interiors in the reference Shorts manner - every surface has a
// drawn pattern with dark brown ink lines, so floors and walls read sharp and "made" instead of flat colour.
//   wall   wallpaper (stripe / damask / padded / plain) over a panelled wainscot, chair rail, baseboard, crown - 1 m wide tile
//   planks wood floor: board-to-board colour, grain, dark seams, staggered end joints, nail heads - seamless tile
//   braidRug / borderRug, art (framed pictures), clockFace, glow (sprites), beam (light cone)
// Textures are cached by their arguments: painting is the slow part, the GPU copy is shared.
import * as THREE from 'three';

export const RINK = '#2a1d18';   // the room ink: warm brown-black, same family as the people's outlines
const PPM = 512;                 // wall / floor pixels per metre (a 1080 frame shows ~1 m of wall at MS: no upscaling)
type G = CanvasRenderingContext2D;

const cache = new Map<string, THREE.CanvasTexture>();
const canvas = (w: number, h: number): [HTMLCanvasElement, G] => {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h);
  return [c, c.getContext('2d')!];
};
const toTex = (c: HTMLCanvasElement, repeat: boolean) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const memo = (key: string, repeat: boolean, paint: () => HTMLCanvasElement) => {
  const hit = cache.get(key); if (hit) return hit;
  const t = toTex(paint(), repeat); cache.set(key, t); return t;
};
/** seeded random 0..1 */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** colour shifted in lightness (dl -1..1) and hue (dh turns) */
const tone = (hex: string, dl: number, dh = 0) => '#' + new THREE.Color(hex).offsetHSL(dh, 0, dl).getHexString();
const line = (g: G, x0: number, y0: number, x1: number, y1: number, w: number, col = RINK) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const speck = (g: G, w: number, h: number, n: number, a: number, r: () => number, s = 3) => { for (let k = 0; k < n; k++) { g.fillStyle = `rgba(42,29,24,${r() * a})`; g.fillRect(r() * w, r() * h, s, s); } };

// ---------------------------------------------------------------- walls
export type WallStyle = {
  paper: string;                 // main wall colour
  stripe?: string;               // second colour of the pattern
  pattern?: 'stripe' | 'damask' | 'padded' | 'plain' | 'mottled' | 'boards';   // LOOK v9: + hand-painted plaster, wood boards
  wainscot?: string | null;      // lower panelling colour (null = none)
  wainH?: number;                // panelling height (m), default 1.0
  trim?: string;                 // chair rail / crown colour
  base?: string;                 // baseboard colour
};
/** one 1 m wide tile of a wall `h` metres tall (repeat it along the wall) */
export function wallTex(s: WallStyle, h = 3.0): THREE.CanvasTexture {
  return memo('wall' + JSON.stringify(s) + h, true, () => {
    const W = PPM, H = h * PPM, [c, g] = canvas(W, H), r = rng(7);
    const wain = s.wainscot === null ? 0 : (s.wainH ?? 1.0) * PPM, trim = s.trim ?? '#f2e3c0', base = s.base ?? '#4e2a1a';
    const top = H - wain, crown = 0.1 * PPM, st = s.stripe ?? tone(s.paper, -0.05);
    g.fillStyle = s.paper; g.fillRect(0, 0, W, top);
    const pat = s.pattern ?? 'stripe';
    if (pat === 'stripe') {   // 6 stripes per metre, a small diamond in every other one
      const sw = W / 6;
      for (let i = 0; i < 6; i++) if (i % 2) { g.fillStyle = st; g.fillRect(i * sw, 0, sw, top); }
      for (let i = 1; i < 6; i += 2) for (let y = crown + 60; y < top - 30; y += 110) {
        const x = (i + 0.5) * sw, yy = y + ((i >> 1) % 2) * 55;
        g.fillStyle = tone(s.paper, -0.16); g.beginPath(); g.moveTo(x, yy - 16); g.lineTo(x + 11, yy); g.lineTo(x, yy + 16); g.lineTo(x - 11, yy); g.closePath(); g.fill();
      }
      for (let i = 0; i <= 6; i++) line(g, i * sw, 0, i * sw, top, 1.5, 'rgba(42,29,24,.18)');
    } else if (pat === 'damask') {   // offset rows of a four-petal flower
      for (let row = 0, y = crown + 70; y < top - 40; y += 128, row++) for (let x = (row % 2) * 128 + 64; x < W + 64; x += 256) {
        g.fillStyle = st; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 20, y + Math.sin(a) * 20, 18, 11, a, 0, 7); g.fill(); }
        g.fillStyle = tone(s.paper, -0.2); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      }
    } else if (pat === 'padded') {   // studio sound padding: quilted squares, a button at every crossing
      const q = W / 3;
      for (let i = 0; i < 3; i++) for (let y = crown; y < top; y += q) {
        const gr = g.createRadialGradient(i * q + q * 0.42, y + q * 0.4, 4, i * q + q / 2, y + q / 2, q * 0.75);
        gr.addColorStop(0, tone(s.paper, 0.06)); gr.addColorStop(1, tone(s.paper, -0.08)); g.fillStyle = gr; g.fillRect(i * q, y, q, q);
      }
      for (let i = 0; i <= 3; i++) line(g, i * q, crown, i * q, top, 4, 'rgba(42,29,24,.55)');
      for (let y = crown; y < top; y += q) line(g, 0, y, W, y, 4, 'rgba(42,29,24,.55)');
      for (let i = 0; i <= 3; i++) for (let y = crown; y < top; y += q) { g.fillStyle = RINK; g.beginPath(); g.arc(i * q, y, 7, 0, 7); g.fill(); }
    } else if (pat === 'mottled') {   // LOOK v9: hand-painted plaster, soft blotches of the wall colour (seamless across the tile edge)
      for (let k = 0; k < 160; k++) {
        const x = r() * W, y = crown + r() * (top - crown), rr = 30 + r() * 80, col = new THREE.Color(tone(s.paper, (r() - 0.5) * 0.07));
        const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
        for (const ox of [-W, 0, W]) { const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, rr); gr.addColorStop(0, `rgba(${rgb},.4)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x + ox - rr, y - rr, 2 * rr, 2 * rr); }
      }
    } else if (pat === 'boards') {    // LOOK v9: vertical tongue-and-groove boards, 8 per metre, grain and a lit edge on each
      const n = 8, bw = W / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle = tone(s.paper, (r() - 0.5) * 0.07); g.fillRect(i * bw, 0, bw, top);
        for (let k = 0; k < 5; k++) { const gx = i * bw + 8 + r() * (bw - 16); line(g, gx, crown, gx + (r() - 0.5) * 8, top, 1.5, 'rgba(42,29,24,.09)'); }
        g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(i * bw + 5, 0, 7, top);
      }
      for (let i = 0; i <= n; i++) line(g, i * bw, 0, i * bw, top, 4, 'rgba(42,29,24,.6)');
    }
    speck(g, W, top, 700, 0.06, r, 3);
    const vg = g.createLinearGradient(0, 0, 0, top); vg.addColorStop(0, 'rgba(42,29,24,.22)'); vg.addColorStop(0.2, 'rgba(42,29,24,0)'); g.fillStyle = vg; g.fillRect(0, 0, W, top);
    // crown moulding
    g.fillStyle = trim; g.fillRect(0, 0, W, crown); g.fillStyle = tone(trim, -0.12); g.fillRect(0, crown * 0.55, W, crown * 0.2);
    line(g, 0, crown, W, crown, 5);
    if (wain) {   // panelling: one sunk panel per metre, lit from the top left, drawn with ink
      g.fillStyle = s.wainscot!; g.fillRect(0, top, W, wain);
      const x = 0.09 * PPM, y = top + 0.14 * PPM, pw = W - 2 * x, ph = wain - 0.14 * PPM - 0.24 * PPM;
      g.fillStyle = tone(s.wainscot!, -0.07); g.fillRect(x, y, pw, ph);
      g.fillStyle = tone(s.wainscot!, 0.05); g.fillRect(x + 14, y + 14, pw - 28, ph - 28);
      g.fillStyle = 'rgba(255,236,200,.16)'; g.fillRect(x + 14, y + 14, pw - 28, 6); g.fillRect(x + 14, y + 14, 6, ph - 28);
      g.fillStyle = 'rgba(30,14,8,.28)'; g.fillRect(x + 14, y + ph - 20, pw - 28, 6); g.fillRect(x + pw - 20, y + 14, 6, ph - 28);
      g.strokeStyle = RINK; g.lineWidth = 4; g.strokeRect(x, y, pw, ph); g.lineWidth = 2.5; g.strokeRect(x + 14, y + 14, pw - 28, ph - 28);
      for (let k = 0; k < 7; k++) { const yy = y + 20 + r() * (ph - 40); line(g, x + 18, yy, x + pw - 18, yy + (r() - 0.5) * 6, 1.4, 'rgba(42,29,24,.12)'); }
      line(g, 0, top, W, top, 2.5, 'rgba(42,29,24,.5)');   // panel seam between tiles (left edge repeats as the right)
      line(g, 0, top, 0, H, 3);
      // chair rail
      const rh = 0.055 * PPM; g.fillStyle = trim; g.fillRect(0, top - rh, W, rh * 1.4); g.fillStyle = tone(trim, -0.15); g.fillRect(0, top + rh * 0.1, W, rh * 0.3);
      line(g, 0, top - rh, W, top - rh, 4); line(g, 0, top + rh * 0.4, W, top + rh * 0.4, 4);
    }
    // baseboard
    const bh = 0.13 * PPM; g.fillStyle = base; g.fillRect(0, H - bh, W, bh); g.fillStyle = tone(base, 0.08); g.fillRect(0, H - bh, W, 8);
    line(g, 0, H - bh, W, H - bh, 5);
    return c;
  });
}

// ---------------------------------------------------------------- floors
/** wood plank floor tile `tile` metres square, `n` planks across; repeat it with repeat = size / tile */
export function planks(base: string, o: {n?: number; tile?: number; seed?: number; contrast?: number} = {}): THREE.CanvasTexture {
  const n = o.n ?? 12, tile = o.tile ?? 2.0, seed = o.seed ?? 3, k = o.contrast ?? 1;
  return memo(`planks${base}${n}${tile}${seed}${k}`, true, () => {
    const S = Math.round(tile * PPM), [c, g] = canvas(S, S), r = rng(seed), pw = S / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * S;
      while (y < S) {
        const len = (0.6 + r() * 1.0) * PPM, col = tone(base, (r() - 0.5) * 0.13 * k, (r() - 0.5) * 0.012);
        for (const off of [0, S, -S]) {   // wrap vertically so the tile repeats without a seam
          const y0 = y + off; if (y0 > S || y0 + len < 0) continue;
          g.fillStyle = col; g.fillRect(i * pw, y0, pw, len);
          const gr = r() * 1e9;
          const gr2 = rng(gr | 0);
          for (let q = 0; q < 6; q++) {   // grain: thin wavy lines along the board
            const x = i * pw + 6 + gr2() * (pw - 12), a = 0.08 + gr2() * 0.14 * k, ph = gr2() * 6, amp = 1.5 + gr2() * 3;
            g.strokeStyle = `rgba(42,22,12,${a})`; g.lineWidth = 1.3 + gr2() * 1.2; g.beginPath(); g.moveTo(x, y0);
            for (let t = 0; t <= len; t += 24) g.lineTo(x + Math.sin(ph + t / 70) * amp, y0 + t);
            g.stroke();
          }
          if (gr2() < 0.18) { const kx = i * pw + pw * (0.3 + gr2() * 0.4), ky = y0 + len * (0.2 + gr2() * 0.6); g.strokeStyle = 'rgba(42,22,12,.35)'; g.lineWidth = 2; for (let rr = 4; rr < 14; rr += 4) { g.beginPath(); g.ellipse(kx, ky, rr * 0.7, rr * 1.8, 0, 0, 7); g.stroke(); } }
          g.fillStyle = 'rgba(255,232,196,.10)'; g.fillRect(i * pw + 3, y0, 3, len);   // bevel light on the left edge
          line(g, i * pw, y0, (i + 1) * pw, y0, 3.5, 'rgba(42,29,24,.85)');            // end joint
          g.fillStyle = 'rgba(42,29,24,.7)'; for (const nx of [0.28, 0.72]) { g.beginPath(); g.arc(i * pw + pw * nx, y0 + 12, 2.6, 0, 7); g.fill(); }
        }
        y += len;
      }
    }
    for (let i = 0; i <= n; i++) line(g, i * pw, 0, i * pw, S, 4.5, 'rgba(42,29,24,.9)');   // board seams
    speck(g, S, S, 1500, 0.07, r, 3);
    return c;
  });
}

// ---------------------------------------------------------------- rugs
/** round braided rug: concentric bands of `cols`, braid chevrons in every band, ink between bands (for a cylinder cap) */
export function braidRug(cols: string[], rings = 9): THREE.CanvasTexture {
  return memo('braid' + cols.join() + rings, false, () => {
    const S = 1024, [c, g] = canvas(S, S), R = S / 2 - 4, bw = R / rings;
    for (let i = 0; i < rings; i++) {
      const r1 = R - i * bw, r0 = r1 - bw, col = cols[i % cols.length], rm = (r0 + r1) / 2;
      // exactly one turn each way: an arc past 2 pi makes the two circles overlap and the nonzero fill cancels a slice
      g.fillStyle = col; g.beginPath(); g.arc(S / 2, S / 2, r1, 0, Math.PI * 2); g.arc(S / 2, S / 2, Math.max(0, r0), Math.PI * 2, 0, true); g.fill();
      const nb = Math.max(8, Math.round((2 * Math.PI * rm) / 22));   // braid: little slanted strokes, alternating
      for (let b = 0; b < nb; b++) {
        const a = (b / nb) * Math.PI * 2, s = b % 2 ? 1 : -1, d = bw * 0.32;
        const x0 = S / 2 + Math.cos(a) * (rm - d), y0 = S / 2 + Math.sin(a) * (rm - d), x1 = S / 2 + Math.cos(a + s * 0.5 / rm * 22) * (rm + d), y1 = S / 2 + Math.sin(a + s * 0.5 / rm * 22) * (rm + d);
        line(g, x0, y0, x1, y1, 3, b % 2 ? tone(col, 0.1) : tone(col, -0.12));
      }
      g.strokeStyle = 'rgba(42,29,24,.75)'; g.lineWidth = 3.5; g.beginPath(); g.arc(S / 2, S / 2, r1, 0, 7); g.stroke();
    }
    g.strokeStyle = RINK; g.lineWidth = 9; g.beginPath(); g.arc(S / 2, S / 2, R, 0, 7); g.stroke();
    return c;
  });
}
/** rectangular rug: field, two border bands, a diamond medallion, fringe at the short ends (for a box top) */
export function borderRug(field: string, border: string, accent: string): THREE.CanvasTexture {
  return memo(`brug${field}${border}${accent}`, false, () => {
    const W = 1024, H = 1024, [c, g] = canvas(W, H), r = rng(5);
    g.fillStyle = border; g.fillRect(0, 0, W, H);
    g.fillStyle = accent; g.fillRect(60, 60, W - 120, H - 120);
    g.fillStyle = field; g.fillRect(96, 96, W - 192, H - 192);
    for (let x = 72; x < W - 72; x += 46) { g.fillStyle = tone(border, -0.16); g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 14, 44); g.lineTo(x, 58); g.lineTo(x - 14, 44); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, H - 58); g.lineTo(x + 14, H - 44); g.lineTo(x, H - 30); g.lineTo(x - 14, H - 44); g.closePath(); g.fill(); }
    g.fillStyle = accent; g.beginPath(); g.moveTo(W / 2, 220); g.lineTo(W - 260, H / 2); g.lineTo(W / 2, H - 220); g.lineTo(260, H / 2); g.closePath(); g.fill();
    g.strokeStyle = RINK; g.lineWidth = 5; g.stroke();
    g.fillStyle = border; g.beginPath(); g.moveTo(W / 2, 330); g.lineTo(W - 370, H / 2); g.lineTo(W / 2, H - 330); g.lineTo(370, H / 2); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = RINK; g.lineWidth = 4; g.strokeRect(60, 60, W - 120, H - 120); g.strokeRect(96, 96, W - 192, H - 192); g.lineWidth = 9; g.strokeRect(4, 4, W - 8, H - 8);
    speck(g, W, H, 1600, 0.08, r, 3);
    return c;
  });
}

// ---------------------------------------------------------------- pictures, clock, light
export type Art = 'portrait' | 'landscape' | 'flowers' | 'boat' | 'city' | 'dog';
/** a framed picture's canvas (mat + simple flat painting + ink); aspect w:h */
export function art(kind: Art, aspect = 0.78): THREE.CanvasTexture {
  return memo(`art${kind}${aspect}`, false, () => {
    const H = 640, W = Math.round(H * aspect), [c, g] = canvas(W, H), m = 34;
    g.fillStyle = '#efe2c4'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath();
    if (kind === 'portrait') g.ellipse(W / 2, H / 2, W / 2 - m, H / 2 - m, 0, 0, 7); else g.rect(m, m, W - 2 * m, H - 2 * m);
    g.clip();
    const x0 = m, y0 = m, w = W - 2 * m, h = H - 2 * m;
    if (kind === 'portrait') {
      g.fillStyle = '#b48d6a'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#4a3328'; g.beginPath(); g.arc(W / 2, H * 0.42, w * 0.2, 0, 7); g.fill();
      g.beginPath(); g.ellipse(W / 2, H * 0.86, w * 0.42, h * 0.26, 0, Math.PI, 0); g.fill();
    } else if (kind === 'landscape' || kind === 'boat') {
      const sky = g.createLinearGradient(0, y0, 0, y0 + h * 0.6); sky.addColorStop(0, '#7fb6d8'); sky.addColorStop(1, '#f3d6a0'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(x0 + w * 0.72, y0 + h * 0.3, w * 0.09, 0, 7); g.fill();
      if (kind === 'landscape') {
        g.fillStyle = '#7d9a5a'; g.beginPath(); g.moveTo(0, y0 + h * 0.62); g.quadraticCurveTo(W * 0.3, y0 + h * 0.4, W * 0.62, y0 + h * 0.6); g.quadraticCurveTo(W * 0.85, y0 + h * 0.7, W, y0 + h * 0.55); g.lineTo(W, H); g.lineTo(0, H); g.fill();
        g.fillStyle = '#56733d'; g.beginPath(); g.moveTo(0, y0 + h * 0.78); g.quadraticCurveTo(W * 0.5, y0 + h * 0.62, W, y0 + h * 0.8); g.lineTo(W, H); g.lineTo(0, H); g.fill();
        g.fillStyle = '#4a3328'; g.fillRect(x0 + w * 0.22, y0 + h * 0.55, 10, h * 0.16); g.fillStyle = '#3f5f34'; g.beginPath(); g.arc(x0 + w * 0.22 + 5, y0 + h * 0.52, w * 0.09, 0, 7); g.fill();
      } else {
        g.fillStyle = '#3f6f9a'; g.fillRect(0, y0 + h * 0.62, W, H);
        g.fillStyle = '#7a4a2a'; g.beginPath(); g.moveTo(x0 + w * 0.25, y0 + h * 0.62); g.lineTo(x0 + w * 0.75, y0 + h * 0.62); g.lineTo(x0 + w * 0.66, y0 + h * 0.7); g.lineTo(x0 + w * 0.34, y0 + h * 0.7); g.fill();
        g.fillStyle = '#f6efe0'; g.beginPath(); g.moveTo(x0 + w * 0.5, y0 + h * 0.2); g.lineTo(x0 + w * 0.5, y0 + h * 0.58); g.lineTo(x0 + w * 0.28, y0 + h * 0.58); g.fill();
        g.beginPath(); g.moveTo(x0 + w * 0.53, y0 + h * 0.25); g.lineTo(x0 + w * 0.53, y0 + h * 0.58); g.lineTo(x0 + w * 0.7, y0 + h * 0.58); g.fill();
      }
    } else if (kind === 'flowers') {
      g.fillStyle = '#c9b48f'; g.fillRect(0, 0, W, H);
      const cx = W / 2, by = y0 + h * 0.62;
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.32, len = h * (0.28 + (k % 3) * 0.05), fx = cx + Math.cos(a) * len, fy = by + Math.sin(a) * len;
        line(g, cx, by, fx, fy, 4, '#4f6b38'); g.fillStyle = ['#d0453a', '#f0b23a', '#e9e2d2'][k % 3]; for (let p = 0; p < 5; p++) { const pa = p * 1.256; g.beginPath(); g.arc(fx + Math.cos(pa) * 11, fy + Math.sin(pa) * 11, 9, 0, 7); g.fill(); } g.fillStyle = '#4a3328'; g.beginPath(); g.arc(fx, fy, 6, 0, 7); g.fill(); }
      g.fillStyle = '#3d6f8a'; g.beginPath(); g.moveTo(cx - w * 0.16, by); g.lineTo(cx + w * 0.16, by); g.lineTo(cx + w * 0.11, y0 + h * 0.95); g.lineTo(cx - w * 0.11, y0 + h * 0.95); g.closePath(); g.fill();
      g.strokeStyle = RINK; g.lineWidth = 4; g.stroke();
    } else if (kind === 'city') {
      g.fillStyle = '#e8b56a'; g.fillRect(0, 0, W, H);
      let x = x0; const rr = rng(4); while (x < x0 + w) { const bw = w * (0.1 + rr() * 0.12), bh = h * (0.25 + rr() * 0.45); g.fillStyle = rr() < 0.5 ? '#6a4a5a' : '#4e3a4e'; g.fillRect(x, y0 + h - bh, bw, bh); g.fillStyle = '#f6d27a'; for (let wy = y0 + h - bh + 12; wy < y0 + h - 12; wy += 22) for (let wx = x + 6; wx < x + bw - 10; wx += 16) if (rr() < 0.5) g.fillRect(wx, wy, 7, 10); x += bw + 3; }
    } else {   // dog
      g.fillStyle = '#a9c1a0'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#8a5a3a'; g.beginPath(); g.ellipse(W / 2, H * 0.62, w * 0.3, h * 0.17, 0, 0, 7); g.fill(); g.beginPath(); g.arc(W * 0.33, H * 0.45, w * 0.15, 0, 7); g.fill();
      g.fillStyle = '#5a3a26'; g.beginPath(); g.ellipse(W * 0.25, H * 0.48, w * 0.06, h * 0.09, 0.4, 0, 7); g.fill();
      g.fillStyle = RINK; g.beginPath(); g.arc(W * 0.31, H * 0.43, 6, 0, 7); g.fill(); g.beginPath(); g.arc(W * 0.21, H * 0.47, 7, 0, 7); g.fill();
    }
    g.restore();
    g.strokeStyle = RINK; g.lineWidth = 6;
    if (kind === 'portrait') { g.beginPath(); g.ellipse(W / 2, H / 2, W / 2 - m, H / 2 - m, 0, 0, 7); g.stroke(); } else g.strokeRect(m, m, W - 2 * m, H - 2 * m);
    return c;
  });
}
/** a wall clock face (numbers as ticks), hands at hh:mm; transparent outside the dial */
export function clockFace(hh = 10, mm = 10): THREE.CanvasTexture {
  return memo(`clock${hh}:${mm}`, false, () => {
    const S = 512, [c, g] = canvas(S, S), R = S / 2 - 10;
    g.fillStyle = '#f6efdc'; g.beginPath(); g.arc(S / 2, S / 2, R, 0, 7); g.fill();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r0 = R - (big ? 46 : 22);
      line(g, S / 2 + Math.cos(a) * r0, S / 2 + Math.sin(a) * r0, S / 2 + Math.cos(a) * (R - 12), S / 2 + Math.sin(a) * (R - 12), big ? 10 : 3); }
    const hand = (a: number, len: number, w: number) => line(g, S / 2, S / 2, S / 2 + Math.cos(a) * len, S / 2 + Math.sin(a) * len, w);
    g.lineCap = 'round'; hand(((hh % 12) + mm / 60) / 12 * Math.PI * 2 - Math.PI / 2, R * 0.5, 16); hand(mm / 60 * Math.PI * 2 - Math.PI / 2, R * 0.75, 10);
    g.fillStyle = RINK; g.beginPath(); g.arc(S / 2, S / 2, 14, 0, 7); g.fill();
    g.strokeStyle = RINK; g.lineWidth = 14; g.beginPath(); g.arc(S / 2, S / 2, R, 0, 7); g.stroke();
    return c;
  });
}
/** soft round glow (white centre to transparent), for additive sprites and wall washes */
export function glow(): THREE.CanvasTexture {
  return memo('glow', false, () => {
    const S = 256, [c, g] = canvas(S, S), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S); return c;
  });
}
/** a light beam's alpha (bright at the top, fading down and to the sides), for an open cone under a hanging bulb */
export function beam(): THREE.CanvasTexture {
  return memo('beam', false, () => {
    const W = 256, H = 256, [c, g] = canvas(W, H), gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const side = g.createLinearGradient(0, 0, W, 0); side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.5, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.35; g.fillStyle = side; g.fillRect(0, 0, W, H);
    return c;
  });
}
/** fabric with vertical folds (curtains): light and dark bands of `col` with ink fold lines */
export function folds(col: string): THREE.CanvasTexture {
  return memo('folds' + col, true, () => {
    const W = 256, H = 64, [c, g] = canvas(W, H), gr = g.createLinearGradient(0, 0, W, 0);
    for (let i = 0; i <= 4; i++) { gr.addColorStop(i / 4, tone(col, -0.08)); if (i < 4) gr.addColorStop((i + 0.5) / 4, tone(col, 0.06)); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) line(g, i * 64 + 2, 0, i * 64 + 2, H, 3, 'rgba(42,29,24,.55)');
    return c;
  });
}

/** LOOK v9: one 0.6 m ceiling tile (pin-hole acoustic board in a T-bar grid); repeat it over the ceiling */
export function ceilTiles(col = '#efe9da'): THREE.CanvasTexture {
  return memo('ceil' + col, true, () => {
    const S = 384, [c, g] = canvas(S, S), r = rng(3);
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 700; k++) { g.fillStyle = `rgba(42,29,24,${0.05 + r() * 0.1})`; g.beginPath(); g.arc(r() * S, r() * S, 1 + r() * 2, 0, 7); g.fill(); }
    g.fillStyle = tone(col, -0.12); g.fillRect(0, 0, S, 9); g.fillRect(0, 0, 9, S);
    line(g, 0, 9, S, 9, 3, 'rgba(42,29,24,.7)'); line(g, 9, 0, 9, S, 3, 'rgba(42,29,24,.7)');
    return c;
  });
}

export {canvas, memo, rng, tone, line, speck};
