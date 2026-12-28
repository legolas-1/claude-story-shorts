// ENGINE stick/util (from the rebuild study, kit-docs 36/37): easing, key tracks, cached canvas textures and materials.
import * as THREE from 'three';
export type V3 = [number, number, number];
export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sm = (u: number) => { u = cl(u); return u * u * (3 - 2 * u); };
/** 0 before a, 1 after b, smooth between */
export const ramp = (t: number, a: number, b: number) => sm((t - a) / Math.max(1e-6, b - a));
export const lin = (t: number, a: number, b: number) => cl((t - a) / Math.max(1e-6, b - a));
export const v3lerp = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export type Ease = 'io' | 'lin' | 'out' | 'in';
export const ease = (e: Ease | undefined, u: number) => { u = cl(u); return e === 'lin' ? u : e === 'out' ? 1 - (1 - u) * (1 - u) : e === 'in' ? u * u : u * u * (3 - 2 * u); };
/** a number track: keys [t, value, ease into this key] */
export function track(t: number, keys: [number, number, Ease?][]): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb, e] = keys[i];
    return lerp(va, vb, ease(e, (t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
/** a vector track: keys [t, V3, ease] */
export function track3(t: number, keys: [number, V3, Ease?][]): V3 {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb, e] = keys[i];
    return v3lerp(va, vb, ease(e, (t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
/** deterministic noise in 0..1 */
export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const texCache = new Map<string, THREE.CanvasTexture>();
/** a cached canvas texture drawn once per key */
export function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const k = key + (repeat ? repeat.join('x') : '');
  const hit = texCache.get(k); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  texCache.set(k, t); return t;
}
const matCache = new Map<string, THREE.Material>();
/** a cached standard material by colour and roughness */
export function mat(col: string, rough = 0.75, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
  const k = `${col}|${rough}|${metal}|${JSON.stringify(Object.keys(extra))}|${extra.map ? (extra.map as THREE.Texture).uuid : ''}|${extra.emissiveMap ? (extra.emissiveMap as THREE.Texture).uuid : ''}|${extra.emissive ?? ''}|${extra.emissiveIntensity ?? ''}|${extra.transparent ?? ''}|${extra.opacity ?? ''}|${extra.side ?? ''}`;
  const hit = matCache.get(k) as THREE.MeshStandardMaterial | undefined; if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({color: col, roughness: rough, metalness: metal, ...extra}); matCache.set(k, m); return m;
}
const basicCache = new Map<string, THREE.MeshBasicMaterial>();
export function basic(col: string, opts: Partial<THREE.MeshBasicMaterialParameters> = {}): THREE.MeshBasicMaterial {
  const k = col + JSON.stringify({...opts, map: opts.map ? (opts.map as THREE.Texture).uuid : undefined});
  const hit = basicCache.get(k); if (hit) return hit;
  const m = new THREE.MeshBasicMaterial({color: col, ...opts}); basicCache.set(k, m); return m;
}
