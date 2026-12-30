import { add, clamp, cross, hex, mul, smooth, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { cutout, fill, type P2 } from '../../places/plate/shape'
import { STUFF, type Shot } from '../../types'

// The arrow of a computer, as big as a house. It hangs before the world as it hangs before a picture: flat, white as paper, a black rim, turned to whoever looks. At rest its
// point is up and to the left, as on every desk; when it means something down here it turns over its point, and stands on it like a wasp on its sting.

/** Metres from its point to the end of its tail. */
export const TALL = 7
const UNIT = TALL / 19.2
export const SHAPE: readonly P2[] = ([[0, 0], [0, -16.6], [3.9, -12.9], [6.6, -19.2], [9.3, -18.1], [6.7, -11.95], [12, -11.95]] as const).map(([x, y]) => [x * UNIT, y * UNIT] as const)
const paper: RGB = [1, 1, 1], line: RGB = hex(0x15131f), dark: RGB = hex(0x1f1d2c)

/** How far it has turned over its point: 0 as on a desk, DOWN on its point. */
export const DOWN = 2.62

export interface ArrowLook {
  /** Turned over its point, radians to the left as one looks at it. */
  over: number
  /** Pressed: 0 to 1, just now. */
  press: number
  /** It leans away from (above 0) or towards whoever looks. */
  back?: number
  /** The other side of it: 0 to 1, half way one sees only its edge. */
  flip?: number
  size?: number
  tint?: RGB
}

/** Its frame, its point at `tip`: +x to whoever looks, y up along it, as cutout() wants it. */
export function arrowFrame(tip: V3, eye: V3, { over, back = 0, flip = 0 }: ArrowLook): Frame {
  const to = unit([eye[0] - tip[0], 0, eye[2] - tip[2]])
  const side: V3 = [to[2], 0, -to[0]]
  // Up in the picture, tipped away.
  const [cb, sb] = [Math.cos(back), Math.sin(back)]
  const up: V3 = [-to[0] * sb, cb, -to[2] * sb], out: V3 = [to[0] * cb, sb, to[2] * cb]
  const [c, s] = [Math.cos(over), Math.sin(over)]
  const y = add(mul(up, c), side, -s), z0 = cross(out, y)
  // Turned round its own long side it is the other way about, and is as white there.
  return { o: tip, y, x: out, z: mul(z0, Math.cos(flip * Math.PI) || 0.01) }
}

export function arrow(s: Sink, tip: V3, shot: Pick<Shot, 'at'>, look: ArrowLook): void {
  arrowIn(s, arrowFrame(tip, shot.at, look), look)
}
/** The same in a frame of its own: its point at the origin, y the way it points, x its face. */
export function arrowIn(s: Sink, f: Frame, { press, size = 1, tint = paper }: Pick<ArrowLook, 'press' | 'size' | 'tint'>): void {
  const k = size * (1 - 0.1 * press)
  const g: Frame = { o: f.o, x: mul(f.x, size), y: mul(f.y, k), z: mul(f.z, size * (1 + 0.1 * press)) }
  const from = s.n
  cutout(s, g, SHAPE, { thick: 0.5, front: tint, back: tint, edge: line, bevel: 0.26, lip: line, stuff: STUFF.arrow, side: STUFF.arrow })
  for (let i = from; i < s.n; i += 10) {
    const l = Math.hypot(s.data[i + 3]!, s.data[i + 4]!, s.data[i + 5]!) || 1
    for (let a = 3; a < 6; a++) s.data[i + a]! /= l
  }
}

/** Its shadow, straight under it, as large as it: an arrow on the ground that everybody knows. */
export function shadowOn(s: Sink, tip: V3, high: (x: number, z: number) => number, shot: Pick<Shot, 'at'>, size: number): void {
  const l = Math.hypot(shot.at[0] - tip[0], shot.at[2] - tip[2]) || 1, [x, z] = [(shot.at[0] - tip[0]) / l, (shot.at[2] - tip[2]) / l]
  const p = ([across, up]: P2): V3 => {
    const [a, b] = [across * size, up * size]
    const [u, v] = [tip[0] + z * a - x * b, tip[2] - x * a - z * b]
    return [u, high(u, v) + 0.06, v]
  }
  const tris = fill(SHAPE)
  s.room(tris.length)
  for (const q of tris) s.corner(...p(q), 0, 1, 0, dark, STUFF.cutting)
}

/** Where the middle of its body is, for whoever wants to run into it or look at it. */
export const bodyOf = (tip: V3, eye: V3, look: ArrowLook): V3 => add(tip, arrowFrame(tip, eye, look).y, -TALL * 0.5)

export const ease = (u: number): number => smooth(clamp(u))
/** Off it shoots, and stands: as a hand moves it. */
export const dart = (u: number): number => 1 - (1 - clamp(u)) ** 3.2
