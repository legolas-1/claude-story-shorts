// The 'bounce' act's hop timing (rig.tsx), kept in a module with no imports so story takes can read it at load time
// without an import cycle (takes -> rig -> camera -> takes broke the Remotion bundle on 2026-12-09).

/** one hop every BOUNCE_P staging frames; the feet are back on the ground at BOUNCE_LAND of the cycle */
export const BOUNCE_P = 17, BOUNCE_LAND = 0.72;

/** staging frames in [f0, f1) where a bouncing person (PersonP.seed `seed`) lands: put camera kicks here, never make
 *  the camera follow the hop (2026-12-09: a camera that bobbed with the clerk read as "shake for no reason") */
export const bounceLandings = (seed: number, f0: number, f1: number): number[] => {
  const out: number[] = [], ph = ((BOUNCE_LAND * BOUNCE_P - seed * 5) % BOUNCE_P + BOUNCE_P) % BOUNCE_P;
  for (let f = Math.floor(f0 / BOUNCE_P) * BOUNCE_P + ph; f < f1; f += BOUNCE_P) if (f >= f0) out.push(f);
  return out;
};
