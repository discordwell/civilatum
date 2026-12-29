import { add, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { F } from '../../places/flips/plan'
import { heart } from '../../ride/cars'
import type { Car, Eye, State, V3, World } from '../../types'
import type { Evening } from './evening'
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
  const flat = unit([me.at[0] - him[0], 0, me.at[2] - him[2]])
  const right: V3 = [-flat[2], 0, flat[0]]
  const back = s.fall ? 4.6 : 7.4
  let at = add(add([him[0], Math.max(F + 0.6, him[1]) + (s.fall ? 1.5 : 1.7), him[2]], flat, -back), right, s.fall ? 2.3 : 3.2)
  // With the rim at his back there is less room: from higher up then.
  const wall = w.solid.ray(add(him, [0, 1, 0]), at)
  if (wall) at = add(add(him, sub(wall.at, him), 0.7), [0, 2, 0])
  const g = w.solid.under(at[0], at[1] + 3, at[2])
  if (g && at[1] < g.y + 0.9) at = [at[0], g.y + 0.9, at[2]]
  const aim = add(add([me.at[0], me.at[1] + 1.9, me.at[2]], right, 1.3), flat, -1)
  return { at, aim, up: [0, 1, 0], wide: 0.86 }
}

/** Behind the car on its deck, and all of the sky. */
export function titleEye(s: State, age: number): Eye {
  const at = heart(s.ride as Car)
  const slow = Math.sin(age * 0.008)
  return { at: [at[0] - 11.5, at[1] + 2.3, at[2] + 4.6 + slow * 0.5], aim: [TITLE.x, TITLE.y - 1.2, TITLE.z + 0.6], up: [0, 1, 0], wide: 0.92 }
}

export function eye(r: Evening, s: State, w: World, own: Eye): Eye {
  if (r.phase === 'title') return titleEye(s, r.age)
  let out = own
  // The letters go, the car goes, the eye goes after it.
  if (r.phase === 'play' && !r.round && r.t < 55) out = between(titleEye(s, r.age), own, ease(r.t / 55))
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
  const u = ease(clamp((high - 6) / 14)) * (1 - ease(clamp((r.t - 330) / 40)))
  return { ...from, aim: mix3(from.aim, [mix(from.aim[0], c.at[0], 0.8), Math.min(c.at[1], F + 44), mix(from.aim[2], c.at[2], 0.8)], u) }
}
