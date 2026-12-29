import type { Game } from '../../types'
import type { Evening } from './evening'
import { Over } from './Over'
import { rules } from './rules'

// Flip Lot: a red stunt car, a bounce that is far too high, and a very serious mouse who gets out at the top.

export type { Evening }
export const game: Game<Evening> = { ...rules, Over }
