import { game as alp, type Rules } from '../../world/games/alp'
import { PRESS } from '../../world/isle/trashkeys'
import { create } from '../../world/ride'
import { placed } from '../../world/saved'
import type { Game, State, World } from '../../world/types'

// The finished game as its page plays it: the same, and Esc stops it as P does. Without a page, so that Node can play it too.

export const rulesOf = (s: State): Rules => s.game as Rules
export const game: Game<Rules> = {
  ...alp,
  key: (r, k, s, w) => alp.key!(r, k === PRESS.resume ? 'Enter' : k === 'Escape' && !r.pause ? 'p' : k, s, w),
}
/** Nobody has touched him yet. */
export const sleeps = (s: State): boolean => rulesOf(s).first?.is === 'sleeps'

/** `from`: somebody who cannot go on as he was begins where he last stood, with the bells, the hats and the friends he had. */
export function begun(w: World, _level: number, from?: State): State {
  const on = from && !sleeps(from) ? from : undefined
  const s = create(w, { seed: 2, ride: 'wheel', at: on && placed(on.safe?.at) ? on.safe : w.spots.start, found: on?.found?.filter((hat) => typeof hat === 'string') })
  s.game = game.begin(s, w, 0, on && did(on))
  if (on) s.saves = on.saves
  return s
}
function did(from: State): object | undefined {
  try {
    return game.keep!(rulesOf(from), from) as object
  } catch {
    return undefined
  }
}
