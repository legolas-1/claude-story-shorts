// Room kit wall prints (LOOK v9, 2026-12-08): the story things that fill a reference Shorts wall - posters with a picture,
// painted signs, cork notice boards with pinned notes, a wall calendar, pinned front pages, charts, a map with pins,
// a telephone switchboard face, the view into a control room, door faces and a stitched sampler. All drawn in canvas
// with the room ink (bold border, flat colour, a little paper grain), so every word is sharp and spelled right.
// Every design is original: no real logos.
import * as THREE from 'three';
import {RINK, canvas, memo, rng, tone, line, speck} from './paint';

type G = CanvasRenderingContext2D;
const FONT = '"Archivo Black", Impact, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

/** write text centred at (x, y), shrinking it until it fits maxW */
function fit(g: G, t: string, x: number, y: number, size: number, maxW: number, col: string, font = FONT, weight = 900) {
  let fs = size; g.font = `${weight} ${fs}px ${font}`;
  while (g.measureText(t).width > maxW && fs > 6) { fs *= 0.94; g.font = `${weight} ${fs}px ${font}`; }
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y);
}
/** fill then ink a path */
function ink(g: G, fill: string | null, lw: number, path: () => void) {
  g.beginPath(); path(); if (fill) { g.fillStyle = fill; g.fill(); }
  g.lineWidth = lw; g.strokeStyle = RINK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
}
const rrect = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
/** printed paper: a faint grain and darker edges */
function paper(g: G, W: number, H: number, seed: number) {
  speck(g, W, H, Math.round(W * H / 900), 0.05, rng(seed), 2);
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(42,29,24,0)'); v.addColorStop(1, 'rgba(42,29,24,.16)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
const border = (g: G, W: number, H: number, lw: number) => { g.lineWidth = lw; g.strokeStyle = RINK; g.strokeRect(lw / 2, lw / 2, W - lw, H - lw); };

// ---------------------------------------------------------------- poster pictures (centre cx, cy; half size s)
export type Pic = 'radio' | 'mic' | 'planet' | 'tower' | 'mask' | 'star' | 'tripod' | 'phone' | 'dollar' | 'none';
function pic(g: G, kind: Pic, cx: number, cy: number, s: number, accent: string) {
  const lw = Math.max(4, s * 0.06);
  if (kind === 'radio') {          // cathedral table radio
    ink(g, '#8a4a26', lw, () => { g.moveTo(cx - s * 0.7, cy + s * 0.8); g.lineTo(cx - s * 0.7, cy - s * 0.1); g.bezierCurveTo(cx - s * 0.7, cy - s * 0.95, cx + s * 0.7, cy - s * 0.95, cx + s * 0.7, cy - s * 0.1); g.lineTo(cx + s * 0.7, cy + s * 0.8); g.closePath(); });
    ink(g, '#e8c890', lw * 0.7, () => { g.moveTo(cx - s * 0.42, cy + s * 0.2); g.lineTo(cx - s * 0.42, cy - s * 0.15); g.bezierCurveTo(cx - s * 0.42, cy - s * 0.65, cx + s * 0.42, cy - s * 0.65, cx + s * 0.42, cy - s * 0.15); g.lineTo(cx + s * 0.42, cy + s * 0.2); g.closePath(); });
    for (let k = -2; k <= 2; k++) line(g, cx + k * s * 0.14, cy - s * 0.42 + Math.abs(k) * s * 0.06, cx + k * s * 0.14, cy + s * 0.18, lw * 0.6);
    ink(g, '#f6e8c0', lw * 0.7, () => g.arc(cx, cy + s * 0.48, s * 0.15, 0, 7));
    for (const sd of [-1, 1]) ink(g, '#4a2a18', lw * 0.6, () => g.arc(cx + sd * s * 0.42, cy + s * 0.52, s * 0.09, 0, 7));
  } else if (kind === 'mic') {     // ribbon microphone on a short stand
    ink(g, '#c9ccd2', lw, () => rrect(g, cx - s * 0.34, cy - s * 0.85, s * 0.68, s * 1.05, s * 0.3));
    for (let k = 1; k < 6; k++) line(g, cx - s * 0.26, cy - s * 0.85 + k * s * 0.175, cx + s * 0.26, cy - s * 0.85 + k * s * 0.175, lw * 0.5);
    ink(g, '#8a8e96', lw, () => g.rect(cx - s * 0.06, cy + s * 0.2, s * 0.12, s * 0.5));
    ink(g, '#5a5e66', lw, () => g.ellipse(cx, cy + s * 0.78, s * 0.42, s * 0.12, 0, 0, 7));
    for (const sd of [-1, 1]) for (let k = 1; k <= 2; k++) { g.lineWidth = lw * 0.8; g.strokeStyle = accent; g.beginPath(); g.arc(cx, cy - s * 0.35, s * (0.45 + k * 0.2), sd > 0 ? -0.6 : Math.PI - 0.6, sd > 0 ? 0.6 : Math.PI + 0.6); g.stroke(); }
  } else if (kind === 'planet') {  // red planet with a ring and stars
    g.lineWidth = lw; g.strokeStyle = RINK;
    for (const [dx, dy, r] of [[-0.75, -0.7, 0.07], [0.8, -0.55, 0.05], [0.7, 0.75, 0.06], [-0.8, 0.6, 0.04]]) star(g, cx + dx * s, cy + dy * s, r * s * 2, '#fff2b0', lw * 0.5);
    ink(g, accent, lw, () => g.arc(cx, cy, s * 0.5, 0, 7));
    g.fillStyle = 'rgba(42,29,24,.25)'; g.beginPath(); g.arc(cx - s * 0.15, cy + s * 0.1, s * 0.12, 0, 7); g.arc(cx + s * 0.2, cy - s * 0.18, s * 0.08, 0, 7); g.fill();
    g.lineWidth = lw * 1.6; g.strokeStyle = RINK; g.beginPath(); g.ellipse(cx, cy, s * 0.85, s * 0.22, -0.3, 0.1, Math.PI - 0.1); g.stroke();
    g.lineWidth = lw * 0.7; g.strokeStyle = '#f6d27a'; g.beginPath(); g.ellipse(cx, cy, s * 0.85, s * 0.22, -0.3, 0.1, Math.PI - 0.1); g.stroke();
  } else if (kind === 'tower') {   // radio mast sending waves
    ink(g, '#c0463a', lw, () => { g.moveTo(cx, cy - s * 0.75); g.lineTo(cx + s * 0.32, cy + s * 0.85); g.lineTo(cx - s * 0.32, cy + s * 0.85); g.closePath(); });
    for (let k = 1; k < 5; k++) { const y = cy - s * 0.75 + k * s * 0.32, hw = s * 0.32 * k * 0.32 / 1.6; line(g, cx - hw, y, cx + hw, y, lw * 0.6); }
    ink(g, '#fff2b0', lw * 0.6, () => g.arc(cx, cy - s * 0.78, s * 0.08, 0, 7));
    for (const sd of [-1, 1]) for (let k = 1; k <= 3; k++) { g.lineWidth = lw * 0.8; g.strokeStyle = accent; g.beginPath(); g.arc(cx, cy - s * 0.78, s * 0.2 * k, sd > 0 ? -0.7 : Math.PI - 0.7, sd > 0 ? 0.7 : Math.PI + 0.7); g.stroke(); }
  } else if (kind === 'mask') {    // laughing theatre mask
    ink(g, '#f8efd8', lw, () => { g.moveTo(cx - s * 0.62, cy - s * 0.55); g.quadraticCurveTo(cx, cy - s * 0.8, cx + s * 0.62, cy - s * 0.55); g.quadraticCurveTo(cx + s * 0.7, cy + s * 0.5, cx, cy + s * 0.82); g.quadraticCurveTo(cx - s * 0.7, cy + s * 0.5, cx - s * 0.62, cy - s * 0.55); });
    for (const sd of [-1, 1]) ink(g, RINK, lw * 0.5, () => { g.moveTo(cx + sd * s * 0.42, cy - s * 0.12); g.quadraticCurveTo(cx + sd * s * 0.25, cy - s * 0.35, cx + sd * s * 0.08, cy - s * 0.12); g.quadraticCurveTo(cx + sd * s * 0.25, cy - s * 0.2, cx + sd * s * 0.42, cy - s * 0.12); });
    ink(g, '#c0463a', lw, () => { g.moveTo(cx - s * 0.38, cy + s * 0.18); g.quadraticCurveTo(cx, cy + s * 0.3, cx + s * 0.38, cy + s * 0.18); g.quadraticCurveTo(cx, cy + s * 0.75, cx - s * 0.38, cy + s * 0.18); });
    for (const sd of [-1, 1]) { g.fillStyle = 'rgba(232,90,80,.35)'; g.beginPath(); g.arc(cx + sd * s * 0.45, cy + s * 0.12, s * 0.1, 0, 7); g.fill(); }
  } else if (kind === 'star') {
    star(g, cx, cy, s * 0.85, accent, lw);
    star(g, cx, cy, s * 0.45, '#fff2b0', lw * 0.6);
  } else if (kind === 'tripod') {  // the Martian fighting machine: dome on three legs, a heat ray
    g.lineWidth = lw * 1.2; g.strokeStyle = RINK;
    for (const [dx, sp] of [[-0.55, -1], [0.05, 0], [0.6, 1]]) { g.beginPath(); g.moveTo(cx, cy - s * 0.2); g.quadraticCurveTo(cx + dx * s * 0.5 + sp * s * 0.2, cy + s * 0.3, cx + dx * s, cy + s * 0.88); g.stroke(); }
    ink(g, '#7a8a96', lw, () => { g.ellipse(cx, cy - s * 0.3, s * 0.5, s * 0.3, 0, Math.PI, 0); g.lineTo(cx + s * 0.55, cy - s * 0.2); g.lineTo(cx - s * 0.55, cy - s * 0.2); g.closePath(); });
    ink(g, '#9fe06a', lw * 0.6, () => g.arc(cx + s * 0.22, cy - s * 0.4, s * 0.09, 0, 7));
    g.strokeStyle = '#ffe070'; g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(cx + s * 0.3, cy - s * 0.42); g.lineTo(cx + s * 0.95, cy - s * 0.8); g.stroke();
    g.strokeStyle = '#e8322a'; g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(cx + s * 0.3, cy - s * 0.42); g.lineTo(cx + s * 0.95, cy - s * 0.8); g.stroke();
  } else if (kind === 'phone') {   // candlestick telephone
    ink(g, '#2a2a30', lw, () => g.ellipse(cx, cy + s * 0.78, s * 0.38, s * 0.12, 0, 0, 7));
    ink(g, '#2a2a30', lw, () => g.rect(cx - s * 0.07, cy - s * 0.45, s * 0.14, s * 1.2));
    ink(g, '#2a2a30', lw, () => { g.moveTo(cx - s * 0.2, cy - s * 0.62); g.lineTo(cx + s * 0.2, cy - s * 0.62); g.lineTo(cx + s * 0.08, cy - s * 0.42); g.lineTo(cx - s * 0.08, cy - s * 0.42); g.closePath(); });
    ink(g, '#2a2a30', lw, () => rrect(g, cx + s * 0.18, cy - s * 0.35, s * 0.18, s * 0.5, s * 0.08));
    for (let k = 1; k <= 2; k++) { g.lineWidth = lw * 0.8; g.strokeStyle = accent; g.beginPath(); g.arc(cx - s * 0.1, cy - s * 0.5, s * (0.3 + k * 0.18), Math.PI + 0.5, Math.PI * 1.6); g.stroke(); }
  } else if (kind === 'dollar') {
    ink(g, '#7fae6a', lw, () => g.arc(cx, cy, s * 0.75, 0, 7));
    fit(g, '$', cx, cy + s * 0.06, s * 1.25, s * 1.2, RINK);
  }
}
function star(g: G, cx: number, cy: number, r: number, fill: string, lw: number) {
  ink(g, fill, lw, () => { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; if (k) g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); });
}

// ---------------------------------------------------------------- posters and signs
export type PosterOpts = {bg: string; fg: string; accent: string; title: string[]; sub?: string[]; pic?: Pic; aspect?: number};
/** an old print poster: title lines on top, a picture in a sunburst, small lines at the bottom; aspect = w / h */
export function poster(o: PosterOpts): THREE.CanvasTexture {
  const aspect = o.aspect ?? 0.7;
  return memo('poster' + JSON.stringify(o), false, () => {
    const H = 768, W = Math.round(H * aspect), [c, g] = canvas(W, H), m = W * 0.06;
    g.fillStyle = o.bg; g.fillRect(0, 0, W, H);
    const tH = H * 0.13 * Math.min(1, 2.4 / Math.max(1, o.title.length)), subN = o.sub?.length ?? 0;
    const picTop = m + tH * o.title.length + 10, picBot = H - m - (subN ? H * 0.07 * subN + 14 : 0);
    if ((o.pic ?? 'none') !== 'none') {
      const cx = W / 2, cy = (picTop + picBot) / 2, s = Math.min(W - 2 * m, picBot - picTop) * 0.46;
      g.save(); g.beginPath(); g.rect(m, picTop, W - 2 * m, picBot - picTop); g.clip();
      for (let k = 0; k < 16; k++) { const a0 = (k / 16) * Math.PI * 2; g.fillStyle = k % 2 ? tone(o.bg, -0.07) : tone(o.bg, 0.05); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, W, a0, a0 + Math.PI / 8); g.closePath(); g.fill(); }
      g.restore();
      pic(g, o.pic!, cx, cy, s, o.accent);
    }
    o.title.forEach((t, i) => fit(g, t, W / 2, m + tH * (i + 0.55), tH * 0.92, W - 2.2 * m, i === 0 ? o.fg : o.accent));
    o.sub?.forEach((t, i) => fit(g, t, W / 2, picBot + 8 + H * 0.07 * (i + 0.5), H * 0.055, W - 2.4 * m, o.fg));
    paper(g, W, H, 11); border(g, W, H, Math.max(10, W * 0.025));
    return c;
  });
}
/** a painted sign board: lines of text, bold border (the last line can be smaller with small = true) */
export function plate(lines: string[], bg: string, fg: string, aspect = 3, o: {edge?: string; small?: boolean} = {}): THREE.CanvasTexture {
  return memo('plate' + JSON.stringify([lines, bg, fg, aspect, o]), false, () => {
    const H = 256, W = Math.round(H * aspect), [c, g] = canvas(W, H), n = lines.length, b = 16;
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.lineWidth = 6; g.strokeStyle = o.edge ?? tone(bg, 0.25); g.strokeRect(b + 10, b + 10, W - 2 * b - 20, H - 2 * b - 20);
    const hs = lines.map((_, i) => (o.small && i === n - 1 && n > 1 ? 0.55 : 1)), tot = hs.reduce((a, v) => a + v, 0);
    let y = b + 18;
    lines.forEach((t, i) => { const h = ((H - 2 * b - 36) * hs[i]) / tot; fit(g, t, W / 2, y + h / 2 + 3, h * 0.82, W - 2 * b - 50, fg); y += h; });
    border(g, W, H, b);
    return c;
  });
}
/** a cross-stitched sampler (HOME SWEET HOME): linen, a red border of crosses, stitched letters, a small house */
export function sampler(text: string[]): THREE.CanvasTexture {
  return memo('sampler' + text.join('|'), false, () => {
    const W = 512, H = 400, [c, g] = canvas(W, H);
    g.fillStyle = '#efe4c8'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 6) line(g, x, 0, x, H, 1, 'rgba(42,29,24,.05)');
    for (let x = 30; x < W - 20; x += 18) for (const y of [26, H - 26]) { line(g, x - 5, y - 5, x + 5, y + 5, 3, '#b8483a'); line(g, x + 5, y - 5, x - 5, y + 5, 3, '#b8483a'); }
    text.forEach((t, i) => fit(g, t, W / 2, 95 + i * 80, 64, W - 90, ['#2f5a7a', '#b8483a', '#3f6a4a'][i % 3], SERIF, 700));
    ink(g, '#e2b264', 4, () => { g.moveTo(W / 2 - 40, H - 60); g.lineTo(W / 2 - 40, H - 100); g.lineTo(W / 2, H - 130); g.lineTo(W / 2 + 40, H - 100); g.lineTo(W / 2 + 40, H - 60); g.closePath(); });
    return c;
  });
}

// ---------------------------------------------------------------- boards with things pinned on
/** a cork notice board full of pinned notes, a photo and a ruled list (seeded) */
export function notice(seed = 1, aspect = 1.4): THREE.CanvasTexture {
  return memo(`notice${seed}|${aspect}`, false, () => {
    const H = 512, W = Math.round(H * aspect), [c, g] = canvas(W, H), r = rng(seed);
    g.fillStyle = '#b98a58'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < W * H / 60; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,56,30,.35)' : 'rgba(240,210,160,.3)'; g.fillRect(r() * W, r() * H, 2, 2); }
    const cols = ['#fbf6e8', '#f6e27a', '#f3c7c0', '#cfe3f2', '#fbf6e8'], n = Math.round(aspect * 5);
    for (let k = 0; k < n; k++) {
      const w = W * (0.16 + r() * 0.08) / aspect * 1.4, h = w * (1.1 + r() * 0.4), x = 30 + ((k + 0.5) / n) * (W - 60) + (r() - 0.5) * 30, y = 50 + r() * (H - 100 - h * 0.5);
      g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.25);
      g.fillStyle = 'rgba(42,29,24,.25)'; g.fillRect(-w / 2 + 5, 6, w, h);
      const photo = k % 4 === 2;
      ink(g, photo ? '#f6efe0' : cols[k % cols.length], 3, () => g.rect(-w / 2, 0, w, h));
      if (photo) { g.fillStyle = '#7fa6c4'; g.fillRect(-w / 2 + 8, 8, w - 16, h * 0.62); g.fillStyle = '#5a3a26'; g.beginPath(); g.arc(0, h * 0.34, w * 0.14, 0, 7); g.fill(); g.fillRect(-w * 0.2, h * 0.48, w * 0.4, h * 0.2); }
      else {
        g.fillStyle = RINK; g.fillRect(-w * 0.36, h * 0.1, w * 0.72, h * 0.07);
        for (let l = 0; l < 6; l++) g.fillRect(-w * 0.38, h * (0.28 + l * 0.11), w * (0.5 + r() * 0.26), 3);
      }
      ink(g, ['#d0453a', '#2f6aa8', '#e8b23a'][k % 3], 2, () => g.arc(0, 8, 8, 0, 7));
      g.restore();
    }
    const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(42,29,24,.25)'); v.addColorStop(0.15, 'rgba(42,29,24,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    border(g, W, H, 12);
    return c;
  });
}
/** a wall calendar: a picture on top, the month grid below, one day circled in red. firstDow 0 = Sunday; year 0 prints
 *  the month alone (a set dressing calendar should not claim a year the story does not know) */
export function calendar(month: string, year: number, firstDow: number, days: number, mark: number): THREE.CanvasTexture {
  return memo(`cal${month}${year}${firstDow}${days}${mark}`, false, () => {
    const W = 400, H = 560, [c, g] = canvas(W, H);
    g.fillStyle = '#f8f2e2'; g.fillRect(0, 0, W, H);
    const sky = g.createLinearGradient(0, 0, 0, 220); sky.addColorStop(0, '#f2a65a'); sky.addColorStop(1, '#f8d88a'); g.fillStyle = sky; g.fillRect(16, 16, W - 32, 210);
    g.fillStyle = '#c0463a'; g.beginPath(); g.moveTo(16, 226); g.quadraticCurveTo(W * 0.4, 130, W - 16, 200); g.lineTo(W - 16, 226); g.fill();
    g.fillStyle = '#e08a3a'; for (const x of [90, 170, 300]) { g.beginPath(); g.ellipse(x, 214, 26, 20, 0, 0, 7); g.fill(); line(g, x, 194, x + 4, 186, 4, '#3f6a4a'); }
    g.lineWidth = 4; g.strokeStyle = RINK; g.strokeRect(16, 16, W - 32, 210);
    fit(g, year ? `${month} ${year}` : month, W / 2, 258, 36, W - 60, '#b8483a');
    const cw = (W - 40) / 7, top = 288, ch = (H - top - 20) / 6;
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => fit(g, d, 20 + cw * (i + 0.5), top + 12, 18, cw, i === 0 ? '#b8483a' : RINK));
    for (let d = 1; d <= days; d++) {
      const k = firstDow + d - 1, x = 20 + cw * ((k % 7) + 0.5), y = top + 30 + ch * (Math.floor(k / 7) + 0.5);
      fit(g, String(d), x, y, 22, cw * 0.8, k % 7 === 0 ? '#b8483a' : RINK, SERIF, 700);
      if (d === mark) { g.lineWidth = 5; g.strokeStyle = '#d0302a'; g.beginPath(); g.ellipse(x, y, cw * 0.48, ch * 0.5, -0.2, 0, 7); g.stroke(); }
    }
    paper(g, W, H, 4); border(g, W, H, 8);
    return c;
  });
}
/** a newspaper front page: masthead, headline, a picture box and columns of grey print */
export function frontPage(name: string, headline: string[], seed = 1): THREE.CanvasTexture {
  return memo(`front${name}${headline.join('|')}${seed}`, false, () => {
    const W = 420, H = 580, [c, g] = canvas(W, H), r = rng(seed);
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, W, H);
    fit(g, name, W / 2, 44, 44, W - 50, RINK, SERIF, 900);
    line(g, 24, 74, W - 24, 74, 3); line(g, 24, 82, W - 24, 82, 1.5);
    headline.forEach((t, i) => fit(g, t, W / 2, 122 + i * 62, 56, W - 44, RINK));
    const by = 104 + headline.length * 62;
    g.fillStyle = '#b9ae96'; g.fillRect(30, by, W * 0.55, 150); g.lineWidth = 3; g.strokeStyle = RINK; g.strokeRect(30, by, W * 0.55, 150);
    g.fillStyle = '#6f6656'; g.beginPath(); g.arc(30 + W * 0.2, by + 70, 26, 0, 7); g.fill(); g.fillRect(30 + W * 0.12, by + 100, W * 0.16, 50);
    g.fillStyle = 'rgba(42,29,24,.45)';   // three columns of print; the first two start under the picture
    for (let col = 0; col < 3; col++) { const x = 30 + col * (W - 60) / 3;
      for (let y = col === 2 ? by : by + 166; y < H - 30; y += 13) g.fillRect(x + 4, y, (W - 60) / 3 - 14 - (r() < 0.15 ? 30 : 0), 5); }
    paper(g, W, H, seed + 20); border(g, W, H, 5);
    return c;
  });
}
/** a chart on paper: 'down' / 'up' line with a red arrow, or 'bars' growing; labels under the x axis */
export function chart(title: string, kind: 'down' | 'up' | 'bars', labels: string[], col = '#d0302a'): THREE.CanvasTexture {
  return memo(`chart${title}${kind}${labels.join()}${col}`, false, () => {
    const W = 560, H = 420, [c, g] = canvas(W, H), x0 = 70, y0 = H - 70, x1 = W - 40, y1 = 90;
    g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, W, H);
    fit(g, title, W / 2, 46, 42, W - 60, RINK);
    for (let k = 0; k <= 4; k++) line(g, x0, y0 - k * (y0 - y1) / 4, x1, y0 - k * (y0 - y1) / 4, 2, 'rgba(42,29,24,.15)');
    line(g, x0, y1 - 10, x0, y0, 6); line(g, x0, y0, x1 + 10, y0, 6);
    const n = labels.length, xs = labels.map((_, i) => x0 + 40 + i * (x1 - x0 - 70) / Math.max(1, n - 1));
    labels.forEach((t, i) => fit(g, t, xs[i], y0 + 28, 24, 90, RINK));
    if (kind === 'bars') xs.forEach((x, i) => ink(g, col, 5, () => g.rect(x - 26, y0 - (0.25 + 0.7 * i / Math.max(1, n - 1)) * (y0 - y1), 52, (0.25 + 0.7 * i / Math.max(1, n - 1)) * (y0 - y1))));
    else {
      const ys = xs.map((_, i) => { const u = i / Math.max(1, n - 1), v = kind === 'down' ? 0.85 - 0.7 * u + (i % 2 ? 0.08 : 0) : 0.2 + 0.68 * u - (i % 2 ? 0.08 : 0); return y0 - v * (y0 - y1); });
      g.lineWidth = 9; g.strokeStyle = col; g.lineJoin = 'round'; g.beginPath(); xs.forEach((x, i) => (i ? g.lineTo(x, ys[i]) : g.moveTo(x, ys[i]))); g.stroke();
      xs.forEach((x, i) => ink(g, col, 4, () => g.arc(x, ys[i], 9, 0, 7)));
      const xe = xs[n - 1], ye = ys[n - 1], d = kind === 'down' ? 1 : -1;
      ink(g, col, 4, () => { g.moveTo(xe + 10, ye + d * 22); g.lineTo(xe - 22, ye + d * 4); g.lineTo(xe + 14, ye - d * 14); g.closePath(); });
    }
    paper(g, W, H, 9); border(g, W, H, 8);
    return c;
  });
}
// lower-48 outline, (lon, lat): coarse, cartoon-grade
const US: [number, number][] = [[-124.7, 48.4], [-122.8, 49], [-95.2, 49], [-95.2, 49.4], [-89.6, 48], [-84.8, 46.5], [-83.5, 46], [-82.5, 43], [-79, 43.3], [-76.5, 44], [-74.9, 45], [-71.5, 45], [-70, 46.7], [-69.2, 47.4], [-67.8, 47.1], [-67, 44.8], [-70.6, 43.1], [-70, 41.8], [-71.9, 41.3], [-74, 40.6], [-74, 39.8], [-74.9, 38.9], [-76, 37], [-75.5, 35.2], [-78, 33.9], [-80.9, 32], [-81.4, 30.3], [-80, 26.9], [-80.4, 25.2], [-81.8, 26.1], [-82.7, 27.9], [-83.7, 29.9], [-85.4, 29.7], [-88, 30.4], [-89.5, 30.2], [-89.4, 29], [-91.3, 29.4], [-93.8, 29.7], [-95, 29.2], [-97.2, 27.7], [-97.4, 25.9], [-99.5, 27.5], [-101.4, 29.8], [-103, 29], [-104.5, 29.6], [-106.5, 31.8], [-108.2, 31.3], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-118.5, 34], [-120.6, 34.6], [-122.4, 37.2], [-123.8, 39.8], [-124.2, 42], [-124, 46.2]];
/** a map of the country with coloured pins; `hot` gets a big red pin with radio rings */
export function usMap(title: string, pins: [number, number][], hot?: [number, number]): THREE.CanvasTexture {
  return memo(`usmap${title}${JSON.stringify(pins)}${hot}`, false, () => {
    const W = 720, H = 480, [c, g] = canvas(W, H);
    g.fillStyle = '#cfe3ea'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 40) line(g, x, 0, x, H, 1, 'rgba(42,29,24,.08)');
    for (let y = 0; y < H; y += 40) line(g, 0, y, W, y, 1, 'rgba(42,29,24,.08)');
    const P = ([lo, la]: [number, number]): [number, number] => [40 + (lo + 125) / 58.5 * (W - 80), 90 + (49.5 - la) / 25 * (H - 130)];
    ink(g, '#e8d9a8', 6, () => US.forEach((q, i) => { const [x, y] = P(q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }));
    fit(g, title, W / 2, 40, 40, W - 60, RINK);
    pins.forEach((q, i) => { const [x, y] = P(q); line(g, x, y, x, y - 18, 3); ink(g, ['#2f6aa8', '#e8b23a', '#3f8a4a'][i % 3], 2.5, () => g.arc(x, y - 22, 7, 0, 7)); });
    if (hot) { const [x, y] = P(hot);
      for (let k = 1; k <= 3; k++) { g.lineWidth = 4; g.strokeStyle = '#d0302a'; g.beginPath(); g.arc(x, y - 30, 14 * k + 6, -2.4, -0.7); g.stroke(); }
      line(g, x, y, x, y - 26, 4); ink(g, '#d0302a', 3, () => g.arc(x, y - 32, 12, 0, 7)); }
    paper(g, W, H, 6); border(g, W, H, 10);
    return c;
  });
}

// ---------------------------------------------------------------- faces of things
/** a telephone switchboard face: dark wood, rows of brass jacks with little lamps (some lit), label strips */
export function switchFace(seed = 1): THREE.CanvasTexture {
  return memo('switch' + seed, false, () => {
    const W = 640, H = 480, [c, g] = canvas(W, H), r = rng(seed);
    g.fillStyle = '#5a3420'; g.fillRect(0, 0, W, H);
    for (let row = 0; row < 6; row++) {
      const y = 50 + row * 70;
      g.fillStyle = '#efe4c8'; g.fillRect(30, y - 34, W - 60, 12); g.lineWidth = 2; g.strokeStyle = RINK; g.strokeRect(30, y - 34, W - 60, 12);
      for (let k = 0; k < 12; k++) { const x = 56 + k * 48;
        ink(g, '#c9a24a', 3, () => g.arc(x, y + 4, 11, 0, 7)); g.fillStyle = RINK; g.beginPath(); g.arc(x, y + 4, 5, 0, 7); g.fill();
        ink(g, r() < 0.2 ? '#ffb040' : '#7a5a3a', 2, () => g.arc(x, y + 26, 6, 0, 7)); }
    }
    border(g, W, H, 10);
    return c;
  });
}
/** the view into a studio control room through its window: a console of dials and an engineer in headphones */
export function controlRoom(): THREE.CanvasTexture {
  return memo('control', false, () => {
    const W = 640, H = 440, [c, g] = canvas(W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#34485a'); bg.addColorStop(1, '#22303e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,220,150,.18)'; g.beginPath(); g.ellipse(W * 0.3, 60, 160, 50, 0, 0, 7); g.fill();
    ink(g, '#1c2630', 5, () => { g.arc(W * 0.42, H * 0.42, 52, 0, 7); });                              // engineer's head
    ink(g, '#1c2630', 5, () => { g.moveTo(W * 0.42 - 90, H); g.quadraticCurveTo(W * 0.42 - 80, H * 0.56, W * 0.42, H * 0.56); g.quadraticCurveTo(W * 0.42 + 80, H * 0.56, W * 0.42 + 90, H); g.closePath(); });
    g.lineWidth = 9; g.strokeStyle = '#4a5a68'; g.beginPath(); g.arc(W * 0.42, H * 0.42, 60, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    for (const sd of [-1, 1]) ink(g, '#4a5a68', 4, () => rrect(g, W * 0.42 + sd * 62 - 12, H * 0.4, 24, 40, 8));
    ink(g, '#6a5a48', 6, () => { g.moveTo(0, H * 0.7); g.lineTo(W, H * 0.62); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); });   // console
    for (let k = 0; k < 7; k++) { const x = 60 + k * 85, y = H * 0.74 - k * 6; ink(g, '#f2e6c8', 4, () => g.arc(x, y, 20, 0, 7)); line(g, x, y, x + 10, y - 12, 4, '#c0302a'); }
    for (let k = 0; k < 10; k++) ink(g, k % 3 ? '#2a2a30' : '#e8b23a', 3, () => g.arc(50 + k * 60, H * 0.9 - k * 5, 9, 0, 7));
    return c;
  });
}
/** a door face: two sunk panels (or a wired-glass window), a sign plate with `label` */
export function doorFace(col: string, label: string | null, glass = false): THREE.CanvasTexture {
  return memo(`door${col}${label}${glass}`, false, () => {
    const W = 400, H = 860, [c, g] = canvas(W, H), r = rng(2);
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 40; k++) line(g, 20 + r() * (W - 40), 0, 20 + r() * (W - 40), H, 1.5, 'rgba(42,29,24,.07)');
    const panel = (x: number, y: number, w: number, h: number) => { g.fillStyle = tone(col, -0.06); g.fillRect(x, y, w, h); line(g, x, y, x + w, y, 6, 'rgba(42,29,24,.55)'); line(g, x, y, x, y + h, 6, 'rgba(42,29,24,.55)'); line(g, x, y + h, x + w, y + h, 5, 'rgba(255,255,255,.25)'); line(g, x + w, y, x + w, y + h, 5, 'rgba(255,255,255,.25)'); };
    if (glass) { g.fillStyle = '#5a7a8e'; g.fillRect(110, 90, 180, 230); for (let k = 0; k < 9; k++) { line(g, 110 + k * 22, 90, 110 + k * 22, 320, 2, 'rgba(255,255,255,.35)'); line(g, 110, 90 + k * 28, 290, 90 + k * 28, 2, 'rgba(255,255,255,.35)'); } g.lineWidth = 8; g.strokeStyle = RINK; g.strokeRect(110, 90, 180, 230); }
    else panel(70, 70, W - 140, 300);
    panel(70, 470, W - 140, 320);
    if (label) { ink(g, '#f8f2e2', 4, () => g.rect(90, glass ? 360 : 390, W - 180, 60)); fit(g, label, W / 2, (glass ? 360 : 390) + 32, 36, W - 210, RINK); }
    border(g, W, H, 8);
    return c;
  });
}
