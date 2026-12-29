import type { Sink } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import { flamingo } from '../cast/flamingo'
import type { Frame } from '../types'
import { scale, size } from './frame'

/** He as a flamingo (Gear.flamingo), his feet in this frame. What comes back is where his helmet would sit. */
export function bird(m: Sink, foot: Frame, pose: { turn: number; nod: number; wobble: number }): Frame {
  const f = scale(foot, 0.51)
  flamingo(m, f, pose)
  const neck = local(local(f, [-0.21, 1.204, 0], 0, pose.wobble, -0.083), [0.457, 0, 0], pose.turn)
  return scale(local(local(neck, [0.609, 1.362, 0], 0, 0, pose.nod), [0, 0.34, 0]), size / 0.51)
}
