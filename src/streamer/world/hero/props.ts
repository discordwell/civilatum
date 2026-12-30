import { atIn, box, hex, mix3 } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import type { Pose } from '../../roll/pose'
import { block, ink, oak, white } from '../../roll/props/kit'
import type { Frame, Sink } from '../types'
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
  /** At the black centre of the mouth, x out, for the last push of the camera. */
  mouth?: Frame
}

/** He has been drawn larger than he is: so are the places he points out. */
export function eachFrame(frames: HeroFrames, grown: (f: Frame) => Frame) {
  for (const key of ['sign', 'carry', 'mouth', 'body'] as const) if (frames[key]) frames[key] = grown(frames[key])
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

const blue = hex(0x32cafa)
export function drop(m: Sink, f: Frame, k: number) {
  const tear = scale(f, k)
  small(m, tear, [0.071, 0.136, 0.091], blue, 1, 16)
  small(m, local(tear, [0.053, 0.036, 0.023]), [0.02, 0.039, 0.025], white, 3, 8)
}

export function cave(head: Frame, k: number) {
  return scale(local(head, [0.914 + k * 0.14, -0.34 - k * 0.39, 0]), 1 / size)
}
