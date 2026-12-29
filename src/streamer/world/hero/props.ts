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
  /** At the black centre of the mouth, x out, for the last push of the camera. */
  mouth?: Frame
}

/** He has been drawn larger than he is: so are the places he points out. */
export function eachFrame(frames: HeroFrames, grown: (f: Frame) => Frame) {
  for (const key of ['sign', 'carry', 'mouth'] as const) if (frames[key]) frames[key] = grown(frames[key])
}

export function signFrame(m: Sink, body: Frame, p: Pose, k: number) {
  const fist = scale(local(body, p.hands[0], Math.PI / 2, 0, -0.26), k / size)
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

export function cave(m: Sink, head: Frame, k: number) {
  const f = local(head, [0.65 + k * 0.14, -0.34 - k * 0.39, 0])
  const y = 0.095 + k * 0.59, z = 0.14 + k * 0.52
  small(m, f, [0.224, y, z], hex(0x671d2a), 0, 22)
  small(m, local(f, [0.073, 0, 0]), [0.19, y * 0.92, z * 0.92], hex(0x120b1e), 3, 22)
  small(m, local(f, [0.186, -y * 0.64, 0]), [0.063, y * 0.16, z * 0.48], hex(0xeb405e), 0, 14)
  for (const d of [-1, 1]) box(m, local(f, [0.175, y * 0.84, d * z * 0.173]),
    [0.044, y * 0.13, z * 0.155], white)
  return scale(local(f, [0.264, 0, 0]), 1 / size)
}
