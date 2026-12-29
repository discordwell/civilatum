import { add, atIn, cross, sub, turned, within, type Frame } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import type { Car, Input, State, V3 } from '../types'
import type { Shover } from './bodies'
import { DT, type Road } from './carbody'
import { CARS, frameOf, soleIn, speedOf } from './cars'
import { say } from './moments'

// The ox in front of the wagon. He swings with its pole, walks on the ground himself, has a body of his own, and has had
// enough of you now and then.

/** The pole turns so far ahead of the wagon's middle, and he stands so far along it. */
export const POLE = { at: 3.075, long: 4.2 }
/** Where his hooves are, a step he takes, how far up and down the pole lets him, and how fast he gets there, m/s. */
const WALK = { front: 1, back: -1.2, step: 0.9, most: 3.6, up: 16, down: 9 }
/** The balls he is made of when he runs into something: his head, his chest, his behind. */
const BALLS: readonly (readonly [x: number, y: number, z: number, r: number])[] = [[1.95, 1.9, 0, 0.85], [0.4, 1.4, 0, 0.95], [-1.05, 1.35, 0, 0.9]]
const BOX = { mid: [0.35, 1.4, 0] as V3, half: [2.35, 1.15, 0.95] as V3 }

/** Where he stands, seen from the wagon's body, and in the world. */
const oxIn = (c: Car, { turn, high, nod } = c.ox!): Frame =>
  within(within(soleIn(c), turned([POLE.at, 0, 0], turn)), turned([POLE.long, high, 0], 0, 0, nod))
export const oxAt = (c: Car): Frame => within(frameOf(c), oxIn(c))

/** The balls as those of a hull. */
export function oxHull(c: Car): (readonly [x: number, y: number, z: number, r: number])[] {
  if (!c.ox) return []
  const f = oxIn(c)
  return BALLS.map(([x, y, z, r]) => [...atIn(f, [x, y, z]), r] as const)
}

/** After the wagon has moved: his hooves find the ground, wherever the pole has him. */
export function walks(c: Car, road: Road): void {
  const o = c.ox
  if (!o) return
  o.turn = -c.steer * CARS.wagon.lock
  const pole = within(within(frameOf(c), soleIn(c)), turned([POLE.at, 0, 0], o.turn)), up = Math.max(0.5, pole.y[1])
  /** How high above the plane the wagon stands on a hoof has to go, measured from where it is now. */
  const over = (x: number): number | null => {
    const now = o.high + x * Math.tan(o.nod), p = atIn(pole, [POLE.long + x, now, 0])
    const y = road.under(p[0], p[1] + WALK.step, p[2])?.y
    return y === undefined ? null : clamp(now + (y - p[1]) / up, -WALK.most, WALK.most)
  }
  const [front, back] = [over(WALK.front), over(WALK.back)]
  // In the air he hangs in front of it, and over an edge from his pole.
  const least = Math.max(front ?? -WALK.most, back ?? -WALK.most)
  const high = c.air ? Math.max(0, least) : ((front ?? least) + (back ?? least)) / 2
  const nod = c.air ? 0 : clamp(Math.atan2((front ?? least) - (back ?? least), WALK.front - WALK.back), -0.8, 0.8)
  o.high += clamp(high - o.high, -WALK.down * DT, WALK.up * DT)
  o.nod += (nod - o.nod) * 0.25
}

/** What he knocks over. */
export function oxShoves(c: Car, pushed: Shover['pushed']): Shover[] {
  if (!c.ox) return []
  const f = oxAt(c), o = atIn(f, BOX.mid)
  // Swung round by the wagon he is faster than it is.
  const v = add(speedOf(c), cross([0, c.spin[1], 0], sub(o, c.at)))
  return [{ shape: 'box', f: { ...f, o }, half: BOX.half, v, turn: c.spin[1], mass: CARS.wagon.mass / 2, pushed }]
}

/** He trots until he has had enough. Then he stands and looks at you. E makes him run, and he remembers it. */
export function breathes(s: State, c: Car, key: Input): Input {
  const fast = Math.abs(c.v) / CARS.wagon.top
  if (c.bug.rests) {
    c.bug.rests--
    c.breath = Math.min(1, c.breath + DT / 3.2)
    return { ...key, drive: Math.abs(c.v) > 0.5 ? -Math.sign(c.v) * 0.6 : 0, jump: false }
  }
  if (key.squeak && !c.bug.hya) {
    c.push = Math.max(c.push, 1.1)
    c.breath -= 0.24
    say(s, 'hya', 2, c.at)
  }
  c.bug.hya = key.squeak ? 1 : 0
  c.breath = Math.min(1, c.breath + (key.drive && fast > 0.5 ? -DT / 17 : DT / 7))
  if (c.breath <= 0) {
    c.breath = 0
    c.bug.rests = 130
    say(s, 'tired', 3, c.at)
  }
  return key
}
