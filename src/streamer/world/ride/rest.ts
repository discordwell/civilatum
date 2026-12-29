import type { Floor, V3, World } from '../types'
import type { Near } from './bodies'
import { groundAt } from './ground'
import { WHEEL, clamp } from './tuning'

// Where the wheel comes to rest: a disc, set down upright on the ground that lies under it from its front to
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
  /** How hollow the ground is along the way: how much steeper it is in front than behind. */
  hollow: number
  who?: Near
}

/** Steeper than this is no ground: 62 degrees. */
const STEEP = 1.9

/** `y` is where it is now, or was a tick ago: a step more than `climb` above that is a wall. */
export function rest(w: World, near: readonly Near[], x: number, y: number, z: number, yaw: number,
  { radius: R = 1, climb = WHEEL.climb * clamp(R, 0.4, 1.4) }: { radius?: number; climb?: number } = {}): Rest | null {
  const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)]
  const half = WHEEL.half * R
  let best: Rest | null = null
  const put = (h: number, d: number, slope: number, floor: Floor, who?: Near): void => {
    const bottom = h + Math.sqrt(R * R - d * d) - R
    if (!best || bottom > best.y) best = { y: bottom, slope, cross: 0, floor, lip: 0, hollow: 0, who }
  }
  let [front, back] = [-Infinity, -Infinity]
  for (const { d0, y0, d1, y1, floor } of w.solid.cut([x, y, z], fx, fz, 0.98 * R, y + R)) {
    const m = (y1 - y0) / (d1 - d0)
    const touch = (R * m) / Math.sqrt(1 + m * m)
    const d = clamp(touch, d0, d1)
    const h = y0 + m * (d - d0)
    // Something has pushed it into a slope up to its middle: that slope still lifts it out.
    const sunk = d0 <= 0 && d1 >= 0 && y0 - m * d0 < y + R
    if (d === touch) {
      // It touches a slope in front of its lowest point, and higher; a board that hangs higher than that goes over it.
      if (Math.abs(m) < STEEP && (sunk || h <= y + climb + R * (1 - 1 / Math.sqrt(1 + m * m)))) put(h, d, m, floor)
    } else if (sunk || h <= y + climb) put(h, d, clamp(d / Math.sqrt(R * R - d * d), -0.6, 0.6), floor)
    if (d0 <= 0.8 * R && d1 >= 0.8 * R) front = Math.max(front, m)
    if (d0 <= -0.8 * R && d1 >= -0.8 * R) back = Math.max(back, m)
  }
  if (near.length) for (const d of [-0.6 * R, 0, 0.6 * R]) {
    const g = groundAt(w, near, x + fx * d, y + climb, z + fz * d)
    if (g?.who) {
      const m = clamp(-(g.n[0] * fx + g.n[2] * fz) / Math.max(0.3, g.n[1]), -1, 1)
      // Only where the wheel would touch it: ahead on a slope up, behind on one down.
      if (d * m >= 0) put(g.y, d, d === 0 ? m : clamp(m, -0.6, 0.6), g.floor, g.who)
    }
  }
  // To both sides: a slope across, or an edge.
  const from = Math.max(y, best ? (best as Rest).y : y) + 0.45
  const beside = (d: number): number => groundAt(w, near, x - fz * d, from, z + fx * d)?.y ?? -Infinity
  const [left, under, right] = [beside(-half), beside(0), beside(half)]
  const [low, high] = [Math.min(left, right), Math.max(left, right)]
  // One plane from side to side, however steep, is no edge.
  const plane = under - low < 1.2 && Math.abs(high - 2 * under + low) < 0.2
  // Its middle is over the edge already, but half of its tread is not.
  if (high > y - 0.3 && high <= y + climb && (!best || (best as Rest).y < high - 0.3)) {
    if (best && plane) (best as Rest).y = high - 0.3
    else {
      const side = left > right ? -half : half
      const g = groundAt(w, near, x - fz * side, from, z + fx * side)!
      best = { y: high, slope: 0, cross: 0, floor: g.floor, lip: 0, hollow: 0, who: g.who }
    }
  }
  if (!best) return null
  const b: Rest = best
  // On a steep slope its lowest point hangs in the air: what is under it there is as far below that as the slope says.
  const foot = b.y - R * (Math.sqrt(1 + b.slope ** 2) - 1)
  const [noLeft, noRight] = plane ? [false, false] : [left < foot - 0.45, right < foot - 0.45]
  if (noLeft !== noRight) b.lip = noLeft ? -1 : 1
  else if (!noLeft) b.cross = clamp((right - left) / (2 * half), -STEEP, STEEP)
  if (front > -9 && back > -9) b.hollow = front - back
  return b
}

/** The way up of such ground. */
export function upOf(r: Rest, yaw: number): V3 {
  const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)]
  const [x, z] = [-r.slope * fx + r.cross * fz, -r.slope * fz - r.cross * fx]
  const l = Math.hypot(x, 1, z)
  return [x / l, 1 / l, z / l]
}
