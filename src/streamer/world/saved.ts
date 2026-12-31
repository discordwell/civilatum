import { fillLacking } from '../builds/json'
import { diceOf } from './ride/dice'
import type { State, World } from './types'

/**
 * A run that was saved, maybe by an older version, as this one has it: whatever has been added since begins there as it does in a new one, which is
 * `fresh`. It says how each of the cast begins too.
 */
export function mend(w: World, s: State, fresh: State): void {
  // What he has knocked over he knows by its number. Since then something may have been set down on the island, and then a cone would lie where a can had: all of it stands again.
  if (s.of !== fresh.of) Object.assign(s, { loose: [], of: fresh.of })
  fillLacking(s, fresh)
  for (const a of w.actors) fillLacking(s.cast[a.id], a.begin(diceOf(s.seed, a.id)))
}
