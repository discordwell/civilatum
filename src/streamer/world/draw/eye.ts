// What the eye sees: matrices, and which boxes are in the picture.
import { add, cross, dot, len, mul, sub, type V3 } from '../../deadwatch/ending/mesh'
import type { Eye, Shot } from '../types'
import type { Strip } from './strip'

/** Nearer than this nothing is drawn. There is no farthest: 1 less the depth is NEAR over the distance. */
export const NEAR = 0.22

/** The two shadows of the sun: metres to each side of its middle, metres towards the sun and away, and points across. */
export const SHARP = { half: 21, deep: 90, texels: 2048 } as const
export const WIDE = { half: 128, deep: 280, texels: 2048 } as const

export interface View {
  at: V3
  right: V3
  up: V3
  ahead: V3
  /** The tangents of half the picture's angles. */
  wide: number
  high: number
  vp: Float32Array
  /** Where what is built makes way for him (strip.ts). */
  strips?: readonly Strip[] | null
  /** So far beside its place everything is drawn, in halves of the picture: a fraction of a point, another one each time (steady.ts). `vp` has it in it. */
  off?: readonly [x: number, y: number]
}

const safe = (v: V3, or: V3): V3 => {
  const l = len(v)
  return l > 1e-6 ? mul(v, 1 / l) : or
}

export function viewOf(eye: Eye, aspect: number): View {
  const ahead = safe(sub(eye.aim, eye.at), [1, 0, 0])
  const right = safe(cross(ahead, eye.up), safe(cross(ahead, [0.1, 1, 0.3]), [0, 0, 1]))
  const up = cross(right, ahead)
  const high = Math.tan(eye.wide / 2)
  const wide = high * aspect
  const row = (v: V3, k: number) => [v[0] * k, v[1] * k, v[2] * k, -dot(v, eye.at) * k] as const
  const x = row(right, 1 / wide), y = row(up, 1 / high), w = row(ahead, 1)
  // z = w - 2 NEAR: with no far end, as depths go from -1 to 1.
  const vp = new Float32Array(16)
  for (let c = 0; c < 4; c++) {
    vp[c * 4] = x[c]!
    vp[c * 4 + 1] = y[c]!
    vp[c * 4 + 2] = w[c]! - (c === 3 ? 2 * NEAR : 0)
    vp[c * 4 + 3] = w[c]!
  }
  return { at: eye.at, right, up, ahead, wide, high, vp }
}

/** The same view, and everything in it drawn so far beside its place. */
export function aside(view: View, off: readonly [x: number, y: number]): View {
  const vp = new Float32Array(view.vp)
  for (let c = 0; c < 16; c += 4) for (const a of [0, 1] as const) vp[c + a]! += off[a] * vp[c + 3]!
  return { ...view, vp, off }
}

/** What the painter hands back, `w` by `h` CSS pixels. */
export function shotOf(eye: Eye, { vp, at }: View, w: number, h: number): Shot {
  return {
    ...eye, w, h, vp,
    see(p) {
      const f = (r: number) => vp[r]! * p[0] + vp[4 + r]! * p[1] + vp[8 + r]! * p[2] + vp[12 + r]!
      const deep = f(3)
      if (deep <= NEAR) return null
      return { x: (0.5 + f(0) / deep / 2) * w, y: (0.5 - f(1) / deep / 2) * h, far: len(sub(p, at)) }
    },
  }
}

/** Planes a, b, c, d: inside is where a x + b y + c z + d is more than nothing. */
export type Planes = Float64Array

/** The sides of what a matrix lets through: four, and with `ends` its near and far side too. */
export function planes(vp: Float32Array, ends = false): Planes {
  const out = new Float64Array(ends ? 24 : 20)
  const n = ends ? 6 : 5
  for (let i = 0; i < n; i++) {
    const axis = i >> 1, sign = i & 1 ? 1 : -1
    // Left, right, bottom, top, then what lies behind the eye.
    const at = (c: number) => i === 4 && !ends ? vp[c * 4 + 2]! + vp[c * 4 + 3]! : vp[c * 4 + 3]! - sign * vp[c * 4 + axis]!
    const l = Math.hypot(at(0), at(1), at(2)) || 1
    for (let c = 0; c < 4; c++) out[i * 4 + c] = at(c) / l
  }
  return out
}
export function sees(p: Planes, x: number, y: number, z: number, r: number): boolean {
  for (let i = 0; i < p.length; i += 4) if (p[i]! * x + p[i + 1]! * y + p[i + 2]! * z + p[i + 3]! < -r) return false
  return true
}
export function seesBox(p: Planes, low: V3, high: V3): boolean {
  for (let i = 0; i < p.length; i += 4) {
    const a = p[i]!, b = p[i + 1]!, c = p[i + 2]!
    if (a * (a > 0 ? high[0] : low[0]) + b * (b > 0 ? high[1] : low[1]) + c * (c > 0 ? high[2] : low[2]) + p[i + 3]! < 0) return false
  }
  return true
}

/** Who throws a shadow into a picture: the edges of what one sees, and of what one sees in a puddle, which way the light goes, and how low the lowest ground is on which one could fall. */
export interface Falls { sees: readonly Planes[]; by: V3; low: number }
/** So many metres beside the picture a shadow is still worth having: a blade whose tip is in it is lit where it stands. */
const BESIDE = 3
/** Whether the shadow of something with its middle there, that goes `up` from it and as far as `reaches` says along each way, falls beside the picture for all of its length. */
export function misses({ sees, by, low }: Falls, x: number, y: number, z: number, up: number, reaches: number | ((a: number, b: number, c: number) => number)): boolean {
  const long = Math.max(0, y + up - low) / Math.max(-by[1], 0.03)
  for (const see of sees) {
    let out = false
    for (let i = 0; i < see.length && !out; i += 4) {
      const a = see[i]!, b = see[i + 1]!, c = see[i + 2]!, goes = (a * by[0] + b * by[1] + c * by[2]) * long
      out = a * x + b * y + c * z + see[i + 3]! + (goes > 0 ? goes : 0) < -BESIDE - (typeof reaches === 'number' ? reaches : reaches(a, b, c))
    }
    if (!out) return false
  }
  return true
}

/** The sun's own view of a square `half` to each side round `middle`, kept to whole texels so that no edge crawls. */
export function fromSun(sun: V3, middle: V3, half: number, deep: number, texels: number): Float32Array {
  const right = safe(cross([0, 1, 0], sun), [1, 0, 0])
  const up = cross(sun, right)
  const step = (2 * half) / texels
  const snap = (v: number) => Math.round(v / step) * step
  const [mx, my, mz] = [snap(dot(middle, right)), snap(dot(middle, up)), dot(middle, sun)]
  const m = new Float32Array(16)
  for (let c = 0; c < 3; c++) {
    m[c * 4] = right[c]! / half
    m[c * 4 + 1] = up[c]! / half
    m[c * 4 + 2] = -sun[c]! / deep
  }
  m[12] = -mx / half
  m[13] = -my / half
  m[14] = mz / deep
  m[15] = 1
  return m
}
export const between = (a: V3, b: V3, u: number): V3 => add(mul(a, 1 - u), mul(b, u))
