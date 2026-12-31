import { add, atIn, clamp, cross, hex, mix3, mul, rod, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe } from '../../../roll/props/kit'
import { STUFF, type Shot } from '../../types'
import { cutout, type P2 } from './shape'

// The arrow of a computer, five metres tall. It hangs in the world as it hangs on a desk: its point up and to the left, its face to whoever looks, white with an ink line. The lower its point has to go, the
// further it turns over that, and at last stands on it: it had lain down instead, and from as low as he is one saw two loose white triangles of it (an art director's picture 06, 2026-12-31).

const UNIT = 5 / 19.2
const SHAPE: readonly P2[] = ([[0, 0], [0, -16.6], [3.9, -12.9], [6.6, -19.2], [9.3, -18.1], [6.7, -11.95], [12, -11.95]] as const).map(([x, y]) => [x * UNIT, y * UNIT] as const)
const paper: RGB = [1, 1, 1], line: RGB = hex(0x1d1b2c), selected: RGB = hex(0x2374de)

export interface PointerLook {
  /** 1 is five metres, seen from 19 metres. */
  size?: number
  /** Pressed: 0 to 1, just now. */
  press?: number
  /** The height of the ground under it; it turns over its point rather than go through it. */
  ground?: number
  tint?: RGB
}

/** So far it turns over its point at the most: there it stands on it. */
const OVER = 2.62, STEPS = 24
/** How far it has to turn over for all of it to be `room` metres (of its own five) and more over its point: the least that does. */
const overs = Array.from({ length: STEPS + 1 }, (_, i) => { const a = (i / STEPS) * OVER; return { a, low: Math.min(...SHAPE.map(([x, y]) => y * Math.cos(a) + x * Math.sin(a))) } })
function overFor(room: number): number {
  const i = overs.findIndex(({ low }) => low >= -room)
  if (i < 0) return OVER
  if (!i) return 0
  const [p, q] = [overs[i - 1]!, overs[i]!]
  return p.a + (q.a - p.a) * clamp((-room - p.low) / Math.max(1e-4, q.low - p.low))
}
/** The frame of the arrow whose point is at `tip`, for an eye at `eye`: x its face, y up along it. */
export function pointerFrame(tip: V3, eye: V3, ground = -Infinity, size = 1): Frame {
  const x = unit([eye[0] - tip[0], eye[1] - tip[1], eye[2] - tip[2]]), side = unit(cross(x, [0, 1, 1e-4])), up = cross(side, x)
  // From above it is shorter over the ground than it is.
  const a = overFor((tip[1] - ground - 0.35) / (size * Math.max(0.3, up[1]))), [c, s] = [Math.cos(a), Math.sin(a)]
  const y: V3 = [up[0] * c + side[0] * s, up[1] * c + side[1] * s, up[2] * c + side[2] * s]
  return { o: tip, x, y, z: cross(x, y) }
}

export function pointer(s: Sink, tip: V3, shot: Pick<Shot, 'at'>, { size = 1, press = 0, ground, tint = paper }: PointerLook = {}): void {
  // On a desk it is always the same size, however near one looks. Here nearly.
  const far = Math.hypot(tip[0] - shot.at[0], tip[1] - shot.at[1], tip[2] - shot.at[2])
  size *= clamp(far / 19, 0.5, 1.3)
  const k = size * (1 - 0.13 * press)
  const f = pointerFrame(tip, shot.at, ground, size)
  // Pressed it dips towards what it points at, away from the eye.
  const g: Frame = { ...f, o: add(tip, f.x, 0.35 * size - 0.3 * size * press) }
  const big: Frame = { ...g, x: mul(g.x, k), y: mul(g.y, k), z: mul(g.z, k) }
  const from = s.n
  cutout(s, big, SHAPE, { thick: 0.34, front: tint, back: line, edge: line, bevel: 0.15, lip: line, stuff: STUFF.flat, side: STUFF.flat })
  // cutout() takes the axes as they are for its normals too.
  if (k !== 1) for (let i = from; i < s.n; i += 10) for (let a = 3; a < 6; a++) s.data[i + a] /= k
}

/** What a desk shows when it wants one to wait. `u` from 0 to 1: it turns over once, and the sand runs. */
export function hourglass(s: Sink, tip: V3, shot: Pick<Shot, 'at'>, u: number): void {
  const flat = unit([shot.at[0] - tip[0], 0, shot.at[2] - tip[2]])
  const yaw = Math.atan2(-flat[2], flat[0])
  const over = clamp((u - 0.55) / 0.3)
  const a = over * over * (3 - 2 * over) * Math.PI
  const run = clamp(u / 0.55)
  sands(s, turned([tip[0], tip[1] - 0.4, tip[2]], yaw - Math.PI / 2, 0, a), run, a > Math.PI / 2 ? -1 : 1)
}
/** The same in a frame of its own, the sand in it `u` of the way: isle/cursor stands it on the ground. */
export function hourglassIn(s: Sink, base: Frame, u: number, size = 1): void {
  const from = s.n
  sands(s, base, clamp(u), 1)
  if (size === 1) return
  for (let i = from; i < s.n; i += 10) for (let a = 0; a < 3; a++) s.data[i + a] = base.o[a]! + (s.data[i + a]! - base.o[a]!) * size
}
function sands(s: Sink, base: Frame, run: number, up: number): void {
  const wood = hex(0xf6f2ea)
  for (const k of [-1, 1]) {
    const cap: Frame = { ...base, o: atIn(base, [0, k * 2.1, 0]) }
    lathe(s, cap, [[-0.2, 1.3], [0.2, 1.3]], line, 14, STUFF.flat)
    lathe(s, cap, [[-0.12, 1.37], [0.12, 1.37]], wood, 14, STUFF.gloss)
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) rod(s, atIn(base, [x * 0.8, -2, z * 0.8]), atIn(base, [x * 0.8, 2, z * 0.8]), 0.1, line, STUFF.flat, 5)
  const sand = hex(0xffc23a)
  // The glass is not there: what one sees of an hourglass is its sand.
  const level = up > 0 ? 1 - run : 1
  if (level > 0.03) lathe(s, base, [[up * 0.1, 0.06], [up * (0.1 + 1.5 * level), 0.95 * level]], sand, 12, STUFF.matt)
  const low = up > 0 ? run : 0
  if (low > 0.03) lathe(s, base, [[-up * 1.85, 0.95], [-up * (1.85 - 1.2 * low), 0.12]], sand, 12, STUFF.matt)
  if (run > 0 && run < 1) rod(s, atIn(base, [0, 0.1, 0]), atIn(base, [0, -1.7, 0]), 0.05, sand, STUFF.matt, 5)
}

/** The dashed frame round what is marked: it runs round, as it does on a desk. `half` of its sides, its middle in `f`. */
export function marked(s: Sink, f: Frame, half: V3, t: number, colour: RGB = selected, fat = 0.07): void {
  const c = (i: number): V3 => [i & 1 ? half[0] : -half[0], i & 2 ? half[1] : -half[1], i & 4 ? half[2] : -half[2]]
  const DASH = 0.62
  for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) {
    if (i & bit) continue
    const [a, b] = [c(i), c(i | bit)]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const n = Math.ceil(long / DASH) + 1
    for (let k = -1; k < n; k++) {
      const from = (k + ((t * 1.6) % 1)) * DASH
      const [u, v] = [clamp(from / long), clamp((from + DASH * 0.58) / long)]
      if (v - u < 0.01) continue
      const p = (w: number): V3 => atIn(f, mix3(a, b, w))
      rod(s, p(u), p(v), fat, colour, STUFF.flat, 4)
    }
  }
}
/** Where something was and is not any more: its corners in dots, for a while. `u` from 0 to 1. */
export function gone(s: Sink, f: Frame, half: V3, u: number): void {
  if (u >= 1) return
  marked(s, f, half, 0, mix3(hex(0x7d8799), [0.8, 0.83, 0.88], u), 0.03 * (1 - u * 0.5))
}
