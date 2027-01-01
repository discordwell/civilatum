import { turned, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { lift, type Lift, type LiftActor } from '../isle/lift'
import type { LiftPose } from '../isle/pose'
import { slice, string, type Want } from './slice'

// Whoever wants a lift on the alp: the island's lift (isle/lift.ts), with what is his here. No bubble, no paper, no lantern of his own, no sign at a stop; what he wants hangs round his neck, burnt into a slice of a branch, and he says it with all he does.
//
//   site.actor(guest({ id: 'snail', at: [82, 150, 0], to: 'garden.lettuce', wants: 'lettuce', tall: 1.6, weight: 1, neck: [0.5, 0.9, 0.3], draw }))
//
// He looks along +x, his foot in the origin. `neck` is how far ahead his chest comes, how high the string lies, and how broad he is there; with `hangs` he says himself where the slice is (he stands on his head, he is a ball).

export interface Guest extends Omit<Lift, 'want' | 'bubble' | 'thinks' | 'waits' | 'perches' | 'awake'> {
  wants: Want
  neck: readonly [ahead: number, high: number, broad: number]
  hangs?(pose: LiftPose): Frame | null
  /** From the middle to the bark, in metres (default a third of how high he is). */
  slice?: number
}
export interface GuestActor extends LiftActor { guest: Guest }

export function guest(g: Guest): GuestActor {
  const r = g.slice ?? Math.max(0.3, Math.min(0.6, g.tall * 0.3)), [ahead, high, broad] = g.neck
  const it = lift({
    ...g, awake: true,
    draw(sink: Sink, pose: LiftPose) {
      g.draw(sink, pose)
      // Home it hangs on its twig (homes.ts), and he has nothing round his neck any more.
      if (pose.does === 'there') return
      const swings = 0.1 * Math.sin(pose.now * 2.3 + g.tall * 9) - 0.5 * pose.lean + (pose.does === 'rides' ? 0.12 * Math.sin(pose.now * 7) * Math.min(1, Math.abs(pose.v) / 8) : 0), back = pose.does === 'rides' ? Math.min(0.5, Math.abs(pose.v) * 0.03) : 0
      // Up there the wind and the ride have swung it round to his side, and from there one sees it over the mouse's shoulder: before his chest only whoever comes towards them had seen it.
      const round = pose.does === 'rides' ? SIDE : 0, c = Math.cos(round), n = Math.sin(round), out = ahead * c + Math.max(broad + 0.3, 0.72) * n
      const own = g.hangs?.(pose), f = own ?? tilted([(out + 0.12) * c, high - r * 1.05, (out + 0.12) * n], swings, back, round), at = (k: number): V3 => [(out - 0.1) * c - k * n, high + 0.1, (out - 0.1) * n + k * c]
      slice(sink, f, g.wants, r)
      if (!own) string(sink, at(broad), at(-broad), f, r)
    },
  })
  return Object.assign(it, { guest: g })
}
/** So far round to his right, in radians. */
const SIDE = 1.05
/** It lies on his chest and looks ahead, or `round` to his right. */
function tilted(o: V3, swings: number, back: number, round: number): Frame {
  const f = turned(o, Math.PI / 2 - round, -back, 0), [c, n] = [Math.cos(swings), Math.sin(swings)]
  return { o, x: [f.x[0] * c + f.y[0] * n, f.x[1] * c + f.y[1] * n, f.x[2] * c + f.y[2] * n], y: [f.y[0] * c - f.x[0] * n, f.y[1] * c - f.x[1] * n, f.y[2] * c - f.x[2] * n], z: f.z }
}
