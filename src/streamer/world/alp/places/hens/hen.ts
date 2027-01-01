import { add, mul, turned, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { COCK, drawHen, HEAD_AT, type Dress } from '../../folk/shapes/hen'

// The hens and the cock of alp/folk/shapes/hen.ts, in the poses this place has for them: on the ladder, in the window, crowing on the tips of his toes. They face +x; the ground is y = 0.

export const DRESSES: readonly Dress[] = ['white', 'brown', 'speckled']
/** So much larger than a hen he is. */
export const COCK_SIZE = 1.15

/** All one has to know to draw one: plain numbers. Lengths in her own metres, angles in radians. */
export interface HenPose {
  at: V3
  yaw: number
  /** Which way she leans as she stands on something steep: nose up. */
  pitch?: number
  /** Where she is in her step, 0 to 1 for both feet, and how long that is, in metres. */
  step: number
  stride: number
  /** Her head beside where it is at rest: ahead and up; turned to her left, nodding down, laid on one side. */
  head: readonly [ahead: number, up: number]
  turn?: number
  nod?: number
  cock?: number
  /** Beak open, eyes shut, eyes wide, wings out: 0 to 1. */
  open?: number
  shut?: number
  wide?: number
  wings?: number
  /** Her body lower or higher, in metres; nose up (as the cock when he crows) or down (as she runs). */
  low?: number
  rear?: number
  tail?: number
  /** One foot held up while she thinks: 1 the right, -1 the left. */
  thinks?: number
  size?: number
  /** So much broader he makes himself. */
  broad?: number
}
/** Draws her, and says where her head is then. */
export function hen(sink: Sink, who: Dress | 'cock', p: HenPose, seed: number, now: number): Frame {
  const size = p.size ?? 1, base = turned(p.at, p.yaw), tilt = p.pitch ?? 0, [c, s] = [Math.cos(tilt), Math.sin(tilt)]
  const f: Frame = { o: base.o, x: mul(add(mul(base.x, c), base.y, s), size), y: mul(add(mul(base.y, c), base.x, -s), size), z: mul(base.z, size * (p.broad ?? 1)) }
  return drawHen(sink, f, {
    dress: who === 'cock' ? undefined : who, now, seed, step: p.step, stride: p.stride, head: [HEAD_AT[0] + p.head[0], HEAD_AT[1] + p.head[1], 0], turn: p.turn, nod: -(p.nod ?? 0), tilt: p.cock,
    gape: p.open, shut: p.shut, wide: p.wide, wings: Math.min(1, Math.max(0, p.wings ?? 0)), crouch: (p.low ?? 0) / 1.75, pitch: p.rear, tail: p.tail, thinks: p.thinks,
  }, who === 'cock' ? COCK : undefined)
}
