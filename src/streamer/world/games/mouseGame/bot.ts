import { wrap } from '../../ride/tuning'
import type { Input, State, V3 } from '../../types'
import { ROUNDS } from './map'
import { GAP, MID } from './plan'
import type { Rules } from './rules'

/** The autopilot: straight on, and at the edge it jumps. */
export function bot(r: Rules, s: State): Input {
  const { at, yaw, v } = s.ride
  const go = (to: V3, slow = false, jump = false): Input => {
    const off = wrap(Math.atan2(at[2] - to[2], to[0] - at[0]) - yaw)
    const most = slow ? 2.8 : Math.abs(off) > 0.9 ? 3.5 : 20
    return { drive: r.won ? 0 : v > most ? -0.4 : 1, lean: Math.max(-1, Math.min(1, -off * 2.2)), jump }
  }
  if (r.kind !== 'delete') {
    const { to, slow, jump } = ROUNDS[r.kind].bot(r, s)
    return go(to, slow, jump)
  }
  const goal = r.greens.find((g) => !g.faint)?.at ?? [at[0] + 9, 0, MID]
  return go([at[0] + 9, 0, at[0] > GAP.to ? goal[2] : MID], false, at[0] > GAP.from - 5 && at[0] < GAP.from)
}
