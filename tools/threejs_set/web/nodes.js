// Blender shader nodes -> three.js TSL, evaluated live on the GPU (no baking). Coordinates are Blender's: the set's
// geometry keeps Blender axes and only its root group turns Z-up into Y-up, so Object coordinates match exactly.
// The noise is Blender's own formula (Jenkins hash, Perlin gradient, normalised fBM), so grain lands in the same place.
import * as THREE from 'three/webgpu';
import { wgslFn, float, vec2, vec3, vec4, texture, uv, attribute, positionGeometry, normalWorldGeometry, normalViewGeometry, positionWorld, positionView,
  mix, clamp, min, max, abs, sin, cos, fract, floor, pow, sqrt, select, dot, normalize, cross, sign, dFdx, dFdy, length, uniform, normalMap } from 'three/tsl';

const hashFn = wgslFn(`fn bl_rot(x: u32, k: u32) -> u32 { return (x << k) | (x >> (32u - k)); }`);
const hash3 = wgslFn(`fn bl_hash3(kx: u32, ky: u32, kz: u32) -> u32 {
  var a = 0xdeadbeefu + (3u << 2u) + 13u; var b = a; var c = a;
  c += kz; b += ky; a += kx;
  c ^= b; c -= bl_rot(b, 14u); a ^= c; a -= bl_rot(c, 11u); b ^= a; b -= bl_rot(a, 25u); c ^= b; c -= bl_rot(b, 16u);
  a ^= c; a -= bl_rot(c, 4u); b ^= a; b -= bl_rot(a, 14u); c ^= b; c -= bl_rot(b, 24u);
  return c; }`, [hashFn]);
const gradFn = wgslFn(`fn bl_grad(h0: u32, x: f32, y: f32, z: f32) -> f32 {
  let h = h0 & 15u; let u = select(y, x, h < 8u); let vt = select(z, x, h == 12u || h == 14u); let v = select(vt, y, h < 4u);
  return select(u, -u, (h & 1u) != 0u) + select(v, -v, (h & 2u) != 0u); }`);
const snoiseFn = wgslFn(`fn bl_snoise(p0: vec3f) -> f32 {
  let p = p0 - trunc(p0 / 100000.0) * 100000.0;
  let fl = floor(p); let f = p - fl; let i = vec3i(fl); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let X = bitcast<u32>(i.x); let Y = bitcast<u32>(i.y); let Z = bitcast<u32>(i.z);
  let a = mix(mix(bl_grad(bl_hash3(X, Y, Z), f.x, f.y, f.z), bl_grad(bl_hash3(X + 1u, Y, Z), f.x - 1.0, f.y, f.z), u.x),
              mix(bl_grad(bl_hash3(X, Y + 1u, Z), f.x, f.y - 1.0, f.z), bl_grad(bl_hash3(X + 1u, Y + 1u, Z), f.x - 1.0, f.y - 1.0, f.z), u.x), u.y);
  let b = mix(mix(bl_grad(bl_hash3(X, Y, Z + 1u), f.x, f.y, f.z - 1.0), bl_grad(bl_hash3(X + 1u, Y, Z + 1u), f.x - 1.0, f.y, f.z - 1.0), u.x),
              mix(bl_grad(bl_hash3(X, Y + 1u, Z + 1u), f.x, f.y - 1.0, f.z - 1.0), bl_grad(bl_hash3(X + 1u, Y + 1u, Z + 1u), f.x - 1.0, f.y - 1.0, f.z - 1.0), u.x), u.y);
  return 0.9820 * mix(a, b, u.z); }`, [hash3, gradFn]);
const fbmFn = wgslFn(`fn bl_fbm(p: vec3f, detail0: f32, rough: f32, lac: f32, norm: f32) -> f32 {
  let detail = clamp(detail0, 0.0, 15.0); let n = i32(detail); var fs = 1.0; var amp = 1.0; var maxamp = 0.0; var sum = 0.0;
  for (var i = 0; i <= n; i++) { sum += bl_snoise(fs * p) * amp; maxamp += amp; amp *= rough; fs *= lac; }
  let rmd = detail - floor(detail);
  if (rmd != 0.0) {
    let sum2 = sum + bl_snoise(fs * p) * amp;
    if (norm > 0.5) { return mix(0.5 * sum / maxamp + 0.5, 0.5 * sum2 / (maxamp + amp) + 0.5, rmd); }
    return mix(sum, sum2, rmd);
  }
  if (norm > 0.5) { return 0.5 * sum / maxamp + 0.5; }
  return sum; }`, [snoiseFn]);
export const fbm = (p, d = 5, r = 0.5, l = 2, n = 1) => fbmFn({ p, detail0: float(d), rough: float(r), lac: float(l), norm: float(n) });
const snoise = (p) => snoiseFn({ p0: p });

// random_vec3_offset(seed): the fixed offsets Blender adds for distortion and the colour output
const fb = new Float32Array(1), ub = new Uint32Array(fb.buffer);
const rot = (x, k) => ((x << k) | (x >>> (32 - k))) >>> 0;
function hash2(kx, ky) {
  let a, b, c; a = b = c = (0xdeadbeef + (2 << 2) + 13) >>> 0; b = (b + ky) >>> 0; a = (a + kx) >>> 0;
  const st = (x, y, z, k) => ((x ^ y) - rot(z, k)) >>> 0;
  c = st(c, b, b, 14); a = st(a, c, c, 11); b = st(b, a, a, 25); c = st(c, b, b, 16); a = st(a, c, c, 4); b = st(b, a, a, 14); c = st(c, b, b, 24);
  return c;
}
const fbits = (f) => { fb[0] = f; return ub[0]; };
const off3 = (seed) => vec3(...[0, 1, 2].map((i) => 100 + hash2(fbits(seed), fbits(i)) / 0xffffffff * 100));

// sockets carry a kind: f float, v vector, c colour, n normal (view space)
const F = (n) => ({ k: 'f', n }), V = (n) => ({ k: 'v', n }), C = (n, a) => ({ k: 'c', n, a });
const toF = (s) => s.k === 'f' ? s.n : s.k === 'c' ? dot(s.n, vec3(0.2126, 0.7152, 0.0722)) : s.n.x.add(s.n.y).add(s.n.z).div(3);
const toV = (s) => s.k === 'f' ? vec3(s.n, s.n, s.n) : s.n;
const sat = (x) => clamp(x, 0, 1);

const rgb2hsv = wgslFn(`fn bl_rgb2hsv(c: vec3f) -> vec3f { let mx = max(c.r, max(c.g, c.b)); let mn = min(c.r, min(c.g, c.b)); let d = mx - mn;
  var h = 0.0; let s = select(0.0, d / mx, mx != 0.0);
  if (s != 0.0) { let q = (vec3f(mx) - c) / d; if (c.r == mx) { h = q.b - q.g; } else if (c.g == mx) { h = 2.0 + q.r - q.b; } else { h = 4.0 + q.g - q.r; } h /= 6.0; if (h < 0.0) { h += 1.0; } }
  return vec3f(h, s, mx); }`);
const hsv2rgb = wgslFn(`fn bl_hsv2rgb(c: vec3f) -> vec3f { let k = clamp(vec3f(abs(c.x * 6.0 - 3.0) - 1.0, 2.0 - abs(c.x * 6.0 - 2.0), 2.0 - abs(c.x * 6.0 - 4.0)), vec3f(0.0), vec3f(1.0));
  return ((k - 1.0) * c.y + 1.0) * c.z; }`);

export class Translator {
  constructor(data, textures) {
    this.data = data; this.tex = textures;
    this.rnd = uniform(0).onObjectUpdate(({ object }) => object.userData.rnd || 0);
    this.lo = uniform(new THREE.Vector3()).onObjectUpdate(({ object }, self) => self.value.copy(object.userData.lo || self.value.set(0, 0, 0)));
    this.size = uniform(new THREE.Vector3(1, 1, 1)).onObjectUpdate(({ object }, self) => self.value.copy(object.userData.size || self.value.set(1, 1, 1)));
    this.warn = new Set();
  }

  build(name) {
    const g = this.data.materials[name];
    const memo = new Map();
    const inp = (node, i) => { const s = node.in[i]; if (s.l) return this.node(g, s.l, memo); return Array.isArray(s.v) ? (s.v.length === 4 ? C(vec3(s.v[0], s.v[1], s.v[2]), float(s.v[3])) : V(vec3(...s.v))) : F(float(Number(s.v) || 0)); };
    this.inp = (n, node, names, dflt) => { const i = node.in.findIndex((s) => names.includes(s.n)); return i < 0 ? dflt : inp(node, i); };
    this.idx = inp;
    const surf = (link) => {
      const n = g.nodes[link[0]];
      const by = (...names) => this.inp(null, n, names, F(float(0)));
      const has = (nm) => n.in.find((s) => s.n === nm);
      if (n.type === 'BSDF_PRINCIPLED') {
        const nl = has('Normal').l;
        return { color: toV(by('Base Color')), metal: toF(by('Metallic')), rough: toF(by('Roughness')), normal: nl ? this.node(g, nl, memo).n : null,
          emis: has('Emission Strength').v === 0 && !has('Emission Strength').l ? null : toV(by('Emission Color')).mul(toF(by('Emission Strength'))),
          alpha: has('Alpha').l || has('Alpha').v < 1 ? toF(by('Alpha')) : null, spec: toF(by('Specular IOR Level')),
          coat: has('Coat Weight').v || 0, coatR: has('Coat Roughness').v || 0.03 };
      }
      if (n.type === 'EMISSION') return { emission: true, color: toV(by('Color')).mul(toF(by('Strength'))), alpha: float(1) };
      if (n.type === 'BSDF_TRANSPARENT') return { transparent: true };
      if (n.type === 'MIX_SHADER') {
        const f = sat(toF(inp(n, 0))), a = n.in[1].l && surf(n.in[1].l), b = n.in[2].l && surf(n.in[2].l);
        if (a?.transparent) return { ...b, overlay: true, alpha: (b.alpha || float(1)).mul(f) };
        if (b?.transparent) return { ...a, overlay: true, alpha: (a.alpha || float(1)).mul(f.oneMinus()) };
        const m = (k) => mix(a[k], b[k], f);
        return { ...a, color: m('color'), metal: m('metal'), rough: m('rough'), spec: m('spec') };
      }
      this.warn.add(n.type); return { color: vec3(0.8), metal: float(0), rough: float(0.5), spec: float(0.5) };
    };
    const s = g.Surface ? surf(g.Surface) : { color: vec3(0.8), metal: float(0), rough: float(0.5), spec: float(0.5) };
    if (g.Displacement && !s.overlay) {   // Eevee turns displacement into bump
      const d = g.nodes[g.Displacement[0]];
      if (d.type === 'DISPLACEMENT') {
        const h = toF(this.inp(null, d, ['Height'])).sub(toF(this.inp(null, d, ['Midlevel']))).mul(toF(this.inp(null, d, ['Scale'])));
        s.normal = bump(h, float(1), float(1), s.normal || normalViewGeometry);
      }
    }
    return s;
  }

  node(g, link, memo) {
    const key = link[0] + '|' + link[1];
    if (memo.has(key)) return memo.get(key);
    const n = g.nodes[link[0]], o = link[1];
    const at = (i) => { const s = n.in[i]; if (s.l) return this.node(g, s.l, memo); return Array.isArray(s.v) ? (s.v.length === 4 ? C(vec3(s.v[0], s.v[1], s.v[2])) : V(vec3(...s.v))) : F(float(Number(s.v) || 0)); };
    const by = (...names) => { const i = n.in.findIndex((s) => names.includes(s.n)); return i < 0 ? F(float(0)) : at(i); };
    const lk = (nm) => n.in.find((s) => s.n === nm)?.l;
    const r = this.eval(n, o, at, by, lk);
    r.n = r.n.toVar();
    memo.set(key, r);
    return r;
  }

  eval(n, o, at, by, lk) {
    const p = n.p;
    switch (n.type) {
      case 'TEX_COORD': {
        const w = n.out[o];
        if (w === 'Object') return V(positionGeometry);
        if (w === 'Generated') return V(positionGeometry.sub(this.lo).div(this.size));
        if (w === 'Normal') return V(attribute('normal', 'vec3'));
        return V(vec3(uv(), 0));
      }
      case 'UVMAP': return V(vec3(uv(), 0));
      case 'NEW_GEOMETRY': {
        const w = n.out[o], N = normalWorldGeometry;
        if (w === 'Normal' || w === 'True Normal') return V(vec3(N.x, N.z.negate(), N.y));
        if (w === 'Random Per Island') return F(fract(sin(attribute('pi', 'vec2').y.add(1).mul(12.9898)).mul(43758.547)));
        if (w === 'Position') return V(vec3(positionWorld.x, positionWorld.z.negate(), positionWorld.y));
        this.warn.add('GEO ' + w); return F(float(0));
      }
      case 'OBJECT_INFO': return F(this.rnd);
      case 'ATTRIBUTE': return F(attribute('pi', 'vec2').x);
      case 'MAPPING': {
        const v = lk('Vector') ? toV(by('Vector')) : vec3(uv(), 0), l = toV(by('Location')), a = toV(by('Rotation')), s = toV(by('Scale'));
        let q = v.mul(s).toVar();
        const rs = n.in.find((i) => i.n === 'Rotation');
        if (rs.l || rs.v.some((x) => Math.abs(x) > 1e-6)) {   // XYZ Euler
          const c = cos(a), t = sin(a);
          q = vec3(q.x, q.y.mul(c.x).sub(q.z.mul(t.x)), q.y.mul(t.x).add(q.z.mul(c.x))).toVar();
          q = vec3(q.x.mul(c.y).add(q.z.mul(t.y)), q.y, q.z.mul(c.y).sub(q.x.mul(t.y))).toVar();
          q = vec3(q.x.mul(c.z).sub(q.y.mul(t.z)), q.x.mul(t.z).add(q.y.mul(c.z)), q.z).toVar();
        }
        return V(q.add(l));
      }
      case 'TEX_IMAGE': {
        const e = this.tex[n.image];
        if (!e) { this.warn.add('no image ' + n.image); return C(vec3(0.5), float(1)); }
        if (e.const) return o === 1 ? F(float(1)) : C(vec3(...e.const));
        const v = lk('Vector') ? toV(by('Vector')) : vec3(uv(), 0);
        if (p.projection === 'BOX') {
          const N = abs(attribute('normal', 'vec3')), w = pow(N, vec3(6)), k = w.x.add(w.y).add(w.z);
          const t = texture(e.map, v.yz).rgb.mul(w.x).add(texture(e.map, v.xz).rgb.mul(w.y)).add(texture(e.map, v.xy).rgb.mul(w.z)).div(k);
          return C(t);
        }
        const t = texture(e.map, v.xy);
        // a float image flagged sRGB: Blender decodes it too, the GPU does not
        const lin = (c) => select(c.lessThanEqual(0.04045), c.div(12.92), pow(c.add(0.055).div(1.055), vec3(2.4)));
        return o === 1 ? F(t.a) : C(e.decode ? lin(t.rgb) : t.rgb);
      }
      case 'TEX_NOISE': {
        let q = (lk('Vector') ? toV(by('Vector')) : positionGeometry.sub(this.lo).div(this.size)).mul(toF(by('Scale'))).toVar();
        const ds = n.in.find((i) => i.n === 'Distortion');
        if (ds.l || ds.v !== 0) q = q.add(vec3(snoise(q.add(off3(0))), snoise(q.add(off3(1))), snoise(q.add(off3(2)))).mul(toF(by('Distortion')))).toVar();
        const a = [toF(by('Detail')), toF(by('Roughness')), toF(by('Lacunarity')), p.normalize ? 1 : 0];
        const f0 = fbm(q, ...a);
        return o === 0 ? F(f0) : C(vec3(f0, fbm(q.add(off3(3)), ...a), fbm(q.add(off3(4)), ...a)));
      }
      case 'TEX_WAVE': {
        const q = (lk('Vector') ? toV(by('Vector')) : positionGeometry).mul(toF(by('Scale'))).toVar();
        const ax = { X: q.x, Y: q.y, Z: q.z }[p.wave_type === 'RINGS' ? p.rings_direction : p.bands_direction];
        let t = p.wave_type === 'RINGS' ? length(q).mul(20) : ax ? ax.mul(20) : q.x.add(q.y).add(q.z).mul(10);
        t = t.add(toF(by('Phase Offset')));
        const ds = n.in.find((i) => i.n === 'Distortion');
        if (ds.l || ds.v !== 0) t = t.add(toF(by('Distortion')).mul(fbm(q.mul(toF(by('Detail Scale'))), toF(by('Detail')), toF(by('Detail Roughness')), 2, 1).mul(2).sub(1)));
        const w = sin(t.sub(Math.PI / 2)).mul(0.5).add(0.5);
        return n.out[o] === 'Color' ? C(vec3(w)) : F(w);
      }
      case 'VALTORGB': {
        const x = toF(at(0)), e = n.ramp;
        let c = vec4(e[0][1], e[0][2], e[0][3], e[0][4]);
        for (let i = 1; i < e.length; i++) {
          const b = vec4(e[i][1], e[i][2], e[i][3], e[i][4]);
          c = p.interp === 'CONSTANT' ? select(x.greaterThanEqual(e[i][0]), b, c) : mix(c, b, sat(x.sub(e[i - 1][0]).div(Math.max(1e-5, e[i][0] - e[i - 1][0]))));
        }
        return o === 1 ? F(c.a) : C(c.rgb);
      }
      case 'MIX': {
        if (p.data_type === 'FLOAT') { const f = p.clamp_factor ? sat(toF(at(0))) : toF(at(0)); return F(mix(toF(at(2)), toF(at(3)), f)); }
        if (p.data_type === 'VECTOR') return V(mix(toV(at(4)), toV(at(5)), sat(toF(at(0)))));
        const f = p.clamp_factor === false ? toF(at(0)) : sat(toF(at(0))), a = toV(at(6)), b = toV(at(7));
        let r;
        switch (p.blend_type) {
          case 'MULTIPLY': r = mix(a, a.mul(b), f); break;
          case 'ADD': r = a.add(b.mul(f)); break;
          case 'SUBTRACT': r = a.sub(b.mul(f)); break;
          case 'SCREEN': r = mix(a, a.oneMinus().mul(b.oneMinus()).oneMinus(), f); break;
          case 'OVERLAY': r = mix(a, select(a.lessThan(0.5), a.mul(b).mul(2), a.oneMinus().mul(b.oneMinus()).mul(2).oneMinus()), f); break;
          case 'COLOR': { const ha = rgb2hsv({ c: a }).toVar(), hb = rgb2hsv({ c: b }).toVar(); r = select(hb.y.notEqual(0), mix(a, hsv2rgb({ c: vec3(hb.x, hb.y, ha.z) }), f), a); break; }
          case 'MIX': r = mix(a, b, f); break;
          default: this.warn.add('MIX ' + p.blend_type); r = mix(a, b, f);
        }
        return C(p.clamp_result ? sat(r) : r);
      }
      case 'HUE_SAT': {
        const c = toV(by('Color')), h = rgb2hsv({ c }).toVar();
        const q = vec3(fract(h.x.add(toF(by('Hue'))).add(0.5)), sat(h.y.mul(toF(by('Saturation')))), h.z.mul(toF(by('Value'))));
        return C(max(mix(c, hsv2rgb({ c: q }), toF(by('Fac', 'Factor'))), vec3(0)));
      }
      case 'INVERT': { const c = toV(by('Color')); return C(mix(c, c.oneMinus(), toF(by('Fac', 'Factor')))); }
      case 'GAMMA': return C(pow(max(toV(by('Color')), vec3(0)), vec3(toF(by('Gamma')))));
      case 'MAP_RANGE': {
        const t0 = toF(at(0)).sub(toF(at(1))).div(toF(at(2)).sub(toF(at(1)))), t = p.clamp ? sat(t0) : t0;
        const k = p.interpolation_type === 'SMOOTHSTEP' ? t.mul(t).mul(float(3).sub(t.mul(2))) : t;
        return F(toF(at(3)).add(k.mul(toF(at(4)).sub(toF(at(3))))));
      }
      case 'MATH': {
        const a = toF(at(0)), b = n.in[1] ? toF(at(1)) : float(0), c = n.in[2] ? toF(at(2)) : float(0);
        const f = { ADD: () => a.add(b), SUBTRACT: () => a.sub(b), MULTIPLY: () => a.mul(b), DIVIDE: () => a.div(b), MULTIPLY_ADD: () => a.mul(b).add(c), FRACT: () => fract(a),
          POWER: () => pow(a, b), MINIMUM: () => min(a, b), MAXIMUM: () => max(a, b), ABSOLUTE: () => abs(a), SINE: () => sin(a), COSINE: () => cos(a), FLOOR: () => floor(a),
          SQRT: () => sqrt(a), LESS_THAN: () => select(a.lessThan(b), float(1), float(0)), GREATER_THAN: () => select(a.greaterThan(b), float(1), float(0)) }[p.operation];
        if (!f) { this.warn.add('MATH ' + p.operation); return F(a); }
        return F(p.use_clamp ? sat(f()) : f());
      }
      case 'VECT_MATH': {
        const a = toV(at(0)), b = toV(at(1));
        const f = { ADD: () => a.add(b), SUBTRACT: () => a.sub(b), MULTIPLY: () => a.mul(b), NORMALIZE: () => normalize(a) }[p.operation];
        if (!f) { this.warn.add('VECT ' + p.operation); return V(a); }
        return V(f());
      }
      case 'COMBXYZ': return V(vec3(toF(at(0)), toF(at(1)), toF(at(2))));
      case 'SEPXYZ': case 'SEPARATE_COLOR': { const v = toV(at(0)); return F([v.x, v.y, v.z][o]); }
      case 'NORMAL_MAP': return { k: 'n', n: normalMap(vec4(toV(by('Color')), 1), vec2(toF(by('Strength')))) };
      case 'BUMP': {
        const h = toF(by('Height')), N = lk('Normal') ? this.lastN(by('Normal')) : normalViewGeometry;
        return { k: 'n', n: bump(p.invert ? h.negate() : h, toF(by('Strength')), toF(by('Distance')), N) };
      }
      case 'RGB': return C(vec3(...(n.in[0]?.v || [0.5, 0.5, 0.5])));
      default: this.warn.add(n.type); return F(float(0.5));
    }
  }
  lastN(s) { return s.n; }
}

// Blender's bump: the surface gradient of the height, from screen derivatives of position and height
export function bump(height, strength, dist, N0) {
  const N = N0.toVar(), h = height.toVar();
  const dx = dFdx(positionView), dy = dFdy(positionView);
  const Rx = cross(dy, N).toVar(), Ry = cross(N, dx).toVar(), det = dot(dx, Rx).toVar();
  const g = Rx.mul(dFdx(h)).add(Ry.mul(dFdy(h)));
  const q = normalize(N.mul(abs(det)).sub(g.mul(sign(det)).mul(dist)));
  return normalize(mix(N, q, max(strength, float(0))));
}
