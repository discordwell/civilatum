import { add, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, DT, wrap } from '../../ride/tuning'
import type { State, V3 } from '../../types'

// The strip of red rind as a carpet: it leads whoever holds W and steers nothing, and the roll at its end stops him where he has to wait.

/** Of the strip, in metres. */
export const THICK = 0.07
/** Half as high as this a roll of so many metres is. */
export const thickOf = (rest: number): number => Math.sqrt((rest * THICK * 1.7) / Math.PI + 0.012) + 0.05
/** The roll at the end of these points with `rest` metres on it, for whoever runs into it. */
export function rollAt(points: readonly V3[], rest: number): { at: V3; yaw: number; r: number } {
  const [a, b] = [points.at(-2)!, points.at(-1)!], go = unit(sub(b, a)), r = thickOf(rest)
  return { at: add(add(b, go, r * 0.4), [0, 1, 0], r), yaw: Math.atan2(-go[2], go[0]), r }
}

/** How far ahead on a strip he looks, how fast he turns there; how hard he brakes, m/s in a second, before one that is still rolled up, and how far before its end he stands then: the roll and he do not touch. */
const CARPET = { sees: 1.7, turns: 0.075, brakes: 9, stands: 1.6 }
/** For one tick: whoever holds W and steers nothing goes along these points, no faster than `most`, wherever he comes from; `waits`: only to their end, and there he stands. */
export function carpet(s: State, points: readonly V3[], most: number, waits: boolean): void {
  const r = s.ride, { drive, lean } = s.input
  if (r.kind !== 'wheel' || r.air || s.fall || s.rail) return
  if (r.v > most) r.v = Math.max(most, r.v - 12 * DT)
  if (lean || drive < 0 || (!drive && r.v < 1.2)) return
  // Where on it he is nearest to it, and how much of it is left from there.
  let [aside, first, u0] = [Infinity, 1, 0]
  const longs = points.map((q, i) => (i ? Math.hypot(q[0] - points[i - 1]![0], q[2] - points[i - 1]![2]) : 0))
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!], long = longs[i]! || 1e-6
    const u = clamp(((r.at[0] - a[0]) * (b[0] - a[0]) + (r.at[2] - a[2]) * (b[2] - a[2])) / (long * long))
    const far = Math.hypot(a[0] + (b[0] - a[0]) * u - r.at[0], a[2] + (b[2] - a[2]) * u - r.at[2])
    if (far < aside) [aside, first, u0] = [far, i, u]
  }
  const left = longs[first]! * (1 - u0) + longs.slice(first + 1).reduce((a, b) => a + b, 0)
  // A point farther on; beyond its end it goes straight on, if it does.
  let [on, i] = [longs[first]! * u0 + CARPET.sees, first]
  while (i < points.length - 1 && on > longs[i]!) on -= longs[i++]!
  const [a, b] = [points[i - 1]!, points[i]!], u = on / (longs[i]! || 1e-6), k = waits ? Math.min(1, u) : u
  const to = [a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k] as const
  if (Math.hypot(to[0] - r.at[0], to[1] - r.at[2]) > 0.4) r.yaw = wrap(r.yaw + clamp(wrap(Math.atan2(r.at[2] - to[1], to[0] - r.at[0]) - r.yaw), -1, 1) * CARPET.turns)
  if (!waits) return
  const slow = Math.sqrt(2 * CARPET.brakes * Math.max(0, left + aside - CARPET.stands))
  if (r.v > slow) r.v = Math.max(slow, r.v - 2.5 * CARPET.brakes * DT)
  // He waits. Nobody has to lift him out of here (ride/safe.ts), as they did after four seconds.
  if (slow < 1) r.stuck = 0
}
