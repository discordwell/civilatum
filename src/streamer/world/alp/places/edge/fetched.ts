import { putBack } from '../../../ride/safe'
import type { Actor, V3 } from '../../../types'
import { edge } from '../../height'
import { CROSS, SEAT } from './things'

// Whoever has gone over the edge, anywhere on the alp, is gone in the clouds for a moment and then comes down where he last stood well. (Until folk2's jackdaw brings him back by the helmet: she takes this actor's place.)

/** So deep in the clouds he is out of sight. */
const GONE = -17
export interface FetchedMe { at: V3; yaw: number }
export const fetched: Actor<FetchedMe> = {
  id: 'edge.fetched', at: [0, 20, 200], wakes: 1200, seen: 0,
  begin: () => ({ at: [2, 18, 186], yaw: -Math.PI / 2 }),
  step(me, s, w) {
    const r = s.ride, [x, y, z] = s.fall?.him.at ?? r.at
    if (y > GONE) {
      if (s.tick % 15 === 0 && !s.fall && !s.rail && !s.held && !r.air && edge(x, z) > 14 && y < 130) Object.assign(me, { at: [x, y, z], yaw: r.yaw })
      return
    }
    // Off the rail he gets another try at once: where the root begins. From anywhere else to where he last stood, his face to the meadow, or he would be off again.
    const rail = x < SEAT.x1 + 12 && x > CROSS[0] - 6 && z > 205 && z < 275, at: V3 = [0.6, w.solid.under(0.6, 40, 187)?.y ?? 17, 187]
    s.safe = { ...s.safe, sure: true, ...(rail ? { at, yaw: -Math.PI / 2 } : { at: me.at, yaw: Math.atan2(me.at[2], -me.at[0]) }) }
    putBack(w, s)
  },
  draw() {},
}
