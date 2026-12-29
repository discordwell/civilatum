// What Gamblor lets slip while he waits for a call: his eyes go where the next ball goes, as the eyes of somebody do who
// has been told not to look there; with his teeth out he is lying. The more right calls in a row, the more he puts in
// between: sunglasses, his back, and in the end eyes that dart about, of which only the last look counts. Pure: what he
// knows, how many in a row, and the seconds he has been waiting.
import { hash } from '../bigwinCoins'
import type { Tell } from '../types'
import type { Way } from './wear'

export type Cover = 'none' | 'shades' | 'back' | 'nerves'
/** What he hides behind with so many in a row against him. */
export const coverOf = (run: number): Cover => (run >= 7 ? 'nerves' : run >= 5 ? 'back' : run >= 3 ? 'shades' : 'none')

export interface Shown {
  /** Where he looks: a side, or at you. Behind sunglasses, the glass that flashes; from behind, where his hand points. */
  way: Way
  /** How far it is there, 0 to 1: the flash, the finger. */
  much: number
  /** He lies: teeth, or crossed fingers. */
  lies: boolean
}

const AT_YOU: Shown = { way: 0, much: 0, lies: false }

/** The seconds of each look: from, till, and of the whole round, after which he cannot help it again. */
const LOOKS: Record<Exclude<Cover, 'nerves'>, readonly { looks: readonly (readonly [number, number])[]; round: number }[]> = {
  // The first in a row he gives away for good; the next ones he takes back sooner.
  none: [
    { looks: [[0.2, 1], [1.4, 1.75]], round: 2.6 },
    { looks: [[0.25, 0.8], [1.25, 1.5]], round: 2.4 },
    { looks: [[0.3, 0.72], [1.3, 1.5]], round: 2.4 },
  ],
  shades: [{ looks: [[0.5, 0.86]], round: 1.7 }],
  back: [{ looks: [[0.55, 1.1]], round: 1.9 }],
}

/** One look of darting eyes, the last one, how long he holds still after it, and how many of them; from seven on they are so much quicker with each. */
const DART = { sec: 0.17, last: 0.36, rest: 1, least: 4, more: 4, sooner: [0.025, 0.06] } as const

/** `seed`: the ball, so that no two waits dart alike. */
export function shown(tell: Tell, run: number, sec: number, seed: number): Shown {
  const cover = coverOf(run)
  if (sec < 0) return AT_YOU
  if (cover === 'nerves') return darts(tell, run - 7, sec, seed)
  const { looks, round } = LOOKS[cover][Math.min(run, LOOKS[cover].length - 1)] ?? LOOKS[cover][0]!
  const t = sec % round
  const now = looks.find(([from, till]) => t >= from && t < till)
  if (!now) return AT_YOU
  const much = Math.min(1, (t - now[0]) / 0.09, (now[1] - t) / 0.09)
  return { way: tell.looks, much, lies: tell.teeth }
}

function darts(tell: Tell, more: number, sec: number, seed: number): Shown {
  const each = DART.sec - DART.sooner[0] * more
  const last = DART.last - DART.sooner[1] * more
  let t = sec - 0.25
  for (let round = 0; t >= 0; round++) {
    const n = DART.least + Math.floor(hash(seed, round) * DART.more)
    const whole = n * each + last + DART.rest
    if (t >= whole) {
      t -= whole
      continue
    }
    const i = Math.floor(t / each)
    // From side to side, so that the last one is where it goes.
    if (i < n) return { way: ((n - i) % 2 ? -tell.looks : tell.looks) as Way, much: 1, lies: false }
    return t < n * each + last ? { way: tell.looks, much: 1, lies: tell.teeth } : AT_YOU
  }
  return AT_YOU
}
