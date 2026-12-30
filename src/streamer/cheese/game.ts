import { bigCheese } from '../world/games/bigCheese'
import type { Rules as Big } from '../world/games/bigCheese/rules'
import type { Eye, Game, Input, State } from '../world/types'
import * as film from './film'

// Big Cheese 1.0 as its own page plays it: the same game, and another first minute.

export interface Rules extends Big { film?: film.Film | null }

/** The eye he had in the last picture: whoever takes him over does so from there. */
const eyes = new WeakMap<State, Eye>()
const plays = (i: Input): boolean => !!(i.drive || i.lean || i.jump || i.squeak)

export const cheese: Game<Rules> = {
  ...bigCheese,
  begin(s, w, level, kept) {
    const r: Rules = bigCheese.begin(s, w, level, kept)
    // Whoever comes back is not told again who he is.
    if (!r.open && !kept) r.film = film.begin(s, w)
    return r
  },
  input(r, s, w, i) {
    const m = r.film
    if (m && !m.woke) {
      if (!plays(i)) return bigCheese.input!(r, s, w, film.hands(s) ?? bigCheese.bot(r, s, w))
      film.wake(m, s, eyes.get(s) ?? null)
      r.tour = null
    }
    return bigCheese.input!(r, s, w, i)
  },
  eye(r, s, w, own, shape = 16 / 9) {
    eyes.set(s, own)
    const now = bigCheese.eye!(r, s, w, own, shape)
    return r.pause || !r.film ? now : film.eye(r.film, s, now ?? own) ?? now
  },
}
