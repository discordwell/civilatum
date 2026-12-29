import { wrap } from '../../ride/tuning'
import type { Input, State } from '../../types'
import { GAP, MID } from './plan'
import type { Rules } from './rules'

/** The autopilot: straight on, and at the edge it jumps. */
export function bot(r: Rules, s: State): Input {
  const { at, yaw } = s.ride
  const goal = r.greens.find((g) => !g.faint)?.at ?? [at[0] + 9, 0, MID]
  const aim = r.kind === 'delete' ? [at[0] + 9, 0, at[0] > GAP.to ? goal[2] : MID] : goal
  const off = wrap(Math.atan2(at[2] - aim[2]!, aim[0]! - at[0]) - yaw)
  const x = at[0]
  return { drive: r.won ? 0 : 1, lean: Math.max(-1, Math.min(1, -off * 2.2)), jump: r.kind === 'delete' && x > GAP.from - 5 && x < GAP.from }
}
