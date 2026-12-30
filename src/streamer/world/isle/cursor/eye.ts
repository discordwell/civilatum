import { add, clamp, mix3 } from '../../../deadwatch/ending/mesh'
import { wrap } from '../../ride/tuning'
import type { Eye, State, V3 } from '../../types'
import { topOf } from '../tower'
import { aloft } from './aloft'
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
  const piece = me.play?.seen && !s.held ? aloft(s, own, me.play) : null
  if (piece) return piece
  if (!c || s.fall || s.held) return null
  const t = secs(s, c.tick)
  if (c.turned) return round(s, own, before(s, own), secs(s, c.turned) / SWINGS)
  if (actOf(c) !== 'folder') return null
  if (!c.folder?.shut) return t < SWINGS ? round(s, own, before(s, own), 1 - t / SWINGS) : null
  const k = secs(s, c.folder.shut)
  return k < 0.25 ? null : round(s, own, through(s, own, c), Math.min((k - 0.25) / 0.45, (FOLDS.done - k) / SWINGS))
}
/** Seconds it takes to go round him. */
const SWINGS = 0.85

/** From his own eye to another one it goes round him, and never through him. */
function round(s: State, own: Eye, to: Eye, part: number): Eye {
  const u = ease(part), { at } = s.ride
  if (u >= 1) return to
  const polar = (e: Eye): [number, number, number] => [Math.atan2(e.at[2] - at[2], e.at[0] - at[0]), Math.hypot(e.at[0] - at[0], e.at[2] - at[2]), e.at[1]]
  const [[a, r, y], [b, q, z]] = [polar(own), polar(to)]
  const turn = a + wrap(b - a) * u, far = r + (q - r) * u
  return { ...own, at: [at[0] + Math.cos(turn) * far, y + (z - y) * u, at[2] + Math.sin(turn) * far], aim: mix3(own.aim, to.aim, u), up: [0, 1, 0], wide: own.wide + (to.wide - own.wide) * u, on: to.on }
}

/** He runs towards it, and behind him the road goes. */
function before(s: State, own: Eye): Eye {
  const { at, yaw, v } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  const to = (ahead: number, right: number, up: number): V3 => [at[0] + c * ahead + n * right, at[1] + up, at[2] - n * ahead + c * right]
  // With a tower on his head it goes back, until the top of that is in the picture.
  const k = clamp((topOf(s).o[1] + (s.load?.tall ?? 0) - at[1] - 6.5) / 5)
  return { ...own, at: to(7.4 + v * 0.16 + 3 * k, -2.7 - 0.7 * k, 5.4 + 0.7 * k), aim: to(-6.5, 1.7, 0.9 + 1.3 * k), up: [0, 1, 0], wide: 0.96, on: to(0, 0, 2.3) }
}
/** He is through; one looks back past him at what comes. */
function through(s: State, own: Eye, c: Chase): Eye {
  const f = c.folder!
  const { at } = s.ride, [cs, n] = [Math.cos(f.yaw), Math.sin(f.yaw)]
  const to = (ahead: number, right: number, up: number): V3 => [at[0] + cs * ahead + n * right, at[1] + up, at[2] - n * ahead + cs * right]
  return { ...own, at: to(9, -5, 3.4), aim: [f.at[0] + (at[0] - f.at[0]) * 0.35, f.at[1] + 3.4, f.at[2] + (at[2] - f.at[2]) * 0.35], up: [0, 1, 0], wide: 0.92, on: to(0, 0, 2.3) }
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
