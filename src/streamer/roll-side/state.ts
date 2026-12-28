// What everything else asks a run: its dice, where its wheel is, how far the gap has come round, what lies under a point.
import { BREAK_IDS, type BreakId } from './breaks'
import {
  CONES,
  DEEP,
  LONG,
  RIVER,
  SHELVES,
  START,
  alongAt,
  groundAt,
  middleAt,
  placeAt,
  slopeAt,
  solid,
  startOf,
} from './course'
import { FIRST_HELP, WHEEL } from './tuning'
import type { Moment, MomentKind, RollState } from './types'

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)
const TAU = 2 * Math.PI

/** The next number of the run's own dice, 0 to 1 (mulberry32). */
export function rand(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function create(input: { seed: number; breaks?: readonly BreakId[] }): RollState {
  const road = startOf(CONES.shelf)
  return {
    seed: input.seed,
    rng: input.seed | 0,
    tick: 0,
    t: 0,
    breaks: BREAK_IDS.filter((b) => input.breaks?.includes(b)),
    phase: 'ride',
    s: START,
    y: middleAt(START),
    u: 0,
    vy: 0,
    ground: true,
    off: 0,
    turn: 2.2,
    turnV: 0,
    lean: 0,
    leanV: 0,
    worst: 0,
    look: 1,
    held: null,
    grip: null,
    waiting: null,
    aired: 0,
    thunked: 9,
    helped: FIRST_HELP,
    scramble: 0,
    fall: null,
    cones: CONES.at.map((d) => {
      const p = placeAt(road + d)
      return { x: p.x, y: groundAt(road + d), z: p.z, vx: 0, vy: 0, vz: 0, a: 0, va: 0, up: true }
    }),
    height: 0,
    stood: 0,
    best: 0,
    goalAt: null,
    falls: 0,
    fell: 0,
    furthest: 0,
    saves: 0,
    dents: 0,
    thunkJumps: 0,
    jumps: 0,
    moments: [],
  }
}

/** Notes something that happened, where the wheel is. */
export function note(
  s: RollState,
  kind: MomentKind,
  weight: Moment['weight'],
  size = 0,
  at?: { x: number; y: number; z: number },
): void {
  const p = at ?? wheelAt(s)
  s.moments.push({ kind, t: s.t, weight, x: p.x, y: p.y, z: p.z, size })
  if (s.moments.length > 16) s.moments.shift()
}

/** Where the wheel's middle is in the world. */
export function wheelAt(s: RollState): { x: number; y: number; z: number } {
  if (s.fall) return s.fall.wheel
  const p = placeAt(s.s)
  return { x: p.x, y: s.y, z: p.z + s.off }
}

/** The gap from straight down, -pi to pi: 0 is the thunk. Negative while it is still coming. */
export function gapAt(s: RollState): number {
  const slope = s.ground ? slopeAt(s.s) : 0
  const a = (s.turn - slope) % TAU
  const b = a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a
  return s.u < 0 ? -b : b
}
/** Seconds to the next thunk at this speed. */
export function thunkIn(s: RollState): number {
  const g = gapAt(s)
  return (g <= 0 ? -g : TAU - g) / Math.max(0.01, Math.abs(s.u))
}
/** How far the wheel sinks into its gap. */
export function dipAt(s: RollState): number {
  if (!s.ground || s.breaks.includes('cube')) return 0
  const a = Math.abs(gapAt(s))
  return a < WHEEL.gap ? 1 - Math.cos(WHEEL.gap - a) : 0
}

/** Down to `height` from where it last stood. */
export function countFall(s: RollState, height: number, at?: { x: number; y: number; z: number }): void {
  const lost = Math.max(0, s.stood - height)
  s.falls++
  s.fell += lost
  s.furthest = Math.max(s.furthest, lost)
  s.stood = height
  note(s, 'fall', lost > 6 ? 5 : lost > 3.5 ? 4 : lost > 1.5 ? 3 : 2, lost, at)
}

/** The ground under anything that is not on the path: the shelf it is over, back to front. The river counts as its water. */
export function floorUnder(x: number, z: number): number {
  const k = shelfUnder(z)
  const at = alongAt(k, clamp(x, 0, LONG))!
  const y = groundAt(at)
  if (solid(y)) return y
  return k === RIVER.shelf ? RIVER.level : k === 0 ? 0 : floorUnder(x, z + DEEP)
}
/** Half a shelf's depth, to its front edge. */
export const FRONT = 1.35
export const shelfUnder = (z: number): number => clamp(Math.floor((FRONT - z) / DEEP), 0, SHELVES - 1)
