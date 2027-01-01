import { add, dirIn, mul, unit } from '../../deadwatch/ending/mesh'
import { toFrame, wheelFrame } from '../ride/turns'
import type { Frame, State, V3 } from '../types'
import { hatOf, rises, sinks } from '../hero/hats'
import { onHead } from '../ride/hats'

// Where the things on his head are, for the rules: each hat, and the place on top of them all. The picture (hero/) has it
// from how he holds himself, a hand's breadth away from this.

/** From the axle of the cheese to the crown of his helmet, standing; how much of it he crouches away; and from his middle when he flies. */
const HEAD = 2.28, DUCKS = 0.4, LYING = 0.68

/** The crown of his helmet: x the way he looks, y up through him. */
export function crownOf(s: State): Frame {
  if (s.fall) {
    const f = toFrame(s.fall.him.q, s.fall.him.at)
    return { ...f, o: add(f.o, f.y, LYING) }
  }
  const r = s.ride
  if (r.kind === 'car') return { o: [r.at[0], r.at[1] + 3.4, r.at[2]], x: [Math.cos(r.yaw), 0, -Math.sin(r.yaw)], y: [0, 1, 0], z: [Math.sin(r.yaw), 0, Math.cos(r.yaw)] }
  const f = wheelFrame(s, r)
  return { ...f, o: add(f.o, f.y, HEAD - 1 + r.radius - r.crouch * DUCKS) }
}

/** One frame for each hat, from the bottom up, and the last is the free place on top. */
export function towerOf(s: State): Frame[] {
  let f = crownOf(s)
  const out = [f]
  if (s.fall) return out
  const hats = onHead(s)
  for (const [i, id] of hats.entries()) {
    const [ahead, right] = s.sway[i] ?? [0, 0]
    // It leans the way it hangs over, a little more with each one.
    const y = unit(dirIn(f, [ahead * 0.5, 1, right * 0.5]))
    const x = unit(add(f.x, y, -(f.x[0] * y[0] + f.x[1] * y[1] + f.x[2] * y[2])))
    const z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
    f = { o: add(f.o, y, hatOf(id).tall - (i < hats.length - 1 ? sinks(hatOf(id), hatOf(hats[i + 1]!)) : 0)), x, y, z }
    out.push(f)
  }
  return out
}
export const topOf = (s: State): Frame => towerOf(s).at(-1)!

/** His nape from the crown of his helmet, back and down: there they hang by their string. */
const NAPE = [-0.34, -1.05, 0] as const
/** One frame for each hat, wherever he has it: on his head, or on his back with its crown away from him. */
export function hatsAt(s: State): Frame[] {
  if (!s.slung?.back || s.fall) return towerOf(s)
  const { o, x, y, z } = crownOf(s)
  let f: Frame = { o: add(add(o, x, NAPE[0]), y, NAPE[1]), x: y, y: mul(x, -1), z }
  return s.hats.map((id, i) => {
    const here = f
    f = { ...f, o: add(f.o, f.y, rises(hatOf(id), i < s.hats.length - 1 ? hatOf(s.hats[i + 1]!) : undefined)) }
    return here
  })
}
