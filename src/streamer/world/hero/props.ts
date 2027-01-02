import { atIn, box, hex, mix3, turned } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import type { Pose } from '../../roll/pose'
import { block, ink, oak, white } from '../../roll/props/kit'
import { STUFF, type Frame, type Sink, type V3 } from '../types'
import type { Dome } from './dome'
import { scale, size } from './frame'
import { small } from './round'

/** Fill this optional last argument to hero or onFoot each picture. All three frames are in world metres. */
export interface HeroFrames {
  /** Centred on the writing surface, z towards the reader. Room for 1.05 by 0.46 m at full size. */
  sign?: Frame
  /** Stays on the sign until he puts it away. */
  what?: string
  /** Bottom centre of the luggage. x forward. */
  carry?: Frame
  /** His chest, looking along +x: what he wears on his back hangs there. */
  body?: Frame
  /** His head, looking along +x, and the crown of his helmet: for what a ride has left on him (worn.ts). */
  head?: Frame
  lid?: Frame
  /** What is round on top of it all, for whoever sits there: the crown of the last hat, or of his helmet. By hats.ts */
  seat?: Dome
  /** At the black centre of the mouth, x out, for the last push of the camera. */
  mouth?: Frame
}

/** He has been drawn larger than he is: so are the places he points out. */
export function eachFrame(frames: HeroFrames, grown: (f: Frame) => Frame) {
  for (const key of ['sign', 'carry', 'mouth', 'body', 'head', 'lid'] as const) if (frames[key]) frames[key] = grown(frames[key])
}

export const handle = (body: Frame, p: Pose) => local(body, p.hands[0], Math.PI / 2, 0, -0.26)

export function signFrame(m: Sink, body: Frame, p: Pose, k: number) {
  const fist = scale(handle(body, p), k / size)
  box(m, local(fist, [0, 0.28, 0]), [0.043, 0.49, 0.028], oak)
  const board = local(fist, [0, 0.82, 0.045])
  block(m, board, [0.626, 0.318, 0.042], ink, 0.04)
  block(m, local(board, [0, 0, 0.018]), [0.597, 0.29, 0.036], white, 0.035)
  return local(board, [0, 0, 0.058])
}

export function carryFrame(body: Frame, p: Pose) {
  const o = atIn(body, mix3(p.hands[0], p.hands[1], 0.5))
  return local(scale({ ...body, o }, 1 / size), [0, 0.089, 0])
}

const [curd, hollow, rind] = [hex(0xf3b63a), hex(0xb8701c), hex(0xb3141f)]
/** What he has broken off his cheese, between his two paws: a soft corner of it with a hole and some of the rind. */
export function morsel(m: Sink, a: V3, b: V3, k: number, front: V3) {
  const o = mix3(a, b, 0.5), f = scale(turned([o[0] + front[0] * 0.12, o[1] + front[1] * 0.12 + 0.05, o[2] + front[2] * 0.12], 0.6, 0.3, 0.4), k)
  block(m, f, [0.15, 0.115, 0.13], curd, 0.055, STUFF.cheese)
  block(m, local(f, [-0.135, 0, 0]), [0.034, 0.122, 0.137], rind, 0.03, STUFF.gloss)
  for (const [x, y, z, r] of [[0.03, 0.02, 0.118, 0.052], [0.128, -0.03, -0.03, 0.045], [-0.01, 0.1, -0.03, 0.05], [0.02, -0.02, -0.118, 0.045]] as const) small(m, local(f, [x, y, z]), [r, r, r], hollow, 0, 10)
}

const blue = hex(0x32cafa)
/** A tear. `clear`: water, and no larger than one, as on the alp; or as somebody draws it. */
export function drop(m: Sink, f: Frame, k: number, clear = false) {
  const tear = scale(f, k * (clear ? 0.5 : 1))
  if (clear) return small(m, tear, [0.071, 0.12, 0.091], [0.56, 0.6, 0.6], STUFF.gloss, 16)
  small(m, tear, [0.071, 0.136, 0.091], blue, 1, 16)
  small(m, local(tear, [0.053, 0.036, 0.023]), [0.02, 0.039, 0.025], white, 3, 8)
}

export function cave(head: Frame, k: number) {
  return scale(local(head, [0.914 + k * 0.14, -0.34 - k * 0.39, 0]), 1 / size)
}
