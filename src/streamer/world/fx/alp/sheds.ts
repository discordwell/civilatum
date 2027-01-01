import { add, mul } from '../../../deadwatch/ending/mesh'
import { shedSince, type Shed } from '../../hero/snowed'
import type { State, World } from '../../types'
import { crumbles, powders } from './ground'
import { falls, lump, type Thrown } from './thrown'
import { under, type Step } from './way'

// The snow comes off his wheel (hero/snowed.ts): what was one piece there breaks into lumps as large as it was thick, which go on the way the wheel had been carrying them, fall, and lie there until they have thawed. Until 2027-01-01
// it was gone from one picture to the next, and where it burst two balls of cotton wool flew about.

/** Seconds a lump lies there. */
const LIES = { least: 9, more: 8 } as const
/** What the turning of the wheel gives them along, and metres a second outwards where it met something hard. */
const CARRIES = 0.4, BURSTS = 2.4

export function sheds(t: Thrown, w: World, s: State, p: Step, since: number, next: () => number): void {
  for (const it of shedSince(s, since)) breaks(t, w, s, p, it, next)
}
function breaks(t: Thrown, w: World, s: State, p: Step, { from, to, thick }: Shed, next: () => number): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const long = 0.26 + 0.5 * thick, out = 1 + thick / 2, many = Math.max(1, Math.round(((to - from) * out) / long)), rows = Math.max(1, Math.round(0.8 / long)), hard = r.snow ? 0 : Math.min(1, thick * 1.6), rolls = s.fall?.thing, axle = rolls?.at ?? add(p.at, p.up, 1 + thick)
  // (In a fall the ride knows of no speed any more, and the cheese goes its own way: left where they were, the lumps hung in the air as a necklace (a stranger, 2027-01-01).)
  const goes = rolls?.v ?? mul(p.ahead, p.v)
  for (let i = 0; i < many; i++) for (let j = 0; j < rows; j++) {
    // Where on the wheel it was, from straight below on the way he goes; and how fast the wheel has carried it there.
    const a = from + ((i + 0.2 + 0.6 * next()) / many) * (to - from) - r.turn, [c, n] = [Math.cos(a), Math.sin(a)], side = ((j + 0.2 + 0.6 * next()) / rows - 0.5) * 0.95
    const way = add(mul(p.up, -c), p.ahead, n), at = add(add(axle, way, out * (1 - 0.45 * hard * next())), p.right, side), spin = (p.v * out) / (1 + thick)
    const v = add(add(add(add(mul(goes, CARRIES * (0.6 + 0.8 * next())), p.ahead, -CARRIES * spin * c), p.up, -CARRIES * spin * n * 0.7 + (0.5 + 1.8 * hard) * next()), p.right, side * (0.7 + 1.6 * hard) + (next() - 0.5) * 0.7), way, hard * BURSTS * (0.4 + next()))
    const size = long * (0.2 + 0.46 * next() ** 1.4), flat = Math.min(0.85, 0.42 + 0.5 * thick + 0.15 * next()), high = at[1] - under(w, p, at[0], at[2]) - size * 0.3
    // Down where it will be by then, and not where it is above now.
    const soon = falls(Math.max(high, 0), v[1]), down = at[1] - under(w, p, at[0] + v[0] * soon, at[2] + v[2] * soon) - size * 0.3
    lump(t, p.tick, at, v, falls(Math.max(down, 0), v[1]), LIES.least + LIES.more * next(), size, flat, next())
    crumbles(t, w, p, at, v, 2 + Math.round(3 * next()), next)
  }
  if (hard) powders(t, p, add(p.at, p.up, 1), hard, next)
}
