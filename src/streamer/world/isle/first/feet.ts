import { DT, clamp, wrap } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import { onALine } from '../lines/rules'
import type { State, V3, World } from '../../types'
import type { Runner } from './state'

// Something small that comes to him on its own feet, wherever he is: where that is beside him, and how it gets there.

/** So many metres ahead of him, to his right, and up. */
export function byHim(s: State, ahead: number, right: number, up = 0): V3 {
  const { at, yaw } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  return [at[0] + c * ahead + n * right, at[1] + up, at[2] - n * ahead + c * right]
}
export const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** The ground there, or the water; null where there is neither, or it is far above or below. */
export function floorAt(w: World, p: V3, reach = 4): number | null {
  const y = w.solid.under(p[0], p[1] + 1.6, p[2])?.y ?? -Infinity, water = waterAt(w, p[0], p[2])
  const high = Math.max(y, water === null ? -Infinity : water - 0.1)
  return Math.abs(high - p[1]) < reach ? high : null
}
/** One tick towards `to` at `speed`, over the ground, hopping. */
export function runs(r: Runner, to: V3, speed: number, w: World, stride = 0.5): void {
  const [dx, dz] = [to[0] - r.at[0], to[2] - r.at[2]], far = Math.hypot(dx, dz)
  r.v += clamp(speed - r.v, -0.6, 0.45)
  if (far > 0.05) {
    const u = Math.min(1, (r.v * DT) / far)
    r.at = [r.at[0] + dx * u, r.at[1], r.at[2] + dz * u]
    r.yaw = wrap(r.yaw + wrap(Math.atan2(-dz, dx) - r.yaw) * 0.22)
  }
  r.hop += r.v * DT * stride
  const y = floorAt(w, r.at, 9)
  if (y !== null) r.at = [r.at[0], r.at[1] + clamp(y - r.at[1], -0.24, 0.24), r.at[2]]
}
/** He rolls along on his cheese, out in the open, and nobody has him in his hands. */
export const isFree = (s: State): boolean => {
  const r = s.ride
  return r.kind === 'wheel' && !s.fall && !s.held && !s.rail && !s.inside && !s.foot && !s.frozen && !s.auto && r.wet < 0.3 && !onALine(s)
}
