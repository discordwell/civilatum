import { clamp, wrap } from '../../../roll/math'
import { bendAt } from '../../ride/carbody'
import type { CarSpec } from '../../ride/cars'
import type { Car, V3 } from '../../types'
import { along, bends, pointAt, raceLine, type Course } from './course'

// How somebody drives round: a line, how fast he may be at each point of it, and the hands that hold the car there. The ducks
// have it, and the autopilot.

export interface Plan {
  /** How far right of the road's middle it goes at each point of the course, and how fast, m/s. */
  off: Float64Array
  fast: Float64Array
}
export interface Skill { top: number; left: number; right: number; brake: number; line: number }

/** The best line of each course, once found; everybody drives a mixture of it and the middle. */
const lines = new WeakMap<Course, Float64Array>()
export function lineOf(c: Course, pinned: (s: number) => number): Float64Array {
  let best = lines.get(c)
  if (!best) lines.set(c, best = raceLine(c, 2.4, pinned))
  return best
}

export function planOf(c: Course, k: Skill, pinned: (s: number) => number): Plan {
  const off = lineOf(c, pinned).map((v) => v * k.line)
  const turn = bends(c, off)
  const fast = turn.map((b) => Math.min(k.top, Math.sqrt((b > 0 ? k.left : k.right) / Math.max(1e-4, Math.abs(b)))))
  // Before a bend one has to be slow already. Twice round, since it closes.
  const step = c.long / c.n
  for (let i = c.n * 2; i > 0; i--) {
    const [a, b] = [(i - 1) % c.n, i % c.n]
    fast[a] = Math.min(fast[a], Math.sqrt(fast[b] ** 2 + 2 * k.brake * step))
  }
  return { off, fast }
}

/** The hands: towards a point of the line some way ahead, `lane` metres to the right of it, at `want` m/s. */
export function steer(c: Course, car: Car, spec: CarSpec, s: number, off: (s: number) => number, want: number): { drive: number; lean: number } {
  const v = Math.max(0, car.v)
  const far = clamp(3.5 + v * 0.42, 5.5, 17)
  const to = pointAt(c, s + far, off(s + far))
  return { ...pointTo(car, spec, to), drive: speedTo(v, want) }
}
export function pointTo(car: Car, spec: CarSpec, to: V3) {
  const dx = to[0] - car.at[0], dz = to[2] - car.at[2]
  const goes = Math.abs(car.v) > 3 ? Math.atan2(car.side, car.v) * 0.5 : 0
  const turn = wrap(Math.atan2(-dz, dx) - car.yaw + goes)
  const bend = (2 * Math.sin(clamp(turn, -1.5, 1.5))) / Math.max(3, Math.hypot(dx, dz))
  return { lean: clamp(-bend * bendAt(spec, Math.max(0, car.v)), -1, 1) }
}
/** The foot: all of it, or as much as holds the speed, or the brake. */
export const speedTo = (v: number, want: number): number => clamp((want - v) * 0.7 + 0.35, -1, 1)

export const lineAt = (c: Course, p: Plan, s: number): number => along(c, p.off, s)
