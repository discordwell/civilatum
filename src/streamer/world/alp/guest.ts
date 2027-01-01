import { turned, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { lift, type Lift, type LiftActor } from '../isle/lift'
import type { LiftPose } from '../isle/pose'
import { Soft } from './folk/kit'
import { slice, string, type Want } from './slice'

// Whoever wants a lift on the alp: the island's lift (isle/lift.ts), with what is his here. No bubble, no paper, no lantern of his own, no sign at a stop; what he wants hangs round his neck, burnt into a slice of a branch, and he says it with all he does.
//
//   site.actor(guest({ id: 'snail', at: [82, 150, 0], to: 'garden.lettuce', wants: 'lettuce', tall: 1.6, weight: 1, neck: [0.5, 0.9, 0.3], back: [-0.9, 0.8, 0.5], draw }))
//
// He looks along +x, his foot in the origin. `neck` is how far ahead his chest comes, how high the string lies, and how broad he is there; with `hangs` he says himself where the slice is (he stands on his head, he is a ball).

export interface Guest extends Omit<Lift, 'want' | 'bubble' | 'thinks' | 'waits' | 'perches' | 'awake'> {
  wants: Want
  neck: readonly [ahead: number, high: number, broad: number]
  hangs?(pose: LiftPose): Frame | null
  /** His back, for the slice while he rides: where it lies, and how far it looks to the sky, in radians. */
  back: readonly [ahead: number, high: number, up: number]
  /** From the middle to the bark, in metres (default a third of how high he is). */
  slice?: number
}
export interface GuestActor extends LiftActor { guest: Guest }

/** Up there his slice is to be read for so many seconds after he has got on. Then he puts it on his back, its blank side out, and takes it round again when he is so near to where he wants to be, in metres, or when the wheel has
 * stood for so many seconds (rider.md, 2027-01-01). As large as this it is then, in metres from its middle to the bark, for he himself is small up there. */
const READ = { first: 1.5, near: 30, stands: 3, large: 0.19 } as const
/** Slower than this, in metres a second, the wheel stands; since when it does, for each of them. Only for the picture. */
const STANDS = 0.6, rolled = new WeakMap<object, number>()
function reads(p: LiftPose): boolean {
  const last = (p.me && rolled.get(p.me)) ?? p.now
  if (p.me && (Math.abs(p.v) > STANDS || last > p.now || !rolled.has(p.me))) rolled.set(p.me, p.now)
  return p.t < READ.first || (p.left !== undefined && p.left < READ.near) || p.now - last > READ.stands
}

export function guest(g: Guest): GuestActor {
  const r0 = g.slice ?? Math.max(0.3, Math.min(0.6, g.tall * 0.3)), [ahead, high, broad] = g.neck
  const it = lift({
    ...g, awake: true,
    draw(sink: Sink, pose: LiftPose) {
      g.draw(sink, pose)
      // Home it hangs on its twig (homes.ts), and he has nothing round his neck any more.
      if (pose.does === 'there') return
      const rides = pose.does === 'rides', soft = Soft.of(pose.me ?? g, pose.now), stowed = soft.to('stowed', rides && !reads(pose) ? 1 : 0, 9), r = r0 + Math.max(0, READ.large / (g.small ?? 1) - r0) * soft.to('large', rides ? 1 - stowed : 0, 9)
      if (stowed > 0.5) return slice(sink, onBack(g.back, stowed), g.wants, r0 * (0.55 + 0.45 * stowed))
      const swings = 0.1 * Math.sin(pose.now * 2.3 + g.tall * 9) - 0.5 * pose.lean + (rides ? 0.12 * Math.sin(pose.now * 7) * Math.min(1, Math.abs(pose.v) / 8) : 0), back = rides ? Math.min(0.5, Math.abs(pose.v) * 0.03) : 0
      // Up there it hangs no lower than his feet, or the helmet hid it, and to the side on which the eye is, as far round as it goes before his chest, and on the way to his back it goes on round that way.
      const to = rides && pose.eye ? Math.atan2(pose.eye[2], pose.eye[0]) : 0, side = Math.sign(to) || 1, round = Math.max(-SIDE, Math.min(SIDE, to)) + side * stowed * 2, c = Math.cos(round), n = Math.sin(round), out = ahead * Math.max(0, c) + Math.max(broad + 0.3, 0.72) * Math.abs(n)
      const own = g.hangs?.(pose), f = own ?? tilted([(out + 0.12) * c, rides ? Math.max(high - r * 1.05, r * 0.75) : high - r * 1.05, (out + 0.12) * n], swings, back, round), at = (k: number): V3 => [(out - 0.1) * c - k * n, high + 0.1, (out - 0.1) * n + k * c]
      slice(sink, f, g.wants, r)
      if (!own) string(sink, at(broad), at(-broad), f, r)
    },
  })
  return Object.assign(it, { guest: g })
}
/** So far round to one side of him, in radians. */
const SIDE = 1.05
/** Flat on his back: one sees the side that has nothing on it. It comes down on it over the last half of the way. */
function onBack([ahead, high, up]: Guest['back'], stowed: number): Frame {
  const f = turned([0, 0, 0], Math.PI / 2, up, 0), off = (1 - stowed) * 0.5
  return { ...f, o: [ahead - f.z[0] * (0.06 + off), high - f.z[1] * (0.06 + off), 0] }
}
/** It lies on his chest and looks ahead, or `round` to his right. */
function tilted(o: V3, swings: number, back: number, round: number): Frame {
  const f = turned(o, Math.PI / 2 - round, -back, 0), [c, n] = [Math.cos(swings), Math.sin(swings)]
  return { o, x: [f.x[0] * c + f.y[0] * n, f.x[1] * c + f.y[1] * n, f.x[2] * c + f.y[2] * n], y: [f.y[0] * c - f.x[0] * n, f.y[1] * c - f.x[1] * n, f.y[2] * c - f.x[2] * n], z: f.z }
}
