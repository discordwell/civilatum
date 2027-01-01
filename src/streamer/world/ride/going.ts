import type { State, V3, Wheel, World } from '../types'
import type { Sight } from './sight'
import { clamp } from './tuning'

// Where he is going to be, for the eye that has to be there too.

const ahead = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]
export const facing = (s: State): number => (s.fall ? s.fall.from.yaw : s.ride.yaw)
export const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

/** How far it goes down in front of him: 1 is six metres or more; off the ground, under him: nothing for any jump of his own, half of it for ten metres. `hills`: it looks down from so much higher for each metre ahead. Without that it is in the hill he rolls up, finds no
 * ground and takes that for a cliff: on the alp the lens had gone up and back on every climb (2027-01-01). The island keeps its eye as it is. */
export function deep(w: World, r: Wheel, hills = 0): number {
  if (r.air > 20) return 0.5 * clamp((r.at[1] - (w.solid.under(r.at[0], r.at[1] + 0.3, r.at[2])?.y ?? r.at[1] - 10) - 3.5) / 6.5)
  const f = ahead(r.yaw)
  let most = 0
  for (const d of [4, 8 + Math.abs(r.v) * 0.4]) {
    const y = w.solid.under(r.at[0] + f[0] * d, r.at[1] + 2 + d * hills, r.at[2] + f[2] * d)?.y ?? r.at[1] - 9
    most = Math.max(most, clamp((r.at[1] - y - d * 0.3 - 1.4) / 5))
  }
  return most
}

/** Where he will be in `t` seconds if he goes on like this, but not beyond a wall: how far from here, up and down too, and how he faces. The eye comes
 * after him; down through the air only half as far. */
export function going({ spin }: { spin: number }, w: World, s: State, see: Sight, t: number): { by: V3; eye: V3; face: number } {
  const face = facing(s)
  const still = { by: [0, 0, 0] as V3, eye: [0, 0, 0] as V3, face }
  if (!t || s.rail || (s.fall && s.tick >= s.fall.still)) return still
  const r = s.ride
  const falls = (vy: number, y: number): number => Math.max(vy * t - 7 * t * t, (w.solid.under(r.at[0], y + 0.5, r.at[2])?.y ?? y - 9) - y)
  if (s.fall) {
    const { v } = s.fall.him
    const y = falls(v[1], r.at[1])
    return { by: [v[0] * t, y, v[2] * t], eye: [v[0] * t, y / 2, v[2] * t], face }
  }
  const f = ahead(face + (spin * t) / 2)
  const up = r.kind === 'wheel' && !r.air ? r.up : null
  const y = up ? (-(up[0] * f[0] + up[2] * f[2]) / Math.max(0.5, up[1])) * r.v * t : falls(r.vy, r.at[1])
  const by: V3 = [f[0] * r.v * t, y, f[2] * r.v * t]
  const heart: V3 = [r.at[0], r.at[1] + 1.6, r.at[2]]
  const u = see(heart, plus(heart, by))
  const k = u < 1 ? Math.max(0, u - 1 / (Math.hypot(...by) || 1)) : 1
  return { by: [by[0] * k, y * k, by[2] * k], eye: [by[0] * k, (up ? y : y / 2) * k, by[2] * k], face: face + (r.v ? spin * t : 0) }
}
