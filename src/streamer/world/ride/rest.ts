import type { Floor, V3, World } from '../types'
import type { Near } from './bodies'
import { groundAt } from './ground'
import { WHEEL, clamp } from './tuning'

// Where the wheel comes to rest: a disc of radius 1, set down upright on the ground that lies under it from its front to
// its back. It rolls up a kerb and off an edge the way a wheel does, because it is one.

export interface Rest {
  /** Its lowest point. That may hang in the air: in a hollow, or over the corner of a step. */
  y: number
  /** How steep it is where it touches, along the way it faces and to the right: metres up for each metre. */
  slope: number
  cross: number
  floor: Floor
  /** Which side has nothing under it: -1 left, 1 right, 0 none or both. */
  lip: number
  who?: Near
}

/** Steeper than this is no ground: 62 degrees. */
const STEEP = 1.9

/** `y` is where it is now, or was a tick ago: a step more than `climb` above that is a wall. */
export function rest(w: World, near: readonly Near[], x: number, y: number, z: number, yaw: number, climb = WHEEL.climb): Rest | null {
  const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)]
  let best: Rest | null = null
  const put = (h: number, d: number, slope: number, floor: Floor, who?: Near): void => {
    const bottom = h + Math.sqrt(1 - d * d) - 1
    if (!best || bottom > best.y) best = { y: bottom, slope, cross: 0, floor, lip: 0, who }
  }
  for (const { d0, y0, d1, y1, floor } of w.solid.cut([x, y, z], fx, fz, 0.98, y + 1)) {
    const m = (y1 - y0) / (d1 - d0)
    const touch = m / Math.sqrt(1 + m * m)
    const d = clamp(touch, d0, d1)
    const h = y0 + m * (d - d0)
    if (d === touch) {
      if (Math.abs(m) < STEEP && h < y + 1) put(h, d, m, floor)
    } else if (h <= y + climb) put(h, d, clamp(d / Math.sqrt(1 - d * d), -0.6, 0.6), floor)
  }
  if (near.length) for (const d of [-0.6, 0, 0.6]) {
    const g = groundAt(w, near, x + fx * d, y + WHEEL.climb, z + fz * d)
    if (g?.who) put(g.y, d, 0, g.floor, g.who)
  }
  // To both sides: a slope across, or an edge.
  const from = Math.max(y, best ? (best as Rest).y : y) + 0.45
  const beside = (d: number): number => groundAt(w, near, x - fz * d, from, z + fx * d)?.y ?? -Infinity
  const [left, right] = [beside(-WHEEL.half), beside(WHEEL.half)]
  const high = Math.max(left, right)
  // Its middle is over the edge already, but half of its tread is not.
  if (high > y - 0.3 && high <= y + WHEEL.climb && (!best || (best as Rest).y < high - 0.3)) {
    const g = groundAt(w, near, x - fz * (left > right ? -WHEEL.half : WHEEL.half), from, z + fx * (left > right ? -WHEEL.half : WHEEL.half))!
    best = { y: high, slope: 0, cross: 0, floor: g.floor, lip: 0, who: g.who }
  }
  if (!best) return null
  const b: Rest = best
  const [noLeft, noRight] = [left < b.y - 0.45, right < b.y - 0.45]
  if (noLeft !== noRight) b.lip = noLeft ? -1 : 1
  else if (!noLeft) b.cross = clamp((right - left) / (2 * WHEEL.half), -STEEP, STEEP)
  return b
}

/** The way up of such ground. */
export function upOf(r: Rest, yaw: number): V3 {
  const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)]
  const [x, z] = [-r.slope * fx + r.cross * fz, -r.slope * fz - r.cross * fx]
  const l = Math.hypot(x, 1, z)
  return [x / l, 1 / l, z / l]
}
