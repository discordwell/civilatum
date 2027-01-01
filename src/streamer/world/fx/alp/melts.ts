import { add, mul } from '../../../deadwatch/ending/mesh'
import type { State, V3 } from '../../types'
import { edgeAt } from '../gives'
import { flowing } from '../../ride/flow'
import { drop, DROP, falls, mark, MARK, type Thrown } from './thrown'
import type { Step } from './way'

// The cheese runs. At real speed it gets warm, and then it leaves some of itself behind as a raclette does: a thick gold band that hangs on to the tread in threads (fx/draw.ts), draws a skin and is gone (draw/alp/melt.ts). It is an
// event and no trace: until 2027-01-01 a yellow band with holes lay behind everything he did, and on a path of real earth that was a tape measure.

const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)

/** From so many metres a second on it gets warm, and so many more and it runs with all it has; so many sooner when one good move has come after another; and once it runs, it does until he is so much slower again, or it came and went with every bump.
 * He rides at six to eight, and is faster than eight and a half for a thirtieth of the time. */
const WARM = { from: 8.45, over: 0.9, flow: 0.9, stays: 0.75 }
/** What is left of the way to there after a tick: it gets warm in half a second and is cold again after one. */
const SOON = 0.95, COOLS = 0.975
/** Less than this and there is nothing of it. Metres from one piece of the band to the next, half as wide as it is, seconds it lies there. */
const LEAST = 0.16, STEP = 0.17, HALF = 0.4
const LASTS = 3.8, BEHIND = 0.08

export interface Runs { warm: number; /** Where the last piece of it ended, and how many metres of it there are. */ at: V3 | null; along: number; owes: number }
export const cold = (): Runs => ({ warm: 0, at: null, along: 0, owes: 0 })

export function melts(t: Thrown, s: State, p: Step, me: Runs, next: () => number): void {
  const r = s.ride, on = p.rides && !p.air && !p.iron && p.deep < 0.02 && r.kind === 'wheel' && !r.snow
  // In the air it stays as warm as it was.
  const hot = p.rides && p.air ? me.warm : on ? clamp((Math.abs(p.v) - WARM.from + WARM.flow * flowing(r) + (me.at ? WARM.stays : 0)) / WARM.over) : 0
  me.warm = hot + (me.warm - hot) * (hot > me.warm ? SOON : COOLS)
  if (!on || me.warm < LEAST) return void (me.at = null)
  // In the grass there is no band of it, it only drips: over the tufts it had lain like a yellow board (the lead, 2027-01-01).
  if (p.floor === 'grass') me.at = null
  else {
    // It comes out from under him.
    const at = add(add(add(p.at, p.ahead, -BEHIND * Math.sign(p.v)), p.right, edgeAt(r)), p.up, 0.01), much = clamp((me.warm - LEAST) / 0.3)
    if (!me.at) me.at = at
    const far = Math.hypot(at[0] - me.at[0], at[1] - me.at[1], at[2] - me.at[2])
    if (far >= STEP) {
      if (far < 1.6) mark(t, p.tick, me.at, at, p.up, HALF * (1 - 0.4 * clamp(Math.abs(p.lean) * 2)), much, LASTS, me.along, MARK.melt)
      me.along += far
      me.at = at
    }
  }
  // Out of a bend it flies to the outside, and always a little to both sides.
  const outside = -Math.sign(p.lean) * clamp(p.skid * 1.6 + clamp(Math.abs(p.lean) / 0.6))
  me.owes = Math.min(me.owes + me.warm * (0.1 + 0.3 * Math.abs(outside)), 3)
  for (; me.owes >= 1; me.owes--) {
    const side = next() * 2 - 1, v = add(add(mul(p.ahead, p.v * (0.3 + 0.35 * next())), p.right, side * 0.9 + outside * (1.2 + 2.4 * next())), p.up, 1.6 + 2.6 * next())
    const from = add(add(add(p.at, p.ahead, -0.55 * Math.sign(p.v)), p.right, side * 0.36), p.up, 0.16)
    drop(t, p.tick, from, v, falls(0.16, v[1]), 0.022 + 0.05 * next() ** 2, next(), DROP.gold)
  }
}
