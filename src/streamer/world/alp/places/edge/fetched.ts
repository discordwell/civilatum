import { putBack } from '../../../ride/safe'
import type { Actor, V3 } from '../../../types'
import { edge } from '../../height'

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
    // With his face to the meadow, or he would be off again.
    s.safe = { ...s.safe, at: me.at, yaw: Math.atan2(me.at[2], -me.at[0]) }
    putBack(w, s)
  },
  draw() {},
}
