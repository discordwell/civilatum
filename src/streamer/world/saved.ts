import { fillLacking } from '../builds/json'
import { diceOf } from './ride/dice'
import type { State, World } from './types'

/**
 * A run that was saved, maybe by an older version, as this one has it: whatever has been added since begins there as it does in a new one, which is
 * `fresh`. It says how each of the cast begins too.
 */
export function mend(w: World, s: State, fresh: State): void {
  fillLacking(s, fresh)
  for (const a of w.actors) fillLacking(s.cast[a.id], a.begin(diceOf(s.seed, a.id)))
}
