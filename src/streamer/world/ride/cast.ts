import type { Actor, State, World } from '../types'
import { diceOf } from './dice'

const WAKES = 120
const HEARS = 25

/** Everybody within reach is awake and has his turn. Who falls asleep stays as he was; who has just woken has heard nothing yet. */
export function stepCast(w: World, s: State, squeaked: boolean): void {
  const [x, , z] = s.ride.at
  for (const a of w.actors) {
    if (Math.hypot(a.at[0] - x, a.at[2] - z) > (a.wakes ?? WAKES)) continue
    let me = s.cast[a.id]
    if (me === undefined) me = s.cast[a.id] = a.begin(diceOf(s.seed, a.id))
    else if (squeaked && a.heard && metres(a, me, s, w) < (a.hears ?? HEARS)) a.heard(me, s, w)
    if (!halted(s, a)) a.step(me, s, w)
  }
}

/** Ticks the light on his head is red (hats/works/voice.ts), and in which whoever drives comes to a stand: more and more of them are not his turn. */
export const RED = 330, BRAKES = 34
/** It drives, and the light is red. */
export function halted(s: State, a: Actor): boolean {
  if (!a.traffic || (s.halt ?? 0) <= s.tick) return false
  const age = Math.max(0, RED - (s.halt! - s.tick)), gone = (t: number): number => Math.floor(t - (t * t) / (2 * BRAKES))
  return age >= BRAKES || gone(age + 1) === gone(age)
}

/** How far he is from it, wherever it is by now: `at` is only where it began. */
function metres(a: Actor, me: unknown, s: State, w: World): number {
  const bodies = a.where ? [] : (a.body?.(me) ?? [])
  const all = bodies.length ? bodies.map((b) => b.f.o) : [a.where?.(me, w) ?? a.at]
  return Math.min(...all.map((p) => Math.hypot(p[0] - s.ride.at[0], p[2] - s.ride.at[2])))
}
