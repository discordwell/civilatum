// The eye of Last Exit. The higher the tower, the farther back: car and tower are never more than 60 % of the picture, and stand in its left third.
import { add, cross, len, mix3, mul, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, mix, wrap } from '../../../roll/math'
import type { Car, Eye, State, V3, World } from '../../types'
import type { Trip } from './state'
import { tall } from './tower'
import { at } from './way'

const WIDE = (52 * Math.PI) / 180
const DT = 1 / 60
/** Where the eye has got to. Not in the state: it is only looked through. */
interface Cam { tick: number; yaw: number; back: number; on: V3; wide: number; shake: number }
const cams = new WeakMap<Trip, Cam>()
const dir = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]

export function tripEye(r: Trip, s: State, w: World): Eye {
  const c = s.ride as Car
  let m = cams.get(r)
  const dt = m ? Math.min(20, Math.max(0, (s.tick - m.tick) * DT)) : 0
  const first = !m || s.tick < m.tick || dt > 1.5
  if (!m || first) cams.set(r, m = { tick: s.tick, yaw: c.yaw, back: 0, on: c.at, wide: WIDE, shake: 0 })
  m.tick = s.tick
  const to = (a: number, b: number, rate: number) => (first ? b : a + (b - a) * (1 - Math.exp(-dt * rate)))
  const high = tall(r.tower)
  // It looks into the bend that comes.
  const road = at(r.way + 6 + Math.max(0, c.v) * 0.75).yaw
  const want = c.v < -2 ? c.yaw : wrap(c.yaw + clamp(wrap(road - c.yaw), -0.6, 0.6) * 0.45)
  m.yaw = first ? want : wrap(m.yaw + wrap(want - m.yaw) * (1 - Math.exp(-dt * 3.4)))
  m.back = to(m.back, Math.max(13.5, 1.55 * (4.4 + high) + 2) + Math.abs(c.v) * 0.06, 1.6)
  m.on = first ? c.at : [to(m.on[0], c.at[0], 24), to(m.on[1], c.at[1], 6), to(m.on[2], c.at[2], 24)]
  m.wide = to(m.wide, WIDE + clamp((Math.abs(c.v) - 14) / 12) * 0.09, 3)
  const ahead = dir(m.yaw), right: V3 = [-ahead[2], 0, ahead[0]]
  const eye = add(add(add(m.on, ahead, -m.back), right, 3.4 + m.back * 0.19), [0, 1, 0], 5.2 + m.back * 0.2)
  const y = w.solid.under(eye[0], eye[1] + 6, eye[2])?.y ?? -1e9
  const from: V3 = [eye[0], Math.max(eye[1], y + 1.6), eye[2]]
  const aim = add(add(add(m.on, ahead, 16), right, 3.2 + m.back * 0.12), [0, 1, 0], 2.4 + high * 0.42)
  return { at: from, aim, up: roll(from, aim, clamp(-c.steer * Math.abs(c.v) * 0.0016, -0.05, 0.05)), wide: m.wide }
}

export function roll(from: V3, aim: V3, a: number): V3 {
  if (!a) return [0, 1, 0]
  const f = unit(sub(aim, from)), side = unit(cross(f, [0, 1, 0]))
  return add(mul([0, 1, 0], Math.cos(a)), side, Math.sin(a))
}
export { len, mix, mix3 }
