import { add, clamp, mix3 } from '../../../deadwatch/ending/mesh'
import type { Eye, State, V3 } from '../../types'
import { ease } from './arrow'
import { CURSOR, cursorOf, secs } from './state'

// The eye when the arrow has done something to him that his own cannot follow.

/** Null: his own. For Game.eye, before all others of the island. */
export function cursorEye(s: State, own: Eye): Eye | null {
  const me = cursorOf(s)
  if (!me?.on) return null
  return me.sunk && s.held === CURSOR ? into(s, own) : null
}

/** Over the hole, straight down, and after him until there is nothing else in the picture. */
function into(s: State, own: Eye): Eye | null {
  const me = cursorOf(s)!, m = me.sunk!, f = s.fall
  if (!f) return null
  const t = secs(s, m.tick), him = f.him.at
  const yaw = f.from.yaw
  const back: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)]
  const u = ease(t / 0.55)
  // It leans over the edge, then goes in head first.
  const over: V3 = add(add([m.at[0], m.high, m.at[2]], back, 4.5 * (1 - 0.7 * clamp((t - 0.5) / 0.7))), [0, 1, 0], 9.5 - 26 * Math.max(0, t - 0.55) ** 1.6)
  const at = mix3(own.at, over, u)
  return { ...own, at, aim: mix3(own.aim, him, Math.min(1, u * 1.3)), up: mix3([0, 1, 0], [-back[0], 0.12, -back[2]], u), wide: own.wide + 0.16 * u }
}
