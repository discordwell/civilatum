import { wrap } from '../../../roll/math'
import type { Car, Input, State, V3 } from '../../types'
import { LANE, LANES } from './lanes'
import { planOf } from './plan'
import type { Rules } from './rules'

// The autopilot: down the line of each lane, round the turn, and into the WATER on purpose.

/** The whole line of a round: the lanes, and a bow from each to the next. */
const lines = new Map<number, V3[]>()
function lineOf(round: number): V3[] {
  let all = lines.get(round)
  if (all) return all
  all = planOf(round).way.flatMap((points, i) => {
    const l = LANES[i]!, next = LANES[i + 1]
    if (!next) return [...points, l.at(LANE.long - 10, 0)]
    return [...points, l.at(105, -4), l.at(109, -14.5), l.at(105, -25), next.at(12, 0)]
  })
  // A point every two metres.
  const fine: V3[] = []
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[i - 1]!, all[i]!]
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2))
    for (let k = 0; k < n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1], a[2] + ((b[2] - a[2]) * k) / n])
  }
  lines.set(round, fine)
  return fine
}

export function bot(r: Rules, s: State): Input {
  const c = s.ride as Car
  if (r.scene === 'ready') return s.tick > 80 ? { drive: 1 } : {}
  const line = lineOf(r.round)
  // The nearest point that lies ahead in the lanes still to be driven.
  let [best, near] = [0, Infinity]
  line.forEach((p, i) => {
    const d = Math.hypot(p[0] - c.at[0], p[2] - c.at[2])
    if (d < near) [near, best] = [d, i]
  })
  const reach = 3 + Math.abs(c.v) * 0.28
  const to = line[Math.min(line.length - 1, best + Math.max(2, Math.round(reach / 1.6)))]!
  const off = wrap(Math.atan2(-(to[2] - c.at[2]), to[0] - c.at[0]) - c.yaw)
  const lean = Math.max(-1, Math.min(1, -off * 2.6))
  // It lifts its foot in a bend, as a person does.
  const fast = 16 - 9 * Math.min(1, Math.abs(off) * 1.2)
  return { drive: c.v < fast ? 1 : c.v > fast + 3 ? -0.5 : 0, lean }
}
