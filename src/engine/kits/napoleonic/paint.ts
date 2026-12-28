// Napoleonic kit painters (2026-12-13, first used by 20_napoleon_bridge_bluff): ink-free canvas textures in the SURFACES
// v11 manner (kit-docs 25: tone steps, no dark rims; only people and story props carry a line).
//   river     the Danube in autumn sun: deep bright blue, paler streaks along the flow (u), small curl marks, 2 m tile
//   skyline   the far city as one cut-out strip (4:1, transparent): pastel houses with red roofs, two spires and a green
//             dome in the middle, hazed toward the sky so it sits far away
//   chevrons  the Austrian black and yellow chevron stripes of a sentry box, 1 m tile
//   sentence  the court's sentence paper (cream, a title, ruled lines of script, two signatures; the red seal is a 3D disc)
import * as THREE from 'three';
import {canvas, memo, rng, tone} from '../room/paint';

const PPM = 256;
type G = CanvasRenderingContext2D;

/** the river: broad blue with paler streaks along u and small white curl marks (tile it along the flow) */
export function river(col = '#2b8bd6'): THREE.CanvasTexture {
  return memo('nriver' + col, true, () => {
    const W = 2 * PPM, [c, g] = canvas(W, W), r = rng(71);
    g.fillStyle = col; g.fillRect(0, 0, W, W);
    g.save(); g.filter = 'blur(10px)';
    for (let k = 0; k < 22; k++) {   // broad patches: lighter and deeper water
      const x = r() * W, y = r() * W, rx = 60 + r() * 120, ry = 10 + r() * 22;
      for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { g.fillStyle = r() < 0.5 ? 'rgba(150,214,255,.22)' : 'rgba(18,70,150,.18)'; g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, 0, 0, 7); g.fill(); }
    }
    g.restore();
    g.lineCap = 'round';
    for (let k = 0; k < 60; k++) {   // paler streaks running with the flow
      const x = r() * W, y = r() * W, len = 30 + r() * 90; g.strokeStyle = `rgba(206,236,255,${0.18 + r() * 0.2})`; g.lineWidth = 2 + r() * 3;
      for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + len / 2, y + oy - 4, x + ox + len, y + oy); g.stroke(); }
    }
    for (let k = 0; k < 26; k++) {   // curl marks: a short white hook with a blue shadow under it
      const x = r() * W, y = r() * W, s = 8 + r() * 8;
      for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) {
        g.strokeStyle = 'rgba(20,80,160,.25)'; g.lineWidth = 3; g.beginPath(); g.arc(x + ox, y + oy + 3, s, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        g.strokeStyle = 'rgba(250,253,255,.75)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x + ox, y + oy, s, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      }
    }
    return c;
  });
}

/** the far city: a strip of pastel houses with red roofs, two spires and a green dome, hazed toward `haze` */
export function skyline(haze = '#b8d4ec', hazeK = 0.3): THREE.CanvasTexture {
  return memo('nsky' + haze + hazeK, false, () => {
    const W = 2048, H = 512, [c, g] = canvas(W, H), r = rng(19), base = H - 8;
    const walls = ['#f2e2b8', '#f4d0b0', '#e8e4d8', '#f6d8a0', '#e0c8b0', '#f2ecd8'], roofs = ['#c8442a', '#b83a26', '#d0582e', '#a8362a'];
    // the dome and spires first (behind the house row)
    const dome = (x: number, w: number, h0: number) => {
      g.fillStyle = '#efe6d2'; g.fillRect(x - w * 0.55, base - h0, w * 1.1, h0);   // the drum and church below it
      g.fillStyle = '#4aa878'; g.beginPath(); g.ellipse(x, base - h0, w * 0.5, w * 0.62, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#7ccaa0'; g.beginPath(); g.ellipse(x - w * 0.14, base - h0 - w * 0.2, w * 0.12, w * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#4aa878'; g.fillRect(x - w * 0.07, base - h0 - w * 0.86, w * 0.14, w * 0.26);   // the lantern
      g.beginPath(); g.moveTo(x - w * 0.05, base - h0 - w * 0.86); g.lineTo(x, base - h0 - w * 1.1); g.lineTo(x + w * 0.05, base - h0 - w * 0.86); g.fill();
      for (let k = -2; k <= 2; k++) { g.fillStyle = '#7a6a58'; g.fillRect(x + k * w * 0.18 - 4, base - h0 + 24, 8, 40); }
    };
    const spire = (x: number, w: number, h0: number, top: string) => {
      g.fillStyle = '#ece0c8'; g.fillRect(x - w / 2, base - h0, w, h0);
      g.fillStyle = top; g.beginPath(); g.moveTo(x - w * 0.6, base - h0); g.lineTo(x, base - h0 - w * 3.4); g.lineTo(x + w * 0.6, base - h0); g.fill();
      g.fillStyle = '#6a5a4a'; g.fillRect(x - 5, base - h0 + 20, 10, 24);
    };
    dome(W * 0.5, 190, 150); spire(W * 0.31, 46, 210, '#3a8a6a'); spire(W * 0.7, 40, 180, '#8a3a2a');
    // the house row: walls with windows, red roofs, a chimney now and then
    let x = 0;
    while (x < W) {
      const w = 60 + r() * 90, h0 = 60 + r() * 70, wall = walls[Math.floor(r() * walls.length)], roof = roofs[Math.floor(r() * roofs.length)];
      g.fillStyle = wall; g.fillRect(x, base - h0, w, h0);
      g.fillStyle = 'rgba(90,70,60,.55)';
      for (let yy = base - h0 + 14; yy < base - 18; yy += 22) for (let xx = x + 10; xx < x + w - 12; xx += 18) g.fillRect(xx, yy, 7, 11);
      g.fillStyle = roof; g.beginPath(); g.moveTo(x - 4, base - h0); g.lineTo(x + w * 0.5, base - h0 - 26 - r() * 30); g.lineTo(x + w + 4, base - h0); g.fill();
      if (r() < 0.4) { g.fillStyle = tone(roof, -0.12); g.fillRect(x + w * 0.7, base - h0 - 34, 10, 22); }
      x += w + 2;
    }
    g.fillStyle = '#6f9a4a'; g.fillRect(0, base, W, 8);   // the bank under the town
    // haze: pull every painted pixel toward the sky colour so the town sits far away
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = haze; g.globalAlpha = hazeK; g.fillRect(0, 0, W, H);
    return c;
  });
}

/** black and yellow chevrons (the Habsburg colours) on 1 m: stripes 0.2 m wide at 45 degrees */
export function chevrons(): THREE.CanvasTexture {
  return memo('nchev', true, () => {
    const W = PPM, [c, g] = canvas(W, W);
    g.fillStyle = '#f0c028'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#24201f';
    for (let k = -4; k < 6; k++) { const x = k * W * 0.4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + W * 0.2, 0); g.lineTo(x + W * 0.2 + W, W); g.lineTo(x + W, W); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, W, W * 0.5);   // a little wear
    return c;
  });
}

/** the sentence paper (portrait, 0.75 aspect): title, ruled script, two signatures; leaves room for the seal lower right */
export function sentence(): THREE.CanvasTexture {
  return memo('nsentence', false, () => {
    const W = 600, H = 800, [c, g] = canvas(W, H), r = rng(5);
    g.fillStyle = '#f4ead2'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(160,120,60,.10)'; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(r() * W, r() * H, 60 + r() * 90, 40 + r() * 60, 0, 0, 7); g.fill(); }
    g.fillStyle = '#2a1d18'; g.textAlign = 'center'; g.font = 'bold 74px Georgia, serif'; g.fillText('SENTENCE', W / 2, 120);
    g.font = 'bold 50px Georgia, serif'; g.fillStyle = '#8a1a14'; g.fillText('DEATH', W / 2, 200);
    g.strokeStyle = '#2a1d18'; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 230); g.lineTo(W - 80, 230); g.stroke();
    g.strokeStyle = 'rgba(42,29,24,.75)'; g.lineWidth = 4; g.lineCap = 'round';
    for (let y = 290; y < 560; y += 40) {   // lines of script: wavy strokes in short words
      let x = 70; while (x < W - 90) { const w = 30 + r() * 70; g.beginPath(); g.moveTo(x, y); for (let u = 0; u <= w; u += 8) g.lineTo(x + u, y + Math.sin(u * 0.5 + x) * 4); g.stroke(); x += w + 16; }
    }
    for (const [x0, y0] of [[80, 650], [80, 720]] as [number, number][]) {   // two signatures
      g.beginPath(); g.moveTo(x0, y0); for (let u = 0; u < 200; u += 6) g.lineTo(x0 + u, y0 + Math.sin(u * 0.15) * 12 - u * 0.05); g.stroke();
    }
    return c;
  });
}

// ---------------------------------------------------------------- v13 (kit-docs 29 Parts 3 and 4)
const mixHex = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
/** SKY v13 (kit-docs 29 Part 4): the whole sky baked into one 4096 x 1024 texture for a dome (SphereGeometry, theta 0 to
 *  90 + BELOW degrees, so the horizon sits at 86 % of the height): a deep gradient and 16 soft three-tone clouds, no two
 *  alike (cream lit top, warm mid, cool blue-grey base melting into the sky; edge blur, no outline). sunPhi = the sun's
 *  dome azimuth (SphereGeometry phi: direction (-cos phi, sin phi) in x, z); every cloud is lit from that side. */
export const SKY13_BELOW = 14.7;
// (painted about 15 % less saturated than the reference's screen values: the grade adds that back)
export const SKY13 = {top: '#506a8c', high: '#5f7b9c', low: '#88a6c4', horizon: '#a2bbd0', band: '#c4cfd6',
  lit: '#f8f0df', mid: '#cdc7b8', shade: '#8a9bb0'};   // lit a step over the reference's #e3dcca (the grade takes it back)
export function paintedSky(sunPhi: number, views: number[] = [90, 270], seed = 13): THREE.CanvasTexture {
  return memo('nsky13' + sunPhi.toFixed(3) + views.join() + seed, false, () => {
    const W = 4096, H = 1024, [c, g] = canvas(W, H), r = rng(seed), span = 90 + SKY13_BELOW;
    const row = (el: number) => (90 - el) / span * H;   // elevation (degrees) -> canvas row
    const pxDeg = W / 360;
    const gr = g.createLinearGradient(0, 0, 0, H);
    const S = SKY13;
    for (const [el, col] of [[90, S.top], [32, S.high], [12, S.low], [0, S.horizon], [-3, S.band], [-SKY13_BELOW, S.band]] as [number, string][]) gr.addColorStop(row(el) / H, col);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // the clouds: [azimuth degrees, base elevation, width degrees, flatness (height / width), horizon mix]
    const list: [number, number, number, number, number][] = [];
    // three bands (high, middle, low), the low ones flatter and hazed toward the horizon; about 40 % of the band from
    // the horizon to 30 degrees covered, with a clear gap between neighbours
    // a shot sees about 22 degrees of sky, so the clouds stand where the story's shots look (views: dome azimuths, the
    // sample's two looks along the bridge), seven to a view: two high, three middle, two low and flat; three more round
    for (const v of views) {
      for (const [k, dx] of [[0, -9], [1, 8]] as [number, number][]) list.push([v + dx + (r() - 0.5) * 4, 18 + k * 3 + r() * 5, 10 + r() * 4, 0.3 + r() * 0.08, 0]);
      for (const dx of [-14, 0, 13]) list.push([v + dx + (r() - 0.5) * 5, 9 + r() * 5, 6.5 + r() * 4, 0.34 + r() * 0.1, 0.12]);
      for (const dx of [-7, 9]) list.push([v + dx + (r() - 0.5) * 5, 2.6 + r() * 2.2, 6 + r() * 3, 0.22 + r() * 0.05, 0.35]);
    }
    for (let i = 0; i < 3; i++) list.push([views[0] + 60 + i * 80 + r() * 20, 14 + r() * 10, 14 + r() * 6, 0.3 + r() * 0.08, 0.05]);
    for (const [az, el, wd, fl, hk] of list) {
      const cw = Math.round(wd * pxDeg), ch = Math.round(cw * fl * 1.9) + 16, [cc, cg] = canvas(cw + 40, ch + 30);
      const base = ch + 4, x0 = 20;
      // seeded silhouette: a flat base, 4-7 circles of mixed radius standing on it, one or two long wisps off one end
      const n = 4 + Math.floor(r() * 4), circ: [number, number, number][] = [];
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, rr = cw * (0.09 + r() * 0.09) * (1 - Math.abs(u - 0.45) * 0.9);
        circ.push([x0 + u * cw * 0.86 + cw * 0.04, base - rr * (0.45 + r() * 0.4), Math.max(rr, 6)]); }
      const wisps: [number, number, number, number][] = [];
      for (let k = 0; k < 1 + (r() < 0.5 ? 1 : 0); k++) { const ww = cw * (0.22 + r() * 0.12); wisps.push([x0 + cw * (0.92 + k * 0.05), base - 6 - k * 9, ww / 2, ww / 12]); }
      const sil = (grow = 0, dx = 0, dy = 0, k = 1) => { cg.beginPath();
        for (const [x, y, rr] of circ) { cg.moveTo(x + dx + rr * k + grow, y + dy); cg.arc(x + dx, y + dy, rr * k + grow, 0, Math.PI * 2); }
        for (const [x, y, a, b] of wisps) { cg.moveTo(x + dx + a, y + dy); cg.ellipse(x + dx, y + dy, a, b, 0, 0, Math.PI * 2); } };
      // the sun's side of this cloud on the canvas (+x on the canvas is screen-left from inside the dome)
      let d = sunPhi - (az * Math.PI / 180); d = Math.atan2(Math.sin(d), Math.cos(d));
      const sx = Math.sin(d) * 0.8, sy = -0.6, sl = Math.hypot(sx, sy), ux = sx / sl, uy = sy / sl;
      const hz = (col: string) => mixHex(col, S.horizon, hk);
      cg.save(); cg.beginPath(); cg.rect(0, 0, cw + 40, base); cg.clip();   // the flat base
      sil(); cg.fillStyle = hz(S.shade); cg.fill();
      cg.save(); sil(); cg.clip();
      // the three tones: cool shade over the whole shape, the mid tone shifted up and toward the sun so the cool base
      // stays as a band along the bottom and the far side, the cream lit tone smaller and further toward the sun
      const top = Math.min(...circ.map((q) => q[1] - q[2])), hC = base - top;
      sil(0, ux * hC * 0.1, -hC * 0.2, 0.96); cg.fillStyle = hz(S.mid); cg.fill();
      sil(0, ux * hC * 0.2, -hC * 0.36, 0.86); cg.fillStyle = hz(S.lit); cg.fill();
      cg.restore(); cg.restore();
      // stamp it, blurred (about 8 px on screen at the sample's lens), wrapping round the seam
      const cx = az / 360 * W, cy = row(el);   // canvas u = the dome's phi
      g.save(); g.filter = 'blur(0.7px)';
      for (const ox of [-W, 0, W]) g.drawImage(cc, cx - cw / 2 + ox - x0, cy - base);
      g.restore();
    }
    return c;
  });
}

/** HAZE v13 (kit-docs 29 Part 3): the far city in air - two distance bands mixed toward the horizon colour (back 70 %,
 *  front 58 %), every wall and roof with a lit and a shade side (lit from the screen `sun` side: 1 right, -1 left), windows
 *  only 10 % darker than their wall, no near-black anywhere, and a soft (blurred) top edge. */
export function skyline13(horizon = '#b0bfcd', sun = 1): THREE.CanvasTexture {
  return memo('nsky13line' + horizon + sun, false, () => {
    const W = 2048, H = 512, [c, g] = canvas(W, H), r = rng(19), base = H - 8;
    const back = (col: string) => mixHex(col, horizon, 0.7), front = (col: string) => mixHex(col, horizon, 0.58);
    const lit = (col: string) => mixHex(col, '#fff4e0', 0.12), shade = (col: string) => mixHex(col, '#5a6a88', 0.22);
    /** a box seen a little from the side: the main face, and a side strip on the shade side */
    const box = (x: number, w: number, h0: number, col: string, f: (c: string) => string) => {
      g.fillStyle = f(lit(col)); g.fillRect(x, base - h0, w, h0);
      const sw = w * 0.18; g.fillStyle = f(shade(col)); g.fillRect(sun > 0 ? x : x + w - sw, base - h0, sw, h0);
    };
    const roof = (x: number, w: number, y: number, h: number, col: string, f: (c: string) => string) => {
      const mid = x + w * 0.5;
      g.fillStyle = f(lit(col)); g.beginPath(); g.moveTo(mid, y - h); g.lineTo(sun > 0 ? x + w + 4 : x - 4, y); g.lineTo(mid, y); g.fill();
      g.fillStyle = f(shade(col)); g.beginPath(); g.moveTo(mid, y - h); g.lineTo(sun > 0 ? x - 4 : x + w + 4, y); g.lineTo(mid, y); g.fill();
    };
    // the back band: the dome church and two spires
    const dome = (x: number, w: number, h0: number) => {
      box(x - w * 0.55, w * 1.1, h0, '#efe6d2', back);
      g.fillStyle = back(lit('#6aa88a')); g.beginPath(); g.ellipse(x, base - h0, w * 0.5, w * 0.62, 0, Math.PI, 0); g.fill();
      g.fillStyle = back(shade('#6aa88a')); g.beginPath(); g.ellipse(x, base - h0, w * 0.5, w * 0.62, 0, Math.PI, 0); g.ellipse(x + sun * w * 0.2, base - h0, w * 0.42, w * 0.6, 0, 0, Math.PI, true); g.fill('evenodd');
      g.fillStyle = back('#6aa88a'); g.fillRect(x - w * 0.07, base - h0 - w * 0.86, w * 0.14, w * 0.26);
    };
    const spire = (x: number, w: number, h0: number, top: string) => {
      box(x - w / 2, w, h0, '#ece0c8', back);
      g.fillStyle = back(lit(top)); g.beginPath(); g.moveTo(x - w * 0.6, base - h0); g.lineTo(x, base - h0 - w * 3.4); g.lineTo(x + w * 0.6, base - h0); g.fill();
      g.fillStyle = back(shade(top)); g.beginPath(); g.moveTo(sun > 0 ? x - w * 0.6 : x + w * 0.6, base - h0); g.lineTo(x, base - h0 - w * 3.4); g.lineTo(x, base - h0); g.fill();
    };
    dome(W * 0.5, 190, 150); spire(W * 0.31, 46, 210, '#5a8a74'); spire(W * 0.7, 40, 180, '#8a5a4a');
    // the front band: the house row (muted walls and roofs, windows 10 % darker than the wall)
    const walls = ['#e8dcc0', '#e8d0bc', '#e0dcd2', '#ead8b4', '#dccbb8', '#e6e0d0'], roofs = ['#b06a56', '#a8645a', '#b87a62', '#9a6058'];
    let x = 0;
    while (x < W) {
      const w = 60 + r() * 90, h0 = 60 + r() * 70, wall = walls[Math.floor(r() * walls.length)], rf = roofs[Math.floor(r() * roofs.length)];
      box(x, w, h0, wall, front);
      g.fillStyle = front(mixHex(lit(wall), '#000000', 0.1));
      for (let yy = base - h0 + 14; yy < base - 18; yy += 22) for (let xx = x + 10; xx < x + w - 12; xx += 18) g.fillRect(xx, yy, 7, 11);
      roof(x, w, base - h0, 26 + r() * 30, rf, front);
      x += w + 2;
    }
    g.fillStyle = front('#7a9a5a'); g.fillRect(0, base, W, 8);
    // soften: the whole strip through a small blur (the hard aliased steps against the sky go)
    const [c2, g2] = canvas(W, H); g2.filter = 'blur(2px)'; g2.drawImage(c, 0, 0);
    return c2;
  });
}
