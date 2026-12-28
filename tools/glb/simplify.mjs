// simplify.mjs <in.glb> <out.glb> <rules.json>: cuts triangles with meshoptimizer, index buffer only (vertices, UVs and
// normals stay exact, so texture seams hold). rules.json maps a mesh-name substring ("=name" for an exact name, "*" for any) to a kept ratio; the
// first rule that matches a mesh wins, meshes no rule matches are copied. Each cut primitive gets a new index accessor
// appended to the binary chunk (the old one is left unused; models.py writes a compact file after this).
import fs from 'node:fs';
import {MeshoptSimplifier as S} from '../../node_modules/meshoptimizer/index.js';

const [inp, out, rulesPath] = process.argv.slice(2);
if (!inp || !out || !rulesPath) { console.error('usage: simplify.mjs in.glb out.glb rules.json'); process.exit(2); }
const cfg = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
// "_error": the largest relative error a cut may make (default 0.08); far pieces can take more
const maxErr = cfg._error ?? 0.08;
// "_sloppy": true cuts with simplifySloppy (ignores topology: for far pieces made of many loose parts)
const sloppy = cfg._sloppy === true;
const rules = Object.entries(cfg).filter(([k]) => !k.startsWith('_'));
await S.ready;
const b = fs.readFileSync(inp);
const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString());
const bl = b.readUInt32LE(20 + jl), bin = b.subarray(28 + jl, 28 + jl + bl);
const CT = {5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array}, N = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4};
const readAcc = (ai) => {
  const a = j.accessors[ai], v = j.bufferViews[a.bufferView], n = N[a.type], T = CT[a.componentType];
  const st = v.byteStride || n * T.BYTES_PER_ELEMENT, off = (v.byteOffset || 0) + (a.byteOffset || 0);
  const res = new (T === Float32Array ? Float32Array : Uint32Array)(a.count * n), dv = new DataView(bin.buffer, bin.byteOffset);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    const o = off + i * st + k * T.BYTES_PER_ELEMENT;
    res[i * n + k] = T === Float32Array ? dv.getFloat32(o, true) : T === Uint32Array ? dv.getUint32(o, true) : T === Uint16Array ? dv.getUint16(o, true) : dv.getUint8(o);
  }
  return res;
};
const extra = [];
let tail = bl + ((4 - bl % 4) % 4), before = 0, after = 0;
j.meshes.forEach((m, mi) => m.primitives.forEach((p) => {
  const rule = rules.find(([k]) => k === '*' || (k.startsWith('=') ? m.name === k.slice(1) : m.name.includes(k)));
  const pos = readAcc(p.attributes.POSITION), idx = p.indices !== undefined ? readAcc(p.indices) : Uint32Array.from({length: pos.length / 3}, (_, i) => i);
  before += idx.length / 3;
  if (!rule || rule[1] >= 1) { after += idx.length / 3; return; }
  const target = Math.max(3, Math.floor(idx.length * rule[1] / 3) * 3);
  const [ni, err] = sloppy ? S.simplifySloppy(idx, pos, 3, null, target, maxErr) : S.simplify(idx, pos, 3, target, maxErr, []);
  console.log(`${mi} ${m.name}: ${idx.length / 3} -> ${ni.length / 3} (err ${err.toFixed(4)})`);
  after += ni.length / 3;
  const bytes = Buffer.from(new Uint32Array(ni).buffer);
  j.bufferViews.push({buffer: 0, byteOffset: tail, byteLength: bytes.length, target: 34963});
  j.accessors.push({bufferView: j.bufferViews.length - 1, componentType: 5125, count: ni.length, type: 'SCALAR'});
  p.indices = j.accessors.length - 1;
  extra.push(bytes); tail += bytes.length;
}));
const pad = Buffer.alloc((4 - bl % 4) % 4), newBin = Buffer.concat([bin, pad, ...extra]);
j.buffers[0].byteLength = newBin.length;
let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + newBin.length, 8);
const ch = (len, type) => { const c = Buffer.alloc(8); c.writeUInt32LE(len, 0); c.writeUInt32LE(type, 4); return c; };
fs.writeFileSync(out, Buffer.concat([head, ch(js.length, 0x4e4f534a), js, ch(newBin.length, 0x004e4942), newBin]));
console.log(`triangles ${before} -> ${after}; wrote ${out}`);
