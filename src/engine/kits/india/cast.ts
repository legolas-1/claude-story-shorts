// India kit cast (2026-12-10, first used by 18_chandigarh_chairs_junk_fortune): Chandigarh in the 1990s-2000s and the
// European dealers, auction rooms and diplomats of the 2000s-2020s. Shared by both copies of the character code
// (engine/chars and engine/chars_full spread these into LOOKS and SHAPES). Modern dress, so no 1950s hats: bare heads,
// and the one new hat is the Sikh turban.
//   pagri      INDIA kit hat: a Sikh turban - layered cloth wound over the crown, its folds meeting in a peak over the
//              forehead (hatCol = the cloth); drawn in chars_full/charparts.ts hatTex, shared by engine/chars
//   smock      read here as a kurta: a long loose shirt to mid-thigh
//   waistcoat  shirt sleeves and a sleeveless jacket (a Nehru-style waistcoat on the clerk)
//   vest       shirt and a sweater vest (the government clerk); suit = jacket and tie (dealers, diplomats, auctioneer)
import type {Look} from '../../chars_full/charparts';

type Shape = {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number};
export type IndiaWho = 'dealer' | 'babu' | 'woodcutter' | 'mistri' | 'architect' | 'auctioneer' | 'bidder' | 'bidder2' | 'diplomat' | 'officer';

export const INDIA_LOOKS: Record<IndiaWho, Look> = {
  // the European furniture dealer (made up as a person, the real buyers stay unnamed): pale linen jacket, round glasses
  dealer: {skin: '#f6dcc8', hair: '#a8743a', hairStyle: 'part', outfit: 'suit', main: '#d8c49a', second: '#f4ead6', accent: '#2f6f73', pants: '#6e6650', glasses: true, shoe: '#5a3a22'},
  // the government clerk at the scrap sale: shirt and a brown sweater vest, ledger under his arm
  babu: {skin: '#c8956a', hair: '#1e1612', hairStyle: 'part', outfit: 'vest', main: '#8a5a32', second: '#eef0e6', accent: '#2f4a7a', pants: '#4a4e5a', mustache: true, glasses: true, wide: 1.08, shoe: '#2a1d1a'},
  // the yard worker with the axe: kurta, blue turban
  woodcutter: {skin: '#b8835a', hair: '#1e1612', hairStyle: 'part', hat: 'pagri', hatCol: '#2f5a9a', outfit: 'smock', main: '#e8dcc0', second: '#f6efdc', accent: '#8a6a4a', pants: '#e8e2d2', bigArms: true, mustache: true, wide: 1.1, shoe: '#3a2620'},
  // the carpenter who re-canes the chairs: kurta and waistcoat, saffron turban
  mistri: {skin: '#c08a60', hair: '#2a1f1a', hairStyle: 'part', hat: 'pagri', hatCol: '#e08a2a', outfit: 'waistcoat', main: '#f4efe2', second: '#5a6e4a', accent: '#d8b04a', pants: '#e8e2d2', mustache: true, bigArms: true, shoe: '#5a3a22'},
  // the city's own architect (unnamed): an older man in a grey suit, white hair, glasses
  architect: {skin: '#d8a880', hair: '#eceae6', hairStyle: 'part', outfit: 'suit', main: '#6e7280', second: '#f4ead6', accent: '#a8443a', pants: '#4a4e5a', glasses: true, mustache: true, scale: 0.96, shoe: '#1a1618'},
  // the auctioneer at the rostrum: black suit, red tie
  auctioneer: {skin: '#f4dcc6', hair: '#3a2a22', hairStyle: 'slick', outfit: 'suit', main: '#2b2a33', second: '#f8f4ea', accent: '#c8302a', pants: '#24232a', shoe: '#1a1618'},
  // two bidders in the room: a woman in a green dress, a man in a navy suit
  bidder: {skin: '#f8e6d6', hair: '#2a1f1a', hairStyle: 'bob', outfit: 'dress', main: '#3f7a5a', second: '#f4ead6', accent: '#e2b84a', glasses: true, shoe: '#2a1d1a'},
  bidder2: {skin: '#f0d2b6', hair: '#b8b4b0', hairStyle: 'part', outfit: 'suit', main: '#2f4a7a', second: '#f4ead6', accent: '#e2b84a', pants: '#26324e', mustache: true, wide: 1.12, shoe: '#1a1618'},
  // India's diplomat: dark charcoal suit, grey turban
  diplomat: {skin: '#c8956a', hair: '#1e1612', hairStyle: 'part', hat: 'pagri', hatCol: '#5a5a66', outfit: 'suit', main: '#33343e', second: '#f4ead6', accent: '#e8c050', pants: '#2a2b33', mustache: true, shoe: '#16161c'},
  // the officer in Delhi who signs the ban: cream shirt, sleeveless jacket, glasses
  officer: {skin: '#c08a60', hair: '#cfcac6', hairStyle: 'part', outfit: 'waistcoat', main: '#f4efe2', second: '#3a4a3a', accent: '#d8b04a', pants: '#4a4038', glasses: true, wide: 1.06, shoe: '#2a1d1a'},
};

export const INDIA_SHAPES: Record<IndiaWho, Shape> = {
  dealer:     {w: 1.0, h: 0.99, jaw: 0.04, sq: 2.25, sk: 0.03, lean: -0.012, tilt: 0.06},   // keen, a little eager
  babu:       {w: 1.04, h: 0.97, jaw: 0.1, sq: 2.15, sk: -0.02, lean: 0.016, tilt: 0.0},   // round, settled
  woodcutter: {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.08},   // square, strong
  mistri:     {w: 1.02, h: 0.98, jaw: 0.06, sq: 2.3, sk: -0.03, lean: 0.01, tilt: 0.1},
  architect:  {w: 0.99, h: 1.0, jaw: -0.04, sq: 2.3, sk: 0.02, lean: -0.014, tilt: 0.0},  // narrow, stiff
  auctioneer: {w: 1.0, h: 0.99, jaw: 0.02, sq: 2.3, sk: 0.02, lean: -0.01, tilt: 0.0},
  bidder:     {w: 1.02, h: 0.97, jaw: 0.06, sq: 2.05, sk: 0.02, lean: 0.012, tilt: 0.0},
  bidder2:    {w: 1.05, h: 0.96, jaw: 0.14, sq: 2.1, sk: -0.03, lean: 0.02, tilt: 0.08},   // jowly
  diplomat:   {w: 1.0, h: 1.0, jaw: 0.06, sq: 2.35, sk: 0.02, lean: -0.012, tilt: 0.0},   // upright
  officer:    {w: 1.03, h: 0.98, jaw: 0.08, sq: 2.1, sk: -0.02, lean: 0.02, tilt: 0.0},
};
