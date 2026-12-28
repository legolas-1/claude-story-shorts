// 23 beats: the ten beat files by name (the names are timeline.ts SHOT_START's). Shared: do not edit from a beat.
import type React from 'react';
import type * as THREE from 'three';
import type {Put} from './kit';
import type {Props, Take} from './cam';
import * as hook from './hook';
import * as stake from './stake';
import * as rival from './rival';
import * as storm from './storm';
import * as rebuild from './rebuild';
import * as race from './race';
import * as stick from './stick';
import * as turn from './turn';
import * as payoff from './payoff';
import * as karma from './karma';

/** what every beat file exports */
export type Beat = {people: (f: number, put: Put) => void; marks: (f: number, cam: THREE.Vector3) => React.ReactNode; TAKES: Take[]; PROPS: Props};
export const BEATS = {hook, stake, rival, storm, rebuild, race, stick, turn, payoff, karma} satisfies Record<string, Beat>;
export type BeatName = keyof typeof BEATS;
export const BEAT_LIST: Beat[] = [hook, stake, rival, storm, rebuild, race, stick, turn, payoff, karma];
