// (user, 2026-12-22) "for the first day you aren't vibecoding at all": day 1 is the tutorial, and nobody mentions code.
import type { GameState } from './types'

export const dayOne = (s: GameState): boolean => s.clock.day === 1
