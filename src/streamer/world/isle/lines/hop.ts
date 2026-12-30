import { flow } from '../../ride/flow'
import { say } from '../../ride/moments'
import type { State } from '../../types'

// Somebody drives him, and something comes his way: a rope over the track, a suitcase that slides. With Space he is over it, and each he has cleared sounds a step higher (ride/flow.ts). Or it trips
// him up: he hops all by himself and wobbles, and that is all.

/** It is where he is now, and so high over the sea; `by`: how fast what he rides on goes there, east and south. True when he was over it. */
export function meets(s: State, high: number, by: [number, number]): boolean {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall) return false
  if (r.at[1] > high) {
    flow(s, r)
    return true
  }
  if (!r.air) Object.assign(r, { vy: 2.6, air: 1, carried: by })
  r.leanV += (s.tick % 2 ? 1 : -1) * 0.8
  say(s, 'boing', 2, r.at, 0.6)
  return false
}
