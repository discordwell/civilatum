import type { Lift } from '../../isle/lift'
import { DORMOUSE } from './dormouse'
import { FROG } from './frog'
import { HEDGEHOG } from './hedgehog'
import { MARMOT } from './marmot'
import { SNAIL } from './snail'

/** The small ones of the alp, by their names. */
export const FOLK: Readonly<Record<string, Lift>> = { snail: SNAIL, dormouse: DORMOUSE, frog: FROG, hedgehog: HEDGEHOG, marmot: MARMOT }

import type { Sink } from '../../../deadwatch/ending/mesh'
import { jackdaw, standing, type Daw } from './jackdaw'
/** Those who want nothing, for whoever wants to look at one by himself. */
export const NEIGHBOURS = {
  jackdaw: (s: Sink, d: Partial<Daw>): void => jackdaw(s, { frame: standing([0, 0, 0], 0), flies: 0, flap: 0, works: 0, look: [0, 0, 0], reach: 0, gape: 0, shut: 0, me: {}, now: 1, ...d }),
}
