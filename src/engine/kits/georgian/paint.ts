// Georgian kit painters (2026-12-09, first used by 17_blind_jack_metcalf_england): canvas textures for the English
// countryside of the 1760s in the room kit's manner - drawn patterns with the warm brown-black room ink, never flat colour.
//   bog        black-brown bog mud with wet glints and reed stubs, 2 m tile
//   moor       moorland: olive grass with purple heather tufts, 2 m tile
//   roadBed    a packed gravel turnpike road, 1 m tile
//   heather    the side of a tied bundle of heather (ling): purple-brown twigs along the bundle, 0.5 m tile
//   greySky    an English overcast sky over low moor hills (backdrop), 2:1
//   mapSheet   a surveyor's map of the road across the bog (no readable words), 3:2
import * as THREE from 'three';
import {canvas, memo, rng, tone, line, speck, RINK} from '../room/paint';
import {sky} from '../japan/paint';

const PPM = 512;   // pixels per metre, same as the room kit

/** black-brown bog mud: wet sheen patches, small pools, reed stubs, 2 m tile */
export function bog(col = '#3e3226'): THREE.CanvasTexture {
  return memo('gbog' + col, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(41);
    g.fillStyle = col; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 60; k++) { g.fillStyle = tone(col, (r() - 0.5) * 0.08); g.beginPath(); g.ellipse(r() * W, r() * W, 30 + r() * 90, 14 + r() * 40, r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 9; k++) {   // dark water pools with a light rim glint
      const x = r() * W, y = r() * W, rx = 40 + r() * 70, ry = 16 + r() * 22;
      g.fillStyle = '#231c18'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 4; g.stroke();
      g.strokeStyle = 'rgba(220,226,230,.45)'; g.lineWidth = 5; g.beginPath(); g.ellipse(x - rx * 0.2, y - ry * 0.25, rx * 0.5, ry * 0.35, 0, 3.6, 5.2); g.stroke();
    }
    for (let k = 0; k < 70; k++) { const x = r() * W, y = r() * W; line(g, x, y, x + (r() - 0.5) * 8, y - 14 - r() * 22, 4, '#6a6a3a'); }   // reed stubs
    speck(g, W, W, 400, 0.4, r, 4);
    return c;
  });
}
/** moorland grass with heather clumps (purple) and a few pale stones, 2 m tile */
export function moor(grass = '#7a8248', bloom = '#8a4a7a'): THREE.CanvasTexture {
  return memo('gmoor' + grass + bloom, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(43);
    g.fillStyle = grass; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 500; k++) { const x = r() * W, y = r() * W; line(g, x, y, x + (r() - 0.5) * 10, y - 10 - r() * 14, 3, tone(grass, (r() - 0.5) * 0.18)); }
    for (let k = 0; k < 46; k++) {
      const x = r() * W, y = r() * W, s = 26 + r() * 40;
      g.fillStyle = tone('#5a5a32', (r() - 0.5) * 0.06); g.beginPath(); g.ellipse(x, y, s, s * 0.6, 0, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke();
      for (let j = 0; j < 14; j++) { g.fillStyle = tone(bloom, (r() - 0.5) * 0.12); g.beginPath(); g.arc(x + (r() - 0.5) * s * 1.6, y + (r() - 0.5) * s, 5 + r() * 5, 0, 7); g.fill(); }
    }
    for (let k = 0; k < 6; k++) { g.fillStyle = '#b8b0a0'; g.beginPath(); g.ellipse(r() * W, r() * W, 16, 10, r(), 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke(); }
    return c;
  });
}
/** a packed gravel road surface: grey-brown grit, cart ruts along u, 1 m tile */
export function roadBed(col = '#a8926e'): THREE.CanvasTexture {
  return memo('groad' + col, true, () => {
    const W = PPM, [c, g] = canvas(W, W), r = rng(47);
    g.fillStyle = col; g.fillRect(0, 0, W, W);
    for (let k = 0; k < 1300; k++) { g.fillStyle = r() < 0.5 ? tone(col, -0.14) : tone(col, 0.08); g.fillRect(r() * W, r() * W, 5, 5); }
    for (let k = 0; k < 70; k++) {   // pebbles with an ink rim (no straight lines: straight ruts read as planks)
      const x = r() * W, y = r() * W, s = 6 + r() * 9;
      g.fillStyle = tone('#9a968c', (r() - 0.5) * 0.2); g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 2; g.stroke();
    }
    return c;
  });
}
/** the side of a heather bundle: purple-brown twigs running along it (u = along the bundle), 0.5 m tile */
export function heather(stem = '#6a4a32', bloom = '#9a5a8a'): THREE.CanvasTexture {
  return memo('gheather' + stem + bloom, true, () => {
    const W = 0.5 * PPM, [c, g] = canvas(W, W), r = rng(53);
    g.fillStyle = tone(stem, -0.06); g.fillRect(0, 0, W, W);
    for (let k = 0; k < 160; k++) { const y = r() * W, x = r() * W; line(g, x, y, x + 40 + r() * 70, y + (r() - 0.5) * 10, 3 + r() * 2, tone(stem, (r() - 0.5) * 0.2)); }
    for (let k = 0; k < 120; k++) { g.fillStyle = tone(bloom, (r() - 0.5) * 0.16); g.beginPath(); g.arc(r() * W, r() * W, 3 + r() * 4, 0, 7); g.fill(); }
    speck(g, W, W, 80, 0.4, r, 3);
    return c;
  });
}
/** an English overcast sky over low green-brown moor hills */
export const greySky = () => sky('#9aa6b2', '#e2e4dc', '#6f7a52');
/** the moorland sky (backdrop, 2:1): soft blue (grey = an overcast beat) fading paler to low green-brown moor hills with an
 *  ink line; the clouds are a separate layer (clouds()) so they can drift */
export function moorSky(grey = false): THREE.CanvasTexture {
  return memo('gmoorsky' + grey, false, () => {
    const W = 2048, H = 1024, [c, g] = canvas(W, H);
    const top = grey ? '#8a96a4' : '#5f9ccc', low = grey ? '#c4cac8' : '#cfe4ee', hills = '#6f7a52';
    const grad = g.createLinearGradient(0, 0, 0, H * 0.75); grad.addColorStop(0, top); grad.addColorStop(1, low);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (const [k, col] of [[0, tone(hills, 0.06)], [1, hills]] as [number, string][]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 64) g.lineTo(x, H * (0.72 + k * 0.08) - Math.sin(x * 0.004 + k * 2) * 60 - Math.sin(x * 0.011) * 25);
      g.lineTo(W, H); g.closePath(); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke();
    }
    return c;
  });
}
/** a band of drifting cartoon clouds on a clear background (wraps along u, 4:1): flat white puffs with a soft grey-blue
 *  underside and a thin warm ink rim, in the room kit's drawn manner; grey = heavier, darker rain clouds */
export function clouds(grey = false): THREE.CanvasTexture {
  return memo('gclouds' + grey, true, () => {
    const W = 2048, H = 512, [c, g] = canvas(W, H), r = rng(61);
    const body = grey ? '#d8dcdf' : '#fbfcfc', belly = grey ? '#9aa2ac' : '#d4e0ea';
    g.clearRect(0, 0, W, H);
    for (let k = 0; k < 6; k++) {
      const cx = (k + 0.2 + r() * 0.6) * W / 6, cy = H * (0.3 + r() * 0.4), s = 46 + r() * 30, n = 4 + Math.floor(r() * 3);
      const puffs = Array.from({length: n}, (_, j) => [cx + (j - (n - 1) / 2) * s * 0.9, cy - Math.sin((j + 0.5) / n * Math.PI) * s * 0.7, s * (0.8 + r() * 0.5)] as [number, number, number]);
      for (const wrap of [-W, 0, W]) {   // drawn three times so a cloud crossing the seam wraps cleanly
        g.save(); g.translate(wrap, 0);
        g.beginPath(); for (const [x, y, rr] of puffs) { g.moveTo(x + rr, y); g.arc(x, y, rr, 0, 7); }
        g.rect(puffs[0][0], cy - s * 0.2, puffs[n - 1][0] - puffs[0][0], s * 0.6);
        g.strokeStyle = 'rgba(42,29,24,.55)'; g.lineWidth = 6; g.stroke(); g.fillStyle = body; g.fill();
        g.save(); g.clip(); g.fillStyle = belly; g.fillRect(puffs[0][0] - s * 2, cy + s * 0.05, (n + 3) * s, s * 2); g.restore();
        g.restore();
      }
    }
    return c;
  });
}
/** a surveyor's map: the bog as a dark blot, the road line across it, a compass rose; no readable words */
export function mapSheet(): THREE.CanvasTexture {
  return memo('gmap', false, () => {
    const W = 768, H = 512, [c, g] = canvas(W, H), r = rng(59);
    g.fillStyle = '#efe2bc'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(150,110,60,.07)'; g.beginPath(); g.arc(r() * W, r() * H, 30 + r() * 60, 0, 7); g.fill(); }
    g.fillStyle = '#6a5a3a'; g.beginPath(); g.ellipse(W * 0.5, H * 0.52, W * 0.26, H * 0.26, 0.2, 0, 7); g.fill();   // the bog
    for (let k = 0; k < 40; k++) line(g, W * 0.3 + r() * W * 0.4, H * 0.35 + r() * H * 0.34, W * 0.3 + r() * W * 0.4 + 12, H * 0.35 + r() * H * 0.34, 3, 'rgba(40,30,20,.5)');
    g.setLineDash([18, 12]); line(g, 40, H * 0.55, W - 40, H * 0.48, 9, '#8a2a22'); g.setLineDash([]);   // the road line
    for (const [x, y] of [[90, 120], [640, 400], [600, 110]]) { g.fillStyle = '#4a6a3a'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.strokeStyle = RINK; g.lineWidth = 3; g.stroke(); }
    const cx = 110, cy = 420;   // compass rose
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.fillStyle = i % 2 ? '#2a1d18' : '#8a2a22'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - 0.3) * 14, cy + Math.sin(a - 0.3) * 14); g.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52); g.closePath(); g.fill(); }
    g.strokeStyle = RINK; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12);
    return c;
  });
}
