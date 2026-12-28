// heads.ts: for each frame, the camera (CAM_PATH or the CAM override) and every card person's head centre and radius
import {stage} from '@story/stage';
import {CAM_PATH} from '@story/takes';
type V3 = [number, number, number];
const frames = process.argv.slice(2).map(Number);
const ov = process.env.CAM ? JSON.parse(process.env.CAM) as {p: V3; l: V3; fov: number} : null;
const out = frames.map((f) => {
  const c = ov ?? (CAM_PATH as (rt: number) => {p: V3; l: V3; fov: number})(f / 30);
  const heads = (stage(f).people as unknown as {card?: {name: string; scale?: number; headK?: number}; p: V3; lift?: number}[])
    .filter((q) => q.card).map((q) => { const S = q.card!.scale ?? 1, HK = q.card!.headK ?? 1;
      return {name: q.card!.name, c: [q.p[0], q.p[1] + (q.lift ?? 0) + (1.155 + (HK - 1) * 0.235 * 0.85) * S, q.p[2]], r: 0.235 * S * HK}; });
  return {f, cam: {p: c.p, l: c.l, fov: c.fov}, heads};
});
console.log(JSON.stringify(out));
