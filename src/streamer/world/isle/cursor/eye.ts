import { add, clamp, mix3 } from '../../../deadwatch/ending/mesh'
import type { Eye, State, V3 } from '../../types'
import { ease } from './arrow'
import { actOf, FOLDS } from './chase'
import { CURSOR, cursorOf, secs, type Chase } from './state'

// The eye when the arrow has done something to him that his own cannot follow.

/** Null: his own. For Game.eye, before all others of the island. */
export function cursorEye(s: State, own: Eye): Eye | null {
  const me = cursorOf(s)
  if (!me?.on) return null
  if (me.sunk && s.held === CURSOR) return into(s, own)
  const c = me.chase
  if (!c || s.fall || s.held) return null
  if (actOf(c) === 'eaten' && s.tick > c.tick + 6) return before(s, own)
  return c.folder?.shut ? through(s, own, c) : null
}

/** He runs towards it, and behind him the road goes. */
function before(s: State, own: Eye): Eye {
  const { at, yaw, v } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  const to = (ahead: number, right: number, up: number): V3 => [at[0] + c * ahead + n * right, at[1] + up, at[2] - n * ahead + c * right]
  return { ...own, at: to(8.2 + v * 0.18, -3.4, 2.5), aim: to(-7, 1.2, 3.1), up: [0, 1, 0], wide: 0.94, on: to(0, 0, 2.3) }
}
/** He is through; one looks back past him at what comes. */
function through(s: State, own: Eye, c: Chase): Eye | null {
  const f = c.folder!, t = secs(s, f.shut)
  if (t > FOLDS.opens + 0.9) return null
  const { at } = s.ride, [cs, n] = [Math.cos(f.yaw), Math.sin(f.yaw)]
  const to = (ahead: number, right: number, up: number): V3 => [at[0] + cs * ahead + n * right, at[1] + up, at[2] - n * ahead + cs * right]
  // Once the folder is open again there is only he.
  return { ...own, at: to(10.5, -4.6, 3), aim: [f.at[0] + (at[0] - f.at[0]) * 0.35, f.at[1] + 3.6, f.at[2] + (at[2] - f.at[2]) * 0.35], up: [0, 1, 0], wide: 0.92, on: to(0, 0, 2.3) }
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
