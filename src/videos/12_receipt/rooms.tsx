// "The Sign" corner shop, dressed with the engine room kit (LOOK v7-v9 rules: plank floor, wallpaper over panelling,
// a ceiling, walls full of on-story things so no shot shows a bare wall). Behind the counter the back wall is stock
// shelving to the ceiling line under the shop's name; the left wall holds the owner's chalkboard (story prop, set.tsx),
// a window, price posters and produce crates; the right wall the door, the clock above it and the mirror (set.tsx).
import React from 'react';
import {RoomShell, Rug, Sconce, Switch, Window, type WallStyle} from '../../engine/kits/room/room';
import {Print, Door, PendantLamp, Plant, StockShelf, ShopCounter, ProduceCrate, CoatRack} from '../../engine/kits/room/decor';
import {poster, plate, calendar, notice} from '../../engine/kits/room/posters';
import {SHOP_X, ROOM_Z, BACK, ROOM_HW, ROOM_D, ROOM_H, LEFT, RIGHT, COUNTER, COUNTER_W, COUNTER_D, COUNTER_H, SHELF_X0, SHELF_X1, DOOR, AWARD, AWARD_W, AWARD_H} from './layout';

const W = ROOM_HW * 2, BW = BACK + 0.001;   // back wall surface
const IN_L = Math.PI / 2, IN_R = -Math.PI / 2;
const FLOOR_BACK = BACK + 0.32;
const WALL: WallStyle = {paper: '#e9c98a', stripe: '#d9a95a', pattern: 'stripe', wainscot: '#5a6e4a', trim: '#f2e3c0', base: '#3a2616'};

/** the shop: shell, stock shelving, counter, crates, posters, door, lamps */
export const ShopRoom: React.FC = () => {
  const x = SHOP_X, sw = SHELF_X1 - SHELF_X0;
  return (<group>
    <RoomShell x={x} back={BACK} w={W} d={ROOM_D} h={ROOM_H} wall={WALL} floor="#a8703e" tiles ceiling="#ece6d6" />
    <Rug p={[x - 0.9, 0, ROOM_Z - 0.4]} rx={1.7} rz={0.55} kind="border" cols={['#7a2a24', '#2e3a2a', '#d6b06a']} />
    {/* back wall: the shop's name over two runs of stock shelving behind the counter */}
    <Print p={[x + 0.6, 2.62, BW]} w={2.6} h={0.42} tex={plate(['CORNER MARKET'], '#2f4a3c', '#f6e3a8', 6.2)} frame="#5a3220" />
    <StockShelf p={[SHELF_X0 + sw * 0.25, 0, BACK]} w={sw / 2 - 0.04} h={2.25} rows={4} seed={3} />
    <StockShelf p={[SHELF_X0 + sw * 0.75, 0, BACK]} w={sw / 2 - 0.04} h={2.25} rows={4} seed={7} />
    <ShopCounter p={COUNTER} w={COUNTER_W} h={COUNTER_H} d={COUNTER_D} />
    {/* over the right shelves: the clerk's award (the camera tilts up to it on "sells more than anyone in town") */}
    <Print p={AWARD} w={AWARD_W} h={AWARD_H} tex={poster({bg: '#2f4a7a', fg: '#f6e3a8', accent: '#e2b84a', title: ['No. 1', 'SELLER'], sub: ['IN TOWN  1951'], pic: 'star', aspect: AWARD_W / AWARD_H})} frame="#c9a24a" />
    {/* back wall, left of the shelves: a price poster over the produce */}
    <Print p={[x - 2.55, 1.85, BW]} w={0.62} h={0.86} tex={poster({bg: '#f2d27a', fg: '#2a1d18', accent: '#c8302a', title: ['FRESH', 'EGGS'], sub: ['25¢ A DOZEN'], pic: 'dollar', aspect: 0.72})} />
    <Sconce p={[x - 1.85, 1.75, BW]} />
    <ProduceCrate p={[x - 3.05, 0, FLOOR_BACK]} cols={['#c8302a', '#d84a2a']} />
    <ProduceCrate p={[x - 2.38, 0, FLOOR_BACK]} cols={['#e8902a', '#f0a83a']} />
    <PendantLamp p={[x - 0.6, 2.75, ROOM_Z - 1.0]} top={ROOM_H} shade="#2f6a4a" beamOpacity={0.06} />
    <PendantLamp p={[x + 1.4, 2.75, ROOM_Z - 1.0]} top={ROOM_H} shade="#2f6a4a" beamOpacity={0.06} />
    {/* left wall: the chalkboard hangs at the back (set.tsx); a window and posters towards the front */}
    <Window p={[LEFT, 1.75, ROOM_Z - 0.2]} rotY={IN_L} w={1.0} h={1.0} curtain="#a8433a" />
    <Print p={[LEFT, 1.85, ROOM_Z + 1.0]} rotY={IN_L} w={0.56} h={0.8} tex={poster({bg: '#c0463a', fg: '#fbf3e0', accent: '#f2d27a', title: ['ICE COLD', 'SODA'], sub: ['5¢'], pic: 'star'})} />
    <Plant p={[LEFT + 0.35, 0, ROOM_Z + 0.9]} size={0.9} pot="#3f6a8a" />
    <Switch p={[LEFT, 1.2, ROOM_Z - 0.85]} rotY={IN_L} />
    {/* right wall: the door (clock above it in set.tsx), a calendar, a notice board, a coat rack */}
    <Door p={DOOR} rotY={IN_R} col="#2f5a6a" label="OPEN" glass />
    <Print p={[RIGHT, 1.6, ROOM_Z - 1.15]} rotY={IN_R} w={0.3} h={0.42} tex={calendar('MAY', 1951, 2, 31, 25)} />
    <Print p={[RIGHT, 1.75, ROOM_Z + 1.25]} rotY={IN_R} w={0.8} h={0.57} tex={notice(5, 1.4)} frame="#5a3220" />
    <CoatRack p={[RIGHT - 0.32, 0, ROOM_Z + 2.1]} hats={['#6b5240']} coat={null} />
    <Sconce p={[RIGHT, 1.7, ROOM_Z - 2.2]} rotY={IN_R} />
  </group>);
};
