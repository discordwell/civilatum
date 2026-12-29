// Every place there is, by its name in the match (engine.ts DeadwatchState.ground).
import { BATHS } from './baths'
import { DEPOT } from './depot'
import { LUNCH, OFFICE } from './office'
import type { Ground, GroundId } from './map'

export const GROUNDS: Readonly<Record<GroundId, Ground>> = { depot: DEPOT, office: OFFICE, lunch: LUNCH, baths: BATHS }

export const groundOf = (s: { ground: GroundId }): Ground => GROUNDS[s.ground]
