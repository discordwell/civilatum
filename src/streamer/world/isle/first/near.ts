import { blink, delight } from '../../ride/body'
import { flow } from '../../ride/flow'
import { say } from '../../ride/moments'
import { DT } from '../../ride/tuning'
import { edgeOf } from '../../ride/wheel'
import type { Input, State } from '../../types'
import { byHim, isFree } from './feet'
import { firstOf, had, waitsFor } from './state'

// He nearly falls, within the first seconds, and catches himself. Something heavy comes down beside him and shoves him over to just past the edge; time holds its breath, his arms
// go out, and back he comes and is thrown on. Letting go saves him, the other key does, and so does doing nothing; this once even the wrong key.

/** Ticks in which he goes over; how fast he is there, radians a second; and for how many ticks time is slow then, and how slow. */
const OVER = 11, FAST = 1.95, HOLDS = 46, SLOW = 0.34
/** Ticks after which it is over, whatever became of it. */
const MOST = 200

/** Does the next heavy thing that comes down beside him shove him? */
export const canShove = (s: State): boolean => waitsFor(s, 'near') && !firstOf(s)!.near && firstOf(s)!.stage !== 'rider' && isFree(s) && !s.ride.air
/** It has come down on his left, -1, or on his right, 1. */
export function shoves(s: State, from: 1 | -1, kick = 11): void {
  const me = firstOf(s), r = s.ride
  if (!me || !canShove(s) || r.kind !== 'wheel') return
  me.near = { tick: s.tick, side: from > 0 ? -1 : 1, kick }
  // He is not so slow that it would stand still.
  r.v = Math.max(r.v, 4.5)
  Object.assign(r, { crouch: 0, wait: null })
  say(s, 'shoved', 3, byHim(s, 0, from * 1.5), 1)
}
/** This once the key that would throw him does nothing. */
export function nearKeys(s: State, i: Input): Input {
  const near = firstOf(s)?.near
  return near && (i.lean ?? 0) * near.side > 0 ? { ...i, lean: 0 } : i
}
export function stepNear(s: State): void {
  const me = firstOf(s), near = me?.near, r = s.ride
  if (!me || !near) return
  const t = s.tick - near.tick
  if (s.fall || r.kind !== 'wheel' || t > MOST) {
    me.near = null
    return void (t > 60 && had(s, 'near'))
  }
  if (t <= OVER) {
    // Over it goes, a little faster every tick, to the very edge.
    const edge = edgeOf(s, r) * near.side, u = t / OVER
    r.help = 0
    r.lean += (edge * 1.02 * u * u - r.lean) * 0.6
    r.leanV = near.side * FAST * u
    if (t === OVER) blink(r, HOLDS, SLOW)
    return
  }
  if (!s.moments.some((m) => m.kind === 'save' && m.tick >= near.tick)) return
  r.v = Math.max(r.v, near.kick)
  r.help = Math.max(r.help, Math.round(0.6 / DT))
  delight(r, 1)
  flow(s, r)
  me.near = null
  had(s, 'near')
}
