// Seaside kit (kit-docs 40): card looks (CARD v15, engine/chars_card) for a Victorian seaside town in summer. The
// shapes, faces and proportions are video 21's and 22's cast (B66); only the clothes and hats are new. The palette is
// earthy and muted (navy, slate, moss, heather, tan, oilskin ochre) so the hero alone carries the loud colour: his
// scarlet knit cap, over a warm white shirt nobody else wears. No one else wears red or white.
// CARD v16 (2026-12-22, kit-docs 42): the hero is now the sample hero (the tangerine "H" cap, HUH_HERO); the
// oilskins went from ochre to olive so no one else is near his orange; every face is different (moustaches, noses, heavy brows, hair styles) and the fishermen got three different hats.
// Round 2 (same day, the user: no beards): no beards at all; moustaches in four styles; hats by type (officer cap,
// sou'wester / flat cap / pompom knit cap, boaters, top hat, sun hats, sailor caps) or bare heads with good hair; and
// outfits by type (double-breasted coat + epaulettes, oilskin, striped and cable-knit jumpers, striped blazers with bow
// ties, a frock coat on a waistcoat, long dresses with puffed sleeves, sailor suits).
import type {CardLook} from '../../chars_card/card';

/** THE HUH, REALLY HERO (CARD v16, kit-docs 42): the channel's recurring hero, the one who does the odd thing everyone
 *  laughs at. His signature is one mark in one loud colour nobody else in any cast wears: a tangerine peaked cap with a
 *  cream badge and a navy "H" (the sample channel's letter). Tangerine is the complement of the blue skies and seas
 *  his stories play under, so he is the first thing the eye finds, even at thumbnail size. Under the cap: spiky dark
 *  hair; a warm white shirt under a slate-teal waistcoat, a brown belt, charcoal trousers with turned-up cream cuffs,
 *  dark boots. Reuse him in any video with huhHero({...the role's own pieces}); keep the cap and the hair. */
export const HUH_MARK = {hat: 'huhcap', hatCol: '#ff7a1a', hatCol2: '#1f2b4a', hair: '#2a1e1a', hairStyle: 'spiky'} as const satisfies Partial<CardLook>;
export const HUH_HERO: CardLook = {name: 'huhhero', ...HUH_MARK, coat: '#f2e6cc', vestCol: '#41606e', pants: '#454955', cuffs: '#efe6d2', boots: '#3a2418',
  costume: ['waistcoat', 'belt']};
/** the hero in a role: his look with the role's own pieces over it (the cap, its colours and the hair always stay his) */
export const huhHero = (role: Partial<CardLook> & {name: string}): CardLook => ({...HUH_HERO, ...role, ...HUH_MARK});
/** video 23's inventor is the hero: his spanner is the role's piece (props) */
export const INVENTOR: CardLook = huhHero({name: 'inventor'});
/** the old sea captain: a double-breasted navy coat with two rows of gold buttons and gold epaulettes, the officer's
 *  peaked cap (navy band, cream top, gold braid and anchor), a white walrus moustache, white hair; rounder than the
 *  hero; his pipe is his signature piece */
export const CAPTAIN: CardLook = {name: 'captain', coat: '#2f4672', trim: '#2a3c62', buttonCol: '#d9a441', pants: '#27304a', boots: '#2a1e18', hat: 'officer', hatCol: '#27375c', hatCol2: '#ece4cf',
  costume: ['lapels', 'buttons', 'collar', 'pockets'], epaulettes: '#d9a441', moustache: '#dcd8cf', mousStyle: 'walrus', hair: '#e8e4da', fat: 1.14, nose: true, browW: 1.05};
/** the fishermen on the shingle, three types: an olive oilskin jacket and sou'wester (chevron moustache), a striped
 *  jumper and flat cap, a cream cable-knit jumper and a navy pompom knit cap */
export const FISHERMEN: CardLook[] = [
  {name: 'fisherA', coat: '#7a8450', trim: '#555d36', pants: '#3e4450', boots: '#2a2a2e', hat: 'souwester', hatCol: '#6a7448', costume: ['oilskin', 'pockets'], shine: 0.55,
    moustache: '#4a3626', mousStyle: 'chevron', fat: 1.08, nose: true},
  {name: 'fisherB', coat: '#55708c', trim: '#e6dcc4', pants: '#2e3240', boots: '#2a2a2e', hat: 'flatcap', hatCol: '#5a5e66', costume: ['stripes', 'belt'], hair: '#6a3a22', fat: 1.1, browW: 1.2},
  {name: 'fisherC', coat: '#e4d8bd', trim: '#c9bc9e', pants: '#3a3e48', boots: '#2a2a2e', hat: 'pompom', hatCol: '#2f3d5c', hatCol2: '#7d95b8', costume: ['cable'], nose: true},
];
/** the promenade gents: boating blazers in stripes with bow ties and straw boaters; one bare-headed with combed hair */
export const GENTS: CardLook[] = [
  {name: 'gentA', coat: '#2f4672', trim: '#efe6d2', pants: '#e6dcc4', boots: '#6e4a30', hat: 'boater', hatCol: '#e6cf8c', hatCol2: '#2f4672', costume: ['blazer', 'lapels', 'bowtie'], bowCol: '#6a2a3a',
    moustache: '#3a2a1e', mousStyle: 'pencil'},
  {name: 'gentB', coat: '#4f6b4a', trim: '#efe6d2', pants: '#4a4e5a', boots: '#3a2418', hat: 'boater', hatCol: '#e6cf8c', hatCol2: '#4f6b4a', costume: ['blazer', 'bowtie'], bowCol: '#2f3d5c', fat: 1.1, nose: true},
  {name: 'gentC', coat: '#a58f6c', trim: '#d8c9a2', pants: '#3e4450', boots: '#3a2418', hat: 'none', hair: '#3b2a20', hairStyle: 'mop', costume: ['lapels', 'buttons', 'bowtie'], bowCol: '#5a3a5a'},
];
/** the ladies: long dresses with puffed sleeves and white collars; wide straw sun hats with flowers, or no hat and a bun */
export const LADIES: CardLook[] = [
  {name: 'ladyA', coat: '#8f7fa8', trim: '#efe6d2', pants: '#8f7fa8', boots: '#3a2a2a', hat: 'sunhat', hatCol: '#e6cf8c', hatCol2: '#6a5a86', flowers: ['#e8a0b4', '#f2efe6', '#b7a6d8'],
    cut: 'dress', puff: true, costume: ['collar', 'sash'], hair: '#3b2a20', hairStyle: 'bob'},
  {name: 'ladyB', coat: '#6f9a94', trim: '#f0e8d6', pants: '#6f9a94', boots: '#3a2a2a', hat: 'none', cut: 'dress', puff: true, costume: ['collar', 'belt'], hair: '#7a4a2a', hairStyle: 'bun'},
  {name: 'ladyC', coat: '#b98a6a', trim: '#f0e8d6', pants: '#b98a6a', boots: '#3a2a2a', hat: 'sunhat', hatCol: '#ecd9a0', hatCol2: '#7d95b8', flowers: ['#f2efe6', '#e8a0b4', '#f0d77a'],
    cut: 'dress', puff: true, costume: ['collar', 'buttons'], hair: '#4a2e22', hairStyle: 'bob', scale: 0.94, fat: 1.08},
];
/** the kids in sailor suits (square navy collars): one in the round sailor cap with ribbon tails, one bare-headed */
export const KIDS: CardLook[] = [
  {name: 'kidA', coat: '#eef0f2', trim: '#2f3d5c', pants: '#2f3d5c', boots: '#6e4a30', hat: 'sailorcap', hatCol: '#2f3d5c', hatCol2: '#f6f6f2', costume: ['sailorsuit'], scale: 0.72},
  {name: 'kidB', coat: '#6c8ab0', trim: '#2f3d5c', pants: '#3f4f72', boots: '#6e4a30', hat: 'none', hair: '#4a3222', hairStyle: 'mop', costume: ['sailorsuit'], scale: 0.68},
];
/** the official with the law in his hand: a black frock coat to the knee open on a waistcoat with a gold watch chain,
 *  a tall top hat, a grey handlebar moustache, round glasses */
export const OFFICIAL: CardLook = {name: 'official', coat: '#2e323c', trim: '#3a3f4c', pants: '#565b68', cuffs: '#4a4e5a', boots: '#1e1e22', hat: 'tophat', hatCol: '#2a2d36', hatCol2: '#7a7f8c',
  cut: 'frock', costume: ['frockfront', 'lapels'], vestCol: '#6e5a44', watchChain: '#d9b44a', hair: '#8a8c94', moustache: '#8a8c94', mousStyle: 'handlebar', glasses: '#2a2d36', scale: 1.04, nose: true, browW: 1.15};

/** stand-in names (rig looks of about the same size) the camera solver and the gates know each role by */
export const WHO = {hero: 'youngman', captain: 'oldman', fishermen: ['man', 'teacher', 'cop'], gents: ['clerk', 'man', 'teacher'], ladies: ['woman', 'woman', 'baker'], kids: ['kid', 'kid'], official: 'clerk'} as const;
