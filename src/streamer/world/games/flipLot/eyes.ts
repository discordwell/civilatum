import { add, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { DECK, DOWN, F } from '../../places/flips/plan'
import { heart } from '../../ride/cars'
import type { Car, Eye, State, V3, World } from '../../types'
import { has } from './bugs'
import { GONE } from './lead'
import type { Evening } from './state'
import { juryOf } from './jury'
import { TITLE } from './letters'

// Where one looks from when it is not the car's own eye: at the title, at three paddles, and up, where it went.

export const between = (a: Eye, b: Eye, u: number): Eye =>
  (u <= 0 ? a : u >= 1 ? b : { at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: unit(mix3(a.up, b.up, u)), wide: mix(a.wide, b.wide, u) })

/** Over his shoulder at the three on their platform: he on the left, they in the middle, nothing under the streamer's face. */
export function juryEye(w: World, s: State): Eye | null {
  const me = juryOf(s)
  if (!me) return null
  const c = s.ride as Car
  const him = s.fall ? s.fall.him.at : heart(c)
  // Until they are there one looks where they will be.
  const flat = unit([me.to[0] - him[0], 0, me.to[2] - him[2]])
  const right: V3 = [-flat[2], 0, flat[0]]
  const back = s.fall ? 5.4 : 7.6
  let at = add(add([him[0], Math.max(F + 0.6, him[1]) + (s.fall ? 1.6 : 2.6), him[2]], flat, -back), right, s.fall ? 3.2 : 5.8)
  // With the rim at his back there is less room: from higher up then.
  const wall = w.solid.ray(add(him, [0, 1, 0]), at)
  if (wall) at = add(add(him, sub(wall.at, him), 0.7), [0, 2, 0])
  const g = w.solid.under(at[0], at[1] + 3, at[2])
  if (g && at[1] < g.y + 0.9) at = [at[0], g.y + 0.9, at[2]]
  const aim = add(add([me.to[0], F + 1.6, me.to[2]], right, s.fall ? -0.9 : -2), flat, -1)
  return { at, aim, up: [0, 1, 0], wide: 0.95 }
}

/** After him alone: close behind, a little to his right, so that one sees his cheek, where he goes, and the three who look at him. */
function flyEye(r: Evening, w: World, s: State): Eye {
  const { at: him, v } = s.fall!.him
  const ahead: V3 = [Math.cos(r.look), 0, -Math.sin(r.look)], right: V3 = [-ahead[2], 0, ahead[0]]
  const high = clamp((him[1] - F - 3) / 10)
  let at = add(add(add(him, ahead, -(5.4 + high * 1.2)), right, 2.7), [0, 1, 0], 1.3 + high * 1.1 - clamp(v[1] / 20, -0.6, 0.6))
  const g = w.solid.under(at[0], at[1] + 2.5, at[2])
  if (g && at[1] < g.y + 0.8) at = [at[0], g.y + 0.8, at[2]]
  return { at, aim: add(add(add(him, ahead, 6), right, 1.9), [0, 1, 0], -0.2 - high * 2), up: [0, 1, 0], wide: 0.95 }
}

/** Behind the car on its deck, and all of the sky. */
export function titleEye(s: State, age: number): Eye {
  const at = heart(s.ride as Car)
  const slow = Math.sin(age * 0.008)
  return { at: [at[0] - 11.5, at[1] + 2.3, at[2] + 4.6 + slow * 0.5], aim: [TITLE.x, TITLE.y - 1.2, TITLE.z + 0.6], up: [0, 1, 0], wide: 0.92 }
}

export function eye(r: Evening, s: State, w: World, own: Eye): Eye {
  if (r.phase === 'title') return titleEye(s, r.age)
  // It has been left where it was, and only turns its head; and a car as big as that has an eye of its own.
  if (has(s, 'cameraStuck') || has(s, 'hugeCar')) return own
  let out = own
  // The letters go, the car goes, the eye goes after it.
  if (r.phase === 'play' && !r.round && r.t < 55) out = between(titleEye(s, r.age), own, ease(r.t / 55))
  // Down the slide the deck is in the way: over its edge then.
  const c = s.ride as Car
  if (!s.fall && c.at[0] > DECK.x1 && c.at[0] < DOWN.x1 + 6 && c.at[2] < DECK.z1 && c.at[2] > DECK.z0) {
    const u = ease(clamp((c.at[0] - DECK.x1) / 4)) * ease(clamp((DOWN.x1 + 6 - c.at[0]) / 6))
    out = { ...out, at: add(out.at, [2.6 * u, 2.2 * u, 0]) }
  }
  if (r.out > 0 && s.fall) out = between(out, flyEye(r, w, s), ease(r.out))
  if (r.near > 0) {
    const j = juryEye(w, s)
    if (j) out = between(out, j, ease(clamp(r.near)))
  }
  return r.phase === 'won' ? wonEye(r, s, out) : out
}

/** After the car, up and up, until it is gone; then back down to those who look after it. */
function wonEye(r: Evening, s: State, from: Eye): Eye {
  const c = s.ride as Car
  const high = c.at[1] - F
  const u = ease(clamp((high - 5) / 12)) * (1 - ease(clamp((r.t - GONE - 40) / 36)))
  return { ...from, aim: mix3(from.aim, [mix(from.aim[0], c.at[0], 0.8), Math.min(c.at[1], F + 44), mix(from.aim[2], c.at[2], 0.8)], u) }
}
