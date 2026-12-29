import { add, atIn, turned, within, type Frame } from '../../deadwatch/ending/mesh'
import { clamp, wrap } from '../../roll/math'
import type { Car, CarModel, Spot, V3 } from '../types'

// The five cars as numbers. Everything that makes one feel like another animal is a line in here.

/** Everything that falls in a car's world falls like this. */
export const G = 16
/** The bug hugeCar: it is drawn so much too big, with him in it, and bumps into things as if it were not. */
export const HUGE = 8
/** How far each spring is pressed when it just stands there. */
export const REST = 0.4

export interface CarSpec {
  /** Front left, front right, back left, back right: the middle of each wheel, from the car's foot, as cast/ draws them. */
  wheels: readonly V3[]
  /** The balls its body is made of when it bumps into something: where each is, and how big. */
  hull: readonly (readonly [x: number, y: number, z: number, r: number])[]
  /** The height of its weight, and how unwilling it is to roll, turn and pitch: metres. */
  heavy: number
  lazy: V3
  /** The cheese with him on it weighs 1. */
  mass: number

  /** m/s, and how it gets there: m/s² at a standstill. */
  top: number
  pull: number
  brake: number
  back: number
  /** The metres it turns within: at a walk, and at 20 m/s. */
  bend: readonly [slow: number, fast: number]
  /** How soon the wheel is over, and how soon it goes where it points: per second. The most it can hold sideways: m/s². */
  hands: number
  grip: number
  hold: number
  /** How far its front wheels turn, in radians, to look at. */
  lock: number
  /** A slide: how far its tail is out, in radians, and how tight it goes round at 20 m/s. */
  slide: number
  tight: number

  /** Its springs: how often they swing a second, how soon they stop (1 is at once), and how far they go in all. */
  swing: number
  calm: number
  travel: number
  /** How much it leans out of a bend, and rears and bows: radians per m/s². */
  lean: number
  bow: number
  /** How much of a hit it gives back: off the ground, and off a wall. */
  bounce: number
  spring: number

  /** How high it hops, tapped and held, and how fast it flips and spins in the air: radians a second. */
  hop: readonly [tap: number, held: number]
  flip: number
  twirl: number
  /** Into a wall at so many m/s, and he flies out. */
  crash: number
  /** Where his middle is when he sits in it. */
  seat: V3
}

const four = (front: number, back: number, side: number, y: number): readonly V3[] =>
  [[front, y, -side], [front, y, side], [back, y, -side], [back, y, side]]

export const CARS: Record<CarModel, CarSpec> = {
  // An ox pulls it, so it turns like an ox, and it creaks from side to side long after.
  wagon: {
    wheels: four(2.475, -2.475, 2.086, 1.2),
    hull: [[3.2, 2, -0.9, 1], [3.2, 2, 0.9, 1], [-3.2, 2, -0.9, 1], [-3.2, 2, 0.9, 1], [2.6, 4, 0, 1.1], [-2.6, 4, 0, 1.1]],
    heavy: 1.9, lazy: [2.1, 2.6, 2.7], mass: 6,
    top: 12, pull: 5, brake: 9, back: 2.5, bend: [8.5, 16], hands: 3, grip: 6, hold: 16, lock: 0.75, slide: 0.35, tight: 15,
    swing: 1.15, calm: 0.16, travel: 0.7, lean: 0.022, bow: 0.012, bounce: 0.1, spring: 0.3,
    hop: [0.35, 0.9], flip: 2.6, twirl: 1.6, crash: 99, seat: [2.29, 3.5, 0.66],
  },
  // Light as cardboard: it is off the ground more than on it, and nothing hurts it.
  card: {
    wheels: four(1.994, -1.994, 1.454, 0.674),
    hull: [[1.75, 1.15, -0.65, 0.75], [1.75, 1.15, 0.65, 0.75], [-1.75, 1.15, -0.65, 0.75], [-1.75, 1.15, 0.65, 0.75], [0.6, 2.2, 0, 0.7], [-1, 2.2, 0, 0.7]],
    heavy: 0.9, lazy: [1.15, 1.35, 1.5], mass: 0.8,
    top: 18, pull: 11, brake: 17, back: 7, bend: [4.5, 21], hands: 11, grip: 4.5, hold: 24, lock: 0.6, slide: 0.7, tight: 14,
    swing: 2.1, calm: 0.13, travel: 0.5, lean: 0.011, bow: 0.008, bounce: 0.35, spring: 0.95,
    hop: [0.8, 2.2], flip: 5, twirl: 3.4, crash: 13, seat: [-0.38, 2.45, 0],
  },
  // Goes where it looks, and slides when it is told to.
  racer: {
    wheels: four(1.638, -1.638, 1.286, 0.636),
    hull: [[1.7, 1, -0.7, 0.62], [1.7, 1, 0.7, 0.62], [-1.7, 1, -0.7, 0.62], [-1.7, 1, 0.7, 0.62], [-0.4, 2.1, 0, 0.6]],
    heavy: 0.75, lazy: [1.3, 1.6, 1.7], mass: 4,
    top: 30, pull: 8.05, brake: 24, back: 9, bend: [6.5, 21.2], hands: 10, grip: 9, hold: 34, lock: 0.5, slide: 0.55, tight: 17,
    swing: 1.45, calm: 0.24, travel: 0.6, lean: 0.0085, bow: 0.0065, bounce: 0.12, spring: 0.35,
    hop: [0.5, 1.5], flip: 4.2, twirl: 2.8, crash: 12, seat: [-0.28, 2.6, 0],
  },
  // Four springs with a seat on them.
  stunt: {
    wheels: four(1.786, -1.786, 1.817, 1.053),
    hull: [[1.7, 1.7, -0.7, 0.65], [1.7, 1.7, 0.7, 0.65], [-1.7, 1.7, -0.7, 0.65], [-1.7, 1.7, 0.7, 0.65], [0, 1.7, -0.7, 0.65],
      [0, 1.7, 0.7, 0.65], [-0.5, 2.9, 0, 0.6]],
    heavy: 1.4, lazy: [1.4, 1.5, 1.6], mass: 3.5,
    top: 28, pull: 9.5, brake: 20, back: 9, bend: [6, 24], hands: 9, grip: 7, hold: 28, lock: 0.55, slide: 0.6, tight: 17,
    swing: 1.5, calm: 0.1, travel: 1, lean: 0.013, bow: 0.012, bounce: 0.55, spring: 0.55,
    hop: [1.1, 3.2], flip: 7.4, twirl: 4.6, crash: 12, seat: [-0.17, 3.5, 0],
  },
  // Everything they own is on its roof. It arrives in a bend some time after you do.
  family: {
    wheels: four(2.641, -2.641, 1.768, 0.67),
    hull: [[3.2, 1.3, -0.85, 0.75], [3.2, 1.3, 0.85, 0.75], [-3.2, 1.3, -0.85, 0.75], [-3.2, 1.3, 0.85, 0.75], [0, 1.3, -0.85, 0.75],
      [0, 1.3, 0.85, 0.75], [0.6, 2.9, 0, 0.9], [-1.8, 2.9, 0, 0.9]],
    heavy: 1.25, lazy: [1.75, 2.4, 2.6], mass: 7,
    top: 24, pull: 5.6, brake: 14, back: 6, bend: [9, 27], hands: 5, grip: 4.2, hold: 22, lock: 0.5, slide: 0.65, tight: 21,
    swing: 1.05, calm: 0.14, travel: 0.75, lean: 0.021, bow: 0.013, bounce: 0.15, spring: 0.25,
    hop: [0.4, 1.2], flip: 2.8, twirl: 1.9, crash: 99, seat: [1.04, 3.05, 0.86],
  },
}

/** What the sliders of the car park move, each 1 as it is meant. */
export interface CarFeel { speed: number; pull: number; bend: number; grip: number; slide: number; soft: number; wobble: number; bounce: number; hop: number; flip: number; weight: number }
export const CARFEEL: CarFeel = { speed: 1, pull: 1, bend: 1, grip: 1, slide: 1, soft: 1, wobble: 1, bounce: 1, hop: 1, flip: 1, weight: 1 }

const numbers = (k: CarSpec, f: CarFeel): CarSpec => ({
  ...k, top: k.top * f.speed, pull: k.pull * f.pull, bend: [k.bend[0] * f.bend, k.bend[1] * f.bend], grip: k.grip * f.grip, hold: k.hold * f.grip,
  slide: k.slide * f.slide, swing: k.swing / f.soft, calm: k.calm / f.wobble, lean: k.lean * f.wobble, bow: k.bow * f.wobble, bounce: k.bounce * f.bounce,
  hop: [k.hop[0] * f.hop, k.hop[1] * f.hop], flip: k.flip * f.flip, twirl: k.twirl * f.flip,
})
export const specOf = (c: Car): CarSpec => (c.feel ? numbers(CARS[c.model], c.feel) : CARS[c.model])

/** Somebody else's car: a duck's bathtub drives by the same rules. The state only knows its name, so it has to be there before it drives. */
export function addCar(name: string, spec: CarSpec): CarModel {
  CARS[name as CarModel] = spec
  return name as CarModel
}

export function newCar(model: CarModel, { at, yaw }: Spot): Car {
  return {
    kind: 'car', model, at, yaw, pitch: 0, roll: 0, v: 0, side: 0, vy: 0, spin: [0, 0, 0],
    wheels: [0, 1, 2, 3].map(() => ({ press: REST, turn: 0 })), steer: 0, floor: 'road', air: 0, crouch: 0,
    drift: 0, push: 0, over: 0, held: [0, 0], trick: [0, 0], breath: 1, dent: 0, burst: 0, lost: [], bug: {},
    ...(model === 'wagon' ? { ox: { turn: 0, high: 0, nod: 0 } } : null),
  }
}

/** The body as it stands, foot at the origin: flips, slope and wobble are all in it. */
export const frameOf = (c: Car): Frame => turned(c.at, c.yaw, c.roll, c.pitch)
/** The ground under its four wheels, as its body sees it: what its springs do is not in there. */
export function soleIn(c: Car): Frame {
  const k = CARS[c.model]
  const [fl, fr, bl, br] = c.wheels.map((w) => w.press)
  const [front, , side] = k.wheels[1]
  return turned([0, ((fl + fr + bl + br) / 4 - REST) * k.travel, 0], 0, (-(fr + br - fl - bl) / (4 * side)) * k.travel, (-(bl + br - fl - fr) / (4 * front)) * k.travel)
}
/**
 * Wheel `i` in its place on the ground: x ahead, y up, steered, sprung and turned. The body's own frame has all its wobble,
 * the slope and the crouching in it, so this is all there is to add. `at`: where the middle of it is on the car one draws.
 */
export function wheelAt(c: Car, i: number, f = frameOf(c), [x, y, z] = CARS[c.model].wheels[i]): Frame {
  const k = CARS[c.model]
  return within(f, turned([x, y + (c.wheels[i].press - REST) * k.travel, z], i < 2 ? -c.steer * k.lock : 0, 0, -c.wheels[i].turn))
}
/** Its middle, which goes on smoothly while the rest goes round it. */
export const heart = (c: Car): V3 => atIn(frameOf(c), [0, CARS[c.model].heavy, 0])
export const speedOf = (c: Car): V3 => {
  const f: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)]
  return add(add([0, c.vy, 0], f, c.v), [-f[2], 0, f[0]], c.side)
}

/** The three angles of an attitude. There are two ways to say each: the one nearer to what they were, or, on its wheels, the plain one. */
export function angles(f: Frame, was: { yaw: number; pitch: number; roll: number } | null) {
  const plain = { yaw: Math.atan2(f.z[0], f.z[2]), pitch: Math.atan2(f.x[1], f.y[1]), roll: Math.asin(clamp(-f.z[1], -1, 1)) }
  if (!was) return plain
  const other = { yaw: wrap(plain.yaw + Math.PI), pitch: wrap(plain.pitch + Math.PI), roll: wrap(Math.PI - plain.roll) }
  const off = (a: typeof plain) => Math.abs(wrap(a.yaw - was.yaw)) + Math.abs(wrap(a.pitch - was.pitch)) + Math.abs(wrap(a.roll - was.roll))
  return off(other) < off(plain) ? other : plain
}

/** How many times it has gone round since it left the ground: over, and like a top. Nearly round counts. */
export const turnsOf = (c: Car): [flip: number, twirl: number] => [Math.round(Math.abs(c.trick[0]) / (Math.PI * 2) + 0.12), Math.round(Math.abs(c.trick[1]) / (Math.PI * 2) + 0.12)]
