import { clamp } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import type { State, V3 } from '../../types'
import { dart, ease } from './arrow'
import { DOWN, flat, secs, type Cursor } from './state'

// How it moves: as an arrow on a screen does. It stands. It is there. It stands. Nothing floats, nothing swings, but what it carries.

/** Off it goes, and is there in a moment: `over` is how it stands then. */
export function go(me: Cursor, s: State, to: V3, over = me.over, long = clamp(0.16 + Math.hypot(flat(me.at, to), me.at[1] - to[1]) * 0.006, 0.16, 0.5), bow = 0): void {
  if (me.here < 1) {
    // Out of the sky it comes, from behind his eye.
    me.here = 1
    say(s, 'arrow', 2, to)
  }
  me.move = { from: me.at, to, over: me.over, turned: over, since: s.tick, long, bow }
}
/** It is where it wanted to be. */
export const stands = (me: Cursor): boolean => !me.move
export function press(me: Cursor, s: State, holds = false): void {
  me.press = s.tick
  me.holds = holds
  say(s, holds ? 'tk' : 'click', 1, me.at)
}
export function stepHand(me: Cursor, s: State): void {
  const m = me.move
  if (!m) return
  const u = clamp(secs(s, m.since) / m.long), k = dart(u)
  me.at = [m.from[0] + (m.to[0] - m.from[0]) * k, m.from[1] + (m.to[1] - m.from[1]) * k + m.bow * 4 * k * (1 - k), m.from[2] + (m.to[2] - m.from[2]) * k]
  me.over = m.over + (m.turned - m.over) * ease(u)
  if (u >= 1) me.move = null
}
/** How far it is pressed now, 0 to 1. */
export const pressed = (me: Cursor, s: State): number => (me.holds ? 1 : Math.exp(-(s.tick - me.press) * 0.16))
export { DOWN }
