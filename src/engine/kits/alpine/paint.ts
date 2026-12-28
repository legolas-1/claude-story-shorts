// Alpine kit painters (2026-12-12, first used by 19_canton_where_horses_towed): canvas textures for a Swiss mountain
// canton around 1900-1925 in the room kit's manner - drawn patterns with the warm brown-black room ink, never flat colour.
//   meadow     alpine grass with clover, small white / yellow / blue flowers and tufts, 2 m tile
//   snow       packed snow with blue hollows, wheel ruts and hoof prints, 2 m tile
//   cobbles    a village street of round cobbles, 1 m tile;  asphalt  a modern grey road with a worn white line, 2 m tile
//   alpSky     the backdrop (2:1): sky, a far range of snow peaks with inked rock faces, a near range of dark pine slopes;
//              kind 'day' (clear blue), 'golden' (late warm), 'dusk' (cold blue evening, the cool beat), 'night' (deep blue,
//              stars and a moon: the low point; the backdrop is unlit, so a dusk sky stays bright under a night MOOD)
//   rope       the side of a hemp tow rope: twisted strands running along it (u = along the rope), 0.25 m tile
//   shingles   a chalet roof of wooden shingles in staggered rows, 1 m tile;  logs  a chalet's log wall, 1 m tile
import * as THREE from 'three';
import {canvas, memo, rng, tone, line, speck, RINK} from '../room/paint';

const PPM = 512;   // pixels per metre, same as the room kit
type G = CanvasRenderingContext2D;

/** alpine meadow: green grass, tufts, clover and scattered flowers, 2 m tile */
export function meadow(grass = '#6f8a3e'): THREE.CanvasTexture {
  return memo('ameadow' + grass, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(71);
    g.fillStyle = grass; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 40; k++) { g.fillStyle = tone(grass, (r() - 0.5) * 0.08); g.beginPath(); g.ellipse(r() * W, r() * W, 40 + r() * 90, 20 + r() * 40, r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 700; k++) { const x = r() * W, y = r() * W; line(g, x, y, x + (r() - 0.5) * 10, y - 10 - r() * 16, 3, tone(grass, (r() - 0.5) * 0.2)); }
    for (let k = 0; k < 26; k++) {   // clover clumps with an ink rim
      const x = r() * W, y = r() * W, s = 18 + r() * 22;
      g.fillStyle = tone(grass, -0.07); g.beginPath(); g.ellipse(x, y, s, s * 0.6, 0, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke();
    }
    // pale blooms only: coloured flowers on grass made the frame BUSY (19 v1: 0.034 > 0.032, big colour fields rule)
    const blooms = ['#f6f2e6', '#eef0d8', '#f6f2e6'];
    for (let k = 0; k < 90; k++) { g.fillStyle = blooms[k % blooms.length]; g.beginPath(); g.arc(r() * W, r() * W, 4 + r() * 4, 0, 7); g.fill(); }
    speck(g, W, W, 300, 0.3, r, 3);
    return c;
  });
}
/** packed snow: blue-grey hollows, two wheel ruts along u and hoof prints between them, 2 m tile */
export function snow(): THREE.CanvasTexture {
  return memo('asnow', true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(73);
    g.fillStyle = '#e6ecf2'; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 70; k++) { g.fillStyle = r() < 0.5 ? 'rgba(150,170,200,.18)' : 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(r() * W, r() * W, 30 + r() * 80, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
    for (const y of [W * 0.3, W * 0.7]) { g.fillStyle = 'rgba(120,140,175,.35)'; g.fillRect(0, y - 14, W, 28); line(g, 0, y - 14, W, y - 14, 3, 'rgba(42,29,24,.35)'); }
    for (let k = 0; k < 24; k++) { const x = r() * W, y = W * (0.42 + r() * 0.16); g.fillStyle = 'rgba(110,125,160,.45)'; g.beginPath(); g.ellipse(x, y, 13, 10, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(42,29,24,.4)'; g.lineWidth = 2; g.stroke(); }
    speck(g, W, W, 260, 0.12, r, 3);
    return c;
  });
}
/** village cobbles: rounded grey-brown stones with ink rims, 1 m tile */
export function cobbles(col = '#9a8e7a'): THREE.CanvasTexture {
  return memo('acob' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(79), n = 9, s = W / n;
    g.fillStyle = tone(col, -0.2); g.fillRect(0, 0, W, W);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = (i + 0.5 + (j % 2) * 0.5) * s, y = (j + 0.5) * s;
      for (const ox of [-W, 0, W]) { g.fillStyle = tone(col, (r() - 0.5) * 0.16); g.beginPath(); g.ellipse(x + ox, y, s * 0.44, s * 0.4, r() * 2, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke(); }
    }
    return c;
  });
}
/** a modern grey road: fine grit and a worn dashed white centre line along u, 2 m tile */
export function asphalt(): THREE.CanvasTexture {
  return memo('aasph', true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(83);
    g.fillStyle = '#5e6066'; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 2600; k++) { g.fillStyle = r() < 0.5 ? '#4e5056' : '#72747a'; g.fillRect(r() * W, r() * W, 4, 4); }
    g.fillStyle = '#e8e4d8'; g.fillRect(0, W / 2 - 10, W * 0.55, 20); g.strokeStyle = RINK; g.lineWidth = 3; g.strokeRect(0, W / 2 - 10, W * 0.55, 20);
    return c;
  });
}
export type AlpSky = 'day' | 'golden' | 'dusk' | 'night';
/** a ridge line from x 0..W around height y (jagged peaks when sharp) */
function ridge(g: G, W: number, y: number, amp: number, seed: number, sharp: boolean): [number, number][] {
  const r = rng(seed), pts: [number, number][] = [];
  for (let x = 0; x <= W; x += sharp ? 90 : 60) pts.push([x, y - (sharp ? (r() < 0.5 ? 0.3 : 1) * amp * (0.4 + r() * 0.6) : amp * (0.5 + 0.5 * Math.sin(x * 0.006 + seed)) * (0.7 + r() * 0.3))]);
  return pts;
}
/** the alpine backdrop (2:1): the sky, far snow peaks with inked rock and snow fields, near pine slopes with tree rows */
export function alpSky(kind: AlpSky = 'day'): THREE.CanvasTexture {
  return memo('aalpsky' + kind, false, () => {
    const W = 2048, H = 1024, [c, g] = canvas(W, H), r = rng(89);
    const night = kind === 'night';
    const sk = night ? ['#0b1436', '#27407a'] : kind === 'dusk' ? ['#3a5a8e', '#8aa6c8'] : kind === 'golden' ? ['#6a9ac8', '#f2d6a0'] : ['#4f96d2', '#cfe6f2'];
    const grad = g.createLinearGradient(0, 0, 0, H * 0.7); grad.addColorStop(0, sk[0]); grad.addColorStop(1, sk[1]); g.fillStyle = grad; g.fillRect(0, 0, W, H);
    if (night) {   // stars in three sizes and a moon with a soft ring
      for (let k = 0; k < 420; k++) { const x = r() * W, y = r() * H * 0.5, s = r() < 0.08 ? 4 : r() < 0.3 ? 2.5 : 1.5; g.fillStyle = `rgba(226,234,255,${0.45 + r() * 0.5})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
      for (const mx of [W * 0.22, W * 0.72]) { const my = H * 0.13; g.fillStyle = 'rgba(200,214,255,0.14)'; g.beginPath(); g.arc(mx, my, 74, 0, 7); g.fill(); g.fillStyle = '#eef2ff'; g.beginPath(); g.arc(mx, my, 40, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke(); g.fillStyle = sk[0]; g.beginPath(); g.arc(mx + 17, my - 9, 35, 0, 7); g.fill(); }
    }
    // far peaks: grey-blue rock, snow caps, inked rock lines
    const far = ridge(g, W, H * 0.48, H * 0.3, 5, true), rock = night ? '#232f54' : kind === 'dusk' ? '#5a6a86' : '#8a8e9a', snowC = kind === 'golden' ? '#fbe8d2' : night ? '#7f96cc' : kind === 'dusk' ? '#c6d4ea' : '#f8fbfd';
    g.beginPath(); g.moveTo(0, H); far.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W, H); g.closePath(); g.fillStyle = rock; g.fill(); g.strokeStyle = RINK; g.lineWidth = 4; g.stroke();
    g.save(); g.clip();
    for (let i = 0; i + 1 < far.length; i++) {   // snow caps under each peak, with jagged lower edges
      const [x, y] = far[i]; if (y > H * 0.36) continue;
      g.beginPath(); g.moveTo(x - 120, y + 110); g.lineTo(x, y - 2); g.lineTo(x + 120, y + 110);
      for (let k = 0; k < 6; k++) g.lineTo(x + 120 - k * 48, y + 100 + (k % 2 ? 40 : 0) + r() * 20);
      g.closePath(); g.fillStyle = snowC; g.fill(); g.strokeStyle = 'rgba(42,29,24,.55)'; g.lineWidth = 3; g.stroke();
    }
    for (let k = 0; k < 40; k++) { const x = r() * W, y = H * (0.3 + r() * 0.3); line(g, x, y, x + (r() - 0.5) * 50, y + 40 + r() * 50, 3, 'rgba(42,29,24,.35)'); }
    g.restore();
    // near slopes: dark green with rows of pine triangles
    const nearC = night ? '#12202e' : kind === 'dusk' ? '#2e4a44' : kind === 'golden' ? '#4a6a32' : '#3f6a3a';
    const near = ridge(g, W, H * 0.7, H * 0.14, 11, false);
    g.beginPath(); g.moveTo(0, H); near.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W, H); g.closePath(); g.fillStyle = nearC; g.fill(); g.strokeStyle = RINK; g.lineWidth = 4; g.stroke();
    g.save(); g.clip();
    for (let k = 0; k < 260; k++) {
      const x = r() * W, y = H * (0.6 + r() * 0.4), s = 10 + r() * 14;
      g.beginPath(); g.moveTo(x, y - s * 2.2); g.lineTo(x + s, y); g.lineTo(x - s, y); g.closePath(); g.fillStyle = tone(nearC, -0.06 - r() * 0.06); g.fill(); g.strokeStyle = 'rgba(42,29,24,.5)'; g.lineWidth = 2; g.stroke();
    }
    g.restore();
    return c;
  });
}
/** the side of a twisted hemp rope: diagonal strands along u, a dark groove between them, 0.25 m tile */
export function rope(col = '#c9a868'): THREE.CanvasTexture {
  return memo('arope' + col, true, () => {
    const W = 256, H = 64, [c, g] = canvas(W, H), r = rng(97);
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    for (let x = -H; x < W + H; x += 22) {   // three-strand lay: lit strand faces between dark grooves
      g.fillStyle = tone(col, 0.08); g.beginPath(); g.moveTo(x, H); g.lineTo(x + 14, H); g.lineTo(x + 14 + H * 0.7, 0); g.lineTo(x + H * 0.7, 0); g.closePath(); g.fill();
      line(g, x, H, x + H * 0.7, 0, 4, 'rgba(42,29,24,.7)');
    }
    for (let k = 0; k < 120; k++) { const x = r() * W, y = r() * H; line(g, x, y, x + 6 + r() * 6, y - 3, 1.4, 'rgba(255,240,200,.5)'); }   // loose fibres
    speck(g, W, H, 60, 0.3, r, 2);
    return c;
  });
}
/** wooden roof shingles in staggered rows, 1 m tile */
export function shingles(col = '#5a3a26'): THREE.CanvasTexture {
  return memo('ashing' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(101), rh = W / 8, sw = W / 6;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 7; i++) {
      const x = i * sw + (j % 2) * sw / 2, y = j * rh;
      g.fillStyle = tone(col, (r() - 0.5) * 0.12); g.fillRect(x, y, sw, rh);
      g.fillStyle = 'rgba(20,10,6,.3)'; g.fillRect(x, y + rh - 8, sw, 8);
      g.strokeStyle = RINK; g.lineWidth = 3; g.strokeRect(x, y, sw, rh);
    }
    return c;
  });
}
/** a chalet's log wall: horizontal round logs, each shaded top to bottom, ink seams, knots, 1 m tile */
export function logs(col = '#7a4a2a'): THREE.CanvasTexture {
  return memo('alogs' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(103), n = 5, h = W / n;
    for (let j = 0; j < n; j++) {
      const gr = g.createLinearGradient(0, j * h, 0, (j + 1) * h); gr.addColorStop(0, tone(col, 0.07)); gr.addColorStop(0.5, col); gr.addColorStop(1, tone(col, -0.12));
      g.fillStyle = gr; g.fillRect(0, j * h, W, h);
      for (let k = 0; k < 4; k++) { const y = j * h + 12 + r() * (h - 24); line(g, 0, y, W, y + (r() - 0.5) * 6, 1.5, 'rgba(42,29,24,.18)'); }
      if (r() < 0.7) { const x = r() * W, y = j * h + h / 2; g.fillStyle = tone(col, -0.18); g.beginPath(); g.ellipse(x, y, 10, 6, 0, 0, 7); g.fill(); }
      line(g, 0, (j + 1) * h, W, (j + 1) * h, 5);
    }
    return c;
  });
}
