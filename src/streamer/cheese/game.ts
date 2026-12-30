import { bigCheese } from '../world/games/bigCheese'
import type { Rules as Big } from '../world/games/bigCheese/rules'
import { stepOut } from '../world/isle/machine'
import { storyOf } from '../world/isle/story'
import { PRESS } from '../world/isle/trashkeys'
import type { Eye, Game, Input, State } from '../world/types'
import * as film from './film'

// Big Cheese 1.0 as its own page plays it: the same game, and another first minute.

export interface Rules extends Big { film?: film.Film | null }

/** The eye he had in the last picture, and how much wider than high that was: whoever takes him over does so from there. */
const eyes = new WeakMap<State, { own: Eye; shape: number }>()
/** Before there is a picture; in Node there is no window. */
export const shapeOf = (): number => (globalThis.innerWidth ?? 16) / Math.max(1, globalThis.innerHeight ?? 9)
const plays = (i: Input): boolean => !!(i.drive || i.lean || i.jump || i.squeak)

function wake(r: Rules, s: State): void {
  if (!r.film || r.film.woke) return
  film.wake(r.film, s, eyes.get(s)?.own ?? null, eyes.get(s)?.shape ?? 1.78)
  r.tour = null
}

export const cheese: Game<Rules> = {
  ...bigCheese,
  begin(s, w, level, kept) {
    const r: Rules = bigCheese.begin(s, w, level, kept)
    // Whoever comes back is not told again who he is.
    if (!r.open && !kept) r.film = film.begin(s, w, shapeOf())
    return r
  },
  input(r, s, w, i) {
    const m = r.film
    if (m && !m.woke) {
      // Whoever only looks on has not ridden yet: the window over the mountain waits for him.
      Object.assign(storyOf(s) ?? {}, { rode: 0 })
      if (!plays(i)) return bigCheese.input!(r, s, w, m.sent ? {} : film.hands(s) ?? bigCheese.bot(r, s, w))
      wake(r, s)
    }
    if (m && !s.inside) {
      if (i.drive) m.went = true
      if (i.lean) m.leaned = true
      if (s.moments.some((k) => k.kind === 'jump' && k.tick > m.woke)) m.jumped = true
    }
    return bigCheese.input!(r, s, w, i)
  },
  /** The pause is the page's, also over a game he plays in a machine; the way out of that is Esc. */
  key(r, k, s, w) {
    if (!r.pause && !/^(?:p|Escape)$/i.test(k)) wake(r, s)
    if (!s.inside) return k === 'Escape' && !r.pause ? bigCheese.key!(r, 'p', s, w) : bigCheese.key!(r, k, s, w)
    if (!r.pause && k !== 'p' && k !== 'P') return bigCheese.key!(r, k, s, w)
    // From in there nobody falls out of the sky.
    if (k.startsWith(PRESS.go)) return
    const out = k === PRESS.leave
    s.inside = false
    bigCheese.key!(r, out ? PRESS.resume : k, s, w)
    s.inside = true
    if (out) stepOut(s)
  },
  eye(r, s, w, own, shape = 16 / 9) {
    const now = bigCheese.eye!(r, s, w, own, shape)
    eyes.set(s, { own: now ?? own, shape })
    return r.pause || !r.film ? now : film.eye(r.film, s, now ?? own, shape) ?? now
  },
}
