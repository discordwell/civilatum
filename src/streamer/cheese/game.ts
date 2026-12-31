import type { Rules as Big } from '../world/games/bigCheese/rules'
import { stepOut } from '../world/isle/machine'
import { PRESS } from '../world/isle/trashkeys'
import type { Eye, Game, Input, State, World } from '../world/types'
import { big, here, looksOn, pauseEye, wakes } from './big'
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
  if (!r.film.sent) wakes(s)
}

export const cheese: Game<Rules> = {
  ...big,
  get Over() { return big.Over },
  begin(s, w, level, kept) {
    const r: Rules = big.begin(s, w, level, kept)
    // Whoever comes back is not told again who he is.
    if (!r.open && !kept) r.film = film.begin(s, w, shapeOf())
    return r
  },
  input(r, s, w, i) {
    const m = r.film
    if (m && !m.woke) {
      // Whoever only looks on has not ridden yet: the window over the mountain waits for him.
      looksOn(s)
      if (!plays(i)) return big.input!(r, s, w, m.sent ? {} : film.hands(s) ?? big.bot(r, s, w))
      wake(r, s)
    }
    if (m && !s.inside) {
      if (i.drive) m.went = true
      // A thumb that means straight on is a little aside too, and has not found out yet that he leans.
      if (Math.abs(i.lean ?? 0) > 0.35) m.leaned = true
      if (s.moments.some((k) => k.kind === 'jump' && k.tick > m.woke)) m.jumped = true
    }
    return big.input!(r, s, w, i)
  },
  /** The pause is the page's, also over a game he plays in a machine; the way out of that is Esc. */
  key(r, k, s, w) {
    if (!r.pause && !/^(?:p|Escape)$/i.test(k)) wake(r, s)
    if (!s.inside) return k === 'Escape' && !r.pause ? big.key!(r, 'p', s, w) : big.key!(r, k, s, w)
    if (!r.pause && k !== 'p' && k !== 'P') return big.key!(r, k, s, w)
    // From in there nobody falls out of the sky.
    if (k.startsWith(PRESS.go)) return
    const out = k === PRESS.leave
    s.inside = false
    big.key!(r, out ? PRESS.resume : k, s, w)
    s.inside = true
    if (out) stepOut(s)
  },
  eye(r, s, w, own, shape = 16 / 9) {
    // Whoever is stopped before the rules have come is looked at as in any pause, as soon as the window has said where there is room for him.
    const early = !here(r) && r.pause
    const now = early ? early.room ? pauseEye(w, s, own, shape, early.room) : null : big.eye!(r, s, w, own, shape)
    eyes.set(s, { own: now ?? own, shape })
    return (r.pause && now) || !r.film ? now : film.eye(r.film, s, now ?? own, shape) ?? now
  },
}

/** All of the game has come while he rolls (big.ts): from here on it has him, and he has not noticed. */
export function whole(s: State, w: World, level: number): void {
  const { film, pause } = s.game as Rules
  s.game = { ...cheese.begin(s, w, level, {}), film, pause } satisfies Rules
  // The little play of the first minutes (world/isle/first) begins with his first key, and that may have been before it was there.
  if (film?.woke) wakes(s)
}
