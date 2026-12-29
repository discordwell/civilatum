import type { Quat, V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { crossing, groundAt, touching } from './ground'
import { WHEEL, wrap } from './tuning'
import { along, toFrame } from './turns'
import { waterAt } from './water'

// Where there is room for the two of them once they have parted. A ball that is a little way into a wall is pushed back out of
// it, but one whose middle is through is pushed out on the other side: so no middle ever goes through anything, not in one tick
// and not as they part.

const at3 = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

/** From `a` towards `b`, as far as nothing solid is in between. `into`: whoever is in something already gets out of it. */
export function before(w: World, near: readonly Near[], a: V3, b: V3, into = false): V3 {
  const hit = crossing(w, near, a, b, into)
  if (!hit) return b
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const l = Math.hypot(d[0], d[1], d[2])
  const far = Math.hypot(hit.at[0] - a[0], hit.at[1] - a[1], hit.at[2] - a[2])
  return at3(a, d, Math.max(0, far - 0.04) / l)
}

/**
 * The wheel goes there, as far as its middle gets. Not a little too far in each tick either: between a box and a slope the one pushes it into
 * the other, and a slope that is no wall does not push back.
 */
export function goes(w: World, r: Wheel, to: V3): void {
  const mid: V3 = [to[0], to[1] + r.radius, to[2]]
  const at = before(w, [], [r.at[0], r.at[1] + r.radius, r.at[2]], mid, true)
  if (at !== mid && at[1] < mid[1]) r.vy = Math.min(r.vy, 0)
  r.at = at === mid ? to : [at[0], at[1] - r.radius, at[2]]
}

/** The same on foot: what is in the way he goes along. */
export function round(w: World, near: readonly Near[], a: V3, b: V3): V3 {
  const at = before(w, near, a, b)
  const hit = at === b ? null : crossing(w, near, a, b)
  if (!hit) return at
  const left: V3 = [b[0] - at[0], b[1] - at[1], b[2] - at[2]]
  const into = left[0] * hit.n[0] + left[1] * hit.n[1] + left[2] * hit.n[2]
  return before(w, near, at, at3(at3(at, left, 1), hit.n, 0.02 - into))
}

/** How far a cheese that lies or stands like this reaches from its middle, along a level way or straight up. */
export const reaches = (q: Quat, radius: number, n: V3): number => {
  const { z } = toFrame(q, [0, 0, 0])
  const flat = z[0] * n[0] + z[1] * n[1] + z[2] * n[2]
  return radius * (Math.sqrt(Math.max(0, 1 - flat * flat)) + WHEEL.half * Math.abs(flat))
}

/** The cheese, moved aside until no wall is in it; and the way out of the last one that was. */
export function aside(w: World, near: readonly Near[], at: V3, q: Quat, radius: number): { at: V3; n: V3 | null } {
  let out: V3 | null = null
  for (let pass = 0; pass < 3; pass++) {
    let [most, way]: [number, V3 | null] = [0.01, null]
    const foot = at[1] - reaches(q, radius, [0, 1, 0])
    for (const c of touching(w, near, at, radius * 1.09)) {
      const { wall } = c
      // A kerb is no wall, and neither is what ends below it or begins over it.
      if (wall ? wall.high < foot + WHEEL.climb || wall.low > 2 * at[1] - foot : !c.who || Math.abs(c.n[1]) > 0.5) continue
      const n: V3 = wall ? [wall.n[0], 0, wall.n[1]] : c.n
      const by = reaches(q, radius, n) - (wall ? wall.far : radius * 1.09 - c.deep)
      if (by > most) [most, way] = [by, n]
    }
    if (!way) break
    out = way
    at = before(w, near, at, at3(at, way, Math.min(most, 0.2)))
  }
  return { at, n: out }
}

/** Metres he jumps down without a thought. */
const DROP = 2.5

/**
 * Can he run there: no wall in between that is higher than he can hop, and no drop he would think twice about. All are his middle, `high` above
 * his feet; what comes back is where he gets to, null if he does not. */
export function walks(w: World, near: readonly Near[], from: V3, to: V3, high: number): V3 | null {
  const n = Math.ceil(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.6)
  // Who drives past is gone again before he is there.
  const stand = near.filter(({ body: { v } }) => !v || Math.hypot(...v) < 0.5)
  let p = from
  for (let i = 1; i <= n; i++) {
    const [x, z] = [from[0] + ((to[0] - from[0]) * i) / n, from[2] + ((to[2] - from[2]) * i) / n]
    const water = waterAt(w, x, z)
    const floor = Math.max(groundAt(w, near, x, p[1] + 0.4, z)?.y ?? -Infinity, water === null ? -Infinity : water - 0.7)
    if (floor < p[1] - high - DROP) return null
    // Up a step before he is on it, and down one when he is past it.
    const top = Math.max(p[1], floor + high)
    const hit = crossing(w, stand, [p[0], top, p[2]], [x, top, z])
    if (hit && Math.abs(hit.n[1]) < 0.6) return null
    p = [x, floor + high, z]
  }
  return p
}

/** Whether the two of them can stand upright there, he on top of it: `floor` is about how high the ground is. */
export function roomy(w: World, near: readonly Near[], x: number, floor: number, z: number, radius: number): boolean {
  const y = groundAt(w, near, x, floor + 0.5, z)?.y ?? -Infinity
  const head: V3 = [x, y + 2 * radius + 0.75, z]
  return Math.abs(y - floor) < 0.5 && !crossing(w, near, [x, y + 0.3, z], head) && !touching(w, near, head, 0.7).length
}

/** Here, or the nearest place beside it with nothing in between, where there is room for that. Null if there is none: then the roof is a wide one. `at` is the middle of the cheese. */
export function headroom(w: World, near: readonly Near[], at: V3, radius: number): V3 | null {
  const floor = groundAt(w, near, at[0], at[1] + 0.3, at[2])?.y
  if (floor === undefined) return null
  for (const far of [0, 0.7, 1.2, 1.7, 2.2, 2.8, 3.4]) for (let i = 0; i < (far ? 16 : 1); i++) {
    const to: V3 = [at[0] + Math.cos((i * Math.PI) / 8) * far, at[1], at[2] + Math.sin((i * Math.PI) / 8) * far]
    if (roomy(w, near, to[0], floor, to[2], radius) && (!far || !crossing(w, near, at, to))) return to
  }
  return null
}

/** The way he was going; or beside it, where there is room. */
export function open(w: World, at: V3, yaw: number): number {
  for (const a of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, Math.PI]) {
    const d = along(yaw + a)
    if (!w.solid.ray([at[0], at[1] + 1, at[2]], [at[0] + d[0] * 5, at[1] + 1.8, at[2] + d[2] * 5]) || a === Math.PI) return wrap(yaw + a)
  }
  return yaw
}
