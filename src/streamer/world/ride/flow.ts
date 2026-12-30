import type { State, Wheel } from '../types'
import { delight } from './body'
import { say } from './moments'
import { DT, FLOW, KIND, clamp } from './tuning'

// One good move after another: a deep bend stood up out of, a late save, a jump on the thunk, a landing on a slope down, a twirl. Each is one step up;
// it goes down one by one when nothing comes for a while, and all the way in a fall. Nobody is told: the cheese just rolls better and better.

/** 0 to 1. */
export const flowing = (r: Wheel): number => (r.flow?.n ?? 0) / FLOW.most

export function flow(s: State, r: Wheel): void {
  const n = Math.min(FLOW.most, (r.flow?.n ?? 0) + 1)
  r.flow = { n, tick: s.tick }
  delight(r, 0.3 + 0.15 * n)
  say(s, 'flow', 1, r.at, n / FLOW.most)
}
export function ebb(s: State, r: Wheel): void {
  if (!r.flow || s.tick - r.flow.tick < FLOW.stays / DT) return
  r.flow = r.flow.n > 1 ? { n: r.flow.n - 1, tick: s.tick } : undefined
}

/** Somebody new, 1, until he has saved himself a few times; then less and less, 0. */
export const fresh = (s: State): number => clamp((2 * KIND.saves - (s.saves ?? 0)) / KIND.saves)
/** So much he is helped where he does not notice. The way up the Heap is as hard for everybody. */
export const gentle = (s: State): number => (s.place === 'heap' ? 0 : fresh(s))
