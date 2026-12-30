import { clamp, cross, dot, len, sub, unit } from '../../deadwatch/ending/mesh'
import type { Eye, State, V3, Wheel, World } from '../types'
import { GUESTS, type Guest } from './band'
import type { Hearing } from './ear'

/** How near each place is that has the band play its own way: from 90 m before its edge. On the Heap one layer after the other. */
export function nearTo(s: State, w: World, at: V3, look: Hearing): Partial<Record<Guest, number>> {
  const near: Partial<Record<Guest, number>> = {}
  const done = (id: string) => (look.finish?.[id] ?? 1) >= 0.5
  if (s.place === 'heap') {
    for (const [i, id] of GUESTS.entries()) if (done(id)) near[id] = 0.75 * clamp((at[1] - i * 5.7) / 3)
    return near
  }
  for (const p of w.map.places) {
    if (!GUESTS.includes(p.id as Guest) || !done(p.id)) continue
    const d = Math.hypot(Math.max(0, Math.abs(at[0] - p.x) - p.rx), Math.max(0, Math.abs(at[2] - p.z) - p.rz))
    if (d < 90) near[p.id as Guest] = 1 - d / 90
  }
  return near
}

/** Where something is, for his ears: left or right as one looks at it, softer, duller and later the further off. */
export function hearer(s: State, eye?: Eye | null) {
  const me = s.fall ? s.fall.him.at : s.ride.at
  const right = eye ? unit(cross(sub(eye.aim, eye.at), eye.up)) : ([Math.sin(s.ride.yaw), 0, Math.cos(s.ride.yaw)] as V3)
  return (at: V3, far: number) => {
    const to = sub(at, me)
    const d = len(to)
    // What is big carries further.
    const near = 1 / (1 + (d / (13 + 110 * far)) ** 1.6)
    return { far: d, gain: near, pan: clamp((dot(to, right) / Math.max(5, d)) * 0.85, -0.85, 0.85), low: d < 10 ? undefined : 14000 * Math.exp(-d / (90 + 260 * far)) + 300, late: Math.min(1.2, d / 340) }
  }
}
/** How near the sea is: the island is round, more or less, and high up one does not hear it. */
export const shoreAt = (at: V3, sea: number): number => 0.85 * clamp((Math.hypot(at[0], at[2]) - 205) / 80) * clamp(1.2 - (at[1] - sea) / 26)

/** How deep it goes down right beside him, on both sides, 0 to 1: a tightrope is 1, a kerb nothing. */
export function dropAt(w: World, r: Wheel): number {
  if (r.air) return 0
  const deep = (side: number): number => {
    const y = w.solid.under(r.at[0] + side * 2.1 * Math.sin(r.yaw), r.at[1] + 0.6, r.at[2] + side * 2.1 * Math.cos(r.yaw))?.y
    return clamp(((y === undefined ? 12 : r.at[1] - y) - 2.2) / 5)
  }
  return Math.min(deep(1), deep(-1))
}
