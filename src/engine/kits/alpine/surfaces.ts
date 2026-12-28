// SURFACES v11 painters (2026-12-12, kit-docs 25): the Alpine kit's ground, wall and sky drawn as materials, with no
// ink in the texture. The default look since 2026-12-12 (look.ts SURF; exp 'nosurf' = paint.ts). The rules they follow:
//   - a surface reads by tone, never by a dark rim: a mark is at most ~25 % darker or lighter than its base
//   - marks come in three sizes (broad patches, mid marks, fine grit) and none sits on a regular grid
//   - a road has a direction: soft ruts and joints run into the distance
//   dirtRoad   a gravel road with two soft wheel ruts along u, stones in three sizes with a shadow side, 2 m tile
//   setts      a village street of squared stones in rows across the street, warm dark joints, 2 m tile
//   snowSoft   packed snow: blue drift shadows, two soft ruts along u, shallow hoof prints, 2 m tile
//   meadowSoft grass in broad patches with tuft clusters and a few pale blooms, 2 m tile
//   logsSoft   a log wall: round logs shaded top to bottom, soft shadow joints, cracks and knots, 1 m tile (v = 0..2 varies it)
//   boardsSoft upright boards with shadow seams, grain, knots and two nail dots per board end, 1 m tile
//   stonesSoft a dry-stone face: stones as tone steps with warm dark joints, a lit top and shaded foot each, lichen, 1.5 m tile
//   plasterSoft  limewashed wall: broad trowel patches, a damp band at the foot, hairline cracks, 2 m tile
//   honeycomb  a brass radiator core;  poleStripes  a red-and-white barrier pole with chipped paint and rust
//   needles    spruce boughs: dark under each bough, lighter tips, short needle strokes (wraps round a tier), 1 x 1
//   hide       a horse's coat: soft dapples a little lighter than the coat (multiply over the coat colour)
//   alpSkyClear  the backdrop (2:1): a deep sky with flat two-tone clouds, low hazed peaks, pine slopes; day / golden / night
import * as THREE from 'three';
import {canvas, memo, rng, tone} from '../room/paint';
import type {AlpSky} from './paint';

const PPM = 512;
type G = CanvasRenderingContext2D;
type R = () => number;
/** call draw at (x, y) and at its wrapped copies, so a mark crossing the tile edge repeats without a seam */
const wrap = (W: number, x: number, y: number, draw: (x: number, y: number) => void) => {
  for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) draw(x + ox, y + oy);
};
const blob = (g: G, x: number, y: number, rx: number, ry: number, rot: number, fill: string) => {
  g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill();
};
/** broad soft patches: the first of the three sizes */
const patches = (g: G, W: number, r: R, n: number, light: string, dark: string, size: number) => {
  g.save(); g.filter = `blur(${Math.round(size * 0.22)}px)`;   // a patch has no edge: it is a change of tone, not a shape
  for (let k = 0; k < n; k++) {
    const x = r() * W, y = r() * W, rx = size * (0.6 + r()), ry = size * (0.25 + r() * 0.4), rot = (r() - 0.5) * 0.5, fill = r() < 0.5 ? light : dark;
    wrap(W, x, y, (px, py) => blob(g, px, py, rx, ry, rot, fill));
  }
  g.restore();
};
/** a soft band along u at height y that wanders with a whole number of waves (tiles along u) */
const band = (g: G, W: number, y: number, half: number, col: string, waves: number, amp: number, ph: number) => {
  g.save(); g.filter = `blur(${Math.max(2, Math.round(half * 0.45))}px)`;
  g.strokeStyle = col; g.lineWidth = half * 2; g.lineCap = 'round'; g.beginPath();
  for (let x = -60; x <= W + 60; x += 16) { const yy = y + Math.sin(ph + (x / W) * waves * Math.PI * 2) * amp; if (x === -60) g.moveTo(x, yy); else g.lineTo(x, yy); }
  g.stroke(); g.restore();
};
/** a stone seen from above: body, a lit upper-left side and a shadow under its lower-right edge; no rim */
const stone = (g: G, x: number, y: number, s: number, rot: number, col: string) => {
  blob(g, x + s * 0.22, y + s * 0.26, s, s * 0.72, rot, 'rgba(58,32,18,.30)');
  blob(g, x, y, s, s * 0.72, rot, col);
  blob(g, x - s * 0.22, y - s * 0.2, s * 0.55, s * 0.34, rot, 'rgba(255,244,224,.22)');
};

/** a gravel road running along u: base, broad dry and damp patches, two soft wheel ruts, stones in three sizes */
export function dirtRoad(col = '#b09c80'): THREE.CanvasTexture {
  return memo('sdirt' + col, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(211);
    g.fillStyle = col; g.fillRect(0, 0, W, W);
    patches(g, W, r, 26, 'rgba(236,222,196,.20)', 'rgba(96,74,52,.16)', 150);
    for (const y of [W * 0.3, W * 0.7]) {   // ruts: a soft trough with a lit ridge beside it
      band(g, W, y, 46, 'rgba(86,62,42,.14)', 1, 12, y); band(g, W, y, 22, 'rgba(86,62,42,.16)', 1, 12, y);
      band(g, W, y - 46, 10, 'rgba(244,230,204,.22)', 1, 12, y);
    }
    band(g, W, W * 0.5, 60, 'rgba(240,226,200,.12)', 1, 14, 1.3);   // the crown between the ruts is a little paler
    for (let k = 0; k < 9; k++) { const x = r() * W, y = r() * W, s = 11 + r() * 7, rot = r() * 3, sc = tone('#a59a8a', (r() - 0.5) * 0.12); wrap(W, x, y, (px, py) => stone(g, px, py, s, rot, sc)); }
    for (let k = 0; k < 70; k++) { const x = r() * W, y = r() * W, s = 4.5 + r() * 3.5, rot = r() * 3, sc = tone(r() < 0.5 ? '#a59a8a' : col, (r() - 0.5) * 0.16); wrap(W, x, y, (px, py) => stone(g, px, py, s, rot, sc)); }
    for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(84,52,30,.16)' : 'rgba(250,230,196,.18)'; const s = 2 + r() * 2.5; g.fillRect(r() * W, r() * W, s, s); }
    return c;
  });
}
/** squared paving stones in rows across the street (rows run along v, so the joints lead the eye along the street) */
export function setts(col = '#a89a86'): THREE.CanvasTexture {
  return memo('ssetts' + col, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(223), rows = 12, rh = W / rows, joint = tone(col, -0.2);
    g.fillStyle = joint; g.fillRect(0, 0, W, W);
    for (let j = 0; j < rows; j++) {
      // stone widths that add up to exactly one tile, so the row repeats; each row starts at its own offset
      const ws: number[] = []; let sum = 0; while (sum < W) { const w = 62 + r() * 46; ws.push(w); sum += w; }
      const k = W / sum, off = r() * 120; let x = off;
      for (const w0 of ws) {
        const w = w0 * k, gap = 5 + r() * 3, y = j * rh + gap / 2, h = rh - gap, body = tone(col, (r() - 0.5) * 0.11, (r() - 0.5) * 0.02), rad = 9 + r() * 6;
        for (const xs of [x, x - W]) {   // the copy one tile back fills the start of the row
          g.fillStyle = body; g.beginPath(); g.roundRect(xs, y, w - gap, h, rad); g.fill();
          g.fillStyle = 'rgba(255,246,226,.13)'; g.beginPath(); g.roundRect(xs + 3, y + 3, w - gap - 14, h * 0.34, rad * 0.6); g.fill();   // worn top
          g.fillStyle = 'rgba(48,28,18,.14)'; g.beginPath(); g.roundRect(xs + 6, y + h * 0.72, w - gap - 10, h * 0.24, rad * 0.5); g.fill();   // shaded lower edge
        }
        x += w;
      }
    }
    patches(g, W, r, 16, 'rgba(250,236,210,.10)', 'rgba(60,36,22,.12)', 170);   // wear and damp over the whole street
    for (let k = 0; k < 500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(50,30,20,.14)' : 'rgba(255,244,224,.14)'; const s = 2 + r() * 2; g.fillRect(r() * W, r() * W, s, s); }
    return c;
  });
}
/** packed snow with a direction along u: drift shadows, two soft ruts with a lit ridge, shallow hoof prints, sparkle */
export function snowSoft(): THREE.CanvasTexture {
  return memo('ssnow', true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(227);
    g.fillStyle = '#e8eef7'; g.fillRect(0, 0, W, W);
    patches(g, W, r, 30, 'rgba(255,255,255,.34)', 'rgba(132,160,214,.15)', 160);
    for (const y of [W * 0.3, W * 0.7]) {
      band(g, W, y, 40, 'rgba(120,146,204,.14)', 2, 9, y); band(g, W, y, 20, 'rgba(104,130,196,.18)', 2, 9, y);
      band(g, W, y - 38, 8, 'rgba(255,255,255,.55)', 2, 9, y);
    }
    for (let k = 0; k < 22; k++) {   // hoof prints between the ruts: a shadowed hollow with a lit far lip
      const x = r() * W, y = W * (0.42 + r() * 0.16), rot = (r() - 0.5) * 0.6;
      wrap(W, x, y, (px, py) => { blob(g, px, py, 14, 10, rot, 'rgba(112,138,200,.30)'); blob(g, px + 2, py + 5, 12, 4, rot, 'rgba(255,255,255,.5)'); });
    }
    for (let k = 0; k < 500; k++) { g.fillStyle = r() < 0.7 ? 'rgba(255,255,255,.7)' : 'rgba(150,172,220,.25)'; const s = 1.5 + r() * 2; g.fillRect(r() * W, r() * W, s, s); }
    return c;
  });
}
/** alpine grass: broad sunlit and shaded patches, clusters of blades, a few pale blooms; nothing with a rim */
export function meadowSoft(grass = '#6f8a3e'): THREE.CanvasTexture {
  return memo('smeadow' + grass, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(229);
    g.fillStyle = grass; g.fillRect(0, 0, W, W);
    patches(g, W, r, 34, 'rgba(190,214,120,.14)', 'rgba(40,70,30,.13)', 150);
    for (let k = 0; k < 150; k++) {   // tufts: 5-8 blades fanned from one root, darker at the root
      const x = r() * W, y = r() * W, n = 5 + Math.floor(r() * 4), dark = r() < 0.6;
      wrap(W, x, y, (px, py) => {
        for (let b = 0; b < n; b++) { const a = -Math.PI / 2 + (b / (n - 1) - 0.5) * 1.3, len = 12 + ((b * 7) % 5) * 3;
          g.strokeStyle = dark ? 'rgba(38,64,26,.34)' : 'rgba(206,226,130,.30)'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); g.stroke(); }
      });
    }
    for (let k = 0; k < 34; k++) blob(g, r() * W, r() * W, 4 + r() * 2.5, 4 + r() * 2.5, 0, r() < 0.7 ? 'rgba(248,244,228,.85)' : 'rgba(246,226,140,.8)');
    for (let k = 0; k < 700; k++) { g.fillStyle = r() < 0.5 ? 'rgba(36,60,24,.16)' : 'rgba(210,228,140,.16)'; g.fillRect(r() * W, r() * W, 2.5, 2.5); }
    return c;
  });
}
/** a log wall: each log shaded like a round thing, a soft shadow joint under it, grain, a few cracks and knots */
export function logsSoft(col = '#7a4a2a', v = 0): THREE.CanvasTexture {
  return memo('slogs' + col + v, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(233 + v * 31), n = v === 1 ? 4 : 5, h = W / n;
    for (let j = 0; j < n; j++) {
      const base = tone(col, (r() - 0.5) * 0.07, (r() - 0.5) * 0.015), y0 = j * h;
      const gr = g.createLinearGradient(0, y0, 0, y0 + h);
      gr.addColorStop(0, tone(base, -0.05)); gr.addColorStop(0.16, tone(base, 0.075)); gr.addColorStop(0.55, base); gr.addColorStop(0.9, tone(base, -0.13)); gr.addColorStop(1, tone(base, -0.2));
      g.fillStyle = gr; g.fillRect(0, y0, W, h);
      for (let k = 0; k < 5; k++) { const y = y0 + 16 + r() * (h - 34); g.strokeStyle = `rgba(52,28,14,${0.08 + r() * 0.1})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 8, W * 0.7, y + (r() - 0.5) * 8, W, y); g.stroke(); }
      for (let k = 0; k < 2; k++) if (r() < 0.6) { const x = r() * W, y = y0 + h * (0.3 + r() * 0.4), len = 30 + r() * 60; g.strokeStyle = 'rgba(44,22,12,.42)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 5); g.stroke(); }
      if (r() < 0.6) { const x = 30 + r() * (W - 60), y = y0 + h * 0.5; blob(g, x, y, 11, 7, 0, tone(base, -0.16)); blob(g, x, y, 5, 3, 0, tone(base, -0.26)); }
    }
    return c;
  });
}

/** upright boards (board-and-batten gables and upper floors): each board its own tone within 6 %, a soft shadow seam,
 *  long grain, a knot here and there, two nail dots at the top and bottom of every board (kit-docs 25 section 6: wood).
 *  across = the same boards lying along u */
export function boardsSoft(col = '#7a4a2a', across = false): THREE.CanvasTexture {
  return memo('sboards' + col + across, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(251), n = across ? 4 : 6, w = W / n;
    if (across) { g.translate(W, 0); g.rotate(Math.PI / 2); }   // planks lying along u (cart sides, benches)
    for (let i = 0; i < n; i++) {
      const base = tone(col, (r() - 0.5) * 0.06, (r() - 0.5) * 0.012), x0 = i * w;
      const gr = g.createLinearGradient(x0, 0, x0 + w, 0);
      gr.addColorStop(0, tone(base, 0.05)); gr.addColorStop(0.12, tone(base, 0.03)); gr.addColorStop(0.8, base); gr.addColorStop(0.94, tone(base, -0.12)); gr.addColorStop(1, tone(base, -0.24));
      g.fillStyle = gr; g.fillRect(x0, 0, w + 1, W);
      for (let k = 0; k < 4; k++) { const x = x0 + 8 + r() * (w - 18); g.strokeStyle = `rgba(52,28,14,${0.07 + r() * 0.09})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 9, W * 0.3, x + (r() - 0.5) * 9, W * 0.7, x, W); g.stroke(); }
      if (r() < 0.5) { const x = x0 + w * (0.3 + r() * 0.4), y = 60 + r() * (W - 120); blob(g, x, y, 7, 11, 0, tone(base, -0.15)); blob(g, x, y, 3, 5, 0, tone(base, -0.26)); }
      for (const y of [14, W - 14]) for (const dx of [0.3, 0.7]) blob(g, x0 + w * dx, y, 3.2, 3.2, 0, 'rgba(38,22,14,.6)');
    }
    return c;
  });
}
/** a dry-stone face: every stone a tone step (12 % range) with rounded corners, joints a warm dark brown (never ink
 *  black), a lit top edge and a shaded foot on each stone, small pinning stones in the gaps, pale lichen patches */
export function stonesSoft(col = '#9a9484'): THREE.CanvasTexture {
  return memo('sstones' + col, true, () => {
    const W = 1.5 * PPM, [c, g] = canvas(W, W), r = rng(257), joint = tone(col, -0.3, 0.02);
    g.fillStyle = joint; g.fillRect(0, 0, W, W);
    // courses of three heights and stones from a hand's width to a long through-stone: a dry wall is not brickwork
    const HS = [0.25, 0.15, 0.22, 0.13, 0.25], rows = HS.length, YS = HS.map((_, j) => HS.slice(0, j).reduce((a, b) => a + b, 0) * W);
    for (let j = 0; j < rows; j++) {
      const h = HS[j] * W, ws: number[] = []; let sum = 0;
      while (sum < W) { const w = (r() < 0.2 ? 0.5 + r() * 0.25 : 0.14 + r() * 0.3) * PPM; ws.push(w); sum += w; }
      const k = W / sum, off = r() * 0.3 * PPM; let x = -off;
      for (const w0 of ws) {
        const w = w0 * k, y = YS[j], sc = tone(col, (r() - 0.5) * 0.2, (r() - 0.5) * 0.03), ins = 3 + r() * 3, rad = Math.min(h, w) * (0.12 + r() * 0.2), dy = (r() - 0.5) * 6;
        for (const ox of [0, W]) {
          const x0 = x + ox + ins, y0 = y + ins + dy, bw = w - ins * 2, bh = h - ins * 2;
          g.fillStyle = sc; g.beginPath(); (g as any).roundRect(x0, y0, bw, bh, rad); g.fill();
          g.save(); g.beginPath(); (g as any).roundRect(x0, y0, bw, bh, rad); g.clip();
          g.fillStyle = 'rgba(255,248,232,.20)'; g.fillRect(x0, y0, bw, 7);                       // the lit top edge
          const sh = g.createLinearGradient(0, y0 + bh * 0.55, 0, y0 + bh); sh.addColorStop(0, 'rgba(48,34,26,0)'); sh.addColorStop(1, 'rgba(48,34,26,.26)');
          g.fillStyle = sh; g.fillRect(x0, y0 + bh * 0.55, bw, bh * 0.45);                         // the shaded foot
          g.restore();
        }
        x += w;
      }
    }
    patches(g, W, r, 9, 'rgba(176,186,142,.30)', 'rgba(150,164,120,.26)', 34);                     // lichen
    for (let k = 0; k < 260; k++) { g.fillStyle = r() < 0.5 ? 'rgba(40,30,24,.12)' : 'rgba(255,250,238,.12)'; g.fillRect(r() * W, r() * W, 3, 3); }
    return c;
  });
}
/** a limewashed wall (2 m tile, v = 0 at the foot when the wall is one tile high): two tones of broad trowel patches
 *  within 8 %, a darker damp band along the foot, three hairline cracks 30 % darker */
export function plasterSoft(col = '#e6dccb'): THREE.CanvasTexture {
  return memo('splaster' + col, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(271);
    g.fillStyle = col; g.fillRect(0, 0, W, W);
    patches(g, W, r, 16, 'rgba(255,252,240,.20)', 'rgba(150,128,100,.11)', 210);
    const foot = g.createLinearGradient(0, W * 0.8, 0, W); foot.addColorStop(0, 'rgba(110,96,84,0)'); foot.addColorStop(1, 'rgba(110,96,84,.30)');
    g.fillStyle = foot; g.fillRect(0, W * 0.8, W, W * 0.2);
    for (let k = 0; k < 3; k++) { let x = r() * W, y = W * (0.1 + r() * 0.5); g.strokeStyle = 'rgba(96,80,66,.42)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 34; y += 18 + r() * 26; g.lineTo(x, y); } g.stroke(); }
    for (let k = 0; k < 500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,76,60,.07)' : 'rgba(255,255,248,.12)'; g.fillRect(r() * W, r() * W, 3, 3); }
    return c;
  });
}
/** a radiator core: dark cells in a staggered grid on brass, lit from the top */
export function honeycomb(): THREE.CanvasTexture {
  return memo('shoney', false, () => {
    const W = 256, [c, g] = canvas(W, W);
    const gr = g.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, '#d8b45c'); gr.addColorStop(1, '#8a6a30'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    for (let j = 0; j < 30; j++) for (let i = 0; i < 28; i++) blob(g, i * 9.2 + (j % 2 ? 4.6 : 0) + 3, j * 8.6 + 3, 2.9, 2.9, 0, '#4a3a26');   // fine cells: a texture, not polka dots
    return c;
  });
}
/** a barrier pole unrolled (u round the pole, v along it): n red and white bands, paint chipped at the band edges and
 *  worn to grey wood in spots, rust runs near the pivot end (v = 0) */
export function poleStripes(n = 9): THREE.CanvasTexture {
  return memo('spole' + n, false, () => {
    const W = 128, H = 1024, [c, g] = canvas(W, H), r = rng(277), h = H / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#f2ece0' : '#c0302a'; g.fillRect(0, H - (i + 1) * h, W, h + 1); }
    for (let i = 1; i < n; i++) for (let k = 0; k < 7; k++) blob(g, r() * W, H - i * h + (r() - 0.5) * 9, 3 + r() * 7, 2 + r() * 3, r() * 3, r() < 0.5 ? '#8a8276' : (i % 2 ? '#c0302a' : '#f2ece0'));
    for (let k = 0; k < 16; k++) blob(g, r() * W, r() * H, 2 + r() * 5, 4 + r() * 9, 0, 'rgba(120,112,100,.5)');
    for (let k = 0; k < 6; k++) { const x = r() * W; const gr = g.createLinearGradient(0, H - 70, 0, H); gr.addColorStop(0, 'rgba(120,60,24,0)'); gr.addColorStop(1, 'rgba(120,60,24,.55)'); g.fillStyle = gr; g.fillRect(x, H - 70 - r() * 60, 5 + r() * 6, 130); }
    return c;
  });
}

/** spruce boughs for one tier of a tree (u wraps round it, v runs from the tips at the bottom to the trunk at the top):
 *  dark near the trunk, lighter at the tips, short needle strokes hanging down; no rims */
export function needles(col = '#2f5236'): THREE.CanvasTexture {
  return memo('sneedle' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(263);
    const gr = g.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, tone(col, -0.1)); gr.addColorStop(0.55, col); gr.addColorStop(1, tone(col, 0.09, 0.02));
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 150; k++) {
      const x = r() * W, y = r() * W, len = 26 + r() * 40, lean = (r() - 0.5) * 14, light = r() < 0.45;
      g.strokeStyle = light ? 'rgba(170,206,140,.22)' : 'rgba(10,26,18,.26)'; g.lineWidth = 3 + r() * 3; g.lineCap = 'round';
      for (const ox of [-W, 0, W]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + lean, y + len); g.stroke(); }
    }
    return c;
  });
}
/** a horse's coat as a multiply map: near-white with soft dapples a little darker and a darker back line (v = 0.5) */
export function hide(): THREE.CanvasTexture {
  return memo('shide', true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(269);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, W);
    g.save(); g.filter = 'blur(16px)';   // barely there: a dapple is a 6 % change, or the horse turns into a giraffe (first try, 30 %)
    for (let k = 0; k < 22; k++) { const x = r() * W, y = r() * W, s = 26 + r() * 22, rot = r() * 3; wrap(W, x, y, (px, py) => blob(g, px, py, s, s * 0.8, rot, 'rgba(120,96,84,.13)')); }
    g.restore();
    return c;
  });
}

/** a ridge from x 0..W around height y; sharp = jagged peaks */
const ridge = (W: number, y: number, amp: number, seed: number, sharp: boolean): [number, number][] => {
  const r = rng(seed), pts: [number, number][] = [];
  for (let x = 0; x <= W; x += sharp ? 110 : 60) pts.push([x, y - (sharp ? amp * (0.25 + r() * 0.75) : amp * (0.5 + 0.5 * Math.sin(x * 0.006 + seed)) * (0.7 + r() * 0.3))]);
  return pts;
};
/** a flat-bottomed cumulus in two tones: the shaded body first, then the lit top a little higher and smaller */
const cloud = (g: G, x: number, y: number, s: number, lit: string, shade: string, r: R) => {
  const n = 4 + Math.floor(r() * 3), puffs: [number, number, number][] = [];
  for (let k = 0; k < n; k++) puffs.push([x + (k - (n - 1) / 2) * s * 0.62, y - s * (0.18 + r() * 0.3) * (1 - Math.abs(k - (n - 1) / 2) / n), s * (0.42 + r() * 0.24)]);
  g.save(); g.beginPath(); g.rect(x - s * n, y - s * 3, s * n * 2, s * 3); g.clip();   // flat base at y
  g.fillStyle = shade; for (const [px, py, pr] of puffs) { g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill(); }
  g.fillStyle = lit; for (const [px, py, pr] of puffs) { g.beginPath(); g.arc(px - pr * 0.08, py - pr * 0.26, pr * 0.86, 0, 7); g.fill(); }
  g.restore();
};
const SKY: Record<'day' | 'golden' | 'night', {stops: [number, string][]; lit: string; shade: string; rock: [string, string]; cap: string; slope: [string, string]}> = {
  day: {stops: [[0, '#2a56bc'], [0.4, '#4f8ade'], [0.74, '#a9cdf0'], [1, '#d6e8f6']], lit: '#f7f9fc', shade: '#bccbe8', rock: ['#a9bfe6', '#93abd8'], cap: '#f4f8fd', slope: ['#5c8a62', '#4b7852']},
  golden: {stops: [[0, '#3f6ab8'], [0.42, '#8aa2d0'], [0.74, '#f3c796'], [1, '#fbe0b8']], lit: '#fff0d6', shade: '#d9a98e', rock: ['#d2b4ae', '#b89aa4'], cap: '#fff0da', slope: ['#6a8048', '#566c3a']},
  night: {stops: [[0, '#0b1038'], [0.45, '#1f2670'], [0.74, '#5a4f9c'], [1, '#8a70a8']], lit: '#6f78b8', shade: '#3a3f84', rock: ['#262a66', '#191c4c'], cap: '#9aa8e0', slope: ['#12153a', '#0c0e2a']},
};
/** the clear alpine backdrop (2:1). The ground line is at 0.78 of the height (AlpBackdrop sinks the rest), so the peaks
 *  stay under 0.67 (about 5 m at the backdrop's 38 m) and the rest is open sky with clouds at two heights: a wide shot shows sky, not a slab of rock. No ink anywhere:
 *  far things are told apart by haze (lighter and bluer with distance), never by an outline. dusk draws as night. */
export function alpSkyClear(kind: AlpSky = 'day'): THREE.CanvasTexture {
  return memo('sskyclear' + kind, false, () => {
    const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(239), S = SKY[kind === 'dusk' ? 'night' : kind], night = kind === 'night' || kind === 'dusk';
    const grad = g.createLinearGradient(0, 0, 0, H * 0.78); for (const [t, col] of S.stops) grad.addColorStop(t, col); g.fillStyle = grad; g.fillRect(0, 0, W, H);
    if (night) {
      for (let k = 0; k < 380; k++) { const s = r() < 0.06 ? 3.6 : r() < 0.3 ? 2.2 : 1.3; g.fillStyle = `rgba(226,232,255,${0.4 + r() * 0.55})`; g.beginPath(); g.arc(r() * W, r() * H * 0.55, s, 0, 7); g.fill(); }
      for (const mx of [W * 0.24, W * 0.74]) { const my = H * 0.3; for (const [rad, a] of [[120, 0.07], [84, 0.1], [56, 0.14]]) blob(g, mx, my, rad, rad, 0, `rgba(196,208,255,${a})`); blob(g, mx, my, 36, 36, 0, '#f0f3ff'); blob(g, mx + 9, my - 7, 9, 9, 0, 'rgba(180,192,236,.5)'); }
    }
    for (let k = 0; k < 8; k++) cloud(g, (k + 0.15 + r() * 0.7) * W / 8, H * (0.2 + r() * 0.22), 56 + r() * 44, S.lit, S.shade, r);
    for (let k = 0; k < 11; k++) cloud(g, (k + 0.1 + r() * 0.8) * W / 11, H * (0.52 + r() * 0.13), 26 + r() * 22, S.lit, S.shade, r);   // low ones just over the peaks: a wide shot always has some
    // far peaks: a range built from overlapping mountains (each a peak with two shoulders, edges broken by small
    // steps), in two layers hazed toward the sky. Each mountain has a lit flank and a shaded one split at its summit
    // by a crooked line, and snow from a ragged snowline up. No rim: the layers part by haze alone.
    const range = (base: number, amp: number, n: number, seed: number, rock: [string, string], cap: string, snowAt: number) => {
      const q = rng(seed);
      for (let k = 0; k < n; k++) {
        const cx = (k + 0.2 + q() * 0.6) * W / n, hgt = amp * (0.55 + q() * 0.45), half = hgt * (1.5 + q() * 0.9), top = base - hgt;
        const edge = (dir: number): [number, number][] => { const pts: [number, number][] = [[cx, top]]; let x = cx, y = top;
          while (y < base + 40) { const st = 16 + q() * 26; x += dir * st * (half / hgt) * (0.55 + q() * 0.9); y += st * (0.6 + q() * 0.8); pts.push([x, y]); } return pts; };
        const L = edge(-1), Rr = edge(1), spine: [number, number][] = [[cx, top]];
        for (let y = top; y < base + 40;) { y += 26 + q() * 30; spine.push([cx + (q() - 0.35) * 46 + (y - top) * 0.22, y]); }
        const poly = (pts: [number, number][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
        poly([...L.slice().reverse(), ...Rr]); g.fillStyle = rock[0]; g.fill();
        g.save(); g.clip();
        poly([...spine, ...Rr.slice().reverse()]); g.fillStyle = rock[1]; g.fill();                               // shaded flank
        const sy = top + hgt * snowAt;                                                                          // snow above a ragged line
        g.beginPath(); g.moveTo(cx - half, top - 10); g.lineTo(cx + half, top - 10);
        for (let x = cx + half; x > cx - half; x -= 22) g.lineTo(x, sy + (q() - 0.5) * hgt * 0.28 + Math.abs(x - cx) * 0.18);
        g.closePath(); g.fillStyle = cap; g.fill();
        g.save(); g.clip(); poly([...spine, ...Rr.slice().reverse()]); g.fillStyle = night ? 'rgba(20,24,80,.42)' : 'rgba(96,124,196,.34)'; g.fill(); g.restore();   // the snow's shaded side
        g.restore();
      }
    };
    const mix = (a: string, b: string, t: number) => { const ca = new THREE.Color(a), cb = new THREE.Color(b); return '#' + ca.lerp(cb, t).getHexString(); };
    const hz = S.stops[2][1];
    range(H * 0.775, H * 0.105, 9, 5, [mix(S.rock[0], hz, 0.45), mix(S.rock[1], hz, 0.45)], mix(S.cap, hz, 0.25), 0.42);
    range(H * 0.785, H * 0.082, 7, 17, S.rock, S.cap, 0.36);
    // near slopes: pine rows as darker teeth, no rims
    const near = ridge(W, H * 0.765, H * 0.045, 11, false);
    g.beginPath(); g.moveTo(0, H); near.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W, H); g.closePath(); g.fillStyle = S.slope[0]; g.fill();
    g.save(); g.clip(); g.fillStyle = S.slope[1];
    for (let k = 0; k < 240; k++) { const x = r() * W, y = H * (0.735 + r() * 0.06), s = 7 + r() * 8; g.beginPath(); g.moveTo(x, y - s * 2.2); g.lineTo(x + s, y); g.lineTo(x - s, y); g.closePath(); g.fill(); }
    g.restore();
    return c;
  });
}
