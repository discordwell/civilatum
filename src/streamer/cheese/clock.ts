import { step } from '../world/ride'
import type { Game, Input, State, World } from '../world/types'

/** Milliseconds of a tick, and the most of them that are made up for in one picture. */
export const TICK = 1000 / 60
const MOST = 200
/** Up to when he has been ticked, before a picture at `now`. Whoever has slept, or is slow, goes on from a moment ago and not from now: from now there was never a whole tick to the next picture, and with fewer than
 * five of them a second he stood still for good (2026-12-31). The first picture is a quarter of a tick ahead: then one comes in each on a screen of 60 or of 120. */
export const since = (was: number, now: number): number => (was ? Math.max(was, now - MOST) : now - TICK / 4)

/** One tick of a game, with the keys as the hands gave them. */
export function ticked(game: Game<any>, w: World, s: State, i: Input): void {
  const keys = game.input?.(s.game, s, w, i) ?? i
  if (!game.holds?.(s.game, s)) step(w, s, keys)
  game.step(s.game, s, w, keys)
}
