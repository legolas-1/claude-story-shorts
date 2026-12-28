// Georgian kit cast (2026-12-09, first used by 17_blind_jack_metcalf_england): England in the 1760s. Shared by both copies
// of the character code (engine/chars and engine/chars_full spread these into LOOKS and SHAPES).
//   frock      a long coat to the knees over a buff waistcoat, a white stock at the neck, brass buttons, breeches between the skirts
//   waistcoat  shirt sleeves and a waistcoat (a man who has taken his coat off)
//   smock      a labourer's linen smock, gathered on the chest, to mid-thigh
//   hats       tricorn (three-cornered, brim turned up; hatBand = the lace on its edge), felt (round low crown, wide soft
//              brim, for working men), mobcap (a woman's white puffed cap; hatBand = its ribbon)
import type {Look} from '../../chars_full/charparts';

type Shape = {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number};
export type GeorgianWho = 'jack' | 'trader' | 'tradershirt' | 'squire' | 'squire2' | 'navvy' | 'navvy2' | 'goodwife' | 'lad' | 'gaffer' | 'trader2';

export const GEORGIAN_LOOKS: Record<GeorgianWho, Look> = {
  // Blind Jack Metcalf: very tall (he stood over six feet), olive frock coat, buff waistcoat, black tricorn; blind = small
  // dark round spectacles over shut eyes in every shot
  jack: {skin: '#f0d0b2', hair: '#5a3a26', hairStyle: 'part', hat: 'tricorn', blind: true, hatCol: '#2a2226', hatBand: '#2a2226', outfit: 'frock', main: '#5a6b3e', second: '#c9a86a', accent: '#d8b04a', pants: '#6a5038', scale: 1.12, shoe: '#2a1d1a'},
  // the loud cloth trader (made up): fat, a fine red coat with gold buttons, gold lace on his hat
  trader: {skin: '#f6d2bc', hair: '#8a7a70', hairStyle: 'part', hat: 'tricorn', hatCol: '#1e1a1c', hatBand: '#d8b04a', outfit: 'frock', main: '#c8302a', second: '#f2d27a', accent: '#e8c050', pants: '#3a2e3a', wide: 1.32, shoe: '#1a1618'},
  // the same trader after he hands over the coat: shirt sleeves and the yellow waistcoat
  tradershirt: {skin: '#f6d2bc', hair: '#8a7a70', hairStyle: 'part', hat: 'tricorn', hatCol: '#1e1a1c', hatBand: '#d8b04a', outfit: 'waistcoat', main: '#f6f1e4', second: '#f2d27a', accent: '#e8c050', pants: '#3a2e3a', wide: 1.32, shoe: '#1a1618'},
  // the road bosses (turnpike trustees): powdered hair, blue and black coats
  squire: {skin: '#f4dcc6', hair: '#eceae6', hairStyle: 'part', hat: 'tricorn', hatCol: '#1e1a1c', hatBand: '#eceae6', outfit: 'frock', main: '#2f4a7a', second: '#f4ead6', accent: '#d8b04a', pants: '#f2ead8', shoe: '#1a1618'},
  squire2: {skin: '#f0d0b8', hair: '#dedad4', hairStyle: 'part', hat: 'tricorn', hatCol: '#2a2226', hatBand: '#2a2226', outfit: 'frock', main: '#2b2a33', second: '#7a2e2a', accent: '#c9ccd4', pants: '#2b2a33', wide: 1.1, glasses: true, shoe: '#1a1618'},
  // Jack's road men: linen smocks, felt hats
  navvy: {skin: '#e2b48e', hair: '#6a4a2a', hairStyle: 'part', hat: 'felt', hatCol: '#5a4a3a', outfit: 'smock', main: '#e8dcc0', second: '#f6efdc', accent: '#8a6a4a', pants: '#5a4a3a', bigArms: true, wide: 1.1, mustache: true, shoe: '#3a2620'},
  navvy2: {skin: '#f0d2b6', hair: '#2a1f1a', hairStyle: 'slick', hat: 'felt', hatCol: '#3a3a36', outfit: 'smock', main: '#b8a888', second: '#efe6d0', accent: '#6a4a2a', pants: '#4a4038', bigArms: true, shoe: '#3a2620'},
  // the crowd: a market wife in a mobcap and apron, a boy in a smock
  goodwife: {skin: '#f8e6d6', hair: '#7a3b22', hairStyle: 'bun', hat: 'mobcap', hatCol: '#fbf7ee', hatBand: '#c8432a', outfit: 'dress', main: '#3f6a8a', second: '#f4ead6', accent: '#7a2f1c', apron: true, shoe: '#2a1d1a'},
  lad: {skin: '#f8e6d6', hair: '#a86a2a', hairStyle: 'kid', hat: 'felt', hatCol: '#6a5a3a', outfit: 'smock', main: '#d8c8a0', second: '#f4ead6', accent: '#7a3b22', pants: '#5a4a3a', scale: 0.64, headK: 1.12, shoe: '#3a2620'},
  // the toll-gate keeper: an old man in his waistcoat
  gaffer: {skin: '#f4dcc6', hair: '#eceae6', hairStyle: 'part', hat: 'tricorn', hatCol: '#3a2a22', hatBand: '#3a2a22', outfit: 'waistcoat', main: '#f4efe2', second: '#5a6e4a', accent: '#d8b04a', pants: '#4a3a2c', glasses: true, scale: 0.95, shoe: '#2a1d1a'},
  // the other cloth traders riding to market
  trader2: {skin: '#dcae8c', hair: '#2a1f1a', hairStyle: 'part', hat: 'tricorn', hatCol: '#2a2226', hatBand: '#2a2226', outfit: 'frock', main: '#3f7a5a', second: '#e8d8b8', accent: '#d8b04a', pants: '#3a3a48', mustache: true, shoe: '#1a1618'},
};

export const GEORGIAN_SHAPES: Record<GeorgianWho, Shape> = {
  jack:        {w: 1.0, h: 1.0, jaw: 0.06, sq: 2.3, sk: 0.02, lean: -0.01, tilt: 0.0},     // long calm ball, upright
  trader:      {w: 1.06, h: 0.96, jaw: 0.16, sq: 2.1, sk: -0.03, lean: 0.024, tilt: 0.1},  // jowly, pompous
  tradershirt: {w: 1.06, h: 0.96, jaw: 0.16, sq: 2.1, sk: -0.03, lean: 0.024, tilt: 0.1},
  squire:      {w: 0.99, h: 1.0, jaw: -0.04, sq: 2.3, sk: 0.02, lean: -0.014, tilt: 0.0},  // narrow, stiff
  squire2:     {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.35, sk: -0.02, lean: 0.016, tilt: 0.0},
  navvy:       {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.1},   // square, strong
  navvy2:      {w: 1.02, h: 0.98, jaw: 0.06, sq: 2.3, sk: -0.03, lean: 0.01, tilt: 0.12},
  goodwife:    {w: 1.02, h: 0.97, jaw: 0.08, sq: 2.05, sk: 0.02, lean: 0.012, tilt: 0.0},
  lad:         {w: 1.02, h: 0.97, jaw: 0.04, sq: 2.0, sk: 0.03, lean: 0.0, tilt: -0.18},
  gaffer:      {w: 1.01, h: 0.97, jaw: 0.1, sq: 2.05, sk: -0.03, lean: 0.024, tilt: 0.0},
  trader2:     {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.35, sk: 0.03, lean: -0.012, tilt: -0.08},
};
