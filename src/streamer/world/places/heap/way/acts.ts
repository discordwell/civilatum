import type { State, Wheel } from '../../../types'
import { gateOf } from '../gate'

// The seven acts, by metres along the way (route.ts). Between two of them there are five metres in which nothing happens.

export type ActId = 'crooked' | 'planks' | 'tyres' | 'gusts' | 'gutter' | 'cloud' | 'ramp'
export interface Act { id: ActId; from: number; to: number; /** Half the width of the road there. */ half: number }
export const ACTS: readonly Act[] = [
  { id: 'crooked', from: 39, to: 63, half: 4 },
  { id: 'planks', from: 68, to: 104, half: 4 },
  { id: 'tyres', from: 109, to: 143, half: 4 },
  { id: 'gusts', from: 148, to: 181, half: 4 },
  { id: 'gutter', from: 186, to: 221, half: 4 },
  { id: 'cloud', from: 226, to: 257, half: 4 },
  { id: 'ramp', from: 262, to: 310, half: 2 },
]
export const actAt = (d: number): number => ACTS.findIndex((a) => d >= a.from && d <= a.to)

export const WAY_ID = 'heap.way'
export interface Referee {
  /** The act he is in or was in last, and the tick at which he came into it. */
  act: number
  since: number
  /** How often each has thrown him off since he last got through it. */
  falls: number[]
  on: boolean
  off: unknown
}
export const refereeOf = (s: State): Referee | undefined => s.cast[WAY_ID] as Referee | undefined

/** How hard an act pushes: from his third fall in it on a third less each time, and in 1.0 a quarter harder than in the beta. */
export const hard = (s: State, i: number): number =>
  (gateOf(s)?.shut ? 1 : 1.25) * (2 / 3) ** Math.max(0, (refereeOf(s)?.falls[i] ?? 0) - 2)

const PUSH = { lean: 9.5, digs: 7, turn: 0.75, slides: 2.6 }
/**
 * Something pushes him to the `side` (1: to the right), `k` 1 as hard as he can stand: it leans him over, turns his nose and carries him aside, and with
 * his paws off the keys he goes. Whoever leans against it digs in, and then it holds him up.
 */
export function shove(s: State, r: Wheel, side: number, k: number): void {
  if (r.air || s.fall || s.held || k <= 0) return
  const against = Math.max(0, -r.shift * side)
  r.leanV += side * k * (PUSH.lean - PUSH.digs * against) / 60
  r.yaw -= (side * k * PUSH.turn) / 60
  const by = (side * k * PUSH.slides) / 60
  r.at = [r.at[0] + Math.sin(r.yaw) * by, r.at[1], r.at[2] + Math.cos(r.yaw) * by]
}
