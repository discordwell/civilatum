import { create, step } from '../world/ride'
import type { Input, State, World } from '../world/types'
import { start } from './film'
import { cheese, shapeOf, type Rules } from './game'

// The run of the page: how it begins and how it goes on by a tick. Without a page, so that Node can play it too.

export const rulesOf = (s: State): Rules => s.game as Rules

/** `from`: somebody who cannot go on as he was begins where he last stood, with all he had found. */
export function begun(w: World, level: number, from?: State): State {
  const s = create(w, { seed: 2 + 2 * level, ride: 'wheel', at: from?.safe ?? start(w, shapeOf()), found: from?.found })
  s.game = cheese.begin(s, w, level, from && {})
  s.lit = true
  return s
}

/** Milliseconds of a tick, and the most of them that are made up for in one picture. */
export const TICK = 1000 / 60
const MOST = 200
/** Up to when he has been ticked, before a picture at `now`. Whoever has slept, or is slow, goes on from a moment ago and not from now: from now there was never a whole tick to the next picture, and with fewer than
 * five of them a second he stood still for good (2026-12-31). The first picture is a quarter of a tick ahead: then one comes in each on a screen of 60 or of 120. */
export const since = (was: number, now: number): number => (was ? Math.max(was, now - MOST) : now - TICK / 4)

/** `i`: as the hands gave them. */
export function tick(w: World, s: State, i: Input): void {
  const r = rulesOf(s)
  const keys = cheese.input!(r, s, w, i)
  if (!cheese.holds!(r, s)) step(w, s, keys)
  cheese.step(r, s, w, keys)
}
