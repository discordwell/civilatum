import { add, clamp, mix3, smooth } from '../../../deadwatch/ending/mesh'
import type { Eye, V3 } from '../../types'
import { at3, type Track } from '../track'

// Where a director puts his camera. `t` counts from the first tick of the take, and an offset is written in the mouse's own axes: ahead, to his right, up.

/** Upright, as on a telephone. */
export const upright = (shape: number): boolean => shape < 1.2
/** 0 at `from`, 1 at `to`, soft at both ends. */
export const ease = (t: number, from: number, to: number): number => smooth(clamp((t - from) / (to - from)))
export const mix = (a: number, b: number, u: number): number => a + (b - a) * u

/** Which way he goes, level. */
export const wayOf = (k: Track, t: number): V3 => {
  const i = Math.max(0, Math.min(k.speed.length - 1, Math.round(t))), [x, z] = [k.way[i * 2]!, k.way[i * 2 + 1]!], l = Math.hypot(x, z) || 1
  return [x / l, 0, z / l]
}
/** `ahead`, `right` and `up` of a point, along a way. */
export const off = (o: V3, f: V3, ahead: number, right: number, up: number): V3 => [o[0] + f[0] * ahead - f[2] * right, o[1] + up, o[2] + f[2] * ahead + f[0] * right]
/** He, evened out, `jolts` of the way as he is. */
export const him = (k: Track, t: number, jolts = 0): V3 => mix3(at3(k.soft, t), at3(k.him, t), jolts)
export const head = (k: Track, t: number): V3 => at3(k.head, t)

export const eye = (at: V3, aim: V3, wide: number, more?: Partial<Eye>): Eye => ({ at, aim, up: [0, 1, 0], wide, ...more })
/** The angle in which something so tall at that distance fills so much of the picture's height. */
export const lensFor = (tall: number, far: number, fills: number): number => 2 * Math.atan(tall / Math.max(0.5, far) / 2 / fills)
export { add, clamp, mix3, smooth }
