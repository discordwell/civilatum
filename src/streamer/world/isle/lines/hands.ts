import type { Input, State, V3, Wheel } from '../../types'
import { DT, wrap } from '../../ride/tuning'
import { PEOPLE } from '../../ride/people'

// Three pairs of hands for the check: they see late, press too long, jump too early or too late. Where they want to go a place says.

/** `wire`: how far he lets himself lean on one before he does something; `stops`: and from where on he lets go of W. */
export const HANDS = {
  beginner: { ...PEOPLE.beginner, wire: 0.2, stops: 9 },
  average: { ...PEOPLE.average, wire: 0.16, stops: 0.42 },
  good: { delay: 0.17, aim: 0.09, keep: 0.07, slip: 0.7, brakes: 1, blind: 0.02, wire: 0.12, stops: 0.3 },
} as const
export type Hand = keyof typeof HANDS

export interface Goal {
  to: V3
  /** He wants to stand there, and not to roll past. */
  stop?: boolean
  /** Standing he lets him look for himself (rules.ts `looks`), and goes when he faces it. */
  waits?: boolean
  /** No faster than this. */
  most?: number
  /** From this edge on he jumps, so high (0 to 1), when he is as near to it as he can judge. */
  leap?: { edge: V3; way: readonly [x: number, z: number]; high: number }
}

export function hand(who: Hand, seed: number, goal: (s: State) => Goal | null): (s: State) => Input {
  const p = HANDS[who]
  let n = (seed * 62071 + 11) >>> 0
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  const queue: Input[] = [], late = Math.round(p.delay / DT)
  let [steer, since, crouch, slip, sees] = [0, 0, 0, 0, 0]
  let leap = ''
  let last: Input = {}
  return (s) => {
    const r = s.ride as Wheel
    if (s.fall) {
      steer = crouch = queue.length = 0
      return {}
    }
    const g = goal(s)
    let now: Input = {}
    const falls = r.trouble > 0
    if (falls && !sees) sees = dice() < p.blind ? 2 : 1
    if (!falls) sees = 0
    if (s.rail) {
      // On a wire he looks at nothing but how he leans.
      const far = r.lean + r.leanV * 0.12
      if (!steer && Math.abs(far) > p.wire * (0.8 + 0.4 * dice())) [steer, since] = [-Math.sign(far), s.tick]
      else if (steer && s.tick - since > p.keep / DT && far * steer > -p.wire * 0.35) steer = 0
      now = { drive: Math.abs(far) > p.stops ? 0 : 1, lean: sees === 2 ? 0 : steer }
    } else if (g) {
      const [dx, dz] = [g.to[0] - r.at[0], g.to[2] - r.at[2]]
      const far = Math.hypot(dx, dz)
      const off = -wrap(Math.atan2(-dz, dx) - r.yaw)
      if (falls && sees === 1) [steer, since] = [-Math.sign(r.lean), s.tick]
      else if (g.stop && far < 1.1) steer = 0
      else if (!steer && Math.abs(off) > p.aim) [steer, since] = [Math.sign(off), s.tick]
      else if (steer && s.tick - since > p.keep / DT && off * steer < Math.abs(r.lean) * (who === 'beginner' ? 0.35 : 0.6)) steer = 0
      // Around first, then on.
      const most = Math.min(g.most ?? 9, Math.abs(off) > 1.2 ? 1.5 : Math.abs(off) > 0.7 ? 3.5 : 9, g.stop ? Math.max(0.5, Math.sqrt(3.4 * Math.max(0, far - 0.9))) : 9)
      const v = r.v
      now = { drive: g.stop && far < 1.1 ? (v > 0.6 ? -1 : v < -0.6 ? 1 : 0) : v < most ? 1 : v > most + 1.2 ? -1 : 0, lean: steer }
      // He stands about where he wants to: hands off.
      if (g.stop && far < 3.2 && Math.abs(v) < 2.5) now = {}
      if (g.waits && Math.abs(v) < 1.2 && Math.abs(off) > 0.3) now = {}
      if (!now.lean) steer = 0
      if (g.leap) {
        const { edge, way, high } = g.leap
        const d = (edge[0] - r.at[0]) * way[0] + (edge[2] - r.at[2]) * way[1]
        const key = `${Math.round(edge[0])},${Math.round(edge[2])}`
        if (d > 0 && d < 12 && key !== leap) {
          leap = key
          slip = (dice() - 0.35) * p.slip + 0.3
          crouch = 6 + Math.round(high * 28)
        }
        // Down with the key, and up again right before the edge.
        now.jump = d - v * p.delay > slip && d - v * p.delay < slip + Math.max(2, v) * crouch * DT
      } else leap = ''
    }
    queue.push(now)
    last = queue.length > late ? queue.shift()! : last
    return last
  }
}
