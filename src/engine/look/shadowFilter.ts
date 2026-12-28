// Stable soft shadows (2026-12-09, Blind Jack v1 review: "the shadows flicker under the people and everywhere").
//
// three r187's PCF shadow filter takes 5 taps on a Vogel disk and turns the disk per pixel by interleaved gradient noise
// of gl_FragCoord. That noise is fixed to the SCREEN, and with our wide radius (LOOK shr 12 texels) every soft shadow
// edge becomes a screen-locked dither. Without temporal anti-aliasing to average it out, the dither stays still while the
// world moves under it, so every shadow edge crawls and shimmers whenever the camera moves.
//
// This replaces that filter with a fixed grid of hardware-PCF taps in shadow-map space. The taps are tied to the shadow
// map (and so to the world, the shadow box being snapped to whole texels in Video.tsx), so a still shadow renders the same
// every frame, whatever the camera does. Import this module once before any material compiles (Video.tsx does).
import * as THREE from 'three';
import {X} from './look';

/** taps per side of the grid (GRID x GRID hardware 2x2 PCF taps); 9 = 81 taps, spacing radius / 4 texels */
const GRID = 9;

const STABLE_PCF = `
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				// stable grid PCF (engine/look/shadowFilter.ts): no screen-space noise, so soft edges hold still
				float sum = 0.0;
				for ( int iy = 0; iy < ${GRID}; iy ++ ) {
					for ( int ix = 0; ix < ${GRID}; ix ++ ) {
						vec2 o = ( vec2( float( ix ), float( iy ) ) / ${(GRID - 1).toFixed(1)} * 2.0 - 1.0 ) * radius;
						sum += texture( shadowMap, vec3( shadowCoord.xy + o, shadowCoord.z ) );
					}
				}
				shadow = sum / ${(GRID * GRID).toFixed(1)};
`;

// the noisy block of three's PCF getShadow: texelSize, radius, the IGN rotation and the 5 Vogel taps
const NOISY_PCF = /vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;\s*vec2 radius = shadowRadius \* texelSize;\s*(\/\/[^\n]*\s*)*float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \(\s*(texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \) \)\s*\+?\s*){5}\) \* 0\.2;/g;

/** number of PCF blocks replaced (0 = three changed its shader: the check fails loudly instead of flickering quietly) */
export const STABLE_SHADOW_PATCHED: number = (() => {
  if (X('noisypcf')) return -1;   // exp: three's own noisy filter, for A/B
  const src = THREE.ShaderChunk.shadowmap_pars_fragment;
  const n = (src.match(NOISY_PCF) || []).length;
  if (n === 0) throw new Error('shadowFilter: three PCF shader block not found (three upgraded?): update engine/look/shadowFilter.ts');
  THREE.ShaderChunk.shadowmap_pars_fragment = src.replace(NOISY_PCF, STABLE_PCF);
  return n;
})();
