import { add, dot, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease, TAU, wrap } from '../../../roll/math'
import { lens } from '../../land/lens'
import { edge, F } from '../../places/flips/plan'
import { CARS, frameOf, heart } from '../../ride/cars'
import type { Car, Eye, State, V3, World } from '../../types'
import { clear, inPipe, juryOf, rowFrom, type Jury } from './jury'

// Over his shoulder at the three on their platform: he on the left, they in the middle, nothing under the streamer's face. And where they have
// to stand for that: they go where one sees all three from there, and if that is in the half pipe or up over a wall, then there.

/** A narrow window has to see as much to the sides as a wide one, and he stands nearer to its middle. */
export const wider = (wide: number, shape: number): number => 2 * Math.atan(Math.tan(wide / 2) * clamp(1.5 / shape, 1, 1.5))
export const aside = (shape: number): number => clamp(shape / 1.6, 0.5, 1)

/** His empty car flies along beside him: never between him and the eye. Away from it, to the side on which one is already. */
export function past(s: State, at: V3, him: V3): V3 {
  const c = heart(s.ride as Car), way = sub(him, at), long = Math.hypot(...way) || 1
  const u = clamp((dot(sub(c, at), way) / long + 1) / long, -0.4, 0.75)
  const off = sub(add(at, way, u), c), near = Math.hypot(...off)
  const k = ease(clamp((6 - near) / 3.4)) * clamp((1.1 - Math.max(0, u)) * 1.8)
  // Up in any case, and never on towards him, through the car.
  return k ? add(at, unit([off[0], Math.abs(off[1]) + 1.2, off[2]]), (6.6 - near) * 1.15 * k) : at
}

/** Half of what his car takes up: along it, upwards, across it. */
const BODY: V3 = [2.4, 1.2, 1.8]
/** It lies or stands between the eye and him, and not only right beside him. */
export function carBetween(s: State, a: V3, b: V3): boolean {
  const f = frameOf(s.ride as Car), o = heart(s.ride as Car), d = sub(b, a)
  let [from, to] = [0, 1 - 0.9 / Math.max(1, Math.hypot(...d))]
  for (const [i, axis] of [f.x, f.y, f.z].entries()) {
    const at = dot(sub(a, o), axis), by = dot(d, axis) || 1e-9
    const [u, v] = [(-BODY[i]! - at) / by, (BODY[i]! - at) / by]
    from = Math.max(from, Math.min(u, v))
    to = Math.min(to, Math.max(u, v))
  }
  return from < to
}

/** So far round him it looks for a free place, in radians. */
const ROUND = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75]

/** They stand at `to`, and what they hold up ends `top` metres over it. `round`: so far round him, where there is room. */
function over(w: World, s: State, him: V3, to: V3, top: number, shape: number, round: number | null): { eye: Eye; round: number } {
  const flat = unit([to[0] - him[0], 0, to[2] - him[2]]), right: V3 = [-flat[2], 0, flat[0]]
  const back = s.fall ? 5.4 : 7.6
  const o: V3 = [him[0], Math.max(F + 0.6, him[1]) + (s.fall ? 1.6 : 2.6), him[2]], beside = s.fall ? 3.2 * aside(shape) : 7.4 * Math.max(0.85, aside(shape))
  // With a wall at his back it goes round him, to where there is none: then he and they are side by side.
  const at_ = (a: number): V3 => {
    const [c1, s1] = [Math.cos(a), Math.sin(a)], [x, z] = [-back * flat[0] + beside * right[0], -back * flat[2] + beside * right[2]]
    return add(o, [x * c1 - z * s1, 0, x * s1 + z * c1])
  }
  const head = add(him, [0, 1, 0])
  const free = (a: number): boolean => !w.solid.ray(head, at_(a))
  // Asked once, when they come: where his car does not hide him. After that it stays there, whatever the car does.
  const turn = round === null ? (ROUND.find((a) => free(a) && !(s.fall && carBetween(s, at_(a), head))) ?? ROUND.find(free)) : [round, ...ROUND].find(free)
  let at = at_(turn ?? 0)
  const wall = turn === undefined && w.solid.ray(head, at)
  if (wall) at = add(add(him, sub(wall.at, him), 0.7), [0, 2, 0])
  const g = w.solid.under(at[0], at[1] + 3, at[2])
  if (g && at[1] < g.y + 0.9) at = [at[0], g.y + 0.9, at[2]]
  // Clear of his car, if it has come to lie there.
  if (s.fall) at = mix3(past(s, at, him), at, ease(clamp((s.tick - s.fall.up) / 24)))
  let aim: V3 = add(add([to[0], to[1] - 0.1, to[2]], right, (s.fall ? -0.9 : -2) * aside(shape)), flat, -1)
  if (turn) aim = mix3(aim, [him[0], Math.max(F, him[1] - 1) + 1.2, him[2]], 0.5 * ease(Math.abs(turn) / 1.6))
  // What they hold up stays under the words at the top of the picture, and he over its lower edge: if both will not do, a little of each.
  const steep = (p: V3) => Math.atan2(p[1] - at[1], Math.hypot(p[0] - at[0], p[2] - at[2]))
  const more = clamp(steep(add(to, [0, 1, 0], top)) - steep(aim) - 0.23, 0, 0.3), less = clamp(steep(aim) + more - steep(him) - 0.4, 0, 0.3)
  if (more || less) aim = [aim[0], at[1] + Math.tan(steep(aim) + more - less) * Math.hypot(aim[0] - at[0], aim[2] - at[2]), aim[2]]
  return { eye: { at, aim, up: [0, 1, 0], wide: wider(0.95, shape) }, round: turn ?? 0 }
}

/** `seat`: his belt has taken him along, and the eye stays where he sat, with those who look after him. Until they are there one looks where they will be. */
export function juryEye(w: World, s: State, st: Stand | null, seat: number | null = null, shape = 1.78): Eye | null {
  const me = juryOf(s)
  if (!me) return null
  const at = s.fall ? s.fall.him.at : heart(s.ride as Car)
  const top = Math.min(6, me.at[1] - me.to[1]) + 1.7 + 2 * Math.max(...me.ducks.map((d) => d.up))
  return over(w, s, seat === null ? at : [at[0], seat, at[2]], me.to, top, shape, st && st.round).eye
}

/** Where they have placed themselves: which way from him, how far, and how much higher than he; in the half pipe with him or not; and how far round him the eye is. `tick`: they still do. */
export interface Stand { yaw: number; far: number; up: number; inside: boolean; round: number; tick: number }

/** The middle of their platform there, for him at `at`. */
export function placed(s: State, { yaw, up, inside }: Pick<Stand, 'yaw' | 'up' | 'inside'>, at: V3, far: number): V3 {
  const [x, z] = clear(at[0] + Math.cos(yaw) * far, at[2] - Math.sin(yaw) * far, inside)
  return [x, Math.max(F, at[1] - (s.fall ? 0.7 : CARS.stunt.heavy + 0.2)) + 1.7 + up, z]
}

const FAR = [9.4, 13], UP = [0, 3.6, 7, 10.5], WAYS = 16
/** Of the three paddles, their faces and him: what one sees, and all of it. */
const ALL = 12
/** The best place for them: as near as they can to the side on which they are already, but above all one sees them there. `letters`: what lies about,
 * as high as a house. They do not want one of those behind them. */
export function stand(w: World, s: State, me: Jury, at: V3, letters: readonly V3[]): Stand {
  const now = Math.atan2(at[2] - me.at[2], me.at[0] - at[0]), car = heart(s.ride as Car)
  const near = (x: number, z: number) => Math.max(0, 6 - Math.hypot(x - car[0], z - car[2])) * Number(!!s.fall)
  const behind = (ex: number, ez: number, to: V3): number => letters.reduce((n, l) => {
    const far = Math.hypot(l[0] - ex, l[2] - ez), off = Math.abs(wrap(Math.atan2(l[2] - ez, l[0] - ex) - Math.atan2(to[2] - ez, to[0] - ex)))
    return n + (off < 0.3 + 2 / far ? (far < Math.hypot(to[0] - ex, to[2] - ez) + 2 ? 3 : far < 50 ? 0.9 : 0.2) : 0)
  }, 0)
  const all: { is: Pick<Stand, 'yaw' | 'far' | 'up' | 'inside'>; to: V3; costs: number }[] = []
  const add_ = (yaw: number, far: number, up: number, inside: boolean) => {
    const is = { yaw, far, up, inside }, to = placed(s, is, at, far)
    const [x, z] = [Math.cos(yaw), -Math.sin(yaw)], moved = Math.hypot(at[0] + x * far - to[0], at[2] + z * far - to[2]), off = Math.hypot(to[0] - at[0], to[2] - at[2])
    const [ex, ez] = [at[0] - x * 5.4 - z * 3.2, at[2] - z * 5.4 + x * 3.2]
    all.push({ is, to, costs: Math.abs(wrap(yaw - now)) + (inside ? 0 : moved * 0.5) + (far - 9.4) * 0.15 + up * 0.25 + near(ex, ez) * 0.6 + near(to[0], to[2]) * 0.4 + (edge(ex, ez) > -0.5 ? 1.5 : 0) + Math.max(0, 7 - off) * 2 + behind(ex, ez, to) })
  }
  for (const far of FAR) for (const up of UP) for (let i = 0; i < WAYS; i++) add_(now + (i / WAYS) * TAU, far, up, false)
  if (inPipe(at[0], at[2])) for (const yaw of [0, Math.PI]) for (const far of FAR) add_(yaw, far, 0, true)
  all.sort((a, b) => a.costs - b.costs)
  let best: Stand | null = null, most = -Infinity
  for (const { is, to, costs } of all) {
    const { eye, round } = over(w, s, at, to, 3.7, 1.78, null)
    const sees = seen(w, s, eye, at, to), whole = sees === ALL, worth = whole ? Infinity : sees - costs * 0.3
    if (worth > most) [best, most] = [{ ...is, yaw: wrap(is.yaw), round, tick: s.tick }, worth]
    if (whole) break
  }
  return best!
}

/** How much of them one sees from there, and of him. */
function seen(w: World, s: State, eye: Eye, him: V3, to: V3): number {
  const shot = lens(eye, 178, 100), row = rowFrom(to, him), car = heart(s.ride as Car), head: V3 = s.fall ? him : add(car, [0, CARS.stunt.seat[1] + 0.3 - CARS.stunt.heavy, 0])
  // Not outside, not under the streamer's face, not behind something.
  const shown = (p: V3): boolean => {
    const q = shot.see(p)
    return !!q && q.x > 3 && q.x < 174 && q.y > 3 && q.y < 97 && !(q.x > 138 && q.y > 52) && !w.solid.ray(eye.at, p)
  }
  const free = (p: V3): boolean => {
    if (!shown(p)) return false
    // Nor behind his car, or his own head in it.
    const way = sub(p, eye.at), long = Math.hypot(...way)
    return [[car, 2] as const, [head, 1.1] as const].every(([it, r]) => {
      const on = dot(sub(it, eye.at), way) / long
      return on < 0 || on > long || Math.hypot(...sub(add(eye.at, way, on / long), it)) > r
    })
  }
  const his: V3 = s.fall ? add(him, [0, 0.5, 0]) : head
  let n = 3 * Number(shown(his) && !(s.fall && carBetween(s, eye.at, his)))
  for (const k of [-1, 0, 1]) n += 2 * Number(free(add(add(to, row, k * 2.62 - 0.66), [0, 3.28, 0]))) + Number(free(add(add(to, row, k * 2.62), [0, 1.7, 0])))
  return n
}
