import type { V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { touching } from './ground'
import { DT, WHEEL } from './tuning'

// What the wheel cannot roll up: it is pushed out of it, level. Four balls make up its shape, a front, a back, a low middle,
// and him on top of it.

/** Each ball: along the way it faces, up, and its radius. */
const BALLS = [[0.44, 0.94, 0.55], [-0.44, 0.94, 0.55], [0, 0.64, 0.42]] as const
const HEAD = [0, 2.75, 0.42] as const

export interface Bump {
  /** Level, away from what it touched. */
  n: readonly [number, number]
  /** How far it has been moved. */
  by: number
  /** Which end of it: 1 the front, -1 the back, 0 its middle or he himself. */
  end: number
  at: V3
  who?: Near
}

/** Moves it out of whatever it is in, and says what that was; the deepest thing if there are more. */
export function outOf(w: World, near: readonly Near[], r: Wheel, head: boolean): Bump | null {
  const [fx, fz] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  let found: Bump | null = null
  // Something that is suddenly there moves it aside, and does not throw it.
  let room = 0.1 + Math.hypot(r.v, r.side) * DT
  for (let pass = 0; pass < 3; pass++) {
    let worst: Bump | null = null
    for (const [d, up, ball] of head ? [...BALLS, HEAD] : BALLS) {
      const [x, y, z] = [r.at[0] + fx * d, r.at[1] + up, r.at[2] + fz * d]
      for (const c of touching(w, near, [x, y, z], ball)) {
        // The ground it rolls on, and kerbs, are no wall; nor is anything it stands above or below.
        if (c.at[1] < r.at[1] + WHEEL.climb + 0.02) continue
        const [dx, dy, dz] = [x - c.at[0], y - c.at[1], z - c.at[2]]
        const flat = Math.hypot(dx, dz)
        const by = Math.sqrt(Math.max(0, ball * ball - dy * dy)) - flat
        if (by <= (worst?.by ?? 1e-4) || flat < 1e-4) continue
        worst = { n: [dx / flat, dz / flat], by, end: Math.sign(d), at: c.at, who: c.who }
      }
    }
    if (!worst) break
    const by = Math.min(worst.by, room)
    room -= by
    r.at = [r.at[0] + worst.n[0] * by, r.at[1], r.at[2] + worst.n[1] * by]
    if (!found || worst.by > found.by) found = worst
  }
  return found
}
