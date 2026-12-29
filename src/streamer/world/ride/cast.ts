import type { State, World } from '../types'
import { diceOf } from './dice'

const WAKES = 120
const HEARS = 25

/** Everybody within reach is awake and has his turn. Who falls asleep stays as he was. */
export function stepCast(w: World, s: State, squeaked: boolean): void {
  const [x, , z] = s.ride.at
  for (const a of w.actors) {
    const far = (a.at[0] - x) ** 2 + (a.at[2] - z) ** 2
    if (far > (a.wakes ?? WAKES) ** 2) continue
    const me = (s.cast[a.id] ??= a.begin(diceOf(s.seed, a.id)))
    if (squeaked && far < HEARS * HEARS) a.heard?.(me, s, w)
    a.step(me, s, w)
  }
}
