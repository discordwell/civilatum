import { courseOf } from './course'
import { FEEL, PACE, T } from './tuning'
import type { Bug, CourseId, Feel, Live, MomentKind, Odd, State } from './types'

export const dt = 1 / 60
export const has = (s: State, bug: Bug) => s.bugs.includes(bug)
/** Long before the run began. */
export const NEVER = -1000

/**
 * Below the planned speed the same climb goes by in slow motion, 1 is as planned: what pushes him lasts longer and pushes
 * that much less, a jump floats and comes down where it always does, the suitcases take their time.
 */
export const slow = (s: State) => Math.min(1, s.feel.speed / PACE)
export const gravity = (s: State) => T.gravity * slow(s) ** 2

export function dice(s: State) {
  s.dice = (Math.imul(s.dice, 1664525) + 1013904223) >>> 0
  return s.dice / 4294967296
}
export function record(s: State, kind: MomentKind, weight: number, power = 0) {
  s.moments.push({ kind, weight, tick: s.tick, x: s.x, power })
}

export const still = (gone = false): Live => ({ gone, hit: NEVER, x: 0, y: 0, z: 0, a: 0, vx: 0, vy: 0, vz: 0, va: 0 })

const none = (): Odd => ({
  way: 0, whirl: 0, flat: 0, stood: 0, faint: null, side: 1, nope: NEVER, told: false, moon: false, from: 0, twist: 0,
  over: { on: false, tick: 0 }, inside: { on: false, tick: 0 }, next: 0, flock: [], birds: 1,
})

export interface Begin { seed?: number; bugs?: readonly Bug[]; course?: CourseId; feel?: Feel }
export function create({ seed = 7, bugs = [], course = 'full', feel = FEEL }: Begin = {}): State {
  const c = courseOf({ course, bugs })
  const s: State = {
    course, seed, dice: seed >>> 0, bugs: [...bugs], feel: { ...feel }, tick: 0, clock: 0, menu: null, woke: NEVER,
    x: 0, z: 0, height: 0, speed: 0, vy: 0, angle: T.phase, radius: 1, on: -1,
    lean: 0, omega: 0, peril: false, stale: 0,
    charge: 0, air: 0, jumping: false, boost: false, wait: null, letGo: NEVER,
    turn: 0, gait: 0, dents: 0, hat: false, walking: 0, loose: null, still: 0,
    things: [], gust: null, jury: null, car: null, odd: none(),
    fall: null, falls: [], misses: c.gaps.map(() => 0),
    best: 0, goal: false, goalTick: null, pressed: null, saves: 0, thunkJumps: 0, moments: [],
    landed: NEVER, stopped: NEVER, thud: NEVER, launch: NEVER, save: NEVER, reset: NEVER,
  }
  // Which cones stand is the seed's.
  for (let i = 0; i < 8; i++) dice(s)
  s.things = c.things.map((t) => still(t.kind === 'cone' && dice(s) < 0.4))
  c.things.forEach((t, i) => { if (t.kind === 'cube') s.things[i].x = T.cube.at[0] })
  return s
}
