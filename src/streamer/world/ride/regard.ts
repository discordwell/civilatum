import { chance } from '../hero/faces'
import type { Input, Moment, State, V3, Wheel, World } from '../types'
import { poise } from './body'
import { SAID } from './moments'
import { DT } from './tuning'

// He knows that somebody is watching. While he rolls along and nothing happens he looks at whoever that is for a good third of the time, and never like a clock; and at once after everything one
// would look round for: he is down, he is safe, somebody has got on, something has gone bang behind him. His eyes go first, to what comes next and then to you, and his head after them.
// It is only for whoever looks (hero/wheel.ts `glances`): the ride never reads it.

/** Seconds. */
const LOOK = {
  /** So long he looks, between two such looks he has something else to do, and by so much of it each differs from the others. */
  lasts: 1.5, rests: 2.4, differs: 0.3,
  /** His eyes leave the road for what comes next, and go to you so soon before his head does. */
  ahead: 0.3, eyes: 0.12,
  /** After something that he has done himself; after something he has heard: first he looks where that was. */
  after: 0.8, soon: 0.1, hears: 0.5,
  /** Not at every bang: so long he has looked elsewhere before. Metres from him it is any of his business. And whatever comes on top of it, no look gets longer than this. */
  apart: 1.6, near: 18, most: 1.9,
  /** Who steers harder than this has to see where he goes; and so has he himself when something stands in his way so many seconds ahead. */
  steers: 0.4, sees: 1,
} as const
/** How hard he has to come down for it, of 1. */
const LANDS = 0.3

/** For the same look it is always the same. */
const some = (seconds: number, n: number): number => seconds * (1 + LOOK.differs * (2 * chance(n) - 1))

/** He looks at you in `soon` seconds, for so many. */
export function regard(r: Wheel, lasts: number = LOOK.after, soon: number = LOOK.soon): void {
  const b = poise(r)
  if (!b.looks) Object.assign(b, { soon, since: 0, idle: false })
  b.looks = Math.max(b.looks, Math.min(lasts, LOOK.most - (b.since ?? 0)))
}
/** How far he is with what he does between two looks: which one, how many seconds of it, and of how many. */
export function restOf(r: Wheel): { nth: number; at: number; of: number } {
  const { next, nth = 0 } = poise(r), of = some(LOOK.rests, nth + 0.5)
  return { nth, at: Math.max(0, of - next), of }
}
/** His eyes are ahead of his head: at what comes next (1), or at you already (2). */
export const leads = (r: Wheel): 0 | 1 | 2 => { const { soon = 0, looks } = poise(r); return !looks || soon <= 0 ? 0 : soon > LOOK.eyes ? 1 : 2 }

/** What of all that has just happened makes him look round, and how soon. */
function answers(s: State, r: Wheel, m: Moment): number | null {
  if (m.kind === 'land') return m.what === undefined && m.power >= LANDS ? 0.06 : null
  if (m.kind in SAID) return null
  const far = Math.hypot(m.at[0] - r.at[0], m.at[1] - r.at[1], m.at[2] - r.at[2])
  return m.weight >= 2 && far < LOOK.near && restOf(r).at > LOOK.apart ? LOOK.hears : null
}

/** Something stands in his way. */
function blocked(w: World, r: Wheel): boolean {
  const far = Math.sign(r.v) * (1.4 + Math.abs(r.v) * LOOK.sees), from: V3 = [r.at[0], r.at[1] + 1.1, r.at[2]]
  const hit = w.solid.ray(from, [from[0] + Math.cos(r.yaw) * far, from[1], from[2] - Math.sin(r.yaw) * far])
  return !!hit && hit.n[1] < 0.5
}

/** Once a tick, after his body (body.ts). */
export function regards(w: World, s: State, r: Wheel, key: Required<Input>): void {
  const b = poise(r), free = !r.danger && !r.trouble
  if (b.still === 1) b.idea = (b.idea ?? Math.floor(chance(s.tick + 0.5) * 60)) + 1 + Math.floor(chance(s.tick) * 3)
  // All of the last tick is said by now, whoever said it.
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick >= s.tick - 1; i--) {
    const soon = s.moments[i]!.tick === s.tick - 1 ? answers(s, r, s.moments[i]!) : null
    if (soon !== null) regard(r, LOOK.after, soon)
  }
  // Who winds up for a jump, or stands about, has other things to do (hero/bored.ts).
  const steers = Math.abs(key.lean) > LOOK.steers
  // On the alp he has more on his mind than that (mind.ts).
  if (!w.map.level && free && !b.looks && !r.air && !key.jump && !steers && Math.abs(r.v) > 0.6) b.next -= DT
  if (b.next <= 0 && !b.looks) {
    regard(r, some(LOOK.lasts, b.nth ?? 0), LOOK.ahead + LOOK.eyes)
    b.idle = true
  }
  if (b.looks && ((b.idle && steers) || (s.tick % 4 === 0 && Math.abs(r.v) > 2 && !r.air && blocked(w, r)))) b.looks = 0.001
  if (b.looks) {
    if ((b.soon ?? 0) > 0) b.soon = b.soon! - DT
    else [b.looks, b.since] = [Math.max(0, b.looks - DT), (b.since ?? 0) + DT]
    if (!b.looks) {
      b.nth = (b.nth ?? 0) + 1
      b.next = some(LOOK.rests, b.nth + 0.5)
    }
  }
  const to = free && b.looks > 0 && (b.soon ?? 0) <= 0 ? 1 : 0
  b.look += (to - b.look) * (1 - Math.exp(-DT * 9))
}
