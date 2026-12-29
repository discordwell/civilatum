import { hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { lathe } from '../../../roll/props/kit'
import { cone } from '../../../roll/props/road'
import { CONE } from '../../ride/things'
import { STUFF, type LooseKind } from '../../types'

// The cones of the race as things to knock over. It imports nothing of the race, for nearly all of it imports this.

/** At night its white rings shine. */
function brightCone(s: Sink, k = 1): void {
  const f = turned([0, -0.69 * k, 0], 0)
  cone(s, f, k)
  for (const [a, b, ra, rb] of [[0.55, 0.76, 0.345, 0.287], [0.97, 1.14, 0.227, 0.178]])
    lathe(s, f, [[a * k, ra * k], [b * k, rb * k]], hex(0xfff5d7), 11, STUFF.glow, 'none')
}

/** Nobody ever puts one back. */
export const RACE_CONE: LooseKind = { ...CONE, id: 'race.cone', back: 0 }
export const NIGHT_CONE: LooseKind = { ...RACE_CONE, draw: (s) => brightCone(s) }
/** Those before the jetty: whoever knocks them over has opened it. */
export const CLOSER: LooseKind = { ...RACE_CONE, id: 'race.closer' }
