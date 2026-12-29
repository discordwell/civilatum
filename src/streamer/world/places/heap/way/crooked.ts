import type { Actor, Site } from '../../../types'
import { ACTS, hard, shove } from './acts'
import { locate } from './route'

// Somebody has put a brick under the inner side of the road. It leans out, gently at first.

const K = ACTS.findIndex((a) => a.id === 'crooked')
/** How crooked it is, 0 to 1: as the banks of the road say (shape.ts). */
export const tilt = (d: number): number => {
  const [from, top, to] = [38, 52, 64]
  return d < from || d > to ? 0 : d < top ? (d - from) / (top - from) : (to - d) / (to - top)
}
const crooked: Actor<object> = {
  id: 'heap.way.crooked', at: [36, 11, 75], wakes: 45, seen: 0, begin: () => ({}),
  step(_, s) {
    const r = s.ride
    if (r.kind !== 'wheel') return
    const here = locate(r.at)
    if (!here || Math.abs(here.aside) > ACTS[K]!.half + 1) return
    shove(s, r, Math.sign(Math.cos(r.yaw - here.yaw) || 1), tilt(here.d) * 0.62 * hard(s, K), 0.75)
  },
  draw() {},
}
export const brick = (site: Site): void => site.actor(crooked)
