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

/** `i`: as the hands gave them. */
export function tick(w: World, s: State, i: Input): void {
  const r = rulesOf(s)
  const keys = cheese.input!(r, s, w, i)
  if (!cheese.holds!(r, s)) step(w, s, keys)
  cheese.step(r, s, w, keys)
}
