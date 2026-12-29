// (user, 2026-12-22) "for the first day you aren't vibecoding at all": day 1 is the tutorial, and nobody mentions code.
import { INTRO_SEC } from '../deadwatch/engine'
import type { GameState } from './types'

export const dayOne = (s: GameState): boolean => s.clock.day === 1

/** Day 1 is still teaching: of the four lessons (systems/intro) some are to come. */
export const inLessons = (s: GameState): boolean => dayOne(s) && s.intro.learned.length < 4
/** One of them has the screen, and he does what it says. */
export const lessonUp = (s: GameState): boolean => inLessons(s) && s.clock.phase === 'live' && s.intro.upAt !== null

/**
 * Seconds until the game on the stream plays again: a lesson about a name holds it still for as long as the name is not
 * said (Infinity), and hands it back counted in. 0 when it plays.
 */
export const heldFor = (s: GameState): number =>
  !dayOne(s) || s.clock.phase !== 'live' ? 0 : s.intro.holds ? Infinity : Math.max(0, s.intro.playsAt - s.clock.sec)

/**
 * The clock second from which the game on day 1's stream is his to play, once he has been counted in: by the lesson that
 * hands it back, or by Deadwatch itself before the first round. 0 before that.
 */
export function playsFrom(s: GameState): number {
  const { learned, playsAt } = s.intro
  const { airFrom } = s.deadwatch
  return learned.length > 0 || airFrom === null ? playsAt : airFrom + INTRO_SEC
}

/** Nobody hurries him before that, nor in the first seconds after it. */
export const easingIn = (s: GameState): boolean =>
  dayOne(s) && s.clock.phase === 'live' && playsFrom(s) > 0 && s.clock.sec < playsFrom(s) + 3

/** Day 2: the first with a desk of his own to fill, and with Claude. */
export const firstDesk = (s: GameState): boolean => s.clock.day === 2
