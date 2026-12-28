// The maths of the BOUNCE and WHIPLEN gates (kit-docs 44 D1 and E2), with no imports so it can be tested alone
// (bounce_selftest.ts).
//   BOUNCE   a body that goes up and down in a cycle shorter than BOUNCE_PERIOD frames, at least BOUNCE_CYCLES times in
//            a row. The user on video 23 (2026-12-25): "the captain is dancing. He's more like vibrating ... Remove
//            this bouncing animation from everywhere ... If you want them to bounce, bounce them slowly."
//   WHIPLEN  a whip shorter than WHIP_MIN or longer than WHIP_MAX frames. The reference whips run 11-33 frames; ours ran
//            7-9 and read as a cut with a smear (kit-docs 43 section 21, 44 E2).

/** a bob or hop cycle under this many frames reads as shaking (one second at 30 fps) */
export const BOUNCE_PERIOD = 30;
/** metres from a trough to the next peak before the move counts; a breath or a settle is smaller */
export const BOUNCE_AMP = 0.006;
/** this many fast cycles in a row make a bounce (one hop or one landing is a story act, not a bounce) */
export const BOUNCE_CYCLES = 2;
export const WHIP_MIN = 12, WHIP_MAX = 25;

export type Bounce = {from: number; to: number; period: number; amp: number};

/** the peaks of a series, found with a dead band: a turn counts once the series has come back `band` from its extreme */
function peaks(y: number[], band: number): {at: number; amp: number}[] {
  const out: {at: number; amp: number}[] = [];
  if (y.length < 3) return out;
  let dir = 0, hi = 0, lo = 0, lastLow = y[0];
  for (let i = 1; i < y.length; i++) {
    if (y[i] > y[hi]) hi = i;
    if (y[i] < y[lo]) lo = i;
    if (dir >= 0 && y[hi] - y[i] >= band && hi !== 0) {         // came down from a peak
      if (dir === 1) out.push({at: hi, amp: y[hi] - lastLow});
      dir = -1; lo = i;
    } else if (dir <= 0 && y[i] - y[lo] >= band) {              // came up from a trough
      lastLow = y[lo]; dir = 1; hi = i;
    }
  }
  return out;
}

/** the fast bounces in one person's body lift per frame (metres above their own feet or seat; null = out of view or
 *  walking, which ends a stretch). Frames are indexes into `lift`. */
export function bounceRuns(lift: (number | null)[], minPeriod = BOUNCE_PERIOD, minAmp = BOUNCE_AMP, minCycles = BOUNCE_CYCLES): Bounce[] {
  const out: Bounce[] = [];
  let start = 0;
  const flush = (end: number) => {
    const seg = lift.slice(start, end) as number[], pk = peaks(seg, minAmp);
    let run: {at: number; amp: number}[] = [];
    const close = () => {
      if (run.length > minCycles) {
        const gaps = run.slice(1).map((p, i) => p.at - run[i].at);
        out.push({from: start + run[0].at, to: start + run[run.length - 1].at,
          period: gaps.reduce((a, b) => a + b, 0) / gaps.length, amp: Math.max(...run.map((p) => p.amp))});
      }
      run = [];
    };
    for (const p of pk) {
      if (run.length && p.at - run[run.length - 1].at >= minPeriod) close();
      run.push(p);
    }
    close();
  };
  for (let i = 0; i <= lift.length; i++) {
    if (i === lift.length || lift[i] === null) { if (i > start) flush(i); start = i + 1; }
  }
  return out;
}

export type WhipKey = {shot: string; ts: number; te: number};
/** whips whose travel is not WHIP_MIN-WHIP_MAX frames long (ts, te in seconds) */
export function whipLenIssues(keys: WhipKey[], fps = 30): {shot: string; f: number; frames: number}[] {
  return keys.map((k) => ({shot: k.shot, f: Math.round(k.ts * fps), frames: Math.round((k.te - k.ts) * fps)}))
    .filter((k) => k.frames < WHIP_MIN || k.frames > WHIP_MAX);
}
