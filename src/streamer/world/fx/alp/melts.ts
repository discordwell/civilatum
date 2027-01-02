import { add, mul } from '../../../deadwatch/ending/mesh'
import type { State, V3, World } from '../../types'
import { edgeAt } from '../gives'
import { flowing } from '../../ride/flow'
import { drop, DROP, falls, mark, MARK, type Thrown } from './thrown'
import { under, type Step } from './way'

// The cheese runs. At real speed it gets warm, and then some of it comes off, in one gush: torn strokes and drops, three wheels of his way at the most, and then there is none for a while. One sees him first, and then, perhaps, that
// his cheese drips. It is an event and no trace: a band of it was barrier tape wherever it lay (three art directors, 2027-01-01). Threads hang from the edges of the gap meanwhile (strings.ts); how it lies there is draw/alp/melt.ts.

const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)

/** From so many metres a second on it gets warm, and so many more and it runs with all it has; so many sooner when one good move has come after another. He rides at six to eight, and is faster than eight and a half for a thirtieth of the time. */
const WARM = { from: 8.45, over: 0.9, flow: 0.9 } as const
/** What is left of the way to there after a tick: it gets warm in half a second and is cold again after one. Less than `least` and nothing comes of it. */
const SOON = 0.95, COOLS = 0.975, LEAST = 0.16
/** So many metres of his way it runs, and so many seconds it takes until there is enough of it again. */
const GUSH = { long: 4.8, rests: 6 } as const
/** In metres: how long a stroke is, half as wide as it is, and how much dry ground there is before the next one; and the seconds it lies there. Spoonfuls, and never one that runs into the next: that was a yellow stripe to the edge of the
 * picture (two art directors, 2027-01-01). */
export const STROKE = { long: [0.22, 0.55], half: [0.055, 0.1], dry: [0.35, 0.8], lasts: 3 } as const

export interface Runs { warm: number; /** Metres this gush has still to go; and the tick from which on there may be another. */ left: number; again: number; /** Metres to the end of the next stroke, and how long that one is; and how much of a drop there is. */ next: number; long: number; owes: number }
export const cold = (): Runs => ({ warm: 0, left: 0, again: 0, next: 0, long: 0, owes: 0 })

export function melts(t: Thrown, w: World, s: State, p: Step, me: Runs, next: () => number): void {
  const r = s.ride, on = p.rides && !p.air && !p.iron && p.deep < 0.02 && r.kind === 'wheel' && !r.snow
  const from = ([a, b]: readonly [number, number]): number => a + (b - a) * next()
  // In the air it stays as warm as it was.
  const hot = p.rides && p.air ? me.warm : on ? clamp((Math.abs(p.v) - WARM.from + WARM.flow * flowing(r)) / WARM.over) : 0
  me.warm = hot + (me.warm - hot) * (hot > me.warm ? SOON : COOLS)
  if (!on) return
  if (!me.left && me.warm >= LEAST && p.tick >= me.again) me.left = GUSH.long
  if (!me.left) return
  const go = Math.abs(p.v) / 60, way = Math.sign(p.v) || 1
  me.left = Math.max(0, me.left - go)
  if (!me.left) me.again = p.tick + GUSH.rests * 60
  // Out of a bend it flies to the outside, and always a little to both sides.
  const outside = -Math.sign(p.lean) * clamp(p.skid * 1.6 + clamp(Math.abs(p.lean) / 0.6))
  me.next -= go
  // (In the grass it only drips: over the tufts it lay like a board.)
  if (me.next <= 0 && p.floor !== 'grass') {
    const long = me.long || STROKE.long[0], at = add(add(p.at, p.right, edgeAt(r) * 0.8 + (next() - 0.5) * 0.56), p.ahead, -0.06 * way), to = add(add(at, p.ahead, -way * long), p.right, (next() - 0.5) * 0.3 * long)
    mark(t, p.tick, to, at, p.up, from(STROKE.half), 1, STROKE.lasts, next(), MARK.melt)
    me.long = from(STROKE.long)
    // (It is laid from its end back, and is round at both: half its width goes beyond each.)
    me.next = from(STROKE.dry) + me.long
  }
  me.owes += go * (1.6 + 1.6 * Math.abs(outside))
  for (; me.owes >= 1; me.owes--) {
    const v = add(add(mul(p.ahead, p.v * (0.25 + 0.35 * next())), p.right, (next() * 2 - 1) * 0.9 + outside * (1.2 + 2 * next())), p.up, 1.3 + 2.2 * next()), size = 0.02 + 0.045 * next() ** 2
    const at = add(add(add(p.at, p.ahead, -0.55 * way), p.right, (next() - 0.5) * 0.7), p.up, 0.16), flies = falls(0.16, v[1])
    drop(t, p.tick, at, v, flies, size, next(), DROP.gold)
    // And where it comes down it is flat.
    const x = at[0] + v[0] * flies, z = at[2] + v[2] * flies, lies: V3 = [x, under(w, p, x, z), z]
    if (p.floor !== 'grass') mark(t, p.tick + Math.round(flies * 60), lies, lies, p.up, size * 1.9, 1, STROKE.lasts * (0.7 + 0.3 * next()), next(), MARK.melt)
  }
}
