import { game as alp, type Rules } from '../../world/games/alp'
import { EYES } from '../../world/games/alp/wake'
import { PRESS } from '../../world/isle/trashkeys'
import { DOOR } from '../../world/alp/places/yard/stone'
import { create } from '../../world/ride'
import { placed } from '../../world/saved'
import type { Game, Input, State, World } from '../../world/types'

// The finished game as its page plays it: the same, and Esc stops it as P does, and the door is heavy as long as there is nothing behind it. Without a page, so that Node can play it too.

export const rulesOf = (s: State): Rules => s.game as Rules
/** What the painter has of what is outside (world/view.tsx `opened`): he begins in the cellar, and that comes while he wakes. */
export const outside = { there: true }
/** So many metres before the door he stands then, and so many ticks at the most: a slow machine is no reason to keep anybody in. */
const STOPS = 5.5, MOST = 60 * 10
const pushed = new WeakMap<State, number>()
function heavy(r: Rules, s: State, w: World, i: Input): Input {
  const { ride } = s
  if (r.first?.is !== 'rolls' || ride.at[2] < DOOR.in - STOPS - Math.max(0, ride.v) * 0.3 || ride.at[2] > DOOR.in || (outside.there && !w.map.places.some((p) => p.later))) return i
  const n = (pushed.get(s) ?? 0) + 1
  pushed.set(s, n)
  return n > MOST ? i : { ...i, drive: ride.v > 0.4 ? -1 : 0 }
}
/**
 * Where the card has never seen this page it makes its programs as they are first drawn with, and everything stands still for each, from a tenth of a second to a whole one: a dozen times in the film in which he wakes, until he
 * sleeps through it (the lead, 2027-01-01). Time goes ever more slowly for him before he opens his eyes, and as it should again as soon as all of it is there; no longer than `most` milliseconds, and not at all where no picture
 * has come later than `late`. Whoever touches a key wakes him as ever.
 */
const NAP = { from: EYES - 44, eyes: EYES - 2, late: 120, most: 6000, gives: 0.05 } as const
const naps = new WeakMap<State, { last: number; late: boolean; until: number; pace: number }>()
/** He does, and next to nothing moves: then whatever has still to be built and made ready gets nearly all of each picture's time, and not what is left over. */
export const sleepsOnNow = (s: State): boolean => sleeps(s) && (naps.get(s)?.pace ?? 1) < 0.5
function sleepsOn(r: Rules, s: State, w: World): void {
  const f = r.first
  if (f?.is !== 'sleeps') return
  const now = performance.now(), n = naps.get(s) ?? { last: now, late: false, until: 0, pace: 1 }, t = s.tick - f.since
  naps.set(s, n)
  n.late ||= now - n.last > NAP.late
  n.last = now
  if (t >= NAP.from) n.until ||= now + NAP.most
  const on = n.late && t >= NAP.from && t < NAP.eyes && now < n.until && !(outside.there && !w.map.places.some((p) => p.later))
  n.pace = on ? Math.min(n.pace, (NAP.eyes - t) / (NAP.eyes - NAP.from)) : Math.min(1, n.pace + NAP.gives)
  // From his eyes on things happen in one tick and no other: until then it is a whole number again.
  f.since = n.pace < 1 ? f.since + 1 - n.pace : Math.round(f.since)
}
export const game: Game<Rules> = {
  ...alp,
  input(r, s, w, i) {
    sleepsOn(r, s, w)
    return alp.input!(r, s, w, heavy(r, s, w, i))
  },
  // In the pause four boards lie at the foot of the picture (Over.tsx), upright over a third of it: he stands above them.
  eye(r, s, w, own, shape = 16 / 9) {
    const e = alp.eye!(r, s, w, own, shape), tall = shape < 1
    return e && r.pause ? { ...e, aim: [e.aim[0], e.aim[1] - (tall ? 1.35 : 0.4), e.aim[2]], wide: e.wide * (tall ? 1.16 : 1.04) } : e
  },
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
