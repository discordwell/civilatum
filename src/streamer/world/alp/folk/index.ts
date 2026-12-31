import type { Lift } from '../../isle/lift'
import { DORMOUSE } from './dormouse'
import { FROG } from './frog'
import { HEDGEHOG } from './hedgehog'
import { MARMOT } from './marmot'
import { SNAIL } from './snail'

/** The small ones of the alp, by their names. */
export const FOLK: Readonly<Record<string, Lift>> = { snail: SNAIL, dormouse: DORMOUSE, frog: FROG, hedgehog: HEDGEHOG, marmot: MARMOT }
