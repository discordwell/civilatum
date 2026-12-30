import type { Sink } from '../../deadwatch/ending/mesh'
import { flamingo } from '../cast/flamingo'
import type { Frame } from '../types'
import { scale, size } from './frame'

/** He as a flamingo (Gear.flamingo), his feet in this frame. What comes back is where his helmet would sit. */
export function bird(m: Sink, foot: Frame, pose: { turn: number; nod: number; wobble: number }): Frame {
  const f = scale(foot, 0.51)
  // It is he who looks out of it: at you, if he can.
  return scale(flamingo(m, f, { ...pose, left: Math.max(-1, Math.min(1, pose.turn * 2)) }).crown, size / 0.51)
}
