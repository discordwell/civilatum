import { dice } from '../../../deadwatch/ending/mesh'
import type { Car, State, V3, World } from '../../types'

// What becomes of a wall when he drives into it. It does not give way as boxes would. It goes off.

/** So far to each side one hit takes everything with it. */
const REACH = 15
/** The way he and the eye behind him need free, to each side, and in how many seconds. */
const WAY = { half: 4.2, soon: 0.42 }

/** All that still stands in one row with what he has just hit flies: up, on, and out of his way. How many. */
export function blast(w: World, s: State, c: Car, first: number): number {
  const from = w.loose[first]!.at
  const [cy, sy] = [Math.cos(c.yaw), Math.sin(c.yaw)]
  const v = Math.min(18, Math.max(8, Math.abs(c.v)))
  const moved = new Map(s.loose.map((l) => [l.i, l]))
  let many = 0
  w.loose.forEach(({ kind, at, q }, i) => {
    const old = moved.get(i)
    // Only who stands, or has just been touched.
    if (old && (old.quiet > 0 || Math.hypot(...old.v) > 40)) return
    const [dx, dz] = [at[0] - from[0], at[2] - from[2]]
    if (Math.abs(dx * cy - dz * sy) > 3 || Math.hypot(dx, dz) > REACH) return
    const aside = (at[0] - c.at[0]) * sy + (at[2] - c.at[2]) * cy
    const high = at[1] - c.at[1], big = kind.half[1] > 1
    const near = Math.exp(-Math.abs(aside) / 5)
    const [a, b, e, f] = [1, 2, 3, 4].map((n) => dice(i * 7.3 + s.seed + n * 31))
    // Low and in the middle: straight up over him. To the sides it opens like a door.
    const side = aside === 0 ? 1 : Math.sign(aside)
    const free = Math.max(0, WAY.half + (big ? 1.2 : 0) - Math.abs(aside)) / WAY.soon
    const up = (big ? 8.5 : 6.5) * near + 3 + 4.5 * a! * near + high * 0.55
    const on = v * (0.25 + 0.95 * near) * (0.75 + 0.5 * b!)
    const out = side * Math.min(11, free * 0.75 * (0.6 + 0.6 * e!) + 1.5 + 2.5 * f!)
    const vel: V3 = [cy * on + sy * out, up, -sy * on + cy * out]
    const spin = big ? 4.5 : 8
    const turn: V3 = [(b! - 0.5) * 2 * spin, (e! - 0.5) * 2 * spin, (a! - 0.5) * 2 * spin]
    if (old) Object.assign(old, { v: vel, w: turn, quiet: 0 })
    else s.loose.push({ i, at, q, v: vel, w: turn, quiet: 0 })
    many++
  })
  return many
}
