// Napoleonic kit cast (2026-12-13, first used by 20_napoleon_bridge_bluff): Vienna, November 1805 - two French
// marshals, Austrian guards and their general, French grenadiers, the judges of an Austrian court martial. Shared by both
// copies of the character code (engine/chars and engine/chars_full spread these into LOOKS and SHAPES). The coat and the
// hats are drawn in ./dress.ts (outfit 'coatee'; hats 'bicorne', 'bearskin', 'helmet').
// Colours: the two heroes share the hero colour, magenta (plume tips, Murat's breeches, Lannes' sash), which no set
// uses; the Austrians are white with black and yellow; the grenadiers French blue with white and red.
// GRADE v12 palette (2026-12-13, kit-docs 27 fix 3): magenta is the one loud colour. Every coat and trouser is deep
// (navy, deep green, dark grey, deep red; luma 0.10-0.20) or white, and the gold and yellow trims are muted ochre.
import type {Look} from '../../chars_full/charparts';

type Shape = {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number};
export type NapoleonicWho = 'murat' | 'lannes' | 'auguard' | 'auguard2' | 'autorch' | 'augeneral' | 'grenadier' | 'grenadier2' | 'judge' | 'judge2'
  | 'gunner' | 'gunner2' | 'auclerk';

const GOLD = '#c0a050', HERO = '#d02a7a', AU_BLACK = '#24201f', AU_YELLOW = '#b8963e';
const AU_PANTS = '#2c4468', DEEP_RED = '#8a2226', FR_BLUE = '#1c2a5e';

export const NAPOLEONIC_LOOKS: Record<NapoleonicWho, Look> = {
  // the loud marshal (Murat, never named): sky-blue coat covered in gold braid, magenta breeches, a tall white and
  // magenta plume on a gold-laced bicorne
  murat: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'wave', hat: 'bicorne', hatCol: '#1e1a1c', hatBand: GOLD, outfit: 'coatee', main: '#1e3272', second: GOLD, accent: GOLD, pants: HERO,
    braid: GOLD, epaulet: GOLD, plume: '#fbf7ee', plume2: HERO, plumeH: 0.24, cockade: true, shoe: '#1a1618'},
  // the other marshal (Lannes, never named): dark blue coat with gold lapels, a magenta sash, white breeches
  lannes: {skin: '#f0d2b6', hair: '#6a3a22', hairStyle: 'part', hat: 'bicorne', hatCol: '#1e1a1c', hatBand: GOLD, outfit: 'coatee', main: FR_BLUE, second: GOLD, accent: GOLD, pants: '#f6f1e6',
    lapel: GOLD, sash: HERO, sash2: GOLD, epaulet: GOLD, plume: '#fbf7ee', plume2: HERO, plumeH: 0.16, cockade: true, shoe: '#1a1618'},
  // Austrian guards and gunners: white coats, black collar and piping, yellow buttons, the crested helmet, light blue
  // (Hungarian) trousers
  auguard: {skin: '#ecc8a8', hair: '#4a2e1e', hairStyle: 'part', hat: 'helmet', hatCol: AU_BLACK, hatBand: AU_YELLOW, outfit: 'coatee', main: '#f6f3ea', second: AU_BLACK, accent: AU_YELLOW, pants: AU_PANTS, shoe: '#1a1618'},
  // the sergeant: stocky, a big moustache, a black and yellow sash
  auguard2: {skin: '#e2b48e', hair: '#3a2a22', hairStyle: 'part', hat: 'helmet', hatCol: AU_BLACK, hatBand: AU_YELLOW, outfit: 'coatee', main: '#f6f3ea', second: AU_BLACK, accent: AU_YELLOW, pants: AU_PANTS,
    sash: AU_YELLOW, sash2: AU_BLACK, mustache: true, wide: 1.18, shoe: '#1a1618'},
  // the young guard with the torch: smaller, a big head
  autorch: {skin: '#f8e6d6', hair: '#a86a2a', hairStyle: 'kid', hat: 'helmet', hatCol: AU_BLACK, hatBand: AU_YELLOW, outfit: 'coatee', main: '#f6f3ea', second: AU_BLACK, accent: AU_YELLOW, pants: AU_PANTS, scale: 0.9, headK: 1.06, shoe: '#1a1618'},
  // the Austrian general (on foot): white coat, red collar and trousers, gold, a black-yellow sash, a grey moustache,
  // a bicorne with a green feather edge
  augeneral: {skin: '#f4dcc6', hair: '#cfcac6', hairStyle: 'part', hat: 'bicorne', hatCol: '#1e1a1c', hatBand: GOLD, outfit: 'coatee', main: '#f6f3ea', second: DEEP_RED, accent: GOLD, pants: DEEP_RED,
    sash: AU_YELLOW, sash2: AU_BLACK, epaulet: GOLD, plume: '#3f8a4a', plumeH: 0.09, mustache: true, wide: 1.08, shoe: '#1a1618'},
  // French grenadiers: tall black bearskins with red cords and plume, blue coats, white lapels and cross belts, red
  // epaulettes, a moustache
  grenadier: {skin: '#e8c4a2', hair: '#2a1f1a', hairStyle: 'part', hat: 'bearskin', hatCol: '#1c181a', hatBand: DEEP_RED, outfit: 'coatee', main: FR_BLUE, second: DEEP_RED, accent: '#e8d8a8', pants: '#f6f1e6',
    lapel: '#f6f1e6', belts: '#fbf8f0', epaulet: DEEP_RED, plume: DEEP_RED, mustache: true, shoe: '#1a1618'},
  grenadier2: {skin: '#f0d2b6', hair: '#5a3a22', hairStyle: 'part', hat: 'bearskin', hatCol: '#1c181a', hatBand: DEEP_RED, outfit: 'coatee', main: FR_BLUE, second: DEEP_RED, accent: '#e8d8a8', pants: '#f6f1e6',
    lapel: '#f6f1e6', belts: '#fbf8f0', epaulet: DEEP_RED, plume: DEEP_RED, wide: 1.08, shoe: '#1a1618'},
  // the judges of the court martial: bare-headed, powdered hair, dark coats (dark green with red facings, dark grey)
  judge: {skin: '#f4dcc6', hair: '#eceae6', hairStyle: 'part', outfit: 'coatee', main: '#2c4a3a', second: DEEP_RED, accent: GOLD, pants: '#2c4a3a', epaulet: GOLD, glasses: true, shoe: '#1a1618'},
  judge2: {skin: '#f0d0b8', hair: '#dedad4', hairStyle: 'part', outfit: 'coatee', main: '#3a3a46', second: AU_BLACK, accent: GOLD, pants: '#3a3a46', sash: AU_YELLOW, sash2: AU_BLACK, mustache: true, wide: 1.1, shoe: '#1a1618'},
  // Austrian gunners (artillery): brown coats with red facings, black felt hats, buff breeches - the gun crews at work
  gunner: {skin: '#e8c2a0', hair: '#3a2a22', hairStyle: 'part', hat: 'felt', hatCol: '#1e1a1c', hatBand: '#1e1a1c', outfit: 'coatee', main: '#3e3834', second: DEEP_RED, accent: AU_YELLOW, pants: '#e8dcc4', belts: '#fbf8f0', shoe: '#1a1618'},
  gunner2: {skin: '#f0d0b0', hair: '#8a5a2a', hairStyle: 'part', hat: 'felt', hatCol: '#1e1a1c', hatBand: '#1e1a1c', outfit: 'coatee', main: '#3e3834', second: DEEP_RED, accent: AU_YELLOW, pants: '#e8dcc4', mustache: true, wide: 1.1, shoe: '#1a1618'},
  // the court's clerk: a plain dark blue civilian coat, bare-headed, powdered hair, glasses
  auclerk: {skin: '#f2d6c0', hair: '#e2ded8', hairStyle: 'part', outfit: 'coatee', main: '#34466a', second: '#34466a', accent: '#d8d0c0', pants: '#34466a', glasses: true, scale: 0.96, shoe: '#1a1618'},
};

export const NAPOLEONIC_SHAPES: Record<NapoleonicWho, Shape> = {
  murat:      {w: 1.0, h: 1.0, jaw: -0.02, sq: 2.2, sk: 0.03, lean: -0.02, tilt: -0.08},   // dashing, hat cocked
  lannes:     {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.35, sk: -0.02, lean: -0.012, tilt: 0.06},
  auguard:    {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.3, sk: 0.02, lean: 0.0, tilt: 0.0},
  auguard2:   {w: 1.05, h: 0.97, jaw: 0.14, sq: 2.45, sk: -0.02, lean: 0.01, tilt: 0.0},    // square, stocky
  autorch:    {w: 1.02, h: 0.97, jaw: 0.02, sq: 2.0, sk: 0.03, lean: 0.0, tilt: 0.05},
  augeneral:  {w: 1.03, h: 0.98, jaw: 0.1, sq: 2.35, sk: -0.02, lean: 0.016, tilt: 0.0},    // jowly, stiff
  grenadier:  {w: 1.04, h: 0.97, jaw: 0.12, sq: 2.4, sk: 0.02, lean: 0.0, tilt: 0.0},
  grenadier2: {w: 1.02, h: 0.98, jaw: 0.08, sq: 2.3, sk: -0.03, lean: 0.0, tilt: 0.0},
  judge:      {w: 0.99, h: 1.0, jaw: -0.04, sq: 2.25, sk: 0.02, lean: 0.012, tilt: 0.0},    // narrow, severe
  judge2:     {w: 1.04, h: 0.97, jaw: 0.12, sq: 2.35, sk: -0.02, lean: 0.016, tilt: 0.0},
  gunner:     {w: 1.03, h: 0.98, jaw: 0.1, sq: 2.3, sk: 0.02, lean: 0.0, tilt: 0.0},
  gunner2:    {w: 1.05, h: 0.97, jaw: 0.14, sq: 2.4, sk: -0.02, lean: 0.01, tilt: 0.0},
  auclerk:    {w: 0.98, h: 1.0, jaw: -0.06, sq: 2.2, sk: 0.03, lean: 0.02, tilt: 0.04},
};
