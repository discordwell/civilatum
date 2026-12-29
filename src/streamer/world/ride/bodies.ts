import type { Actor, Body, Contact, Ground, State, V3, World } from '../types'

// Job `car` writes this file; until then nobody has a body. `groundAt` and `touching` of ground.ts put these and the still
// world together, so that wheel, car and loose things ask in one place.

/** One body of somebody who is awake, as it is this tick. */
export interface Near { actor: Actor; i: number; body: Body }

/** Everybody awake, once a tick, for all who ask. */
export function bodiesNear(_w: World, _s: State): readonly Near[] {
  return []
}
/** The highest top of a body at (x, z) that is not above `from`. */
export function bodyUnder(_near: readonly Near[], _x: number, _from: number, _z: number): (Ground & { who: Near }) | null {
  return null
}
/** Where a ball sinks into a body, the deepest first. */
export function bodyTouch(_near: readonly Near[], _at: V3, _r: number): (Contact & { who: Near })[] {
  return []
}
/** He, or what he rides, ran into it at `hard` metres a second: its actor hears of it. */
export function struck(w: World, s: State, { actor, i }: Near, hard: number): void {
  actor.hit?.(s.cast[actor.id], i, hard, s, w)
}
