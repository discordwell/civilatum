import { dice } from '../../deadwatch/ending/mesh'
import { clamp, mix, rise as step } from '../land/noise'
import type { V3, Weather } from '../types'
import { lightAt } from './hours'

// What goes before the sun of the alp: one cloud about every ninety seconds of the day. A metre here is six centimetres, so its shade is larger than the whole pasture, and nobody sees a spot on the lawn: an edge comes over the sea of clouds, up over the
// rim and across the meadow, it is cool for a while, and then the light comes back the same way. All of it goes by the tick and the hour, so that a film and a saved game show the same sky twice.
// The sky has the cloud itself (draw/alp/), the block `Alp` the edge (draw/alp/block.ts), and `sunbeam` in draw/shade.ts asks that for every point.

/** Seconds from one to the next on average, how long it is dark under one, metres a second the edge runs, and where the clouds are bound: to the north-east, as an angle from the east over the south. */
const EVERY = 90, LASTS = [8, 15] as const, SPEED = 110, BOUND = -0.95
/** Metres over which the edge itself goes, to each side of it; how far the thin rim of the cloud reaches before that, and how much of the shade it makes. */
export const EDGE = { soft: 27, veil: 240, thin: 0.2 } as const
/** At this height the front is where \`front\` says: that of the yard. */
const LEVEL = 22
/** What of the sun such a cloud takes at the most: a third of it comes through, and with it its warmth. With next to nothing left of it the whole foreground had gone cold and heavy from one second to the next (an art director, 2027-01-01). */
export const DEEP = 0.66

export interface Pass {
  /** The how manieth it is, and how much of it there is: it comes out of nothing and goes into nothing, 0 to 1. */
  nth: number; there: number
  /** Which way it runs over the land, in x and z. */
  way: readonly [x: number, z: number]
  /** How far its front has come along that, in metres past the middle of the pasture, and how much farther it is for each metre up: on the ridge light and shade are there at another moment than in the yard. */
  front: number; rise: number
  /** Metres from its front to its end. */
  long: number
  /** How fast it runs. */
  speed: number
  /** What it takes of the sun, 0 to 1; 0: there is none. */
  deep: number
  /** Where its edge bulges: an angle. */
  seed: number
}

/** How much of a day with clouds in it there is at an hour: none at sunrise, none when the sun goes down, and none at night. */
export const fair = (at: number): number => clamp((at - 0.1) / 0.08) * clamp((0.64 - at) / 0.06)

/** The cloud that is before the sun, was last or will be next. */
export function passing(at: number, seconds: number): Pass {
  const k = Math.floor(seconds / EVERY), roll = (n: number): number => dice(k * 7 + n), middle = (k + mix(0.34, 0.66, roll(1))) * EVERY, lasts = mix(...LASTS, roll(2))
  const a = BOUND + mix(-0.3, 0.3, roll(3)), way = [Math.cos(a), Math.sin(a)] as const, [x, y, z] = lightAt(at).light.sun!
  // It comes out of the far and goes into the far: where one day's cloud ends and the next begins nobody sees any.
  const since = seconds - k * EVERY, there = clamp(since / 6) * clamp((EVERY - since) / 6) * fair(at)
  return {
    nth: k, there, way, front: (seconds - middle + lasts / 2) * SPEED, long: lasts * SPEED, speed: SPEED, deep: DEEP * there, seed: roll(4) * 6.28,
    rise: Math.max(-1.6, Math.min(1.6, (x * way[0] + z * way[1]) / Math.max(y, 0.1))),
  }
}
/** How many metres the front is past a point; less than nothing: it is still to come. */
export const past = (p: Pass, [x, y, z]: V3): number => p.front - x * p.way[0] - z * p.way[1] + p.rise * (y - LEVEL)
/** How much of the sun is gone at a point, 0 to 1: as `sunny_` in draw/alp/block.ts has it, without the bulges. */
export function gone(p: Pass, at: V3): number {
  const q = past(p, at), core = (v: number): number => step(-EDGE.soft, EDGE.soft, v), veil = (v: number): number => step(-EDGE.veil, EDGE.soft, v)
  return p.deep * mix(core(q) * core(p.long - q), veil(q) * veil(p.long - q), EDGE.thin)
}
/** How near the cloud itself is to the sun, seen from a point, 0 to 1: when it stands before it or close by its rim the light comes down beside it in shafts. */
export const nearSun = (p: Pass, eye: V3): number => { const half = p.long / 2; return p.there * (1 - step(half * 0.9, half * 2.1, Math.abs(past(p, eye) - half))) }
/** The front as a plane, for the card: how far it is past a point is `dot(point, xyz) + w`. */
export const planeOf = (p: Pass): [number, number, number, number] => [-p.way[0], p.rise, -p.way[1], p.front - p.rise * LEVEL]

/** What of the light changes everywhere at once while the sun is gone where the eye is: the bright cloud throws its light down too, so the shade is soft and clear and no colder than before, the lens opens a little, and no dust shines. */
export function cooled<T extends Weather & { mood: { film: number; dust: number } }>(sky: T, at: number, seconds: number, eye: V3): T {
  const much = gone(passing(at, seconds), eye)
  if (!much) return sky
  const [r, g, b] = sky.shade, { mood } = sky
  return { ...sky, shade: [r * (1 + 0.16 * much), g * (1 + 0.11 * much), b * (1 + 0.03 * much)], mood: { ...mood, film: mood.film * (1 + 0.16 * much), dust: mood.dust * (1 - 0.85 * much) } }
}
