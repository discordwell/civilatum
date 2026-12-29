import { wrap } from '../../../roll/math'
import type { Car, Input, State, V3 } from '../../types'
import { LANE, LANES, turnOf } from './lanes'
import { planOf } from './plan'
import { going, type Rules } from './state'

// The autopilot: down the line of each lane, round the turn, and into the WATER on purpose.

/** For each lane the way to its green thing, from where one comes out of the lane before: a point every two metres. */
const lines = new Map<number, V3[][]>()
function linesOf(round: number): V3[][] {
  const old = lines.get(round)
  if (old) return old
  const plan = planOf(round)
  const all = plan.way.map((points, i) => {
    const before = LANES[i - 1], t = turnOf(i - 1)
    // From the green thing before, wherever in its lane it stands.
    const bow = before ? [plan.greens[i - 1]!.at, before.at(97, 0), before.at(103, 3 * t), before.at(108, 14.5 * t), before.at(104, 25 * t)] : []
    const rough = [...bow, ...points, LANES[i]!.at(LANE.long - 6, 0)]
    return rough.slice(1).flatMap((b, k): V3[] => {
      const a = rough[k]!
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2))
      return Array.from({ length: n }, (_, m): V3 => [a[0] + ((b[0] - a[0]) * m) / n, a[1], a[2] + ((b[2] - a[2]) * m) / n])
    })
  })
  lines.set(round, all)
  return all
}

export function bot(r: Rules, s: State): Input {
  const c = s.ride as Car
  if (r.scene === 'ready') return s.tick > 80 ? { drive: 1 } : {}
  const line = linesOf(r.round)[Math.min(2, r.greens)]!
  let [best, near] = [0, Infinity]
  line.forEach((p, i) => {
    const d = Math.hypot(p[0] - c.at[0], p[2] - c.at[2])
    if (d < near) [near, best] = [d, i]
  })
  const { v, yaw, way } = going(s)
  const reach = 3 + Math.abs(v) * 0.28
  const to = line[Math.min(line.length - 1, best + Math.max(2, Math.round(reach / 1.6)))]!
  const off = wrap(Math.atan2(-(to[2] - c.at[2]), to[0] - c.at[0]) - yaw)
  // What is broken it has got used to.
  const lean = way * (s.bugs.includes('steerInverted') ? -1 : 1) * Math.max(-1, Math.min(1, -off * 2.6))
  // It lifts its foot in a bend, as a person does.
  const fast = 16 - 9 * Math.min(1, Math.abs(off) * 1.2)
  return { drive: v < fast ? 1 : v > fast + 3 ? -0.5 : 0, lean }
}
