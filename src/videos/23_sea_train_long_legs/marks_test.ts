// 23 marks smoke test, without a render: builds every beat's marks at every nth frame (N, default 10) with a stand-in
// canvas, so a mark that throws is found before a render. It proves nothing about how a mark looks. From the clip23 folder:
//   N=10 VIDEO=23_sea_train_long_legs npx tsx --tsconfig src/videos/23_sea_train_long_legs/tsconfig.json src/videos/23_sea_train_long_legs/marks_test.ts
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const ctx: unknown = new Proxy({measureText: (s: string) => ({width: s.length * 70}), getImageData: (_x: number, _y: number, w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h}),
  createImageData: (w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h}),
  createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}})} as Record<string, unknown>, {get: (o, k: string) => (k in o ? o[k] : () => undefined), set: () => true});
async function main() {
  console.error = () => undefined;   // React's notes about mesh and group not being HTML
  const {WorldMarks} = await import('./set'), {TOTAL, beatAt} = await import('./stage'), {camAt} = await import('../../engine/camera/camera');
  // only now: the engine's look paints its own textures at import when there is a document
  (globalThis as Record<string, unknown>).document = {createElement: () => ({getContext: () => ctx, width: 1, height: 1, style: {}}), createElementNS: () => ({style: {}}), fonts: {load: async () => []}};
  const step = Math.max(1, Number(process.env.N ?? 10)), bad: string[] = []; let n = 0;
  for (let f = 0; f < TOTAL; f += step) { n++; try { const cam = camAt(f / 30).p; renderToStaticMarkup(React.createElement(React.Fragment, null, React.createElement(WorldMarks, {f}), beatAt(f).marks(f, cam))); } catch (e) { bad.push(`f${f}: ${(e as Error).message}`); } }
  console.log(`MARKS: ${bad.length ? 'FAIL' : 'PASS'}  ${n} frames, ${bad.length} threw`); bad.slice(0, 12).forEach((b) => console.log('  ' + b));
}
void main();
