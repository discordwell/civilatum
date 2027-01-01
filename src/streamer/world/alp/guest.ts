import { atIn, mul, smooth, turned, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { lift, type Lift, type LiftActor } from '../isle/lift'
import type { LiftPose } from '../isle/pose'
import { Soft } from './folk/kit'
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

/** How soon it goes as he jumps up, and comes again when he has fallen off: so many times a second by two thirds. */
const GOES = 16

export function guest(g: Guest): GuestActor {
  const r0 = g.slice ?? Math.max(0.3, Math.min(0.6, g.tall * 0.3)), [ahead, high, broad] = g.neck
  const it = lift({
    ...g, awake: true,
    draw(sink: Sink, pose: LiftPose) {
      g.draw(sink, pose)
      // Home it hangs on its twig (homes.ts), and he has nothing round his neck any more.
      if (pose.does === 'there') return
      // And from when he jumps up until he is down again he has none: up there it was in front of somebody's face, and one has read it (an art director, 2027-01-01).
      const soft = Soft.of(pose.me ?? g, pose.now), there = smooth(soft.to('slice', pose.does === 'rides' || pose.does === 'hops' ? 0 : 1, GOES))
      if (there < 0.03) return
      const own = g.hangs?.(pose), f = own ?? tilted([ahead + 0.12, high - r0 * 1.05, 0], 0.1 * Math.sin(pose.now * 2.3 + g.tall * 9) - 0.5 * pose.lean), at = (k: number): V3 => [ahead - 0.1, high + 0.1, k]
      slice(sink, f, g.wants, r0 * there)
      if (!own) string(sink, at(broad), at(-broad), f, r0 * there)
    },
  })
  return Object.assign(it, { guest: g })
}
/** It lies on his chest and looks ahead. */
function tilted(o: V3, swings: number): Frame {
  const f = turned(o, Math.PI / 2), [c, n] = [Math.cos(swings), Math.sin(swings)]
  return { o, x: [f.x[0] * c + f.y[0] * n, f.x[1] * c + f.y[1] * n, f.x[2] * c + f.y[2] * n], y: [f.y[0] * c - f.x[0] * n, f.y[1] * c - f.x[1] * n, f.y[2] * c - f.x[2] * n], z: f.z }
}
