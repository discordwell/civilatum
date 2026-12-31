import type { Shot, State } from '../types'

// The last beat of a ride: one thing that happens to him in the second after it, seen and not read, and he keeps his keys. Each belongs to its own ride, and stands in the folder of its place
// (`*/last.ts`). Whoever goes again within ten minutes gets another one. All rides: ends.list.ts; what each says at its end: ends.check.ts.

/** The tick at which the ride was over last, and the how-manieth time that was. */
export interface Beat { tick: number; n: number }
const FORGETS = 60 * 60 * 10
export const quiet = (): Beat => ({ tick: -1e6, n: 0 })
/** It is over, now. False: in a film that was directed before there were last beats (State.led) it has none. */
export function beats(b: Beat, s: State): boolean {
  if (s.led) return false
  b.n = s.tick - b.tick < FORGETS ? b.n + 1 : 1
  b.tick = s.tick
  return true
}
/** Which of so many it is this time: 0 the first time, and from then on one after the other. */
export const which = (b: Beat, of: number): number => (b.n - 1) % of
/** So much of its way to his side whatever happens beside him keeps: all of it in a wide picture, and on an upright phone less than half, or it is cut off by the edge. Only for what is drawn. */
export const nearer = (shot: Shot): number => Math.min(1, Math.max(0.45, shot.w / shot.h / 1.5))
/** Seconds since then. */
export const since = (b: Beat, s: State): number => (s.tick - b.tick) / 60
