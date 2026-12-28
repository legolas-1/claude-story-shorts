// Alpine kit cast (2026-12-12, first used by 19_canton_where_horses_towed): a Swiss mountain canton around 1900-1925 -
// farmers and carters, village women, a border guard, an early motorist, a village photographer, the men who vote.
// Shared by both copies of the character code (engine/chars and engine/chars_full spread these into LOOKS and SHAPES).
// No new hat drawings: the period's hats are the kit's existing ones -
//   felt     a farmer's / carter's soft round felt hat (the Georgian one; dark brown-black here)
//   cap      a peaked cap: the motorist's driving cap, the border guard's kepi-like uniform cap
//   (none)   village women go bare-headed with a bun; the clerk and the photographer go bare-headed indoors
// Outfits: frock = a long coat (the motorist's pale dust coat, the voter's dark Sunday coat), smock = a farmer's blue
// work smock, waistcoat = shirt sleeves and a dark waistcoat, suit = the guard's grey-green uniform tunic, dress + apron
// = a village woman. Colours stay earthy and low-saturation: the look lifts warm colours a lot.
import type {Look} from '../../chars_full/charparts';

type Shape = {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number};
export type AlpineWho = 'motorist' | 'guard' | 'carter' | 'carter2' | 'dame' | 'goodman' | 'bub' | 'snapper' | 'voter' | 'clerk';

export const ALPINE_LOOKS: Record<AlpineWho, Look> = {
  // the driver: a pale khaki dust coat, a brown driving cap, round driving glasses, a proud moustache
  motorist: {skin: '#f4dcc6', hair: '#4a2e1e', hairStyle: 'part', hat: 'cap', hatCol: '#6a4a2e', outfit: 'frock', main: '#c8b48a', second: '#f4ead6', accent: '#7a3b22', pants: '#5a4a38', glasses: true, mustache: true, shoe: '#3a2620'},
  // the border guard: grey-green tunic, dark green peaked cap, a big moustache
  guard: {skin: '#ecc8a8', hair: '#3a2a22', hairStyle: 'part', hat: 'cap', hatCol: '#2f4232', outfit: 'suit', main: '#5a6a52', second: '#e8e2d2', accent: '#c8a040', pants: '#3f4a3a', mustache: true, wide: 1.08, shoe: '#1a1618'},
  // carters / farmers: a blue work smock and a felt hat; a waistcoat in shirt sleeves
  carter: {skin: '#e2b48e', hair: '#5a3a22', hairStyle: 'part', hat: 'felt', hatCol: '#3a2e26', hatBand: '#2a1f1a', outfit: 'smock', main: '#3f5a7a', second: '#efe4cc', accent: '#8a6a4a', pants: '#4a4038', bigArms: true, mustache: true, wide: 1.12, shoe: '#3a2620'},
  carter2: {skin: '#eac2a0', hair: '#2a1f1a', hairStyle: 'part', hat: 'felt', hatCol: '#5a4632', hatBand: '#2a1f1a', outfit: 'waistcoat', main: '#efe6d2', second: '#3a3a3e', accent: '#a8443a', pants: '#4a4e5a', bigArms: true, shoe: '#3a2620'},
  // a village grandmother: dark dress, white apron, grey bun
  dame: {skin: '#f8e9dc', hair: '#cfcac6', hairStyle: 'bun', outfit: 'dress', main: '#3a3a4e', second: '#f7f0e2', accent: '#a8443a', apron: true, scale: 0.95, shoe: '#2a1d1a'},
  // an old villager: white hair, felt hat, waistcoat
  goodman: {skin: '#f4dcc6', hair: '#eceae6', hairStyle: 'part', hat: 'felt', hatCol: '#4a3a2e', hatBand: '#2a1f1a', outfit: 'waistcoat', main: '#efe4cc', second: '#5a3a2a', accent: '#2f6f73', pants: '#4a4038', glasses: true, mustache: true, scale: 0.95, shoe: '#2a1d1a'},
  // a village boy in a smock, bare-headed
  bub: {skin: '#f8e6d6', hair: '#8a5a2a', hairStyle: 'kid', outfit: 'kid', main: '#a8443a', second: '#4a5a7a', accent: '#efe4cc', scale: 0.64, headK: 1.12, shoe: '#3a2620'},
  // the village photographer: ginger hair, round glasses, clean-shaven, a tan waistcoat, bare-headed (his head goes
  // under the black cloth). 19 v1 review: slick dark hair, a small moustache and a dark coat read as a Hitler caricature
  snapper: {skin: '#f2d6bd', hair: '#b8662c', hairStyle: 'part', outfit: 'waistcoat', main: '#efe6d2', second: '#6a5a3a', accent: '#c8a040', pants: '#4a4038', glasses: true, shoe: '#2a1d1a'},
  // the car-owning voter: a dark Sunday coat and a felt hat, glares at the NO tally
  voter: {skin: '#f0d2b6', hair: '#5a3a28', hairStyle: 'part', hat: 'felt', hatCol: '#26242c', hatBand: '#4a4650', outfit: 'frock', main: '#33343e', second: '#f4ead6', accent: '#a8443a', pants: '#2a2b33', mustache: true, wide: 1.06, shoe: '#16161c'},
  // the vote clerk who chalks the tally: shirt sleeves, waistcoat, glasses
  clerk: {skin: '#f4dcc6', hair: '#b8b4b0', hairStyle: 'part', outfit: 'waistcoat', main: '#f4efe2', second: '#3a4a3a', accent: '#c8a040', pants: '#4a4038', glasses: true, scale: 0.97, shoe: '#2a1d1a'},
};

export const ALPINE_SHAPES: Record<AlpineWho, Shape> = {
  motorist: {w: 1.0, h: 0.99, jaw: 0.04, sq: 2.25, sk: 0.03, lean: -0.014, tilt: -0.1},   // proud, cap askew
  guard:    {w: 1.04, h: 0.98, jaw: 0.12, sq: 2.4, sk: 0.0, lean: 0.0, tilt: 0.0},       // square, upright
  carter:   {w: 1.05, h: 0.97, jaw: 0.14, sq: 2.45, sk: 0.03, lean: 0.016, tilt: 0.1},
  carter2:  {w: 1.02, h: 0.98, jaw: 0.08, sq: 2.3, sk: -0.03, lean: 0.01, tilt: -0.12},
  dame:     {w: 1.02, h: 0.96, jaw: 0.14, sq: 2.05, sk: -0.02, lean: 0.022, tilt: 0.0},  // soft pear
  goodman:  {w: 1.01, h: 0.97, jaw: 0.1, sq: 2.05, sk: -0.03, lean: 0.024, tilt: -0.08},
  bub:      {w: 1.02, h: 0.97, jaw: 0.04, sq: 2.0, sk: 0.03, lean: 0.0, tilt: 0.0},
  snapper:  {w: 0.99, h: 1.0, jaw: -0.04, sq: 2.25, sk: 0.03, lean: -0.012, tilt: 0.0},
  voter:    {w: 1.04, h: 0.97, jaw: 0.1, sq: 2.35, sk: -0.02, lean: 0.018, tilt: 0.06},   // jowly, stubborn
  clerk:    {w: 0.99, h: 1.0, jaw: -0.04, sq: 2.2, sk: 0.02, lean: 0.012, tilt: 0.0},
};
