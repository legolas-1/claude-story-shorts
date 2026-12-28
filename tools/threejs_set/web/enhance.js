// Looks on top of Blender's own material, by name (the user's asks of 2026-12-21: more texture on the floor, the
// cabin wood and the mountain; better shine on metal). ?boost=0 gives Blender's material as it is.
import { vec3, vec4, float, dot, pow, max, min, mix, clamp, step, fract, abs, smoothstep, screenCoordinate, positionWorld, positionView, positionGeometry, normalViewGeometry, normalWorldGeometry, uniform, dFdx, dFdy, length, cameraViewMatrix } from 'three/tsl';
import { fbm, bump } from './nodes.js';
const K = Number(new URLSearchParams(location.search).get('boost') ?? 1);
// The reference Shorts look (page.js, query sz; 2026-12-23): the sea (sea=0 off) and the generated paint (coat=0 off).
const QP = new URLSearchParams(location.search), SZ = QP.get('sz') !== '0', sw = (k) => SZ && QP.get(k) !== '0';
const qnum = (k, d) => (QP.get(k) === null || QP.get(k) === '' || Number.isNaN(Number(QP.get(k))) ? d : Number(QP.get(k)));
export const szTime = uniform(0);   // the sample's time in seconds; page.js sets it for every sample
export const szSample = uniform(0);   // the sample's number in its frame; page.js sets it for every sample
// A see-through share as a yes or no per pixel and sample (the frame is the mean of its samples, so 32 samples give
// 32 steps of see-through with no sorting and with depth written): a threshold that differs from pixel to pixel and
// walks through 0..1 over the samples.
const sampleCut = () => fract(fract(screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715))).mul(52.9829189).add(szSample.mul(0.61803399)));
// Surf foam (phase R5, fault: three flat white strips with straight edges read as a board at the waterline). The
// strips stay, drawn as foam: scalloped lobes about 2 m long that reach each strip's edges only in places, lace holes
// of about 20 cm inside, 90 % cover at most, all drifting slowly. foam=0 off; foamk the most cover.
const FOAM = sw('foam') ? { name: /^foam_/, k: qnum('foamk', 0.9) } : null;
// Wet sand (phase R5, fault: the bank's sand, mid brown, met the dry shingle, pale beige, in one step and showed as
// a colour jump over the cut 250/251). The bank is graded by height: down to wettop (0.4 m under the shingle's seam) it
// has the dry sand's colour (the bank's own colour times `dry`: the ratio of the two Blender base colours, times 1.1
// for the bank's slope away from the sun) and its roughness 0.9; by wetlow (0.15 m over video 23's sea at -1.0) it is
// the bank's own colour times wetdark, smooth, and glossy
// (roughness wetr) so the sky shows in it. The line between wanders by 15 cm of height. wet=0 off.
const WET = sw('wet') ? { name: /wet_sand/i, top: qnum('wettop', -0.4), low: qnum('wetlow', -0.85), rough: qnum('wetr', 0.12), dark: qnum('wetdark', 0.8), dry: [1.54, 1.80, 2.12] } : null;
// The sea (study change 7). The study's own values were roughness 0.12 -> 0.30 plus waves; a numeric model of this
// page's specular on video 23's frame 0 (GGX, the 24 clamp, Neutral; 2026-12-23, no render yet) puts the blown patch at
// 19,000 px now, 31,000 px with 0.30 (a wide sheen over the whole sea toward the sun), and 80 px in ~80 glints with
// a near-mirror 0.05, waves of slope 0.30 and half the specular. So the default here is the mirror with waves;
// the study's values are sear=0.30&seak=0.22&seas=1&seac=0.11. To be settled by the first render (out/TESTPLAN_A1.md).
// seat = a colour the water's own colour is multiplied by (linear; phase R3: with the sun behind the lens the sea shows
// its base colour in full sun, a pale turquoise (40,162,186); the tint d09ce4 gives (38,104,167), the blue it had under
// the low sun). seat=0: none.
const hexLin = (h) => [0, 2, 4].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const SEA_TINT = /^[0-9a-f]{6}$/i.test(QP.get('seat') ?? 'd09ce4') ? hexLin(QP.get('seat') ?? 'd09ce4') : null;
const SEA = sw('sea') ? { name: /^water_/, rough: qnum('sear', 0.05), slope: qnum('seak', 0.30), spec: qnum('seas', 0.5), calm: qnum('seac', 0), tint: SEA_TINT } : null;
// bodies from Meshy carry the hue-turn suffix of the set kit's importer (paint_train_h0_0)
// grounds (fault of 2026-12-23: stair-step lines on the sand): gbump=0 gives the old screen-derivative bump; gbk is the
// new one's strength: 0.1, because under a sun 10 degrees up the old strength put half of every ripple in shade
// grain (phase R3): the ground's noise stops at 1.6 cm, so sand 0.3 m from a low lens was smooth blotches 100 px wide.
// A fine octave (3 mm to 0.8 mm) in the colour, full to 1.5 m from the lens and gone by 4 m, where a grain is under a
// pixel and would only flicker. grain=0 off; grk its strength (0.16 = a spread of 10 % in the colour).
const GROUND = sw('gbump') ? { name: /(shingle|sand|gravel|pebble)/i, k: qnum('gbk', 0.05), grain: sw('grain') ? qnum('grk', 0.16) : 0 } : null;
// Stone on generated bodies (phase R5, fault: the rail's sea wall was a blotchy blue-grey speckle). Those bodies
// (name ending _hN_N) carry their own stone picture and normal map; the page's stone chips on top of that turned
// half the facets away from the sun, into the blue fill. hstone = the share of the chips they keep (1 = as before).
const HSTONE = SZ ? qnum('hstone', 0.25) : 1;
const COAT = sw('coat') ? { name: /_h\d+_\d+$/, weight: qnum('coatw', 0.3), rough: qnum('coatr', 0.25) } : null;

// The sea's small waves as a view-space normal: two noise layers (1.3 m and 0.45 m, each with its octave) that slide
// about 0.2 m/s across each other on the world's ground plane, so the sun's reflection breaks into glints that move.
// A layer fades out where a pixel covers more water than half its wave (far water is smooth, never a sparkle of noise);
// `calm` is how much was faded, for the roughness to take over what the normal no longer shows (seac, off by default:
// in the model a rougher far sea blows out in a band under the horizon).
function seaWaves(slope) {
  const p = positionWorld, t = szTime, E = 0.03;
  const one = (x, z) => fbm(vec3(x.add(t.mul(0.16)), z.add(t.mul(0.12)), t.mul(0.25)).div(1.3), 1, 0.5);
  const two = (x, z) => fbm(vec3(x.sub(t.mul(0.10)), z.add(t.mul(0.17)), t.mul(0.40).add(7)).div(0.45), 1, 0.5);
  const grad = (h) => { const h0 = h(p.x, p.z).toVar(); return [h(p.x.add(E), p.z).sub(h0).div(E), h(p.x, p.z.add(E)).sub(h0).div(E)]; };
  const foot = length(dFdx(p.xz)).add(length(dFdy(p.xz))).toVar();   // metres of water under one pixel
  const k1 = clamp(float(0.325).div(max(foot, float(1e-4))), 0, 1).toVar(), k2 = clamp(float(0.11).div(max(foot, float(1e-4))), 0, 1).toVar();
  const [ax, az] = grad(one), [bx, bz] = grad(two);
  const sx = ax.mul(k1).add(bx.mul(k2).mul(0.35)).mul(slope), sz = az.mul(k1).add(bz.mul(k2).mul(0.35)).mul(slope);
  const world = vec3(sx.negate(), 1, sz.negate()).normalize();
  return { normal: cameraViewMatrix.mul(vec4(world, 0)).xyz.normalize(), calm: float(1).sub(k1.add(k2).mul(0.5)) };
}
// The ground's bump from the height's own slope in the world (two more height samples 2 cm along x and z) instead of
// screen derivatives: those are one value per 2 x 2 pixels, which a low sun turns into stair-step edges on the sand.
function groundBump(height, k) {
  const p = positionWorld, E = 0.02, h0 = height(p).toVar();
  const gx = height(p.add(vec3(E, 0, 0))).sub(h0).div(E), gz = height(p.add(vec3(0, 0, E))).sub(h0).div(E);
  const world = normalWorldGeometry.sub(vec3(gx, 0, gz).mul(k)).normalize();
  return cameraViewMatrix.mul(vec4(world, 0)).xyz.normalize();
}
const WOOD = /^(deck_larch|plat_|edge_beam|Structure|Terras|House|Stairs|Door|Roof|Chair|Table|Window|plywood|wood fine|table_|fence_wood|crate_|barrel_(oak|head)|chalet_log|cart_wood|box_pine|wooden_ladder)/;
const PEAK = /^(alp_|ridge|slope|.*rock)/i;
const PAINT = /^(Main-Engine|Engine-(Red|MainBlack|Blackpaint)|Tend-(Body|Blackpaint)|tend-red|trim)/;
// The set kit's generic names (?kit=1, every set made with tools/blender_set_kit, 2026-12-22): video 22's looks for any
// new set by what its materials are called. Without kit=1 (video 22) nothing below changes.
const KIT = new URLSearchParams(location.search).get('kit') === '1';
const WOOD_G = /(wood|timber|plank|oak|pine|walnut|teak|cedar|birch|maple|crate|barrel|beam|board)/i, NOT_WOOD = /(needle|leaf|leaves|foliage|grass)/i;
const STONE_G = /(stone|rock|brick|cobble|concrete|granite|marble|cliff|boulder|slate|plaster|gravel)/i;
const PAINT_G = /(paint|lacquer|enamel|gloss|car_?body)/i;
const METAL_G = /(?<![a-z])(metal|brass|iron|steel|chrome|gold|silver|copper|bronze|alumin|nickel|pewter|tin(?![a-z]))/i, DULL = /(rust|patina|corrod|verdigris)/i;
const lum = (c) => max(dot(c, vec3(0.2126, 0.7152, 0.0722)), float(1e-4));

export function enhance(name, s) {
  if (!name || s.emission || s.overlay) return s;
  const r = { ...s, specK: 0.5 };                      // rough things under a roof must not mirror the open sky
  if (SEA && SEA.name.test(name)) {                    // study change 7: a rougher sea with small moving waves
    const w = seaWaves(SEA.slope);
    r.normal = w.normal; r.rough = SEA.calm ? float(SEA.rough).add(w.calm.mul(SEA.calm)) : float(SEA.rough); r.spec = s.spec.mul(SEA.spec);
    if (SEA.tint && SEA.tint.some((v) => v !== 1)) r.color = s.color.mul(vec3(...SEA.tint));
    return r;
  }
  if (FOAM && FOAM.name.test(name)) {
    const p = positionWorld, t = szTime, edge = float(0.5).sub(abs(positionGeometry.z)).mul(2);   // 0 at a strip's two long edges, 1 on its middle line
    const lobes = fbm(vec3(p.x.mul(0.45), p.z.mul(1.5), t.mul(0.15)), 3, 0.5), lace = fbm(vec3(p.x.mul(5), p.z.mul(5), t.mul(0.3).add(3)), 3, 0.6);
    const cover = smoothstep(0.45, 0.6, lobes.mul(0.9).add(edge.mul(0.35))).mul(mix(float(0.25), float(1), smoothstep(0.3, 0.62, lace))).mul(FOAM.k);
    r.alpha = step(sampleCut(), cover); r.noShadow = true;
    return r;
  }
  if (!K) return r;
  const wood = WOOD.test(name) || (KIT && WOOD_G.test(name) && !NOT_WOOD.test(name));
  const stone = KIT && !wood && !PEAK.test(name) && STONE_G.test(name);
  if (wood) {                               // grain: contrast round a mid tone, plus fine fibres
    const c = r.color.toVar(), l = lum(c);
    const fibre = fbm(positionGeometry.mul(vec3(9, 9, 9)), 6, 0.7).sub(0.5);
    r.color = c.mul(pow(l.div(0.1), float(0.28 * K))).mul(fibre.mul(0.5 * K).add(1)).clamp(0, 1);
    if (r.normal) r.normal = mix(normalViewGeometry, r.normal, 1 + 0.6 * K).normalize();
  } else if (stone) {                                  // stone and brick at prop scale: chips and a broken surface
    const p = positionWorld, big = fbm(p.mul(vec3(0.7, 0.7, 0.7)), 6, 0.6), fine = fbm(p.mul(vec3(4, 4, 4)), 5, 0.65);
    const own = /_h\d+_\d+$/.test(name) ? HSTONE : 1;   // a generated body keeps this share of the chips
    if (GROUND && GROUND.name.test(name)) r.normal = groundBump((q) => fbm(q.mul(vec3(0.7, 0.7, 0.7)), 6, 0.6).mul(1.2 * K).add(fbm(q.mul(vec3(4, 4, 4)), 5, 0.65).mul(0.5 * K)), GROUND.k);
    else r.normal = bump(big.mul(1.2 * K * own).add(fine.mul(0.5 * K * own)), float(1), float(1), r.normal || normalViewGeometry);
    r.color = r.color.mul(mix(float(1), clamp(big.mul(0.9).add(fine.mul(0.5)).add(0.3), 0.8, 1.12), 0.6 * K * own));
    if (GROUND && GROUND.grain && GROUND.name.test(name)) {
      const near = clamp(positionView.z.negate().sub(4).div(1.5 - 4), 0, 1), g = fbm(p.mul(vec3(300, 300, 300)), 3, 0.6).sub(0.5);
      r.color = r.color.mul(g.mul(5 * GROUND.grain).mul(near).add(1));   // fbm - 0.5 has a spread of about 0.12, so 5 x 0.16 moves the colour by 10 % (spread)
    }
    if (WET && WET.name.test(name)) {
      const h = p.y.add(fbm(p.mul(vec3(0.35, 0.35, 0.35)), 2, 0.5).sub(0.5).mul(0.3)), w = smoothstep(0, 1, h.sub(WET.top).div(WET.low - WET.top)).toVar();
      r.color = r.color.mul(mix(vec3(...WET.dry), vec3(WET.dark), w));
      r.rough = mix(float(0.9), float(WET.rough), w); r.specK = 1;
      r.normal = mix(r.normal, normalViewGeometry, w.mul(0.75)).normalize();   // wet sand lies smooth
    }
  } else if (PEAK.test(name)) {                        // rock ribs and wind-packed snow
    const p = positionWorld, big = fbm(p.mul(vec3(0.05, 0.02, 0.05)), 8, 0.62), fine = fbm(p.mul(vec3(0.22, 0.07, 0.22)), 6, 0.65);
    r.normal = bump(big.mul(12 * K).add(fine.mul(1.6 * K)), float(1), float(1), r.normal || normalViewGeometry);
    r.color = r.color.mul(mix(float(1), clamp(big.mul(1.6).add(fine.mul(0.8)).sub(0.2), 0.62, 1.12), 0.75 * K));
  }
  if (KIT && METAL_G.test(name) && !DULL.test(name)) { r.metal = max(s.metal, float(0.9)); r.rough = min(r.rough, float(0.3)); r.specK = 1; }
  if (PAINT.test(name) || (KIT && PAINT_G.test(name))) {
    r.rough = r.rough.mul(1 - 0.35 * K); r.specK = 1;
    if (COAT && COAT.name.test(name)) { r.coat = COAT.weight * K; r.coatR = COAT.rough; }   // study changes 11, 13: a softer coat on generated bodies
    else { r.coat = Math.max(r.coat || 0, 0.8 * K); r.coatR = 0.06; }
  }
  r.rough = mix(r.rough, r.rough.mul(0.62), clamp(s.metal, 0, 1).mul(K));   // bare metal: a tighter, brighter shine
  return r;
}
