// Every place there is, by its name in the match (engine.ts DeadwatchState.ground).
import { DEPOT } from './depot'
import { LUNCH, OFFICE } from './office'
import type { Ground, GroundId } from './map'

export const GROUNDS: Readonly<Record<GroundId, Ground>> = { depot: DEPOT, office: OFFICE, lunch: LUNCH }

export const groundOf = (s: { ground: GroundId }): Ground => GROUNDS[s.ground]
