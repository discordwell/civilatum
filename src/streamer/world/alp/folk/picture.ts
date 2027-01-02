import { add, cross, dot, mul, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { heart } from '../../ride/fall'
import { along, topOfAll } from '../../ride/frame'
import type { Shot, State } from '../../types'
import { SIZE } from './jackdaw'

// The picture that is being drawn, for whoever has to find a place in it (the jackdaw, staged.ts): where a point of the world lies in it, from -1 to 1 across it and up it; how far she reaches round that; and where he is.

const as = (x: number, y: number, z: number): V3 => [x * SIZE, y * SIZE, z * SIZE]
/** The middle of her, in her own axes; how far she reaches from there in the air: her bill, her tail, her feet, and a wing's tip at its highest, its lowest and half way; and standing. */
export const MID = as(0.6, 2.9, 0)
const AIR: readonly V3[] = [as(3.35, 0.3, 0), as(2.3, 1.2, 0), as(-3.3, -0.35, 0.7), as(-3.3, -0.35, -0.7), as(-0.6, -1.15, 0)]
const TIP = { ahead: 1.1, out: 6.9, rests: 0.7, beats: 3.9, tucked: 0.52 } as const
export const STANDS: readonly V3[] = [as(-3.95, -1.6, 0), as(2.05, 0.6, 0), as(1.2, 1.4, 0), as(0.4, -2.85, 0.6), as(0.4, -2.85, -0.6), as(-1.2, -0.5, 0.95), as(-1.2, -0.5, -0.95)]
/** In halves of the picture: as near to its edge as that she may come. */
export const EDGE = 0.075
/** And over his head so near to the upper one: there is not much room. */
export const RIM = 0.03

export type In = readonly [x: number, y: number]
/** In the picture: where something begins and ends; or how far something reaches round its middle. */
export interface Box { left: number; right: number; low: number; top: number }

/** The picture: where its axes are, and how much of the world it shows a metre away. */
export class Lens {
  readonly ahead: V3
  readonly right: V3
  readonly up: V3
  readonly tall: number
  readonly wide: number
  readonly yaw: number
  constructor(readonly shot: Shot) {
    const back = unit(sub(shot.at, shot.aim))
    this.ahead = mul(back, -1)
    this.right = unit(cross(shot.up, back))
    this.up = cross(back, this.right)
    this.tall = Math.tan(shot.wide / 2)
    this.wide = this.tall * (shot.w / shot.h)
    this.yaw = Math.atan2(-this.ahead[2], this.ahead[0])
  }
  put([x, y]: In, far: number): V3 { return add(add(add(this.shot.at, this.ahead, far), this.right, x * this.wide * far), this.up, y * this.tall * far) }
  see(p: V3): [number, number, number] { const d = sub(p, this.shot.at), far = dot(d, this.ahead), f = Math.max(0.05, far); return [dot(d, this.right) / f / this.wide, dot(d, this.up) / f / this.tall, far] }
  /** How far something reaches round its middle, which is there: to the left, to the right, down and up. */
  round(mid: V3, points: readonly V3[], f: Frame): Box {
    const [x0, y0] = this.see(mid), b: Box = { left: 0, right: 0, low: 0, top: 0 }
    for (const q of points) {
      const [x, y] = this.see(add(add(add(mid, f.x, q[0]), f.y, q[1]), f.z, q[2]))
      b.left = Math.max(b.left, x0 - x); b.right = Math.max(b.right, x - x0); b.low = Math.max(b.low, y0 - y); b.top = Math.max(b.top, y - y0)
    }
    return b
  }
}
/** The points of her in the air, with her wings as far out and as hard at work as that. */
export const reach = (works: number, tuck: number): V3[] => {
  const out = TIP.out * (1 - (1 - TIP.tucked) * tuck), high = TIP.beats * works
  return [...AIR, ...[1, -1].flatMap((k): V3[] => [as(TIP.ahead - 2 * tuck, TIP.rests, out * k), as(TIP.ahead, TIP.rests + high, (out - high * 0.45) * k), as(TIP.ahead, TIP.rests - high * 0.75, (out - high * 0.2) * k)])]
}
/** Where he is in it, with so much room round him, in metres: he himself up to whoever sits on him, and his cheese. */
export function his(l: Lens, s: State, clear: number): Box[] {
  const round = (balls: readonly (readonly [V3, number])[]): Box => {
    const b: Box = { left: 9, right: -9, low: 9, top: -9 }
    for (const [p, r] of balls) {
      const [x, y, far] = l.see(p), k = (r + clear) / Math.max(far, 0.5)
      b.left = Math.min(b.left, x - k / l.wide); b.right = Math.max(b.right, x + k / l.wide); b.low = Math.min(b.low, y - k / l.tall); b.top = Math.max(b.top, y + k / l.tall)
    }
    return b
  }
  return s.fall ? [round([[heart(s), 1.5]])] : [round([[along(s, 2.95), 1.05], [topOfAll(s), 0.3]]), round([[along(s, 1), 1.3]])]
}
export const meets = (x: number, y: number, b: Box, h: readonly Box[]): boolean => h.some((o) => x + b.right > o.left && x - b.left < o.right && y + b.top > o.low && y - b.low < o.top)
export const inside = (x: number, y: number, b: Box, by = EDGE): boolean => x - b.left > by - 1 && x + b.right < 1 - by && y - b.low > by - 1 && y + b.top < 1 - by
/** There nobody sees her: behind the lens, or out of the picture. */
export const hides = (l: Lens, mid: V3): boolean => { const [x, y, far] = l.see(mid); return far < 1 || Math.abs(x) > 1.25 || Math.abs(y) > 1.25 }

