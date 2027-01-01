import { create } from '../world/ride'
import { placed } from '../world/saved'
import type { Input, State, World } from '../world/types'
import { ticked } from './clock'
import { start } from './film'
import { cheese, shapeOf, type Rules } from './game'
import { saves } from './save'

// The run of the island's page: how it begins, how it goes on by a tick, and where it is kept. Without a page, so that Node can play it too.

export const own = saves('run')

export const rulesOf = (s: State): Rules => s.game as Rules

/** `from`: somebody who cannot go on as he was begins where he last stood, with all he had found, and is whoever he was: whom he has brought home stays there, and he is in the same hands. */
export function begun(w: World, level: number, from?: State): State {
  const was = from && rulesOf(from)
  // Nobody has touched him yet: then he begins as he does for everybody.
  const on = was?.film?.woke === 0 ? undefined : from
  const s = create(w, { seed: 2 + 2 * level, ride: 'wheel', at: on && placed(on.safe?.at) ? on.safe : start(w, shapeOf()), found: from?.found?.filter((hat) => typeof hat === 'string') })
  s.game = cheese.begin(s, w, level, on && did(on))
  s.lit = true
  if (on) {
    Object.assign(s, { auto: false, saves: on.saves })
    // What he has not found out yet he is still told.
    Object.assign(rulesOf(s), { film: was?.film ? { ...was.film, woke: 1 } : null, won: !!was?.won })
  }
  return s
}
/** What the next one takes over from him, as far as he can still say it. He stands where he stood, and not at the last bend before that. */
function did(from: State): object {
  try {
    return { ...(cheese.keep!(rulesOf(from), from) as object | undefined), beta: undefined, way: 0 }
  } catch {
    return {}
  }
}

/** `i`: as the hands gave them. */
export const tick = (w: World, s: State, i: Input): void => ticked(cheese, w, s, i)
