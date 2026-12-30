import { add, clamp, mix3, smooth } from '../../../deadwatch/ending/mesh'
import { heightAt } from '../../solid'
import type { Eye, V3, World } from '../../types'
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

/** Where a camera is that goes round him while he goes: at tick `t`, so many degrees round from straight ahead to his right, so far away, so much higher than he, and how wide. */
export interface Key { t: number; round: number; far: number; up: number; wide: number; /** What it looks at: so far ahead of him, and over him. */ ahead?: number; over?: number }
/** Softly from one to the next, never standing still at one. */
export function through(keys: readonly Key[], t: number): Required<Key> {
  const get = (i: number): Key => keys[clamp(i, 0, keys.length - 1)]!
  let i = 0
  while (i < keys.length - 2 && keys[i + 1]!.t <= t) i++
  const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)], long = c.t - b.t || 1, u = clamp((t - b.t) / long)
  const of = (n: Exclude<keyof Key, 't'>): number => {
    const [p, q, r, s] = [a[n] ?? 0, b[n] ?? 0, c[n] ?? 0, d[n] ?? 0], [m0, m1] = [c.t - a.t ? ((r - p) / (c.t - a.t)) * long : 0, d.t - b.t ? ((s - q) / (d.t - b.t)) * long : 0]
    return (2 * u ** 3 - 3 * u * u + 1) * q + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * r + (u ** 3 - u * u) * m1
  }
  return { t, round: of('round'), far: of('far'), up: of('up'), wide: of('wide'), ahead: of('ahead'), over: of('over') }
}
/** That camera, over the ground by a hand at least. */
export function goes(w: World, k: Track, t: number, key: Required<Key>, jolts = 0.35): Eye {
  const [o, f, a] = [him(k, t), wayOf(k, t), (key.round * Math.PI) / 180], at = off(o, f, Math.cos(a) * key.far, Math.sin(a) * key.far, key.up)
  return eye([at[0], Math.max(at[1], (heightAt(w.land, at[0], at[2]) || -99) + 0.9), at[2]], off(him(k, t, jolts), f, key.ahead, 0, key.over), key.wide)
}
