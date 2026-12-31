import { hex, mul, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { ground, slope, tilt } from '../course'
import { along } from '../math'
import { place, point } from '../model'
import { Distant } from '../props/kit'
import { STUFF, type Course, type Live, type Look, type SectionId, type State,
  type Thing, type ThingKind } from '../types'

export interface Draw {
  still?: boolean
  /** `eye` points to where it is seen from (Shot). */
  draw(m: Sink, f: Frame, t: Thing, l: Live, s: State, look: Look, distant?: boolean, eye?: V3): void
  over?(m: Sink, f: Frame, t: Thing, l: Live, s: State): void
  /** It lies as `l` says and does nothing by the clock: as long as that is so the same drawing will do. */
  rests?(l: Live, s: State, t: Thing): boolean
}
export interface Part {
  id: SectionId
  way(m: Sink, c: Course, a: number, b: number, i: number): void
  set?(m: Sink, c: Course): void
  things: Partial<Record<ThingKind, Draw>>
}

export const lying = (c: Course, x: number, h = 0, z = 0) => place(c, x, h, z, slope(c, x))

/** Which ends of a slab are closed. Where the next one goes on there should be none: seen edge on it shows in the seam as a dark hair. */
type Closed = 'both' | 'behind' | 'ahead' | 'none'
/** A piece of the way, from l to r across it. Drop the ends a little for bevels, kerbs and painted trim. */
export function slab(m: Sink, c: Course, a: number, b: number, l: number, r: number, up: number, thick: number,
  color: number, side = color, stuff: number = STUFF.road, end = up, closed: Closed = 'both') {
  const P = (x: number, z: number, y = 0) => point(c, x, ground(c, x, z) + (x === a ? up : end) - y, z)
  const A = P(a, l), B = P(a, r), C = P(b, r), D = P(b, l)
  const x = (a + b) / 2
  const f = place(c, x, 0, 0, slope(c, x) + (end - up) / (b - a))
  // A bank coming in or out is twisted. Split its top across the lane to follow the tilt under both wheels.
  const twist = Math.abs(tilt(c, b) - tilt(c, a))
  const groups = Math.max(1, Math.ceil((r - l) * Math.max(twist * 3.6, Math.abs(end - up) * 1.25)))
  const tint = hex(color)
  if (groups === 1) m.quad(A, B, C, D, f.y, tint, stuff)
  else for (let j = 0; j < groups; j++) {
    const z = l + (r - l) * j / groups, next = l + (r - l) * (j + 1) / groups
    m.quad(P(a, z), P(a, next), P(b, next), P(b, z), f.y, tint, stuff)
  }
  if (thick <= 0) return
  const E = P(a, l, thick), F = P(a, r, thick), G = P(b, r, thick), H = P(b, l, thick)
  const s = hex(side)
  if (!(m instanceof Distant)) m.quad(E, F, G, H, mul(f.y, -1), s, stuff)
  if (closed === 'both' || closed === 'behind') m.quad(A, E, F, B, mul(f.x, -1), s, stuff)
  if (closed === 'both' || closed === 'ahead') m.quad(C, D, H, G, f.x, s, stuff)
  m.quad(B, C, G, F, f.z, s, stuff)
  m.quad(A, D, H, E, mul(f.z, -1), s, stuff)
}

/** Follow every break in a thing's collision line and subdivide the longer chords around the bend. */
export function profile(t: Thing,
  draw: (a: number, b: number, start: number, end: number, i: number, closed: Closed) => void) {
  const tops = t.tops!
  for (let i = 1; i < tops.length; i++) {
    const left = tops[i - 1][0], right = tops[i][0]
    const n = Math.ceil((right - left) / (t.kind === 'wagon' ? 0.34 : 0.45))
    for (let j = 0; j < n; j++) {
      const a = left + (right - left) * j / n, b = left + (right - left) * (j + 1) / n
      const first = i === 1 && !j, last = i === tops.length - 1 && j === n - 1
      draw(a + t.x, b + t.x, along(tops, a), along(tops, b), i, first ? 'behind' : last ? 'ahead' : 'none')
    }
  }
}

/** A streak painted flat on the way. */
export function streak(m: Sink, c: Course, x: number, z: number, len: number, w: number, color: number, up = 0.017) {
  const pt = (u: number, d: number): V3 => point(c, u, ground(c, u, d) + up, d)
  m.quad(pt(x, z - w), pt(x, z + w), pt(x + len, z + w * 0.25), pt(x + len * 0.84, z),
    lying(c, x).y, hex(color), STUFF.road)
}

export function lip(m: Sink, c: Course, b: number, w: number) {
  for (let j = 0; j < 8; j++) {
    const z = w * (j / 4 - 1)
    slab(m, c, b - 0.42, b, z, z + w / 4, 0.033, 0.05, j % 2 ? 0x312942 : 0xffbf29)
  }
}
