// Japan kit painters (2026-12-09, first used by 16_nose_hair_lord): canvas textures for Edo-period (1600s) castle rooms and
// grounds in the room kit's manner - every surface a drawn pattern with the warm brown-black room ink, never flat colour.
//   tatami     straw mats (one long mat + two cross mats per 2.7 x 1.8 m tile) with dark cloth borders and weave lines
//   fusuma     sliding door panels, 0.9 m each: gold leaf with a pine and clouds ('pine'), or plain cream paper ('plain')
//   shoji      paper doors on a thin wood lattice, 0.9 m each, softly lit from behind
//   coffer     a coffered wood ceiling (square grid of dark battens), 0.9 m tile
//   stones     a castle's dry stone base (big irregular granite blocks), 1.5 m tile
//   plaster    white castle plaster with faint trowel marks, 1 m tile;  roofTiles  grey clay tile rows, 1 m tile
//   paddy      rice field rows (green or harvest gold), 2 m tile;  gravel  raked garden gravel, 1 m tile
//   inkScroll  a hanging scroll: an ink mountain and a red seal, no readable writing;  sky  a soft sky with far hills
import * as THREE from 'three';
import {canvas, memo, rng, tone, line, speck, RINK} from '../room/paint';

const PPM = 512;   // pixels per metre, same as the room kit (no upscaling at MS)
type G = CanvasRenderingContext2D;

// ---------------------------------------------------------------- floors
/** tatami: a 2.7 x 1.8 m tile - one mat along the tile (0.9 x 1.8) and two mats across it (1.8 x 0.9) */
export function tatami(mat = '#cbbf76', border = '#2e3326'): THREE.CanvasTexture {
  return memo('tatami' + mat + border, true, () => {
    const W = 2.7 * PPM, H = 1.8 * PPM, [c, g] = canvas(W, H), r = rng(11), b = 0.035 * PPM;
    const one = (x: number, y: number, w: number, h: number, along: boolean) => {
      g.fillStyle = tone(mat, (r() - 0.5) * 0.04); g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(90,72,30,.22)'; g.lineWidth = 2;   // the weave runs across the mat's short side
      if (along) for (let yy = y + 6; yy < y + h; yy += 9) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
      else for (let xx = x + 6; xx < x + w; xx += 9) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); }
      speck(g, w, h, 0, 0, r);
      g.fillStyle = border;   // cloth borders on the two long edges
      if (along) { g.fillRect(x, y, b, h); g.fillRect(x + w - b, y, b, h); } else { g.fillRect(x, y, w, b); g.fillRect(x, y + h - b, w, b); }
      g.strokeStyle = RINK; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    };
    one(0, 0, 0.9 * PPM, H, true);
    one(0.9 * PPM, 0, 1.8 * PPM, 0.9 * PPM, false);
    one(0.9 * PPM, 0.9 * PPM, 1.8 * PPM, 0.9 * PPM, false);
    return c;
  });
}
/** raked garden gravel: pale grey with combed lines, 1 m tile */
export function gravel(col = '#c9bfa6'): THREE.CanvasTexture {
  return memo('gravel' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(5);
    g.fillStyle = col; g.fillRect(0, 0, W, W);
    for (let y = 0; y < W; y += 32) { line(g, 0, y, W, y, 4, 'rgba(42,29,24,.3)'); line(g, 0, y + 6, W, y + 6, 3, 'rgba(255,255,255,.35)'); }
    for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? tone(col, -0.12) : tone(col, 0.06); g.fillRect(r() * W, r() * W, 4, 4); }
    return c;
  });
}
/** a rice field: rows of plants (green, or 'gold' at harvest), 2 m tile */
export function paddy(kind: 'green' | 'gold' = 'green'): THREE.CanvasTexture {
  return memo('paddy' + kind, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(3), base = kind === 'gold' ? '#d8b04a' : '#7fae4a', water = kind === 'gold' ? '#a8823a' : '#8fb8b0';
    g.fillStyle = water; g.fillRect(0, 0, W, W);
    for (let y = 20; y < W; y += 64) for (let x = 16; x < W; x += 40) {
      g.fillStyle = tone(base, (r() - 0.5) * 0.08);
      g.beginPath(); g.ellipse(x + (r() - 0.5) * 6, y, 15, 24, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(42,29,24,.35)'; g.lineWidth = 2; g.stroke();
    }
    return c;
  });
}

// ---------------------------------------------------------------- walls and doors
export type PanelStyle = 'pine' | 'plain' | 'shoji';
/** one 0.9 x h m door panel (repeat it along a wall): lacquer frame, the painted face, a round recessed pull (pull = false for a
 *  folding screen) */
export function panel(style: PanelStyle, h = 1.8, pull = true): THREE.CanvasTexture {
  return memo('panel' + style + h + pull, true, () => {
    const W = 0.9 * PPM, H = h * PPM, [c, g] = canvas(W, H), r = rng(style.length * 7), f = 0.03 * PPM;
    if (style === 'shoji') return shojiFace(c, g, W, H, f);
    g.fillStyle = style === 'pine' ? '#d9b45a' : '#efe4c8'; g.fillRect(0, 0, W, H);
    if (style === 'pine') {
      for (let y = 0; y < H; y += 0.15 * PPM) for (let x = (y / (0.15 * PPM)) % 2 ? 0.075 * PPM : 0; x < W; x += 0.15 * PPM) {
        g.fillStyle = tone('#d9b45a', (r() - 0.5) * 0.05); g.fillRect(x, y, 0.15 * PPM - 1, 0.15 * PPM - 1);   // gold leaf squares
      }
      g.fillStyle = 'rgba(255,248,220,.55)';   // soft clouds
      for (const [cx, cy] of [[0.3, 0.25], [0.7, 0.62]]) { g.beginPath(); g.ellipse(cx * W, cy * H, W * 0.42, H * 0.05, 0, 0, Math.PI * 2); g.fill(); }
      g.lineCap = 'round';   // a pine: one bent trunk crossing the panel, flat green needle pads
      g.strokeStyle = '#4a3020'; g.lineWidth = 0.045 * PPM;
      g.beginPath(); g.moveTo(W * 0.1, H); g.bezierCurveTo(W * 0.0, H * 0.7, W * 0.9, H * 0.6, W * 0.6, H * 0.35); g.stroke();
      g.lineWidth = 0.02 * PPM; g.beginPath(); g.moveTo(W * 0.55, H * 0.55); g.quadraticCurveTo(W * 0.2, H * 0.45, W * 0.05, H * 0.5); g.stroke();
      for (const [px, py, s] of [[0.62, 0.32, 1], [0.12, 0.47, 0.8], [0.75, 0.5, 0.7], [0.35, 0.58, 0.6]]) {
        g.fillStyle = '#3f6a3a'; g.beginPath(); g.ellipse(px * W, py * H, W * 0.2 * s, H * 0.035 * s, -0.1, 0, Math.PI * 2); g.fill();
        g.strokeStyle = RINK; g.lineWidth = 3; g.stroke();
        for (let k = -3; k <= 3; k++) line(g, px * W + k * W * 0.04 * s, py * H - H * 0.02 * s, px * W + k * W * 0.05 * s, py * H + H * 0.02 * s, 2, 'rgba(20,40,20,.5)');
      }
    } else {
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(160,130,80,.08)'; g.beginPath(); g.arc(r() * W, r() * H, 10 + r() * 30, 0, 7); g.fill(); }
    }
    g.fillStyle = '#2a1d18'; g.fillRect(0, 0, f, H); g.fillRect(W - f, 0, f, H); g.fillRect(0, 0, W, f * 0.8); g.fillRect(0, H - f * 1.4, W, f * 1.4);
    const hx = W - 0.12 * PPM, hy = H * 0.52;   // the pull
    if (!pull) return c;
    g.fillStyle = '#7a5a2a'; g.beginPath(); g.arc(hx, hy, 0.032 * PPM, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#2a1d18'; g.beginPath(); g.arc(hx, hy, 0.018 * PPM, 0, 7); g.fill();
    return c;
  });
}
function shojiFace(c: HTMLCanvasElement, g: G, W: number, H: number, f: number): HTMLCanvasElement {
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#fbf6e8'); grad.addColorStop(1, '#f1e6cc');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const bars = '#8a6440', cw = W / 3, ch = 0.3 * PPM;
  for (let i = 1; i < 3; i++) line(g, i * cw, 0, i * cw, H - 0.3 * PPM, 0.012 * PPM, bars);
  for (let y = ch; y < H - 0.3 * PPM; y += ch) line(g, 0, y, W, y, 0.012 * PPM, bars);
  g.fillStyle = '#6e4a2a'; g.fillRect(0, H - 0.3 * PPM, W, 0.3 * PPM);   // a wooden kick board at the bottom
  line(g, 0, H - 0.3 * PPM, W, H - 0.3 * PPM, 4);
  g.fillStyle = '#5a3a22'; g.fillRect(0, 0, f, H); g.fillRect(W - f, 0, f, H); g.fillRect(0, 0, W, f);
  line(g, f, 0, f, H, 3); line(g, W - f, 0, W - f, H, 3);
  return c;
}
/** white castle plaster with faint trowel arcs, 1 m tile */
export function plaster(col = '#f3eee2'): THREE.CanvasTexture {
  return memo('plaster' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(9);
    g.fillStyle = col; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 26; k++) { g.strokeStyle = 'rgba(120,100,70,.08)'; g.lineWidth = 6; g.beginPath(); g.arc(r() * W, r() * W, 40 + r() * 80, r() * 6, r() * 6 + 1.2); g.stroke(); }
    speck(g, W, W, 120, 0.12, r);
    return c;
  });
}
/** a castle's dry stone base: big granite blocks with dark joints, 1.5 m tile */
export function stones(col = '#9a968c'): THREE.CanvasTexture {
  return memo('stones' + col, true, () => {
    const W = 1.5 * PPM, [c, g] = canvas(W, W), r = rng(17);
    g.fillStyle = '#4a4440'; g.fillRect(0, 0, W, W);
    for (let y = 0, row = 0; y < W; row++) {
      const h = (0.22 + r() * 0.12) * PPM; let x = row % 2 ? -0.2 * PPM : 0;
      while (x < W) {
        const w = (0.3 + r() * 0.35) * PPM, x0 = Math.max(0, x), x1 = Math.min(W, x + w);
        g.fillStyle = tone(col, (r() - 0.5) * 0.12); g.beginPath();
        g.moveTo(x0 + 5, y + 4 + r() * 6); g.lineTo(x1 - 5, y + 4 + r() * 6); g.lineTo(x1 - 4 - r() * 6, y + h - 5); g.lineTo(x0 + 4 + r() * 6, y + h - 5); g.closePath();
        g.fill(); g.strokeStyle = RINK; g.lineWidth = 4; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x0 + 10, y + 10, (x1 - x0) * 0.5, 6);
        x += w;
      }
      y += h;
    }
    return c;
  });
}
/** grey clay roof tiles in rows, 1 m tile (u = along the eave) */
export function roofTiles(col = '#5a5e66'): THREE.CanvasTexture {
  return memo('roof' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W);
    g.fillStyle = tone(col, -0.08); g.fillRect(0, 0, W, W);
    const n = 6, cw = W / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = tone(col, 0.05); g.fillRect(i * cw + cw * 0.15, 0, cw * 0.7, W);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(i * cw + cw * 0.25, 0, cw * 0.12, W);
      line(g, i * cw + cw * 0.15, 0, i * cw + cw * 0.15, W, 3); line(g, i * cw + cw * 0.85, 0, i * cw + cw * 0.85, W, 3);
    }
    for (let y = 0; y < W; y += W / 4) line(g, 0, y, W, y, 3, 'rgba(42,29,24,.5)');
    return c;
  });
}
/** a coffered ceiling: pale wood squares between dark battens, 0.9 m tile */
export function coffer(wood = '#bca27e', batten = '#3a2a20'): THREE.CanvasTexture {
  return memo('coffer' + wood + batten, true, () => {
    const W = 0.9 * PPM, [c, g] = canvas(W, W), r = rng(4), b = 0.05 * PPM;
    g.fillStyle = wood; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 18; k++) line(g, 0, r() * W, W, r() * W, 2, 'rgba(90,50,20,.15)');
    g.fillStyle = batten; g.fillRect(0, 0, W, b); g.fillRect(0, 0, b, W);
    line(g, 0, b, W, b, 3); line(g, b, 0, b, W, 3);
    return c;
  });
}

// ---------------------------------------------------------------- pictures
/** a hanging scroll: cloth mount, an ink mountain with a pine and a red seal (no readable writing) */
export function inkScroll(): THREE.CanvasTexture {
  return memo('inkScroll', false, () => {
    const W = 0.5 * PPM, H = 1.3 * PPM, [c, g] = canvas(W, H), m = 0.06 * PPM;
    g.fillStyle = '#5a6a4a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f2ead6'; g.fillRect(m, m * 2.2, W - 2 * m, H - m * 4.4);
    g.fillStyle = 'rgba(40,36,34,.75)'; g.beginPath(); g.moveTo(m, H * 0.72); g.lineTo(W * 0.42, H * 0.3); g.lineTo(W * 0.62, H * 0.5); g.lineTo(W * 0.78, H * 0.4); g.lineTo(W - m, H * 0.72); g.closePath(); g.fill();
    g.fillStyle = 'rgba(40,36,34,.35)'; g.beginPath(); g.moveTo(m, H * 0.78); g.lineTo(W * 0.3, H * 0.55); g.lineTo(W - m, H * 0.8); g.closePath(); g.fill();
    g.fillStyle = '#b8322a'; g.fillRect(W - m - 0.06 * PPM, H * 0.2, 0.04 * PPM, 0.04 * PPM);
    line(g, m, m * 2.2, W - m, m * 2.2, 3); line(g, m, H - m * 2.2, W - m, H - m * 2.2, 3);
    return c;
  });
}
/** a soft sky with far blue hills along the bottom (backdrop for outdoor shots), 2:1 */
export function sky(top = '#8ec3e6', low = '#e8f2f0', hills = '#7f9cb0'): THREE.CanvasTexture {
  return memo('jsky' + top + low + hills, false, () => {
    const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(21);
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, top); grad.addColorStop(1, low);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (let k = 0; k < 7; k++) { const x = r() * W, y = H * (0.15 + r() * 0.35); for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + j * 50, y + (j % 2) * 10, 90, 30, 0, 0, Math.PI * 2); g.fill(); } }
    for (const [k, col] of [[0, hills], [1, tone(hills, -0.08)]] as [number, string][]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 64) g.lineTo(x, H * (0.72 + k * 0.08) - Math.sin(x * 0.004 + k * 2) * 60 - Math.sin(x * 0.011) * 25);
      g.lineTo(W, H); g.closePath(); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke();
    }
    return c;
  });
}
/** an unrolled document: brush lines in columns (no readable writing) and a red seal, 2:1 */
export function docLines(): THREE.CanvasTexture {
  return memo('docLines', false, () => {
    const W = 512, H = 256, [c, g] = canvas(W, H), r = rng(31);
    g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, W, H);
    for (let x = W - 40; x > 40; x -= 34) { let y = 24; while (y < H - 40) { const l = 10 + r() * 22; line(g, x, y, x + (r() - 0.5) * 3, y + l, 5, 'rgba(36,30,28,.8)'); y += l + 6 + r() * 6; } }
    g.fillStyle = '#b8322a'; g.fillRect(30, H - 70, 34, 34);
    return c;
  });
}
/** a carved transom (ranma) band over sliding doors: dark wood with cloud openwork, 0.9 x h m tile */
export function ranma(h = 0.2): THREE.CanvasTexture {
  return memo('ranma' + h, true, () => {
    const W = 0.9 * PPM, H = h * PPM, [c, g] = canvas(W, H);
    g.fillStyle = '#5a3e28'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#efe4c8';   // openwork: paper showing through the carved clouds
    for (const [x, y, r] of [[0.15, 0.5, 0.32], [0.38, 0.4, 0.4], [0.62, 0.55, 0.3], [0.85, 0.42, 0.38]]) {
      g.beginPath(); g.ellipse(x * W, y * H, r * H * 1.6, r * H, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = RINK; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.arc(x * W, y * H, r * H * 0.45, 0, Math.PI * 2); g.fillStyle = '#5a3e28'; g.fill(); g.stroke(); g.fillStyle = '#efe4c8';
    }
    line(g, 0, 2, W, 2, 4); line(g, 0, H - 2, W, H - 2, 4); line(g, 2, 0, 2, H, 5);
    return c;
  });
}
