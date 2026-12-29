import { add, atIn, FLOATS, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { ease } from '../../../roll/math'
import { car as itself } from '../../hero/car'
import { himself } from '../../land/stage'
import { frameOf, heart } from '../../ride/cars'
import type { Car, Eye, Shot, State, V3, World } from '../../types'

// The bug hugeCar, as this game has it: the car is five times as large, and he is not. He stands on its dashboard, beside a steering
// wheel as high as a house that turns by itself, and drives with his own. It bumps into things as if it were as large as ever.

export const BIG = 5
/** On the dashboard, to the right of the wheel; and from there to the ground under a car of his size with him in it. */
const DASH: V3 = [2.12, 1.81, 0.66], SEAT: V3 = [0.38, -1.82, 0]

export const huge = (s: State): boolean => s.bugs.includes('hugeCar') && s.ride.kind === 'car'
/** The car he would have to sit in, to be where he is. */
export function hisCar(s: State): Car {
  const c = s.ride as Car
  if (!huge(s)) return c
  const f = frameOf(c)
  return { ...c, at: atIn({ ...f, o: atIn(f, DASH.map((v) => v * BIG) as unknown as V3) }, SEAT) }
}
/** His middle, wherever he is. */
export const him = (s: State): V3 => s.fall?.him.at ?? heart(hisCar(s))

export function hero(sink: Sink, s: State, w: World, shot: Shot): void {
  if (!huge(s)) return himself(sink, w, s, shot)
  const from = sink.n, { at } = s.ride
  itself(sink, s, s.ride as Car, shot)
  for (let i = from; i < sink.n; i += FLOATS) for (let k = 0; k < 3; k++) sink.data[i + k] = at[k]! + (sink.data[i + k]! - at[k]!) * BIG
  const ride: Car = { ...hisCar(s), bare: { y: 0, pitch: 0, roll: 0, rim: !s.fall, motor: true } }
  himself(sink, w, { ...s, ride, bugs: s.bugs.filter((b) => b !== 'hugeCar') }, shot)
}

/** From over its boot, so that one sees what a car it is, and him in it; and from the front, once he has won. */
export function hugeEye(s: State, behind: Eye, won: number | null): Eye {
  const [x, , z] = [behind.aim[0] - behind.at[0], 0, behind.aim[2] - behind.at[2]], l = Math.hypot(x, z) || 1
  const f: V3 = [x / l, 0, z / l], right: V3 = [-f[2], 0, f[0]], h = him(s)
  const from = (on: number, aside: number, up: number): V3 => add(add(add(h, f, on), right, aside), [0, 1, 0], up)
  if (won !== null) return { at: from(13, 9 - 3 * ease(won / 200), 6), aim: from(0, 0, 1.6), up: [0, 1, 0], wide: 0.8 }
  return { at: from(-20, 11.5, 9.5), aim: from(5, -1, 0), up: [0, 1, 0], wide: 0.82 }
}
/** What the game draws at him it draws in this frame. */
export const hisFrame = (s: State): Frame => frameOf(hisCar(s))
