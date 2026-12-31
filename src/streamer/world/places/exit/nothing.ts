import { fallOnto } from '../../isle/sky'
import type { Actor, Site, V3 } from '../../types'
import { gone, HIGH, HOUSE } from './ground'

// Where a square has dropped out there is nothing, not even the sea. Whoever falls in comes out of the sky again, over the garden, and looks away from it: with W held the keys had carried
// him back over the hole each time, and he fell out of the sky for ever (2026-12-31).
const GARDEN = { at: [HOUSE.at[0] + 13, HIGH, HOUSE.at[2] - 17] as V3, yaw: 0.69 }

const hole: Actor<{ last: number }> = {
  id: 'exit-nothing', at: [-248, HIGH, -92], wakes: 80, seen: 1,
  begin: () => ({ last: -1e6 }),
  step(me, s) {
    const p = s.fall ? s.fall.him.at : s.ride.at
    if (s.held || s.tick - me.last < 300 || p[1] > HIGH - 5 || gone(p[0], p[2]) < -4) return
    me.last = s.tick
    fallOnto(s, GARDEN, 6)
  },
  draw() {},
}
export const nothing = (site: Site): void => site.actor(hole)
