import type { Pose } from '../../roll/pose'

type Face = Pick<Pose, 'wide' | 'shut' | 'low' | 'brow' | 'arch' | 'wry' | 'mouth' | 'smile' | 'pucker' | 'grit' | 'cheeks'>
const plain: Face = { wide: 0, shut: 0, low: 0, brow: 0, arch: 0, wry: 0, mouth: 0, smile: 0, pucker: 0, grit: 0, cheeks: 0 }
const face = (f: Partial<Face>): Face => ({ ...plain, ...f })

/** The same number from 0 to 1 for the same n: for whatever shall not always be the same. */
export const chance = (n: number): number => {
  const x = Math.sin(n * 78.233 + 4.7) * 24634.6345
  return x - Math.floor(x)
}

/** From the one face to the other, 0 to 1. */
export const turnsInto = (from: Face, to: Face, k: number): Face =>
  Object.fromEntries(Object.entries(from).map(([part, much]) => [part, much + (to[part as keyof Face] - much) * k])) as unknown as Face

/** What he feels, as one face each: all of it, so that one goes over into the other. `smile` is on top of the one he has by himself (rig.ts). */
export const FACES = {
  calm: face({ shut: 0.06, low: 0.18, smile: 0.12 }),
  /** Busy with keeping the thing under him: lips pushed out, brows down. */
  works: face({ shut: 0.14, low: 0.4, brow: -0.85, smile: -0.8, pucker: 0.5, wry: 0.45 }),
  /** That went wrong, and somebody has seen it. */
  sheepish: face({ low: 0.35, brow: 0.8, arch: 0.35, smile: 0.1, wry: 0.6, cheeks: 0.15 }),
  proud: face({ shut: 0.4, low: 0.42, arch: 0.35, brow: -0.15, smile: 0.32 }),
  alarm: face({ wide: 0.72, brow: 0.55, arch: 0.6, mouth: 0.27, smile: -0.1, pucker: 0.35 }),
  scream: face({ wide: 1, brow: 0.95, arch: 1, mouth: 1, smile: 0.12 }),
  joy: face({ shut: 0.97, low: 1, arch: 0.6, mouth: 1, smile: 0.55 }),
  glad: face({ shut: 0.12, low: 0.5, arch: 0.45, mouth: 0.42, smile: 0.42 }),
  hop: face({ wide: 0.12, arch: 0.55, mouth: 0.1, pucker: 0.45, smile: -0.35 }),
  /** Down there it is. */
  aims: face({ wide: 0.3, arch: 0.5, brow: 0.15, mouth: 0.12, pucker: 0.4, smile: -0.35 }),
  ouch: face({ shut: 1, low: 0.55, brow: -0.8, grit: 1, smile: -0.45 }),
  /** Breathing out. */
  phew: face({ shut: 0.72, low: 0.2, brow: 0.75, arch: 0.3, mouth: 0.24, pucker: 1, smile: -0.5 }),
  strain: face({ shut: 0.24, low: 0.5, brow: -1, grit: 0.9, smile: -0.5 }),
  sad: face({ brow: 1, arch: 0.2, low: 0.12, smile: -1.45 }),
  /** Well, how should he know. */
  unsure: face({ brow: 0.75, arch: 0.5, wry: 0.45, smile: -1.1 }),
  whistles: face({ arch: 0.45, mouth: 0.2, pucker: 0.9, smile: -0.6 }),
  // What goes on in his head on the alp (mind.ts): each so that one knows it at the size of a stamp.
  /** It goes well. */
  eases: face({ shut: 0.04, low: 0.24, arch: 0.15, mouth: 0.25, smile: 0.4 }),
  /** Is it going to tip? Lips shut, and a little aside. */
  minds: face({ wide: 0.3, low: 0.04, brow: 0.2, arch: 0.35, smile: -0.62, pucker: 0.12 }),
  /** It is going to. */
  frets: face({ wide: 0.56, brow: 0.7, arch: 0.7, mouth: 0.34, smile: -0.85, pucker: 0.2 }),
  /** Not a breath. */
  holds: face({ wide: 0.5, brow: 0.5, arch: 0.7, smile: -0.7, cheeks: 0.6 }),
  /** From ear to ear, eyes half shut. Open: his teeth are as pale as his muzzle, and shut over them nobody saw it. */
  grins: face({ shut: 0.3, low: 0.88, arch: 0.55, mouth: 0.48, smile: 0.58 }),
  /** Out loud, with his eyes open. */
  laughs: face({ shut: 0.16, low: 0.72, arch: 0.6, mouth: 0.72, smile: 0.5 }),
  /** What is that? */
  wonders: face({ wide: 0.2, low: 0.12, arch: 0.75, brow: 0.2, mouth: 0.34, pucker: 0.3, smile: -0.1 }),
  basks: face({ shut: 1, low: 0.5, arch: 0.45, smile: 0.7 }),
  gusts: face({ shut: 0.66, low: 0.75, brow: -0.7, grit: 0.5, smile: 0.3, cheeks: 0.6 }),
  huffs: face({ shut: 0.2, low: 0.4, brow: -0.7, smile: -0.5, cheeks: 1.6 }),
  blows: face({ shut: 0.5, low: 0.3, brow: 0.3, arch: 0.3, mouth: 0.3, pucker: 1, smile: -0.5 }),
  /** Fast: narrow eyes, and the wind in his cheeks. */
  wind: face({ shut: 0.34, low: 0.36, brow: -0.4, smile: 0.4, cheeks: 0.3 }),
}
