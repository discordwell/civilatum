import type { State, V3 } from '../types'
import type { Stand, Way } from './eye'
import { topOfAll } from './frame'
import type { Sight } from './sight'
import { clamp, follows } from './tuning'

// How the eye stands where the map says `level` (MapDef.level: the alp). On the island it is low and looks up at him. Here it is as high as his eyes, whatever the ground does, and looks down a little: so the horizon stays where it is,
// two fifths from the top, his head stands on it, and one sees how far one can see ("the lens looks at the floor", an art director, 2027-01-01). And nothing stands between the two: it looks for a clear view of a box round him, and goes
// nearer, up or round him for it, whichever is least (`clearing`). What is not solid, and what it cannot get round, the painter leaves out (`between` in draw/shade.ts).
//
// ride/eye.ts asks; nothing here is asked by the rules.

/** Where it stands for each way he can be (STANDS in eye.ts, which is the island's). `up` is over his heart: his eyes are a metre over that. */
export const LEVEL: Record<'rolls' | Way, Required<Stand>> = {
  rolls: { back: 7.3, up: 0.95, wide: 1.05, round: 0.1, over: 0, left: 0.24, leans: 0.33, tilt: 0.07, looks: 0.115 },
  waits: { back: 7.1, up: 0.9, wide: 1, round: 0.22, over: 0, left: 0.24, leans: 0.33, tilt: 0.07, looks: 0.105 },
  fast: { back: 7.6, up: 0.95, wide: 1.14, round: 0.12, over: 0, left: 0.22, leans: 0.33, tilt: 0.07, looks: 0.115 },
  /** Off the ground there is more over him. */
  flies: { back: 7.6, up: 0.8, wide: 1.12, round: 0, over: 0, left: 0.16, leans: 0, tilt: 0, looks: 0.065 },
  backs: { back: 8.2, up: 2.4, wide: 1.14, round: -0.1, over: 0, left: 0.1, leans: 0.33, tilt: 0.06, looks: 0.19 },
  topples: { back: 4.9, up: 0.35, wide: 1.06, round: 0.38, over: 0, left: 0.24, leans: 0.33, tilt: 0.07, looks: 0.075 },
}
/** Parts of the picture's height: he with his wheel, and nought over his head but what sits there. */
export const LEVEL_FRAME = { least: 0.44, most: 0.52 } as const
/** It looks down by so much, in radians: as a rule (Stand.down), at the least and at the most. */
export const DOWN = { least: 0.05, most: 0.244 } as const
/** With him it leans by no more than this: four degrees. */
export const LEVEL_LEANS = 0.07
/** And never turns faster than this, in radians a second: 110 degrees. */
export const TURNS = 1.92

/** Where it goes for a clear view: round him, in radians; up, in metres; and nearer, as a part of the way. */
export interface Clearing { turn: number; rise: number; near: number }
const ROUND = [0, 0.15, -0.15, 0.3, -0.3, 0.44, -0.44] as const, UP = [0, 0.8, 1.7] as const, NEAR = [1, 0.84, 0.68, 0.54, 0.42] as const
/** What a whole one of each costs, and what is better than that. Half as near is worth it only when the others do not do. */
const COSTS = { turn: 1.5, rise: 0.42, near: 1.9 } as const
const cost = ({ turn, rise, near }: Clearing): number => Math.abs(turn) * COSTS.turn + rise * COSTS.rise + (1 - near) * COSTS.near
const WAYS: readonly Clearing[] = UP.flatMap((rise) => NEAR.flatMap((near) => ROUND.map((turn) => ({ turn, rise, near })))).sort((a, b) => cost(a) - cost(b))
/** So many of them it looks at in one look; from where it is it goes on to them in the next. */
const LOOKS = 26
/** The box round him: 1.3 times as wide and as high as he is. What is nearer to him than that does not stand before him but beside him. */
const BOX = { wide: 0.86, over: 0.3, low: 0.55, room: 1.15 } as const
/** Seconds ahead for which a view has to be clear; and for which its first one has to be before it goes back there. */
const SOON = [0, 0.3] as const, HOME = [0, 0.25, 0.5, 0.85] as const
/** It is there in a quarter of a second, and back in four fifths: how hard it is drawn (follows, tuning.ts); and it goes round him no faster than this. */
const THERE = 15, BACK = 4.6, FAST = { turn: 1.5, rise: 7, near: 3.4 } as const

/** In a fall it stays where it is: as far from him as this, in metres, two wheels and a half; so high over the grass, half a wheel; and it turns after him no faster than that, in radians a second. His face stands in the air for so many ticks, from so
 * many after he has gone over. */
export const FALLS = { near: 5, over: 1, turns: 1.05 } as const, FACE = { from: 19, stays: 18, drifts: 0.12 } as const

export interface Clear { now: Clearing; to: Clearing; v: Clearing; /** Where in WAYS it goes on looking. */ next: number; best: { way: Clearing; hid: number } | null; /** How much of him is behind something where it is going, 0 to 1, and for how many ticks. */ hid: number; since: number }
const FREE: Clearing = { turn: 0, rise: 0, near: 1 }
export const unclouded = (): Clear => ({ now: { ...FREE }, to: FREE, v: { turn: 0, rise: 0, near: 0 }, next: 0, best: null, hid: 0, since: 0 })

/** How much of the box round him is behind something, seen from `eye`, 0 to 1. His feet count for less: a kerb may stand before them. `by`: so far on he will be. */
export function hides(s: State, see: Sight, eye: V3, by: V3, enough = 1): number {
  const foot = s.ride.at, top = topOfAll(s), high = (top[1] - foot[1]) + BOX.over, x = foot[0] + by[0], y = foot[1] + by[1], z = foot[2] + by[2], far = Math.hypot(eye[0] - x, eye[2] - z) || 1, rx = (eye[2] - z) / far, rz = -(eye[0] - x) / far
  let [hid, all] = [0, 0]
  for (const [up, much] of [[0.72, 1], [0.97, 1], [0.44, 1], [0, 0.35]] as const) for (const side of [0, 1, -1]) {
    all += much
    const p: V3 = [x + rx * side * BOX.wide, y + (up ? high * up : BOX.low), z + rz * side * BOX.wide], l = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])
    if (see(eye, p) * l < l - BOX.room) hid += much
    if (hid / 10.05 > enough) return 1
  }
  return hid / all
}

/**
 * A look for a clear view. `at` says where the eye would be for a way, so many seconds on, and `by` where he will be then. It stays where it is as long as it sees all of him there, and goes back when it would see him from where it likes to be for a while.
 */
export function clears(c: Clear, s: State, see: Sight, at: (way: Clearing, t: number) => V3, by: (t: number) => V3, inside: (p: V3) => boolean): void {
  const hid = (way: Clearing, times: readonly number[], enough = 1): number => {
    let most = inside(at(way, 0)) ? 1 : 0
    for (const t of times) { if (most >= enough) break; most = Math.max(most, hides(s, see, at(way, t), by(t), enough)) }
    return most
  }
  const home = c.to === FREE
  if (!home && hid(FREE, HOME, 0.01) === 0) return void Object.assign(c, { to: FREE, hid: 0, next: 0, best: null })
  const here = hid(c.to, SOON)
  c.hid = here
  if (here < 0.02) return void Object.assign(c, { next: 0, best: null })
  // The least of them that is clear; and where none is, the one from which one sees most of him.
  for (let n = 0; n < LOOKS && c.next < WAYS.length; n++) {
    const way = WAYS[c.next++]!, k = hid(way, SOON, c.best ? Math.min(1, c.best.hid) : 1)
    if (k < 0.02) return void Object.assign(c, { to: way, hid: 0, next: 0, best: null })
    if (!c.best || k + cost(way) * 0.12 < c.best.hid) c.best = { way, hid: k + cost(way) * 0.12 }
  }
  if (c.next < WAYS.length) return
  if (c.best && c.best.hid < here - 0.1) Object.assign(c, { to: c.best.way, hid: c.best.hid })
  Object.assign(c, { next: 0, best: null })
}

/** And it goes there. */
export function goesClear(c: Clear, dt: number): void {
  const hard = cost(c.to) < cost(c.now) - 0.02 ? BACK : THERE
  for (const k of ['turn', 'rise', 'near'] as const) {
    const [to, v] = follows(c.now[k], c.v[k], c.to[k], hard, dt), most = FAST[k] * dt, step = clamp(to - c.now[k], -most, most)
    c.now[k] += step
    c.v[k] = Math.abs(to - c.now[k]) > 1e-9 && step === to - c.now[k] ? v : clamp(v, -FAST[k], FAST[k])
  }
}
