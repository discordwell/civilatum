import { add, dot, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { cannon, type CannonState } from '../../places/flips/cannon'
import { CANNON, DECK, DOWN, F } from '../../places/flips/plan'
import { heart } from '../../ride/cars'
import type { Car, Eye, State, V3, World } from '../../types'
import { has } from './bugs'
import { GONE } from './lead'
import type { Evening } from './state'
import { juryOf } from './jury'
import { BACK, HOPS, threw } from './sun'
import { TITLE } from './letters'

// Where one looks from when it is not the car's own eye: at the title, at three paddles, and up, where it went.

export const between = (a: Eye, b: Eye, u: number): Eye =>
  (u <= 0 ? a : u >= 1 ? b : { at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: unit(mix3(a.up, b.up, u)), wide: mix(a.wide, b.wide, u) })

/** A narrow window has to see as much to the sides as a wide one, and he stands nearer to its middle. */
const wider = (wide: number, shape: number): number => 2 * Math.atan(Math.tan(wide / 2) * clamp(1.5 / shape, 1, 1.5))
const aside = (shape: number): number => clamp(shape / 1.6, 0.5, 1)

/** So far round him it looks for a free place, in radians. */
const ROUND = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75]

/** On its way from one place to another it stays on his side of a wall. */
function hither(w: World, him: V3, at: V3): V3 {
  const from = add(him, [0, 0.8, 0]), wall = w.solid.ray(from, at)
  if (!wall) return at
  const d = sub(at, from), long = Math.hypot(...d)
  return add(from, d, Math.max(Math.min(2.6, long), Math.hypot(...sub(wall.at, from)) * 0.86) / long)
}

/** Over his shoulder at the three on their platform: he on the left, they in the middle, nothing under the streamer's face.
 * `seat`: his belt has taken him along, and the eye stays where he sat, with those who look after him. */
export function juryEye(w: World, s: State, seat: number | null = null, shape = 1.78): Eye | null {
  const me = juryOf(s)
  if (!me) return null
  const c = s.ride as Car
  const at0 = s.fall ? s.fall.him.at : heart(c), him: V3 = seat === null ? at0 : [at0[0], seat, at0[2]]
  // Until they are there one looks where they will be.
  const flat = unit([me.to[0] - him[0], 0, me.to[2] - him[2]])
  const right: V3 = [-flat[2], 0, flat[0]]
  const back = s.fall ? 5.4 : 7.6
  const o: V3 = [him[0], Math.max(F + 0.6, him[1]) + (s.fall ? 1.6 : 2.6), him[2]], over = (s.fall ? 3.2 : 5.8) * aside(shape)
  // With a wall at his back it goes round him, to where there is none: then he and they are side by side.
  const round = (a: number): V3 => {
    const [c1, s1] = [Math.cos(a), Math.sin(a)], [x, z] = [-back * flat[0] + over * right[0], -back * flat[2] + over * right[2]]
    return add(o, [x * c1 - z * s1, 0, x * s1 + z * c1])
  }
  const turn = ROUND.find((a) => !w.solid.ray(add(him, [0, 1, 0]), round(a)))
  let at = round(turn ?? 0)
  const wall = turn === undefined && w.solid.ray(add(him, [0, 1, 0]), at)
  if (wall) at = add(add(him, sub(wall.at, him), 0.7), [0, 2, 0])
  const g = w.solid.under(at[0], at[1] + 3, at[2])
  if (g && at[1] < g.y + 0.9) at = [at[0], g.y + 0.9, at[2]]
  // Clear of his car, if it has come to lie there.
  if (s.fall && s.tick < s.fall.up) at = past(s, at, him)
  let aim: V3 = add(add([me.to[0], F + 1.6, me.to[2]], right, (s.fall ? -0.9 : -2) * aside(shape)), flat, -1)
  if (turn) aim = mix3(aim, [him[0], F + 1.2, him[2]], 0.5 * ease(Math.abs(turn) / 1.6))
  // What they hold up stays under the words at the top of the picture.
  const steep = (p: V3) => Math.atan2(p[1] - at[1], Math.hypot(p[0] - at[0], p[2] - at[2]))
  const more = clamp(steep(add(me.at, [0, 1, 0], 1.7 + 2 * Math.max(...me.ducks.map((d) => d.up)))) - steep(aim) - 0.23, 0, 0.3)
  if (more) aim = [aim[0], at[1] + Math.tan(steep(aim) + more) * Math.hypot(aim[0] - at[0], aim[2] - at[2]), aim[2]]
  return { at, aim, up: [0, 1, 0], wide: wider(0.95, shape) }
}

/** His empty car flies along beside him: never between him and the eye. Away from it, to the side on which one is already. */
function past(s: State, at: V3, him: V3): V3 {
  const c = heart(s.ride as Car), way = sub(him, at), long = Math.hypot(...way) || 1
  const u = clamp((dot(sub(c, at), way) / long + 1) / long, -0.4, 0.75)
  const off = sub(add(at, way, u), c), near = Math.hypot(...off)
  const k = ease(clamp((6 - near) / 3.4)) * clamp((1.1 - Math.max(0, u)) * 1.8)
  // Up in any case, and never on towards him, through the car.
  return k ? add(at, unit([off[0], Math.abs(off[1]) + 1.2, off[2]]), (6.6 - near) * 1.15 * k) : at
}

/** So much higher it goes to see him over something, metres; and how high it is just now. */
const OVER = [0, 1.5, 3, 4.5, 6]
const rises = new WeakMap<State, { tick: number; y: number }>()

/** After him alone: close behind, a little to his right, so that one sees his cheek, where he goes, and the three who look at him. */
function flyEye(r: Evening, w: World, s: State, shape: number): Eye {
  const { at: him, v } = s.fall!.him
  const ahead: V3 = [Math.cos(r.look), 0, -Math.sin(r.look)], right: V3 = [-ahead[2], 0, ahead[0]]
  const high = clamp((him[1] - F - 3) / 10)
  let at = add(add(add(him, ahead, -(5.4 + high * 1.2)), right, 2.7 * aside(shape)), [0, 1, 0], 1.3 + high * 1.1 - clamp(v[1] / 20, -0.6, 0.6))
  const free = past(s, at, him)
  // What the eye goes up for the car's sake, it looks down again: he stays where he is in the picture.
  const lower = Math.max(0, free[1] - at[1]) * 0.9
  at = free
  // Nothing comes between: over it then, and nearer to him as far as there is room for that.
  const from = add(him, [0, 0.4, 0]), need = OVER.find((h) => !w.solid.ray(from, add(at, [0, h, 0]))) ?? 0
  const m = rises.get(s) ?? { tick: s.tick, y: need }
  rises.set(s, m)
  m.y += (need - m.y) * (1 - Math.exp(-clamp(s.tick - m.tick, 0, 60) / 9))
  m.tick = s.tick
  at = add(at, [0, m.y, 0])
  const wall = w.solid.ray(from, at)
  if (wall) at = mix3(him, at, Math.max(0.6, (Math.hypot(...sub(wall.at, from)) / Math.hypot(...sub(at, from))) * 0.9))
  const g = w.solid.under(at[0], at[1] + 2.5, at[2])
  if (g && at[1] < g.y + 0.8) at = [at[0], g.y + 0.8, at[2]]
  return { at, aim: add(add(add(him, ahead, 6), right, 1.9 * aside(shape)), [0, 1, 0], -0.2 - high * 2 - lower), up: [0, 1, 0], wide: wider(0.95, shape) }
}

/** Beside the cannon, so that all of it is in the picture and it points to the right: he looks out of its mouth, and behind it the three wait. 0 to 1: how much of this. */
function cannonEye(w: World, s: State, shape: number): { eye: Eye; u: number } | null {
  const me = s.cast[cannon.id] as CannonState | undefined
  const u = !me ? 0 : me.load ? ease((s.tick - me.load.tick) / 14) : 1 - ease((s.tick - me.fired - 8) / 34)
  if (!me || !u) return null
  // To him alone one goes nearer.
  const [far, low, on] = s.fall ? [9, F + 8.4, F + 8.6] : [14, F + 5, F + 6.5]
  const [bx, bz] = [Math.cos(me.yaw), -Math.sin(me.yaw)], d: V3 = [bz, 0, -bx], foot: V3 = [CANNON.x, on, CANNON.z]
  let at: V3 = add([foot[0] + bx * 5, low, foot[2] + bz * 5], d, -far)
  const wall = w.solid.ray(add(foot, d, -4), at)
  if (wall) at = mix3(foot, wall.at, 0.88)
  // Shot, one looks after him.
  const goes = me.load ? 0 : ease((s.tick - me.fired) / 12) * 0.75
  return { u, eye: { at, aim: mix3(add(foot, [bx, 0, bz], 6.6), s.fall ? s.fall.him.at : heart(s.ride as Car), goes), up: [0, 1, 0], wide: wider(0.98, shape) } }
}

/** Over the rim, out to where the sun is about to touch the sea: the board on the right of it, a letter on the left. Each time the sea throws it up one feels it. */
function sunEye(r: Evening, shape: number): Eye {
  const it = threw(r), shakes = it ? Math.exp(-it.ago / 6) * Math.cos(it.ago * 0.9) * HOPS[it.i]!.flat : 0
  const at: V3 = [225, F + 6 + shakes * 0.5, -159]
  return { at, aim: [at[0] + 100, at[1] + 11 - shakes * 3, at[2] - 17], up: [0, 1, 0], wide: wider(0.92, shape) }
}

/** Behind the car on its deck, and all of the sky. A narrow window sees it from farther off, so that the title fits. */
export function titleEye(s: State, age: number, shape = 1.78): Eye {
  const at = heart(s.ride as Car)
  const slow = Math.sin(age * 0.008), far = clamp((1.78 - shape) / 0.9)
  return { at: [at[0] - 11.5 - far, at[1] + 2.3 + far * 1.4, at[2] + 4.6 + slow * 0.5 - far * 2.4], aim: [TITLE.x, TITLE.y - 1.2 - far * 1.6, TITLE.z + 0.6], up: [0, 1, 0], wide: 0.92 + far * 0.34 }
}

export function eye(r: Evening, s: State, w: World, own: Eye, shape = own.shape ?? 1.78): Eye {
  if (r.phase === 'title') return titleEye(s, r.age, shape)
  // It has been left where it was, and only turns its head; and a car as big as that has an eye of its own.
  if (has(s, 'cameraStuck') || has(s, 'hugeCar')) return own
  let out = own
  // The letters go, the car goes, the eye goes after it.
  if (r.phase === 'play' && !r.round && r.t < 55) out = between(titleEye(s, r.age, shape), own, ease(r.t / 55))
  // Down the slide the deck is in the way: over its edge then.
  const c = s.ride as Car
  if (!s.fall && c.at[0] > DECK.x1 && c.at[0] < DOWN.x1 + 6 && c.at[2] < DECK.z1 && c.at[2] > DECK.z0) {
    const u = ease(clamp((c.at[0] - DECK.x1) / 4)) * ease(clamp((DOWN.x1 + 6 - c.at[0]) / 6))
    out = { ...out, at: add(out.at, [2.6 * u, 2.2 * u, 0]) }
  }
  if (r.out > 0 && s.fall) out = between(out, flyEye(r, w, s, shape), ease(r.out))
  const shot = cannonEye(w, s, shape)
  if (shot) out = between(out, shot.eye, shot.u)
  if (r.near > 0) {
    const j = juryEye(w, s, r.seat, shape)
    if (j) out = between(out, j, ease(clamp(r.near)))
  }
  if ((s.fall ? s.tick >= s.fall.still : r.near > 0) && !shot) out = { ...out, at: mix3(out.at, hither(w, s.fall ? s.fall.him.at : heart(c), out.at), s.fall ? 1 : ease(r.near * 2)) }
  if (r.phase !== 'back') out = { ...out, at: room(s, out.at) }
  // The sun has reached the sea, and one has to see that.
  if (r.phase === 'back') out = between(out, sunEye(r, shape), ease(r.t / 16) * (1 - ease((r.t - BACK + 24) / 24)))
  return r.phase === 'won' ? wonEye(r, s, out) : out
}

/** The three are on their way through where one looks from: it goes up and aside for them. */
function room(s: State, at: V3): V3 {
  const me = juryOf(s)
  if (!me) return at
  // Below their platform there are the scissors.
  const off: V3 = [at[0] - me.at[0], Math.max(0, at[1] - me.at[1]) * 0.6, at[2] - me.at[2]], near = Math.hypot(...off)
  return near > ROOM ? at : add(at, unit([off[0], Math.abs(off[1]) + 2, off[2]]), (ROOM - near) * 1.1)
}
const ROOM = 7

/** After the car, up and up, until it is gone; then back down to those who look after it. */
function wonEye(r: Evening, s: State, from: Eye): Eye {
  const c = s.ride as Car
  const high = c.at[1] - F
  const u = ease(clamp((high - 5) / 12)) * (1 - ease(clamp((r.t - GONE - 40) / 36)))
  return { ...from, aim: mix3(from.aim, [mix(from.aim[0], c.at[0], 0.8), Math.min(c.at[1], F + 44), mix(from.aim[2], c.at[2], 0.8)], u) }
}
