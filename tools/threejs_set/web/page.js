// A video's Blender set in three.js (first made for video 22) with Blender's own materials running live (nodes.js), no baking.
// One frame = N full renders averaged (like Eevee's render samples): each with its own sub-pixel offset, point on the
// lens (true depth of field), point on the sun's disc (true soft shadows) and GI/reflection noise.
// Query: n (32 samples), frames=0,30,59, gi, ssr, lines, snow, dof (0 = off)
//
// cam=take   the camera (matrix, field of view, focus, f-stop) per frame from /data/take.json (the video's take, served
//            by render.mjs --take) instead of the exported Blender one: a camera change in takes.ts without a new .blend.
// sz         the reference Shorts look (study 43, section 22.1; 2026-12-23), on unless sz=0. With sz=0 this page renders as
//            it did before. Each piece can be switched off alone (name=0) for a test:
//   mb       each sample has its own time over a 0.5-frame shutter centred on the frame: camera and moving objects are
//            interpolated between whole frames, never across a cut (take.json frames[k].cut, else a change of shot).
//            A whip frame gets more samples, one per mbstep=1.25 px of smear, at most mbx=4 times n (mbx=1: never
//            more); mbj=0: sample times evenly spaced; mbcut=0: frames next to a cut hold still for the half of the
//            shutter that would cross it, instead of carrying their own shot's move on
//   fix      set_fixes.js: per-video hides of set objects on given frames (their shadows stay); fix=0 off
//   foam, wet, hstone   enhance.js (phase R5): surf foam, the graded wet sand, fewer stone chips on generated bodies
//   mbf      the finished frame is averaged along the camera's own travel over mbf=6 sample steps (phase R5: a thin
//            bright thing, a leg's highlight under 1 px wide, is caught by few samples of a whip, each up to 24 times
//            white, and showed as a comb of bright lines; 6 steps are about 7 px in a 76 px smear). A sample's
//            brightest value also falls from 24 on a frame of n samples to mbclamp=3 on one of 2 n or more.
//            The smear that sets a frame's sample count is now measured near the four corners too. The travel is the picture's own at
//            the focus distance, from the shutter's two ends at four points of the frame. mbf=0: off
//   deep     deep focus: no lens blur on wides, the far blur circle capped at 6 px (mediums) to 8 px (close-ups)
//   ncap     the NEAR blur circle capped too, at ncap=<number> times the shot's far cap (1; ncap=0: no near cap: a lens
//            0.19 m over the sand focused at 3.4 m smears the foreground over 60 px). One lens has one radius, so the
//            lens closes until the nearest seen point (near.js: ground and small standing things) keeps the cap; the
//            far blur then falls below its own cap (to about 1 px on a low close shot)
//   fillk    the fill light's energy x0.7 (fillk=<number>), tinted sky blue (fillc=6a9cff since the sun moved behind the lens: the sand shade's red back over 0.17 of the lit sand's; 4d8dff before; fillc=0 no tint), fillup: aimed
//            straight down instead of from the lens side: it is the sky's blue on up-facing ground in shade, and
//            leaves walls alone (the lead's call of 2026-12-23: the train's shade side keeps its own colours)
//   bnc      the warm light the ground throws back up (bnc=3 since the sun moved behind the lens, 6 before; colour bncc=e8cfa0): none on up-facing ground, half on
//            walls, all on undersides. With the set's weaker sky light (set.json look_sz amb_val 0.6) the shade side
//            of things stays readable while the sand's cast shadows go deep blue
//   gik      the bounced-light add x0.5 (gik=<number>)
//   ambk     the sky light times this (ambk=1: unchanged; out/NEEDS_A1.md item 2)
//   fog      distance haze after the reflections: from fogn=40 m to fogf=300 m, strength fogk=0.5, the place's colour
//   sea      the sea's roughness (sear=0.05), small moving waves (seak=0.30 slope), specular (seas=0.5), far-water
//            roughening (seac=0), enhance.js; the study's own values are sear=0.30&seak=0.22&seas=1&seac=0.11
//   coat     generated (Meshy) paint: clear coat 0.3 (coatw), coat roughness 0.25 (coatr), enhance.js
//   scatter  seeded small ground dressing where frames scf=0-299 look (scatter.js): scn=200 pieces in the middle wide
//            view, scseed=23; scdbg=1 draws it flat magenta
//   exp      the view exposure in stops (sz: 0.0; without sz the export's)
import * as THREE from 'three/webgpu';
import { pass, mrt, output, normalView, normalViewGeometry, diffuseColor, metalness, roughness, positionView, attribute, vec2, vec3, vec4, float, uniform, texture,
  packNormalToRGB, unpackRGBToNormal, sample, screenUV, uv, Fn, Loop, If, max, min, abs, clamp, select, dot, cos, sin, mix, fract } from 'three/tsl';
import { ssgi } from 'three/addons/tsl/display/SSGINode.js';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SunLightNode } from 'three/addons/lights/SunLightNode.js';
import { Translator } from './nodes.js';
import { enhance, szTime, szSample } from './enhance.js';
import { SET_FIXES } from './set_fixes.js';
import { placeScatter, scatterGeometries } from './scatter.js';
import { nearestSeen } from './near.js';
import { makeSnow } from './snow.js';

const W = 1080, H = 1920, P = new URLSearchParams(location.search), on = (k) => P.get(k) !== '0';
const N = Number(P.get('n') || 32), DATA = '/data';
const SZ = on('sz'), sw = (k) => SZ && on(k), CAM_TAKE = P.get('cam') === 'take';
const num = (k, d) => (P.get(k) === null || P.get(k) === '' || Number.isNaN(Number(P.get(k))) ? d : Number(P.get(k)));
const MB = sw('mb'), DEEP = sw('deep'), SHUTTER = 0.5, TELEPORT = 4;       // an object that jumps over 4 m in a frame is not smeared
const MBX = MB ? Math.max(1, num('mbx', 4)) : 1, MBSTEP = Math.max(0.5, num('mbstep', 1.25));   // a whip frame gets up to mbx times the samples: one per 1.25 px of smear
const MBJ = MB && on('mbj'), MBEXT = MB && on('mbcut'), MBF = MB ? Math.max(0, num('mbf', 6)) : 0, MBF_TAPS = 13, MBCLAMP = MB ? num('mbclamp', 3) : 24;
// the warm light the sunlit ground throws back up: nothing on up-facing ground, half on walls, all on undersides
// the sun from somewhere else (phase R3 of 2026-12-23, for trying directions; the set's own sun is the story's look.ts and
// places.json): sunth = degrees right of straight out to sea (-z), sunel = degrees up (look.ts dir(th, el)); the baked
// sky turns about the vertical with it (its disc keeps the baked height). sunk = the sun's energy times this, sunc = its colour
const SUNQ = P.get('sunth') !== null || P.get('sunel') !== null ? (() => { const a = num('sunth', -43) * Math.PI / 180, e = num('sunel', 10) * Math.PI / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); })() : null;
const SUNK = num('sunk', 1), SUNC = P.get('sunc') ? new THREE.Color(`#${P.get('sunc')}`) : null;
const BNC = sw('bnc') && num('bnc', 3) > 0 ? { k: num('bnc', 3), c: new THREE.Color(`#${P.get('bncc') || 'e8cfa0'}`) } : null;
const FILLC = SZ && P.get('fillc') !== '0' ? new THREE.Color(`#${P.get('fillc') || '6a9cff'}`) : null;   // the top fill's tint, sky blue (linear multiply)
const FILLK = sw('fillk') ? num('fillk', 0.7) : 1, FILL_UP = sw('fillup'), GIK = sw('gik') ? num('gik', 0.5) : 1, AMBK = SZ ? num('ambk', 1) : 1;
const FOG = sw('fog') ? { near: num('fogn', 40), far: num('fogf', 300), k: num('fogk', 0.5), other: '#eaf1fa',
  places: { morning: '#f6e4c8', morning_sz: '#f6e4c8', dawn: '#ecdfe0', gold: '#f8dcb4', afternoon: '#f1ead9', squall: '#b4bfcb' } } : null;
const SZ_EXPOSURE = 0.0, WIDE_DOF = 12;                                   // the take's dof (far blur of the shot size): FS 12 and wider are wides
// deep focus: the far blur circle in px a shot may have, from the take's dof (WS 7, FS 12, MS 17, MCU 22, CU 28)
const farCap = (dof) => (dof <= WIDE_DOF ? 0 : dof <= 17 ? (dof - WIDE_DOF) / 5 * 6 : dof <= 28 ? 6 + (dof - 17) / 11 * 2 : 8);
const NCAP = DEEP ? num('ncap', 1) : 0, NEAR = Number(P.get('near') || 0.25);
const ALONG_Y = num('mbfy', -1);   // the output pass's uv runs down the picture (checked by a render with mbfdbg=1), the travel's y runs up
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const CONV = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);   // Blender Z-up -> three Y-up
const INK = new THREE.Color().setRGB(0x2a / 255, 0x1d / 255, 0x18 / 255, THREE.SRGBColorSpace);
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const disc = (i, a, b) => { const r = Math.sqrt(halton(i + 1, a)), t = 2 * Math.PI * halton(i + 1, b); return [r * Math.cos(t), r * Math.sin(t)]; };

async function exr(url, color) {
  const t = await new EXRLoader().setDataType(THREE.HalfFloatType).loadAsync(url);
  if (color) t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.LinearSRGBColorSpace; return t;
}

async function loadTextures(data) {
  const list = await (await fetch(`${DATA}/tex.json`)).json(), files = new Map(), res = {};
  const lin = (c) => c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  await Promise.all(Object.entries(list).map(async ([name, e]) => {
    if (e.const) { res[name] = { const: e.srgb ? lin(e.const) : e.const }; return; }
    const key = e.file + e.srgb;
    if (!files.has(key)) files.set(key, (async () => {
      const t = e.file.endsWith('.exr') ? await exr(`${DATA}/tex/${e.file}`) : await new THREE.TextureLoader().loadAsync(`${DATA}/tex/${e.file}`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.colorSpace = e.srgb && !e.file.endsWith('.exr') ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
    })());
    res[name] = { map: await files.get(key), decode: e.srgb && e.file.endsWith('.exr') };
  }));
  return res;
}

// lines.py's Line Art in screen space: silhouettes 6 px, creases and seams 3.2 px, thinning 9-34-60 m
function inkPass(ld, gn) {
  const px = vec2(1 / W, 1 / H), dist = (v) => select(v.x.lessThanEqual(0), float(1e5), v.x);
  const wid = (d, f) => mix(float(1), float(f), clamp(d.sub(9).div(25), 0, 1));
  const alp = (d, f) => select(d.lessThan(34), mix(float(1), float(f), clamp(d.sub(9).div(25), 0, 1)), mix(float(f), float(0), clamp(d.sub(34).div(26), 0, 1)));
  return Fn(() => {
    const c = ld.sample(screenUV).toVar(), g = gn.sample(screenUV).toVar(), cd = dist(c).toVar(), nc = unpackRGBToNormal(g.rgb).toVar(), ink = float(0).toVar();
    Loop({ start: 1, end: 6, type: 'int', condition: '<' }, ({ i }) => {
      const r = float(i);
      Loop({ start: 0, end: 12, type: 'int', condition: '<' }, ({ i: k }) => {
        const a = float(k).mul(Math.PI / 6), suv = screenUV.add(vec2(cos(a), sin(a)).mul(r).mul(px));
        const s = ld.sample(suv).toVar(), sd = dist(s).toVar(), dn = min(cd, sd).toVar(), near = select(cd.lessThanEqual(sd), c.y, s.y);
        const R = float(0).toVar(), A = float(0).toVar();
        If(s.y.notEqual(c.y).or(abs(sd.sub(cd)).greaterThan(dn.mul(0.06))), () => {
          If(near.greaterThan(0.5), () => { R.assign(wid(dn, 0.5).mul(4.2)); A.assign(alp(dn, 0.65)); });
        }).ElseIf(c.y.greaterThan(0.5).and(fract(c.y).lessThan(0.25)), () => {
          const gs = gn.sample(suv).toVar();
          If(dot(nc, unpackRGBToNormal(gs.rgb)).lessThan(0.616).or(abs(gs.a.sub(g.a)).greaterThan(0.006)), () => { R.assign(wid(dn, 0.35).mul(2.3)); A.assign(alp(dn, 0.4)); });
        });
        ink.assign(max(ink, A.mul(clamp(R.sub(r).add(1), 0, 1))));
      });
    });
    return ink;
  })();
}

window.start = async () => {
  const t0 = performance.now();
  const [data, geo, fbin] = await Promise.all([(await fetch(`${DATA}/scene.json`)).json(), (await fetch(`${DATA}/geo.bin`)).arrayBuffer(),
    fetch(`${DATA}/frames.bin`).then((r) => (r.ok ? r.arrayBuffer() : null))]);
  const FM = fbin ? new Float32Array(fbin) : null, NM = data.moving.length;
  // the video's take: cuts and shot sizes for sz, the camera itself for cam=take
  const take = SZ || CAM_TAKE ? await fetch(`${DATA}/take.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  if (CAM_TAKE && !take) throw new Error('cam=take needs /data/take.json: give render.mjs --take <take.json>');
  if (SZ && !take) console.warn('sz: no /data/take.json (render.mjs --take <take.json>): cuts are guessed from camera jumps and the lens blur is off');
  const tk = (k) => (take && data.frames[k] ? take.frames[data.frames[k].f] || null : null);   // the take's frame of export frame k
  const want = new Set();   // frames=0,30,59 or 0-149; the diagram's frames are the layer's paper, not rendered
  for (const part of (P.get('frames') || `${data.frames[0].f}-${data.frames.at(-1).f}`).split(',')) {
    const [a, b] = part.split('-').map(Number); for (let f = a; f <= (b ?? a); f++) want.add(f);
  }
  for (const fr of data.frames) if (fr.place === 'diagram') want.delete(fr.f);
  SunLight.registerNode(SunLightNode);
  const renderer = new THREE.WebGPURenderer({ antialias: false, alpha: true, requiredLimits: { maxColorAttachmentBytesPerSample: 64 } });
  await renderer.init();
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.setClearColor(0x000000, 0); document.body.appendChild(renderer.domElement);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const EXPO = SZ ? num('exp', SZ_EXPOSURE) : data.exposure;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 2 ** EXPO;
  const [skyCam, skyLight, tex] = await Promise.all([exr(`${DATA}/sky_camera.exr`, true), exr(`${DATA}/sky_light.exr`, true), loadTextures(data)]);

  const scene = new THREE.Scene(), over = new THREE.Scene(), hold = new THREE.Scene();
  scene.background = skyCam; scene.environment = skyLight;
  if (SUNQ) {   // turn the baked sky so its sun stands over the new direction
    const m = data.frames[0].sun.m, turn = Math.atan2(SUNQ.x, SUNQ.z) - Math.atan2(m[8], -m[9]) + num('skyturn', 0) * Math.PI / 180;
    scene.backgroundRotation.y = turn * num('skysign', 1); scene.environmentRotation.y = turn * num('skysign', 1);
  }
  const roots = [scene, over, hold].map((s) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(CONV); s.add(g); return g; });
  const tLoad = performance.now() - t0;

  // materials
  const tr = new Translator(data, tex), mats = new Map();
  const ldOcc = { node: null };   // the overlay tests its depth against the set's distance buffer
  const hidden = new THREE.MeshBasicNodeMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const material = (name, tint = false) => {   // tint: the colour times the instance's own 'tint' (scatter.js)
    const key = tint ? `${name}|tint` : name;
    if (mats.has(key)) return mats.get(key);
    const s = enhance(name, name ? tr.build(name) : { color: vec3(0.8), metal: float(0), rough: float(0.5), spec: float(0.5) });
    if (tint) s.color = s.color.mul(attribute('tint', 'vec3'));
    let m;
    if (s.emission || s.overlay) { m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = s.color; if (s.overlay) { m.transparent = true; m.depthWrite = false; m.depthTest = false; m.userData.alpha = s.alpha; } }
    else {
      m = new THREE.MeshPhysicalNodeMaterial({ clearcoat: s.coat || 0, clearcoatRoughness: s.coatR || 0 });
      m.specularIntensityNode = clamp(s.spec.mul(2).mul(mix(float(s.specK), float(1), clamp(s.rough.oneMinus().mul(1.6).sub(0.3), 0, 1))), 0, 1);
      m.side = THREE.DoubleSide; m.colorNode = s.color; m.metalnessNode = clamp(s.metal, 0, 1); m.roughnessNode = clamp(s.rough, 0.03, 1);
      if (s.normal) m.normalNode = s.normal; if (s.emis) m.emissiveNode = s.emis;
      if (s.alpha) { m.opacityNode = s.alpha; m.alphaTest = 0.5; }
    }
    m.name = name || 'none'; m.userData.overlay = !!s.overlay; m.userData.noShadow = !!s.noShadow; mats.set(key, m); return m;
  };

  // geometry and objects
  const geos = new Map();
  const geometry = (key) => {
    if (geos.has(key)) return geos.get(key);
    const d = data.meshes[key], ib = new THREE.InterleavedBuffer(new Float32Array(geo, d.v[0], d.v[1]), 10), g = new THREE.BufferGeometry();
    for (const [n, size, off] of [['position', 3, 0], ['normal', 3, 3], ['uv', 2, 6], ['pi', 2, 8]]) g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, size, off));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(geo, d.i[0], d.i[1]), 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.min), new THREE.Vector3(...d.max)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    geos.set(key, g); return g;
  };
  let lid = 0, tris = 0; const moving = [], byMove = new Map(data.moving.map((n, i) => [n, i]));
  for (const o of data.objects) {
    const d = data.meshes[o.mesh], g0 = geometry(o.mesh);
    lid++;
    const parts = new Map();   // one mesh per material
    for (const [start, count, mi] of d.groups) parts.set(mi, [start, count]);
    for (const [mi, [start, count]] of parts) {
      const mname = o.mats[Math.min(mi, o.mats.length - 1)], proxy = !o.cam;
      const mat = proxy ? hidden : material(mname);
      let g = g0;
      if (d.groups.length > 1) { const k = `${o.mesh}|${mi}`; if (!geos.has(k)) { g = new THREE.BufferGeometry(); for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); g.setIndex(g0.index); g.setDrawRange(start, count); g.boundingBox = g0.boundingBox; g.boundingSphere = g0.boundingSphere; geos.set(k, g); } g = geos.get(k); }
      const mesh = new THREE.Mesh(g, mat);
      mesh.matrixAutoUpdate = false; mesh.matrix.fromArray(o.m);
      mesh.castShadow = o.shadow && !mat.userData.overlay && !mat.userData.noShadow; mesh.receiveShadow = !proxy;
      mesh.userData = { oname: o.name, lid: o.line ? lid + (o.line === 2 ? 0.5 : 0) : -lid, rnd: o.rnd, lo: new THREE.Vector3(...d.min),
        size: new THREE.Vector3(...d.max.map((v, i) => Math.max(1e-6, v - d.min[i]))), isl: d.islands > 1 && d.islands < 4000 ? 1 : 0 };
      roots[mat.userData.overlay ? 1 : 0].add(mesh); tris += count / 3;
      if (o.moving) moving.push([mesh, byMove.get(o.name)]);
      if (proxy) { const h = new THREE.Mesh(g, holdMat()); h.matrixAutoUpdate = false; h.matrix.fromArray(o.m); roots[2].add(h); if (o.moving) moving.push([h, byMove.get(o.name)]); }
    }
  }
  function holdMat() { if (!holdMat.m) { holdMat.m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); holdMat.m.colorNode = vec3(positionView.z.negate()); } return holdMat.m; }

  // lights
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 1500); camera.matrixAutoUpdate = false; camera.coordinateSystem = THREE.WebGPUCoordinateSystem;
  const sun = new SunLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.camera.far = 160; sun.shadow.radius = 1; sun.shadow.bias = -0.0001; sun.shadow.normalBias = Number(P.get('nb') || 0.05);
  const fill = new THREE.DirectionalLight(0xffffff, 1); scene.add(sun, fill, fill.target);
  if (BNC) scene.add(new THREE.HemisphereLight(0x000000, BNC.c, BNC.k));
  const lamps = data.lights.map((l) => {   // Blender point/spot power P (W) -> radiant intensity P / 4pi (W/sr)
    if (l.type === 'AREA') return null;
    const c = new THREE.Color().setRGB(...l.color, THREE.LinearSRGBColorSpace);
    const L = l.type === 'SPOT' ? new THREE.SpotLight(c, 0, 60, l.spot / 2, l.blend) : new THREE.PointLight(c, 0, 14);
    roots[0].add(L); if (L.target) roots[0].add(L.target); return L;
  });

  // passes
  const lidU = uniform(0).onObjectUpdate(({ object }) => object.userData.lid || 0), islU = uniform(0).onObjectUpdate(({ object }) => object.userData.isl || 0);
  const sp = pass(scene, camera);
  sp.setMRT(mrt({ output, diffuseColor, normal: packNormalToRGB(normalView),
    gn: vec4(packNormalToRGB(normalViewGeometry), fract(attribute('pi', 'vec2').y.mul(0.618034)).mul(islU)), ld: vec4(positionView.z.negate(), lidU, metalness, roughness) }));
  for (const k of ['diffuseColor', 'normal', 'gn']) sp.getTexture(k).type = THREE.UnsignedByteType;
  sp.getTexture('ld').type = THREE.FloatType; for (const k of ['gn', 'ld']) sp.getTexture(k).minFilter = sp.getTexture(k).magFilter = THREE.NearestFilter;
  const col = sp.getTextureNode('output'), dif = sp.getTextureNode('diffuseColor'), dep = sp.getTextureNode('depth'), nrm = sp.getTextureNode('normal'), gn = sp.getTextureNode('gn'), ld = sp.getTextureNode('ld');
  const sceneNormal = sample((uv) => unpackRGBToNormal(nrm.sample(uv).rgb));
  let comp = col.rgb;
  if (on('gi')) {
    const gi = ssgi(col, dep, sceneNormal, camera); gi.sliceCount.value = 2; gi.stepCount.value = 12; gi.radius.value = 4; gi.useTemporalFiltering = true; gi.aoIntensity.value = 1.05;
    const bounce = dif.rgb.mul(gi.getGINode().rgb);
    comp = col.rgb.mul(mix(float(1), gi.getAONode().r, 0.85)).add(GIK === 1 ? bounce : bounce.mul(GIK));
  }
  if (on('ssr')) { const r = ssr(col, dep, sceneNormal, { metalnessNode: ld.b, roughnessNode: ld.a, camera }); comp = comp.add(r.rgb.mul(Number(P.get('ssrk') || 0.7))); }
  // distance haze (sz): darks lift and contrast falls with distance; the sky (no distance) keeps its own colour
  const fogC = uniform(new THREE.Color(0, 0, 0));
  // (the background writes a distance too, so the sky is told by its depth: nothing was drawn there, depth 1)
  if (FOG) comp = mix(comp, fogC, select(dep.r.lessThan(0.9999995), clamp(ld.x.sub(FOG.near).div(FOG.far - FOG.near), 0, 1).mul(FOG.k), float(0)));
  if (on('lines')) comp = mix(comp, vec3(INK.r, INK.g, INK.b), inkPass(ld, gn));

  // overlay: falling snow and the clock glass's streak, depth-tested by hand against the set
  const holdPass = pass(hold, camera); holdPass.getTexture('output').type = THREE.FloatType;
  const nearOnly = uniform(0), dz = positionView.z.negate();
  const setD = ld.sample(screenUV).x, holdD = holdPass.getTextureNode('output').sample(screenUV).r;
  const occl = select(nearOnly.greaterThan(0.5), holdD, setD).toVar(), visible = select(occl.greaterThan(0).and(dz.greaterThan(occl)), float(0), float(1));
  for (const m of mats.values()) if (m.userData.overlay) m.opacityNode = m.userData.alpha.mul(visible).mul(nearOnly.oneMinus());
  const snow = on('snow') ? makeSnow(visible, nearOnly) : null;
  if (snow) roots[1].add(snow.mesh);
  const op = pass(over, camera), ov = op.getTextureNode('output');
  comp = comp.mul(ov.a.oneMinus()).add(ov.rgb);

  // accumulate N samples, then the view transform once
  const opt = { type: THREE.HalfFloatType, depthBuffer: false };
  const one = new THREE.RenderTarget(W, H, opt), acc = new THREE.RenderTarget(W, H, opt), one2 = new THREE.RenderTarget(W, H, opt), acc2 = new THREE.RenderTarget(W, H, opt);
  const mk = (node) => { const p = new THREE.RenderPipeline(renderer); p.outputColorTransform = false; p.outputNode = node; return p; };
  const peak = uniform(24);   // a sample's brightest value: 24, falling to mbclamp on a frame with twice n samples or more (a whip)
  const pipe = mk(vec4(min(comp, vec3(peak)), 1)), pipeNear = mk(ov);
  const invN = uniform(1 / N);   // one over the frame's sample count (a whip frame has more, samplesOf)
  const adder = (t) => { const m = new THREE.MeshBasicNodeMaterial({ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true, depthTest: false, depthWrite: false }); m.fragmentNode = MBX > 1 ? texture(t.texture).mul(invN) : texture(t.texture).div(N); return new THREE.QuadMesh(m); };
  const add1 = adder(one), add2 = adder(one2);
  // mbf: the travel of the picture over mbf sample steps at the frame's corners (x, y = -0.8 / +0.8 of the half picture), set per frame
  const mbv = [0, 1, 2, 3].map(() => uniform(new THREE.Vector2()));
  const along = Fn(() => {
    const q = uv(), sx = q.x.sub(0.1).div(0.8), sy = q.y.sub(0.1).div(0.8);
    const step = mix(mix(mbv[0], mbv[1], sx), mix(mbv[2], mbv[3], sx), sy).mul(0.5);   // half picture units to uv
    let sum = vec3(0);
    for (let j = 0; j < MBF_TAPS; j++) sum = sum.add(texture(acc.texture, q.add(step.mul(j / (MBF_TAPS - 1) - 0.5))).rgb);
    return vec4(sum.div(MBF_TAPS), 1);
  });
  const show = new THREE.RenderPipeline(renderer); show.outputNode = MBF > 0 ? along() : vec4(texture(acc.texture).rgb, 1);
  const a2 = texture(acc2.texture); const show2 = new THREE.RenderPipeline(renderer); show2.outputNode = vec4(a2.rgb.div(max(a2.a, 1e-4)), 1);
  const alpha2 = mk(vec4(vec3(a2.a), 1));

  const M = new THREE.Matrix4(), right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), v = new THREE.Vector3();
  const M2 = new THREE.Matrix4(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);

  // the whole-frame camera of export frame k: the exported Blender camera, or with cam=take the take's own. The take's
  // matrix is three.js's world matrix; bsk/world.py keys Blender's camera as R3 x that matrix, and CONV here is R3's
  // inverse, so CONV x (export matrix) = the take's matrix (they agree to 4e-6 on all 1635 frames of video 23).
  const cams = new Map(), nearest = NCAP > 0 ? nearestSeen({ data, geo, CONV }) : null, lensLog = [];
  function camOf(k) {
    let c = cams.get(k); if (c) return c;
    const e = data.frames[k].cam, t = tk(k)?.cam;
    c = { mw: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), far: e.far };
    if (CAM_TAKE) {
      if (!t) throw new Error(`cam=take: the take has no frame ${data.frames[k].f}`);
      c.mw.fromArray(t.m); c.fov = t.fov; c.focus = t.focus; c.lens = e.sensor_h / 2 / Math.tan(t.fov * Math.PI / 360);
      c.fstop = Math.max(1.4, Math.min(8, 6.5 / Math.max(0.6, t.dof)));   // bsk/world.py key_camera_and_light
    } else {
      c.mw.multiplyMatrices(CONV, M.fromArray(e.m)); c.fov = 2 * Math.atan(e.sensor_h / 2 / e.lens) * 180 / Math.PI; c.focus = e.focus; c.lens = e.lens; c.fstop = e.fstop;
    }
    c.mw.decompose(c.p, c.q, sc);
    c.rad = on('dof') && c.focus > 0 ? c.lens / 1000 / c.fstop / 2 : 0;   // the lens's radius in metres
    // deep focus: this page's lens blurs a far point over a circle of lens_mm^2 x (H / sensor) / (fstop x focus_mm) px
    // (compare_look.md change 3's formula), so the radius that keeps it at the shot's cap is cap x focus / (2 x lens_mm x H / sensor)
    if (DEEP) c.rad = Math.min(c.rad, (t ? farCap(t.dof) : 0) * c.focus / (2 * c.lens * H / e.sensor_h));
    if (nearest && t && c.rad > 0) {                     // the near cap: blur circle of a point at depth d = 2 rad x lens_px x |1/d - 1/focus|
      const lensPx = c.lens * H / e.sensor_h, dn = nearest(c.mw, c.fov, W / H, NEAR);
      if (dn < c.focus) c.rad = Math.min(c.rad, NCAP * farCap(t.dof) / (2 * lensPx * (1 / dn - 1 / c.focus)));
      lensLog.push([data.frames[k].f, +dn.toFixed(2), +c.focus.toFixed(2), +(2 * c.rad * lensPx / c.focus).toFixed(1)]);   // frame, nearest seen m, focus m, far blur px
    }
    cams.set(k, c); return c;
  }
  // interface 3: true on the first frame of a new camera take; no sample of a frame may cross it
  function isCut(k) {
    if (k <= 0 || k >= data.frames.length) return true;
    if (data.frames[k].place !== data.frames[k - 1].place) return true;
    const a = tk(k - 1), b = tk(k);
    if (a && b) return typeof b.cut === 'boolean' ? b.cut : a.shot !== b.shot;
    const A = camOf(k - 1), B = camOf(k); return A.p.distanceTo(B.p) > 3 || A.q.angleTo(B.q) > 0.7;   // no take: a camera jump
  }
  // interface 1: sample i of n shows the time k + 0.5 x ((j + 0.5) / n - 0.5), j = i in a shuffled order so that time
  // does not run along with the lens, sun and pixel points. Returns [a, b, u]: the time is u of the way from whole
  // frame a to whole frame b (u = 0: frame a itself). Times before a cut frame or after a take's last frame stay on k.
  const stride = (n) => { let m = Math.max(1, Math.round(n * 0.618)); while (gcd(m, n) > 1) m++; return m; };
  // A sample's time as [frame a, frame b, share u]. Each sample sits at a jittered place in its own slice of the
  // shutter (even slices would draw a thin railing as a comb of copies). At a cut nothing of the other shot is ever
  // used: the shot's own move is carried on over the cut (u under 0 or over 1), so a whip that cuts stays a smear on
  // both sides; mbcut=0 holds the frame still there instead (interface 3 as written: half the samples sharp).
  function sampleTime(k, i, n) {
    if (!MB) return [k, k, 0];
    return timeAt(k, SHUTTER * (((i * stride(n) + (n >> 1)) % n + (MBJ ? halton(i + 1, 5) : 0.5)) / n - 0.5));
  }
  function timeAt(k, d) {   // d frames from frame k (within half a frame) as [frame a, frame b, share of b]
    if (d === 0) return [k, k, 0];
    const before = !isCut(k), after = !isCut(k + 1);
    if (d < 0) return before ? [k - 1, k, 1 + d] : MBEXT && after ? [k, k + 1, d] : [k, k, 0];
    return after ? [k, k + 1, d] : MBEXT && before ? [k - 1, k, 1 + d] : [k, k, 0];
  }
  // the smear of the camera's own move on frame k, in pixels: how far a point on the lens axis (2 m and 5 m away, at
  // the focus distance, and 100 m out: near things travel furthest when the camera itself moves) goes over the open shutter
  function smearPx(k) {
    const c = camOf(k), ty = Math.tan(c.fov * Math.PI / 360), cuts = [isCut(k), isCut(k + 1)]; let most = 0;
    // on the axis and near the four corners (phase R5: a push-in or a roll moves the corners, not the axis)
    for (const dist of [2, 5, c.focus > 0 ? c.focus : 30, 100]) for (const [sx, sy] of [[0, 0], [-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) {
      v2.set(sx * ty * W / H * dist, sy * ty * dist, -dist).applyMatrix4(c.mw);
      const t = [k - 1, k + 1].map((j, q) => {   // the point's travel to each neighbour; null across a cut
        if (cuts[q]) return null;
        const cj = camOf(j), tj = Math.tan(cj.fov * Math.PI / 360);
        v3.copy(v2).applyMatrix4(M2.copy(cj.mw).invert());
        return v3.z > -0.01 ? W : Math.hypot((v3.x / -v3.z / (tj * W / H) - sx) * W / 2, (v3.y / -v3.z / tj - sy) * H / 2);
      });
      const sum = MBEXT && t[0] === null && t[1] !== null ? 2 * t[1] : MBEXT && t[1] === null && t[0] !== null ? 2 * t[0] : (t[0] ?? 0) + (t[1] ?? 0);
      most = Math.max(most, sum * SHUTTER / 2);
    }
    return most;
  }
  // mbf: where four points of the frame (at the focus distance) stand at the shutter's two ends, as the picture's travel
  // over MBF sample steps
  function setAlong(k, n) {
    const c = camOf(k), ty = Math.tan(c.fov * Math.PI / 360), dist = c.focus > 0 ? c.focus : 30, ends = [];
    for (const d of [-SHUTTER / 2, SHUTTER / 2]) {
      const [a, b, u] = timeAt(k, d), e = camAt(a, b, u);
      ends.push({ inv: new THREE.Matrix4().copy(e.mw).invert(), ty: Math.tan(e.fov * Math.PI / 360) });
    }
    [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([sx, sy], j) => {
      const at = ends.map((e) => { v3.set(sx * ty * W / H * dist, sy * ty * dist, -dist).applyMatrix4(c.mw).applyMatrix4(e.inv); return v3.z > -0.01 ? [sx, sy] : [v3.x / -v3.z / (e.ty * W / H), v3.y / -v3.z / e.ty]; });
      mbv[j].value.set((at[1][0] - at[0][0]) / n * MBF, (at[1][1] - at[0][1]) / n * MBF * ALONG_Y);
    });
  }
  const samplesOf = (k) => (MBX > 1 ? Math.min(Math.round(N * MBX), Math.max(N, Math.ceil(smearPx(k) / MBSTEP))) : N);
  const camT = { mw: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, focus: 0, rad: 0, far: 1500 };
  function camAt(a, b, u) {
    const A = camOf(a); if (u === 0) return A;
    const B = camOf(b), lerp = (x, y) => x + (y - x) * u;
    camT.p.lerpVectors(A.p, B.p, u); camT.q.slerpQuaternions(A.q, B.q, u); camT.mw.compose(camT.p, camT.q, ONE);
    camT.fov = lerp(A.fov, B.fov); camT.focus = lerp(A.focus, B.focus); camT.rad = lerp(A.rad, B.rad); camT.far = A.far;
    return camT;
  }
  // the moving objects of whole frame k as position, quaternion, scale (10 numbers each); NaN marks a matrix that does
  // not come apart cleanly (no size, or sheared), which then keeps the rendered frame's own matrix in every sample
  const objStates = new Map();
  function objState(k) {
    let s = objStates.get(k); if (s) return s;
    s = new Float32Array(NM * 10);
    for (let i = 0; i < NM; i++) {
      M.fromArray(FM, (k * NM + i) * 16).decompose(v, qa, sc); M2.compose(v, qa, sc);
      const size = Math.abs(sc.x) + Math.abs(sc.y) + Math.abs(sc.z), e1 = M.elements, e2 = M2.elements;
      let ok = Math.abs(sc.x * sc.y * sc.z) > 1e-12;
      for (let j = 0; j < 12 && ok; j++) if (!(Math.abs(e1[j] - e2[j]) <= 1e-3 * size)) ok = false;
      v.toArray(s, i * 10); qa.toArray(s, i * 10 + 3); sc.toArray(s, i * 10 + 7); if (!ok) s[i * 10 + 3] = NaN;
    }
    for (const key of [...objStates.keys()]) if (Math.abs(key - k) > 2) objStates.delete(key);
    objStates.set(k, s); return s;
  }
  function setObjects(a, b, u) {
    const A = u === 0 ? null : objState(a), B = u === 0 ? null : objState(b), near = u < 0.5 ? a : b;   // near = the frame being rendered
    for (const [m, i] of moving) {
      const o = i * 10;
      if (u === 0) m.matrix.fromArray(FM, (a * NM + i) * 16);
      else {
        const dx = B[o] - A[o], dy = B[o + 1] - A[o + 1], dz = B[o + 2] - A[o + 2];
        if (Number.isNaN(A[o + 3]) || Number.isNaN(B[o + 3]) || dx * dx + dy * dy + dz * dz > TELEPORT * TELEPORT) m.matrix.fromArray(FM, (near * NM + i) * 16);
        else {
          v.set(A[o] + dx * u, A[o + 1] + dy * u, A[o + 2] + dz * u); qa.fromArray(A, o + 3).slerp(qb.fromArray(B, o + 3), u);
          sc.set(A[o + 7] + (B[o + 7] - A[o + 7]) * u, A[o + 8] + (B[o + 8] - A[o + 8]) * u, A[o + 9] + (B[o + 9] - A[o + 9]) * u);
          m.matrix.compose(v, qa, sc);
        }
      }
      m.matrixWorld.multiplyMatrices(CONV, m.matrix);   // every root group is CONV under an untouched scene
    }
  }
  const lampAt = (L, e, m) => {   // Blender point/spot power and matrix
    L.visible = e > 0; L.intensity = e / (4 * Math.PI); L.position.set(m[12], m[13], m[14]);
    if (L.target) L.target.position.set(m[12] - m[8], m[13] - m[9], m[14] - m[10]);
  };
  // the display colour of a haze as the scene-linear value the view transform (exposure, then Khronos Neutral as
  // three.js's NeutralToneMapping) shows as that colour
  const neutral = ([r0, g0, b0]) => {
    const start = 0.8 - 0.04, desat = 0.15, x = Math.min(r0, g0, b0), off = x < 0.08 ? x - 6.25 * x * x : 0.04, c = [r0 - off, g0 - off, b0 - off];
    const peak = Math.max(...c); if (peak < start) return c;
    const d = 1 - start, np = 1 - d * d / (peak + d - start), g = 1 - 1 / (desat * (peak - np) + 1);
    return c.map((q) => q * np / peak * (1 - g) + np * g);
  };
  const fogColours = new Map();
  function fogColour(place) {
    if (fogColours.has(place)) return fogColours.get(place);
    const t = new THREE.Color(P.get('fogc') ? `#${P.get('fogc')}` : FOG.places[place] || FOG.other), want = [t.r, t.g, t.b]; let x = [...want];
    for (let n = 0; n < 200; n++) { const y = neutral(x); x = x.map((q, j) => Math.max(0, q + (want[j] - y[j]))); }
    const c = new THREE.Color(); c.r = x[0] / 2 ** EXPO; c.g = x[1] / 2 ** EXPO; c.b = x[2] / 2 ** EXPO;
    fogColours.set(place, c); return c;
  }

  // set_fixes.js (sz, fix=0 off): objects the camera does not draw on some frames; their shadows stay
  const fixes = SZ && P.get('fix') !== '0' && take ? SET_FIXES[take.video] : null, hides = [];
  for (const h of fixes?.hide || []) for (const root of roots) root.traverse((m) => { if (m.isMesh && m.userData.oname && h.name.test(m.userData.oname) && m.material !== hidden) hides.push([m, m.material, h]); });
  function setFrame(fr) {
    for (const [m, own, h] of hides) m.material = fr.f >= h.from && fr.f <= h.to ? hidden : own;
    if (!(MB && FM)) for (const [m, i] of moving) m.matrix.fromArray(FM || fr.objs.flat(), FM ? (fr.k * NM + i) * 16 : i * 16);
    data.lights.forEach((l, j) => {
      const L = lamps[j]; if (!L) return;
      const [e, m] = fr.lights ? fr.lights[j] : [l.power, l.m];
      lampAt(L, e, m);
    });
    if (snow) snow.mesh.visible = fr.show ? fr.show.snowfall !== false : true;
    scene.environmentIntensity = (fr.amb ?? 1.15) / 1.15 * AMBK;
    for (const s of [scene, over, hold]) s.updateMatrixWorld(true);
    if (snow) snow.update(fr.f / data.fps, fr.cam.m);
    for (const [L, s, k] of [[sun, fr.sun, 1], [fill, fr.fill, FILLK]]) { L.color.setRGB(...s.color, THREE.LinearSRGBColorSpace); L.intensity = s.energy * k; }
    if (FILLC) fill.color.multiply(FILLC);
    if (SUNC) sun.color.copy(SUNC); sun.intensity *= SUNK;
    if (FOG) fogC.value.copy(fogColour(fr.place));
  }
  const aim = (L, d, ang, i, a, b) => {   // the light comes from the unit direction d, moved within its disc
    v.copy(d);
    right.set(0, 1, 0).cross(v); if (right.lengthSq() < 1e-10) right.set(1, 0, 0);   // a light from straight above
    right.normalize(); up.copy(v).cross(right);
    const [x, y] = disc(i, a, b), k = Math.tan(ang / 2);
    L.position.copy(v).addScaledVector(right, x * k).addScaledVector(up, y * k).normalize().multiplyScalar(100);
  };
  const sunDir = (k, out) => { if (SUNQ) return out.copy(SUNQ); const m = data.frames[k].sun.m; return out.set(m[8], m[10], -m[9]).normalize(); };
  // the fill: straight down with sz (fillup) unless the story names a point (the take's fillFrom); else the export's
  // lens-side fill, or with cam=take the same rule worked out from the take's camera (bsk/world.py default_fill_dirs)
  const fillDir = (k, out) => {
    const t = tk(k);
    if (FILL_UP && !t?.fillFrom) return out.copy(UP);
    if (CAM_TAKE && t) {
      const c = t.cam, far = Math.hypot(c.p[0] - c.l[0], c.p[1] - c.l[1], c.p[2] - c.l[2]), src = t.fillFrom || [c.p[0], c.p[1] + 0.4 * Math.max(1, far), c.p[2]];
      out.set(src[0] - c.l[0], src[1] - c.l[1], src[2] - c.l[2]); if (out.lengthSq() < 1e-12) out.set(0, 0.5, 1);
      return out.normalize();
    }
    const m = data.frames[k].fill.m; return out.set(m[8], m[10], -m[9]).normalize();
  };
  function setSample(fr, i, n) {
    const [a, b, u] = sampleTime(fr.k, i, n), c = camAt(a, b, u);
    szTime.value = (fr.f + a + u - fr.k) / data.fps; szSample.value = i;
    if (MB && FM) setObjects(a, b, u);
    if (MB && lamps.length) data.lights.forEach((l, j) => {
      const L = lamps[j], fa = data.frames[a].lights, fb = data.frames[b].lights; if (!L || !fa || !fb) return;
      lampAt(L, fa[j][0] + (fb[j][0] - fa[j][0]) * u, fa[j][1].map((q, x) => q + (fb[j][1][x] - q) * u));
    });
    camera.fov = c.fov; camera.near = NEAR; camera.far = c.far; camera.updateProjectionMatrix();
    camera.matrixWorld.copy(c.mw);
    const e = camera.projectionMatrix.elements;
    const jx = (halton(i + 1, 2) + halton(i + 7, 3) - 1) * 0.75, jy = (halton(i + 1, 5) + halton(i + 11, 7) - 1) * 0.75;   // tent filter, 1.5 px wide
    e[8] += jx * 2 / W; e[9] += jy * 2 / H;
    if (c.rad > 0) {
      const [x, y] = disc(i, 3, 2), r = c.rad, ox = x * r, oy = y * r;
      camera.matrixWorld.extractBasis(right, up, fwd);
      v.setFromMatrixPosition(camera.matrixWorld).addScaledVector(right, ox).addScaledVector(up, oy); camera.matrixWorld.setPosition(v);
      e[8] -= e[0] * ox / c.focus; e[9] -= e[5] * oy / c.focus;
    }
    camera.matrix.copy(camera.matrixWorld); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    sunDir(a, v2); if (u) v2.lerp(sunDir(b, v3), u).normalize();
    aim(sun, v2, 0.0279, i, 2, 5);
    fillDir(a, v2); if (u) v2.lerp(fillDir(b, v3), u).normalize();
    aim(fill, v2, 0.698, i, 5, 3);
  }
  // small ground dressing (sz): seeded pebbles, shells, seaweed and driftwood where the frames scf look (scatter.js)
  let scatterInfo = null;
  if (sw('scatter')) {
    try {
      const [f0, f1] = (P.get('scf') || '0-299').split('-').map(Number), ks = data.frames.filter((fr) => fr.f >= f0 && fr.f <= (f1 ?? f0)).map((fr) => fr.k);
      const res = ks.length ? placeScatter({ data, geo, FM, NM, CONV, frames: ks, aspect: W / H, seed: num('scseed', 23), perView: num('scn', 200),
        cams: ks.filter((k, j) => j % 3 === 0).map((k) => { const c = camOf(k), t = tk(k); return { mw: c.mw, fov: c.fov, wide: t ? t.cam.dof <= WIDE_DOF : true }; }),
        people: ks.flatMap((k) => (tk(k)?.people || []).map((q) => q.p)) }) : null;
      if (res) {
        const flat = P.get('scdbg') === '1' ? new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }) : null; if (flat) flat.colorNode = vec3(1, 0, 1);
        const mat = flat || material(res.material, true), shapes = scatterGeometries(res.seed);
        for (const [kind, inst] of Object.entries(res.kinds)) {
          if (!inst.count) continue;
          const g = shapes[kind]; g.setAttribute('tint', new THREE.InstancedBufferAttribute(inst.tint, 3));
          const mesh = new THREE.InstancedMesh(g, mat, inst.count); mesh.instanceMatrix.array.set(inst.m); mesh.instanceMatrix.needsUpdate = true;
          mesh.frustumCulled = false; mesh.castShadow = !flat; mesh.receiveShadow = true;
          mesh.userData = { lid: -(++lid), rnd: 0.5, lo: new THREE.Vector3(-4, -4, -4), size: new THREE.Vector3(8, 8, 8), isl: 0 };   // no ink line; the material's noise a few cells a piece
          scene.add(mesh); tris += inst.count * (g.index ? g.index.count : g.attributes.position.count) / 3;
        }
        scatterInfo = res.stats;
      } else console.warn('scatter: no ground_* objects, no shingle or sand material, or no frames of scf in this export; nothing placed');
    } catch (err) { console.warn(`scatter failed, the set is rendered without it: ${err.message}`); }
  }

  const device = renderer.backend.device, sync = () => device.queue.onSubmittedWorkDone(), tick = () => renderer._nodes.nodeFrame.update();
  const clear = (t) => { renderer.setRenderTarget(t); renderer.clear(); };
  const addTo = (q, t) => { renderer.autoClear = false; renderer.setRenderTarget(t); q.render(renderer); renderer.autoClear = true; };
  async function frame(fr, n) {
    setFrame(fr); clear(acc); clear(acc2);
    for (let i = 0; i < n; i++) {
      setSample(fr, i, n); nearOnly.value = 0; tick(); renderer.setRenderTarget(one); pipe.render(); addTo(add1, acc);
      if (snow) { nearOnly.value = 1; tick(); renderer.setRenderTarget(one2); pipeNear.render(); addTo(add2, acc2); }
    }
    renderer.setRenderTarget(null); await sync();
  }
  await frame(data.frames[0], 1);
  const tWarm = performance.now() - t0 - tLoad;
  let tRender = 0, tOut = 0, snowCtx = null, mostSamples = N; const posts = [];   // one canvas for the snow pass, bitmaps closed: no leak over a chunk
  const grab = async (p) => { tick(); renderer.setRenderTarget(null); p.render(); return createImageBitmap(renderer.domElement); };
  for (const fr of data.frames.filter((f) => want.has(f.f))) {
    const n = samplesOf(fr.k); invN.value = 1 / n; mostSamples = Math.max(mostSamples, n); peak.value = 24 + (MBCLAMP - 24) * Math.min(1, Math.max(0, n / N - 1));
    let a = performance.now(); await frame(fr, n); tRender += performance.now() - a; a = performance.now();
    const send = (blob, q) => posts.push(fetch(`/out?f=${fr.f}${q}`, { method: 'POST', body: blob }));
    if (posts.length > 8) await Promise.all(posts.splice(0));
    if (MBF > 0) setAlong(fr.k, n);
    if (P.get('mbfdbg') === '1') mbv.forEach((q) => q.value.set(0.05, 0.05 * ALONG_Y));   // a test: travel up and to the right
    tick(); show.render(); send(await new Promise((r) => renderer.domElement.toBlob(r, 'image/jpeg', 0.97)), '');
    if (snow) {   // the near flakes, for composite.py to lay over the people (sNNNNN.png, straight alpha)
      const x = snowCtx || (snowCtx = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true })), cv = x.canvas;
      let bm = await grab(show2); x.clearRect(0, 0, W, H); x.drawImage(bm, 0, 0); bm.close(); const c = x.getImageData(0, 0, W, H); x.clearRect(0, 0, W, H);
      bm = await grab(alpha2); x.drawImage(bm, 0, 0); bm.close(); const al = x.getImageData(0, 0, W, H);
      for (let i = 0; i < c.data.length; i += 4) c.data[i + 3] = al.data[i]; x.putImageData(c, 0, 0);
      send(await cv.convertToBlob({ type: 'image/png' }), '&s=1');
    }
    tOut += performance.now() - a;
  }
  await Promise.all(posts);
  const look = SZ ? { hides: hides.length, mb: MB, mostSamples, deep: DEEP, ncap: NCAP, lens: lensLog.filter((q) => want.has(q[0])).slice(0, 12), fillk: FILLK, fillup: FILL_UP, gik: GIK, fog: FOG ? [FOG.near, FOG.far, FOG.k] : 0, exposure: EXPO, take: !!take, cam: CAM_TAKE ? 'take' : 'export', scatter: scatterInfo } : { sz: 0, cam: CAM_TAKE ? 'take' : 'export' };
  return { look, samples: N, frames: want.size, objects: data.objects.length, materials: mats.size, tris: Math.round(tris), warn: [...tr.warn], loadMs: Math.round(tLoad), warmMs: Math.round(tWarm),
    renderMsPerFrame: Math.round(tRender / want.size), outMsPerFrame: Math.round(tOut / want.size) };
};
