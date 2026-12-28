// India kit painters (2026-12-10): canvas textures for the cane office chair and the concrete grounds and walls of a
// 1950s-built Indian city (and the airport apron). Same manner as the room kit: drawn patterns with brown ink lines.
import * as THREE from 'three';
import {canvas, memo, rng, tone, RINK} from '../room/paint';

/** HERO (2026-12-11, the reference Shorts study proposal 7): oiled teak with its grain running along the bar, for the chair the
 *  camera shows in macro */
export function teakGrain(): THREE.CanvasTexture {
  return memo('india-teak-grain', true, () => {
    const S = 256, [c, g] = canvas(S, S), r = rng(5);
    g.fillStyle = '#93542a'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 46; k++) {
      const x0 = r() * S, a = 2 + r() * 7, ph = r() * 6, dark = r() < 0.55;
      g.strokeStyle = dark ? `rgba(70,34,14,${0.25 + r() * 0.4})` : `rgba(196,128,70,${0.2 + r() * 0.3})`; g.lineWidth = 1 + r() * 3;
      g.beginPath(); for (let y = 0; y <= S; y += 8) g.lineTo(x0 + a * Math.sin(y / 40 + ph), y); g.stroke();
    }
    for (let k = 0; k < 5; k++) { const cx = r() * S, cy = r() * S; g.strokeStyle = 'rgba(64,30,12,.45)'; g.lineWidth = 1.5;
      for (let j = 1; j < 4; j++) { g.beginPath(); g.ellipse(cx, cy, 3 * j, 9 * j, 0, 0, Math.PI * 2); g.stroke(); } }
    return c;
  });
}
/** woven cane (the chairs' seat and back): golden strands in the open six-way weave with small dark holes; seamless,
 *  one tile = about 0.12 m (repeat it with tiled()) */
export function cane(torn = false): THREE.CanvasTexture {
  return memo('india-cane' + torn, !torn, () => {
    const S = 256, [c, g] = canvas(S, S), r = rng(11);
    g.fillStyle = '#d6ae62'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#4a2e18';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cx = 16 + x * 32, cy = 16 + y * 32; g.beginPath();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; g.lineTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7); }
      g.closePath(); g.fill();
    }
    const strand = (x0: number, y0: number, x1: number, y1: number, col: string, w: number) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    for (let k = 0; k <= 8; k++) {
      strand(0, k * 32, S, k * 32, '#e8c47a', 6); strand(k * 32, 0, k * 32, S, '#e2bc70', 6);
      strand(0, k * 32, S, k * 32, 'rgba(90,58,30,.35)', 1.2); strand(k * 32, 0, k * 32, S, 'rgba(90,58,30,.35)', 1.2);
    }
    for (let k = -8; k <= 16; k++) {
      strand(k * 32, 0, k * 32 + S, S, 'rgba(240,210,140,.8)', 3.5); strand(k * 32, S, k * 32 + S, 0, 'rgba(240,210,140,.8)', 3.5);
    }
    for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(110,70,30,${r() * 0.18})`; g.fillRect(r() * S, r() * S, 2, 2); }
    if (torn) {   // a ragged hole through the middle with broken strand ends
      g.fillStyle = '#2a1a10'; g.beginPath();
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, rr = 70 + r() * 26; g.lineTo(S / 2 + Math.cos(a) * rr, S / 2 + Math.sin(a) * rr * 0.8); }
      g.closePath(); g.fill();
      for (let k = 0; k < 18; k++) { const a = r() * Math.PI * 2, x = S / 2 + Math.cos(a) * 82, y = S / 2 + Math.sin(a) * 66;
        strand(x, y, x - Math.cos(a) * (12 + r() * 16), y - Math.sin(a) * (12 + r() * 16), '#e2bc70', 4); }
    }
    return c;
  });
}

/** poured concrete slabs (yard, quay, airport apron): grey with speckle, stains and dark joints every metre; one tile
 *  = 2 x 2 m. `tone` = the slab colour */
export function slabs(tone = '#b8b2a6'): THREE.CanvasTexture {
  return memo('india-slabs' + tone, true, () => {
    const S = 512, [c, g] = canvas(S, S), r = rng(5);
    g.fillStyle = tone; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,30,20'},${r() * 0.08})`; const s = 1 + r() * 4; g.fillRect(r() * S, r() * S, s, s); }
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(60,50,40,${0.04 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = RINK; g.globalAlpha = 0.55; g.lineWidth = 3;
    for (const v of [0, S / 2]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, S); g.stroke(); g.beginPath(); g.moveTo(0, v); g.lineTo(S, v); g.stroke(); }
    g.globalAlpha = 1;
    return c;
  });
}

/** the flag of India: saffron, white and green bands with the navy 24-spoke wheel in the middle (3:2) */
export function tricolour(): THREE.CanvasTexture {
  return memo('india-flag', false, () => {
    const W = 300, H = 200, [c, g] = canvas(W, H);
    ([['#ff9933', 0], ['#ffffff', 1], ['#138808', 2]] as [string, number][]).forEach(([col, i]) => { g.fillStyle = col; g.fillRect(0, i * H / 3, W, H / 3 + 1); });
    const cx = W / 2, cy = H / 2, r = H / 6 - 4;
    g.strokeStyle = '#000080'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 1.6; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
    g.fillStyle = '#000080'; g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
    return c;
  });
}

/** a patch where the wall paint has worn off and the brick shows (2026-12-11, worn storerooms and sheds): a ragged hole
 *  with a pale plaster rim, bricks in mortar inside, transparent outside the rim (aspect 1.6, use alphaTest) */
export function brickPeel(seed = 1): THREE.CanvasTexture {
  return memo('india-peel' + seed, false, () => {
    const W = 320, H = 200, [c, g] = canvas(W, H), r = rng(seed * 13 + 1), n = 22;
    const pts: [number, number][] = Array.from({length: n}, (_, k) => {
      const a = (k / n) * Math.PI * 2, rr = 0.6 + r() * 0.4;
      return [W / 2 + Math.cos(a) * (W / 2 - 16) * rr, H / 2 + Math.sin(a) * (H / 2 - 14) * rr];
    });
    const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#efe6d2'; g.stroke();
    g.save(); path(); g.clip();
    g.fillStyle = '#c9b8a0'; g.fillRect(0, 0, W, H);
    for (let row = 0, y = 0; y < H; y += 26, row++) for (let x = -(row % 2) * 32; x < W; x += 64) {
      g.fillStyle = tone('#a8563a', (r() - 0.5) * 0.12); g.fillRect(x + 3, y + 3, 58, 20);
    }
    g.restore();
    path(); g.lineWidth = 4; g.strokeStyle = RINK; g.stroke();
    return c;
  });
}

/** a blueprint of a building front (the architect's office walls): white lines on blue - a raw-concrete block with a
 *  sunshade grid, a ground line, dimension marks and a title box; aspect 4:3 */
export function blueprint(title: string, seed = 1): THREE.CanvasTexture {
  return memo('india-blueprint' + title + seed, false, () => {
    const W = 480, H = 360, [c, g] = canvas(W, H), r = rng(seed * 7 + 5), ln = 'rgba(236,244,255,.92)';
    g.fillStyle = '#2a5a9a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(236,244,255,.12)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = ln; g.lineWidth = 3;
    const x0 = 50, x1 = W - 50, y0 = 70 + r() * 20, y1 = H - 90, cols = 6 + Math.floor(r() * 4), rows = 3;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.lineWidth = 2;
    for (let i = 1; i < cols; i++) { const x = x0 + ((x1 - x0) * i) / cols; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1 - 50); g.stroke(); }
    for (let j = 1; j <= rows; j++) { const y = y0 + ((y1 - 50 - y0) * j) / rows; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    g.strokeRect(W / 2 - 22, y1 - 46, 44, 46);
    g.lineWidth = 3; g.beginPath(); g.moveTo(20, y1); g.lineTo(W - 20, y1); g.stroke();
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y1 + 22); g.lineTo(x1, y1 + 22); g.stroke();
    for (const x of [x0, x1]) { g.beginPath(); g.moveTo(x, y1 + 14); g.lineTo(x, y1 + 30); g.stroke(); }
    g.fillStyle = ln; g.font = '700 22px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(title, W / 2, 34);
    g.strokeRect(W - 150, H - 46, 130, 32);
    g.lineWidth = 6; g.strokeStyle = RINK; g.strokeRect(3, 3, W - 6, H - 6);
    return c;
  });
}

/** a painted portrait of an elderly official for an office wall, drawn like the cast (round head, round glasses, grey
 *  hair, white moustache, a dark closed-collar coat) on a warm studio ground; a made-up face, no real person; aspect
 *  0.78. (The room kit's 'portrait' art is a faceless silhouette: with a garland it read as a blank placeholder.) */
export function elderPortrait(): THREE.CanvasTexture {
  return memo('india-elder', false, () => {
    const W = 400, H = 512, [c, g] = canvas(W, H), cx = W / 2, cy = H * 0.4, R = W * 0.25;
    const bg = g.createRadialGradient(cx, cy, 20, cx, cy, H * 0.7); bg.addColorStop(0, '#e2d2a8'); bg.addColorStop(1, '#9a8458'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const ink = (fill: string, lw: number, path: () => void) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = RINK; g.lineJoin = 'round'; g.stroke(); };
    ink('#34343e', 6, () => { g.moveTo(cx - W * 0.42, H); g.quadraticCurveTo(cx - W * 0.4, H * 0.68, cx, H * 0.66); g.quadraticCurveTo(cx + W * 0.4, H * 0.68, cx + W * 0.42, H); g.closePath(); });
    ink('#4a4a56', 4, () => g.rect(cx - W * 0.08, H * 0.64, W * 0.16, H * 0.05));
    for (const y of [0.76, 0.84, 0.92]) ink('#c9a24a', 2, () => g.arc(cx, H * y, 6, 0, 7));
    for (const sd of [-1, 1]) ink('#e2bf94', 5, () => g.arc(cx + sd * R * 0.98, cy + 6, R * 0.2, 0, 7));
    ink('#e8c8a0', 6, () => g.arc(cx, cy, R, 0, 7));
    ink('#d4d4d8', 5, () => { g.moveTo(cx - R * 1.02, cy - R * 0.05); g.quadraticCurveTo(cx - R * 1.05, cy - R * 1.1, cx, cy - R * 1.04); g.quadraticCurveTo(cx + R * 1.05, cy - R * 1.1, cx + R * 1.02, cy - R * 0.05); g.quadraticCurveTo(cx + R * 0.7, cy - R * 0.62, cx, cy - R * 0.6); g.quadraticCurveTo(cx - R * 0.7, cy - R * 0.62, cx - R * 1.02, cy - R * 0.05); });
    g.lineWidth = 4; g.strokeStyle = RINK;
    for (const sd of [-1, 1]) { g.beginPath(); g.arc(cx + sd * R * 0.36, cy + R * 0.02, R * 0.24, 0, 7); g.stroke(); g.fillStyle = RINK; g.beginPath(); g.arc(cx + sd * R * 0.36, cy + R * 0.04, 6, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(cx - R * 0.12, cy); g.lineTo(cx + R * 0.12, cy); g.stroke();
    ink('#f2f0ea', 4, () => { g.moveTo(cx - R * 0.42, cy + R * 0.5); g.quadraticCurveTo(cx, cy + R * 0.28, cx + R * 0.42, cy + R * 0.5); g.quadraticCurveTo(cx, cy + R * 0.44, cx - R * 0.42, cy + R * 0.5); });
    g.beginPath(); g.moveTo(cx - R * 0.16, cy + R * 0.68); g.quadraticCurveTo(cx, cy + R * 0.74, cx + R * 0.16, cy + R * 0.68); g.stroke();
    g.lineWidth = 10; g.strokeStyle = RINK; g.strokeRect(5, 5, W - 10, H - 10);
    return c;
  });
}

// ---------------------------------------------------------------- the ship's hull (2026-12-11, 18_chandigarh v2 stills
// review: "more than half the frame is a flat blue ship hull with only two portholes")

/** welded steel hull plates: plates 2 m x 1 m in a slightly different tone each, dark seams with a row of rivet heads
 *  along them, faint rust runs down from the seams; one tile = 4 m wide x 2 m tall (repeat) */
export function hullPlates(col = '#2a3a5a'): THREE.CanvasTexture {
  return memo('india-hull' + col, true, () => {
    const W = 512, H = 256, PW = 256, PH = 128, [c, g] = canvas(W, H), r = rng(17);
    for (let y = 0; y < H; y += PH) for (let x = 0; x < W; x += PW) { g.fillStyle = tone(col, (r() - 0.5) * 0.1); g.fillRect(x, y, PW, PH); }
    for (let k = 0; k < 14; k++) {   // rust runs: from a seam down the plate, fading out
      const x = r() * W, y = (Math.floor(r() * 2) * PH) + 4, len = 30 + r() * 70, grad = g.createLinearGradient(0, y, 0, y + len);
      grad.addColorStop(0, 'rgba(150,72,38,.38)'); grad.addColorStop(1, 'rgba(150,72,38,0)'); g.fillStyle = grad; g.fillRect(x, y, 2 + r() * 4, len);
    }
    g.fillStyle = RINK; g.globalAlpha = 0.7;
    for (let y = 0; y <= H; y += PH) g.fillRect(0, y - 2, W, 4);
    for (let row = 0; row < 2; row++) for (let x = (row % 2) * (PW / 2); x <= W; x += PW) g.fillRect(x - 2, row * PH, 4, PH);
    g.globalAlpha = 1;
    for (let y = 0; y <= H; y += PH) for (let x = 6; x < W; x += 14) for (const dy of [-8, 8]) {   // rivet heads either side of a seam
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(x - 0.6, y + dy - 0.6, 2.4, 0, 7); g.fill();
      g.fillStyle = 'rgba(20,14,10,.45)'; g.beginPath(); g.arc(x + 0.8, y + dy + 0.8, 1.8, 0, 7); g.fill();
    }
    return c;
  });
}

/** an airliner's white skin: one tile = one 1.5 m panel, a thin grey seam along two edges and a faint row of flush
 *  rivets beside each seam (repeat it round and along the fuselage). 2026-12-11 stills review: the side of the plane
 *  behind him was "a bare white-grey wall with a single small window" */
export function skinPanels(col = '#f2efe6'): THREE.CanvasTexture {
  return memo('india-skin' + col, true, () => {
    const S = 256, [c, g] = canvas(S, S);
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    g.fillStyle = tone(col, -0.3); g.fillRect(0, 0, S, 4); g.fillRect(0, 0, 4, S);
    g.fillStyle = 'rgba(60,60,72,.22)';
    for (let k = 12; k < S; k += 16) { g.fillRect(k, 10, 3, 3); g.fillRect(10, k, 3, 3); }
    return c;
  });
}

/** a made-up airline's name painted along the fuselage in its livery colour with an ink edge, a round logo (a white
 *  bird's wing on the livery colour) before it; transparent outside the paint (aspect 8) */
export function airlineName(name: string, livery: string): THREE.CanvasTexture {
  return memo('india-airline' + name + livery, false, () => {
    const W = 2048, H = 256, [c, g] = canvas(W, H);
    g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = RINK;
    g.fillStyle = livery; g.beginPath(); g.arc(128, 128, 108, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#f2efe6'; g.beginPath(); g.moveTo(62, 150); g.quadraticCurveTo(120, 40, 196, 74);
    g.quadraticCurveTo(140, 96, 118, 168); g.closePath(); g.fill();
    g.font = '900 176px "Archivo Black", Impact, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.lineWidth = 14; g.strokeText(name, 280, 136); g.fillStyle = livery; g.fillText(name, 280, 136);
    return c;
  });
}

/** a ship's name as painted on the hull in white, the home port under it; transparent outside the letters (aspect 4) */
export function shipName(name: string, port: string): THREE.CanvasTexture {
  return memo('india-shipname' + name + port, false, () => {
    const W = 1024, H = 256, [c, g] = canvas(W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const put = (s: string, px: number, y: number) => { g.font = `900 ${px}px "Archivo Black", Impact, sans-serif`;
      g.lineWidth = px * 0.09; g.strokeStyle = RINK; g.strokeText(s, W / 2, y); g.fillStyle = '#f2efe6'; g.fillText(s, W / 2, y); };
    put(name, 132, 92); put(port, 64, 206);
    return c;
  });
}

/** the load-line (Plimsoll) mark painted mid-ship: a ring crossed by a bar with the registry's letters either side,
 *  and the ladder of seasonal lines (TF F T S W) to its right; white, transparent ground (aspect 1.4) */
export function loadLine(): THREE.CanvasTexture {
  return memo('india-loadline', false, () => {
    const W = 560, H = 400, [c, g] = canvas(W, H), cx = 170, cy = 210, R = 110;
    const paint = (f: () => void) => { g.strokeStyle = RINK; g.lineWidth = 26; g.lineCap = 'butt'; f(); g.stroke(); g.strokeStyle = '#f2efe6'; g.lineWidth = 16; f(); g.stroke(); };
    paint(() => { g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); });
    paint(() => { g.beginPath(); g.moveTo(cx - R - 40, cy); g.lineTo(cx + R + 40, cy); });
    paint(() => { g.beginPath(); g.moveTo(cx - R - 40, cy - R - 40); g.lineTo(cx + R + 40, cy - R - 40); });
    g.font = '900 64px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = RINK;
    for (const [s, x] of [['L', cx - R * 0.62], ['R', cx + R * 0.62]] as [string, number][]) { g.strokeText(s, x, cy - 52); g.fillStyle = '#f2efe6'; g.fillText(s, x, cy - 52); }
    const lx = 400;
    paint(() => { g.beginPath(); g.moveTo(lx, 40); g.lineTo(lx, 360); });
    g.font = '900 34px "Archivo Black", Impact, sans-serif'; g.textAlign = 'left';
    (['TF', 'F', 'T', 'S', 'W'] as string[]).forEach((s, i) => { const y = 60 + i * 66;
      paint(() => { g.beginPath(); g.moveTo(lx, y); g.lineTo(lx + 90, y); });
      g.lineWidth = 5; g.strokeText(s, lx + 100, y); g.fillStyle = '#f2efe6'; g.fillText(s, lx + 100, y); });
    return c;
  });
}

/** draft marks at the bow or stern: white figures 10 cm tall every 20 cm, the whole metres with an M (top = 3M); 0.4 m
 *  wide x 1.6 m tall, transparent ground */
export function draftMarks(): THREE.CanvasTexture {
  return memo('india-draft', false, () => {
    const W = 128, H = 512, [c, g] = canvas(W, H), step = H / 8;
    g.font = '900 30px "Archivo Black", Impact, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = RINK;
    ['3M', '8', '6', '4', '2', '2M', '8', '6'].forEach((s, i) => { const y = i * step + 6; g.strokeText(s, 10, y); g.fillStyle = '#f2efe6'; g.fillText(s, 10, y); });
    return c;
  });
}

/** board-marked raw concrete for walls (the city's plain government blocks): horizontal shutter-board lines, a few
 *  rain streaks; one tile = 1 m wide x 1 m tall */
export function rawConcrete(tone = '#c4bcae'): THREE.CanvasTexture {
  return memo('india-raw' + tone, true, () => {
    const S = 256, [c, g] = canvas(S, S), r = rng(9);
    g.fillStyle = tone; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) { g.fillStyle = `rgba(40,30,20,${0.03 + r() * 0.05})`; g.fillRect(0, y, S, 32); g.fillStyle = 'rgba(42,29,24,.28)'; g.fillRect(0, y, S, 2); }
    for (let k = 0; k < 7; k++) { const x = r() * S; g.fillStyle = 'rgba(60,50,40,.08)'; g.fillRect(x, 0, 3 + r() * 6, S); }
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(40,30,20,${r() * 0.1})`; g.fillRect(r() * S, r() * S, 2, 2); }
    return c;
  });
}
