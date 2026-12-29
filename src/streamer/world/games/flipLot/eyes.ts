import { add, atIn, cross, dot, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { cannon, type CannonState } from '../../places/flips/cannon'
import { CANNON, DECK, DOWN, F } from '../../places/flips/plan'
import { CARS, frameOf, heart } from '../../ride/cars'
import type { Car, Eye, State, V3, World } from '../../types'
import { has } from './bugs'
import { GONE } from './lead'
import type { Evening } from './state'
import { juryOf } from './jury'
import { aside, juryEye, past, wider } from './shoulder'
import { BACK, HOPS, threw } from './sun'
import { TITLE } from './letters'

// Where one looks from when it is not the car's own eye: at the title, at three paddles, and up, where it went.

export const between = (a: Eye, b: Eye, u: number): Eye =>
  (u <= 0 ? a : u >= 1 ? b : { at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: unit(mix3(a.up, b.up, u)), wide: mix(a.wide, b.wide, u) })

/** On its way from one place to another it stays on his side of a wall. */
function hither(w: World, him: V3, at: V3): V3 {
  const from = add(him, [0, 0.8, 0]), wall = w.solid.ray(from, at)
  if (!wall) return at
  const d = sub(at, from), long = Math.hypot(...d)
  return add(from, d, Math.max(Math.min(2.6, long), Math.hypot(...sub(wall.at, from)) * 0.86) / long)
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

/** How far it may move against him in one tick before that counts as a jump, and in how many ticks it glides there instead; from `cut` on a cut was meant. */
const GLIDE = { least: 0.8, cut: 30, ticks: 24 }
interface Glide { tick: number; at: V3; aim: V3; him: V3; from: number; off: V3; turn: V3 }
const glides = new WeakMap<State, Glide>()
/** A free place beside him is looked for anew in each tick, and another one can win from one to the next. Seen from him what jumps then is left over, and
 * goes away in a moment. */
function glided(s: State, e: Eye, him: V3): Eye {
  const g = glides.get(s), left = (n: Glide): number => 1 - ease(clamp((s.tick - n.from) / GLIDE.ticks))
  const put = (n: Glide): Eye => {
    const u = left(n)
    return u ? { ...e, at: add(e.at, n.off, u), aim: add(e.aim, n.turn, u) } : e
  }
  if (g && g.tick === s.tick) return put(g)
  const now: Glide = { tick: s.tick, at: e.at, aim: e.aim, him, from: g?.from ?? -999, off: g?.off ?? [0, 0, 0], turn: g?.turn ?? [0, 0, 0] }
  if (!g || s.tick - g.tick > 3 || s.tick < g.tick) now.from = -999
  else {
    const goes = sub(him, g.him), jump = sub(add(g.at, goes), e.at), far = Math.hypot(...jump)
    if (far > GLIDE.least && far < GLIDE.cut) {
      const u = left(g)
      Object.assign(now, { from: s.tick, off: add(jump, g.off, u), turn: add(sub(add(g.aim, goes), e.aim), g.turn, u) })
    }
  }
  glides.set(s, now)
  return put(now)
}

export function eye(r: Evening, s: State, w: World, own: Eye, shape = own.shape ?? 1.78): Eye {
  const e = looks(r, s, w, own, shape), c = s.ride as Car
  // In his seat, where the car sets him down when it has fetched him.
  return r.phase === 'title' ? e : glided(s, e, s.fall ? s.fall.him.at : atIn(frameOf(c), CARS[c.model].seat))
}

function looks(r: Evening, s: State, w: World, own: Eye, shape: number): Eye {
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
    const j = juryEye(w, s, r.stand, r.seat, shape)
    if (j) out = { ...between(out, j, ease(clamp(r.near))), at: overHim(s, mix3(out.at, j.at, ease(clamp(r.near)))) }
  }
  if ((s.fall ? s.tick >= s.fall.still : r.near > 0) && !shot) out = { ...out, at: mix3(out.at, hither(w, s.fall ? s.fall.him.at : heart(c), out.at), s.fall ? 1 : ease(r.near * 2)) }
  if (r.phase !== 'back') out = { ...out, at: room(s, out.at) }
  if (r.phase === 'play' || r.phase === 'verdict') {
    const u = (1 - (shot?.u ?? 0)) * (r.round || r.phase !== 'play' ? 1 : ease((r.t - 20) / 35))
    out = between(out, holds(out, s.fall ? add(s.fall.him.at, [0, 0.4, 0]) : add(heart(c), [0, 1.5, 0]), shape), u)
  }
  // The sun has reached the sea, and one has to see that.
  if (r.phase === 'back') out = between(out, sunEye(r, shape), ease(r.t / 16) * (1 - ease((r.t - BACK + 24) / 24)))
  return r.phase === 'won' ? wonEye(r, s, out) : out
}

/** Whoever stands on the other side of him from them would go straight through his face on the way there: over his head then. */
const FACE = 4.6
function overHim(s: State, at: V3): V3 {
  const c = s.ride as Car, head = add(s.fall ? s.fall.him.at : atIn(frameOf(c), CARS[c.model].seat), [0, 0.9, 0])
  const d = sub(at, head), near = Math.hypot(...d)
  return near > FACE ? at : add(head, unit([d[0], Math.abs(d[1]) + (FACE - near) * 1.4, d[2]]), FACE)
}

/** Between these he stays in the picture, from -1 to 1: over its lower edge, under the words, and never under the streamer's face. */
const FRAME = { low: -0.7, high: 0.46, left: -0.84, right: 0.34 }
/** It turns after him as far as that takes, and no further. */
function holds(e: Eye, p: V3, shape: number): Eye {
  const way = sub(e.aim, e.at), long = Math.hypot(...way), ahead = unit(way), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead)
  const d = sub(p, e.at), far = Math.max(0.5, dot(d, ahead)), half = Math.tan(e.wide / 2)
  const off = (v: number, h: number, lo: number, hi: number) => Math.atan(v / far) - Math.atan(clamp(v / far, lo * h, hi * h))
  const tilt = off(dot(d, up), half, FRAME.low, FRAME.high), pan = off(dot(d, right), half * shape, FRAME.left, FRAME.right)
  return tilt || pan ? { ...e, aim: add(e.at, unit(add(add(ahead, up, Math.tan(tilt)), right, Math.tan(pan))), long) } : e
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
