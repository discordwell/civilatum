// (user, 2026-12-22) "for the first day you aren't vibecoding at all": day 1 is the tutorial, and nobody mentions code.
import type { GameState } from './types'

export const dayOne = (s: GameState): boolean => s.clock.day === 1

/**
 * Seconds until the game on the stream plays again: a lesson about a name holds it still for as long as the name is not
 * said (Infinity), and hands it back counted in. 0 when it plays.
 */
export const heldFor = (s: GameState): number =>
  !dayOne(s) || s.clock.phase !== 'live' ? 0 : s.intro.holds ? Infinity : Math.max(0, s.intro.playsAt - s.clock.sec)

/** Day 2: the first with a desk of his own to fill, and with Claude. */
export const firstDesk = (s: GameState): boolean => s.clock.day === 2
