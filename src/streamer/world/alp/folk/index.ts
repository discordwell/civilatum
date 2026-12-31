import type { Lift } from '../../isle/lift'
import { DORMOUSE } from './dormouse'
import { SNAIL } from './snail'

/** The small ones of the alp, by their names. */
export const FOLK: Readonly<Record<string, Lift>> = { snail: SNAIL, dormouse: DORMOUSE }
