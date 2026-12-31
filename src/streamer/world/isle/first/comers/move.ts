import { DT, clamp, wrap } from '../../../ride/tuning'
import type { State, V3, World } from '../../../types'
import type { Comer } from '../comers'
import { byHim, floorAt } from '../feet'

/** Where it is, seen from him: metres ahead of him and to his right. */
export function seenBy(s: State, at: V3): { ahead: number; right: number } {
  const { at: o, yaw } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)], [dx, dz] = [at[0] - o[0], at[2] - o[2]]
  return { ahead: dx * c - dz * n, right: dx * n + dz * c }
}
/** Behind him and beside him, on the ground there. */
export function behind(c: Comer, s: State, w: World, back: number, aside: number): void {
  const p = byHim(s, -back, aside * c.side)
  Object.assign(c, { at: [p[0], floorAt(w, p, 7) ?? p[1], p[2]], yaw: s.ride.yaw })
}
/** On which sides of him it is level enough to come along: first his right, where the eye sees it and he does not cover it. */
export const sidesFor = (s: State, w: World, back: number, aside: number): readonly (1 | -1)[] =>
  ([1, -1] as const).filter((k) => [-back, -back / 2, 0, 8, 16].every((a) => { const y = floorAt(w, byHim(s, a, aside * k), 1.6 + Math.abs(a) * 0.3); return y !== null && y > 0.9 }))
/** The better of them; nowhere, 0. */
export const sideFor = (s: State, w: World, back: number, aside: number): 1 | -1 | 0 => sidesFor(s, w, back, aside)[0] ?? 0
export const roomFor = (s: State, w: World, back: number, aside: number): boolean => sideFor(s, w, back, aside) !== 0
/** One tick on the ground towards a point, turning no faster than it can. */
export function rolls(c: Comer, to: V3, speed: number, w: World, turns = 0.09, quick = 0.4): void {
  c.v += clamp(speed - c.v, -quick, quick)
  const off = wrap(Math.atan2(c.at[2] - to[2], to[0] - c.at[0]) - c.yaw)
  c.yaw = wrap(c.yaw + clamp(off, -turns, turns))
  const p: V3 = [c.at[0] + Math.cos(c.yaw) * c.v * DT, c.at[1], c.at[2] - Math.sin(c.yaw) * c.v * DT], y = floorAt(w, p, 6)
  c.at = [p[0], c.at[1] + (y === null ? 0 : clamp(y - c.at[1], -0.3, 0.3)), p[2]]
  c.hop += c.v * DT
}
export const secs = (c: Comer, s: State): number => (s.tick - c.since) / 60
export function now(c: Comer, s: State, does: string): void {
  c.does = does
  c.since = s.tick
}
