import type { Frame, Sink } from '../deadwatch/ending/mesh'
import type { Pose } from './pose'
import type { State } from './types'

// The climb says how he holds himself and where his cheese is. Who draws the two is whoever draws the climb: the island draws its own mouse and its own cheese
// (world/places/heap/inside.ts), and nobody else has to know.

interface Hand {
  figure(m: Sink, foot: Frame, pose: Pose, s: State): void
  cheese(m: Sink, hub: Frame): void
}
let hand: Hand | null = null
export const drawer = (): Hand | null => hand
export function drawnBy(who: Hand, work: () => void) {
  hand = who
  try { work() } finally { hand = null }
}
