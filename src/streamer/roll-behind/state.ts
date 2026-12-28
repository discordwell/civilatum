// A run's state at its start, its dice, and how it tells the stream and the picture what happened.
import { CONES } from './course'
import { START, onWay } from './way'
import type { Bug, Moment, RollEvent, RollSetup, RollState } from './types'

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)

/** mulberry32, its state kept in the run. */
export function roll(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0
  let t = s.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function create(input: RollSetup): RollState {
  const p = onWay(START)
  return {
    seed: input.seed, rng: input.seed | 0, t: 0, bugs: [...(input.bugs ?? [])], mode: 'roll', x: p.x, y: p.y, z: p.z,
      yaw: p.yaw, v: 0, vy: 0,
    lean: 0, leanV: 0, turn: Math.PI, shift: 0, face: 1, crouch: 0, strip: 0, s: START, d: 0, stood: p.y, slipped: 0,
      fall: null, danger: 0, help: 0,
    cones: CONES.map(() => ({ t: 0, yaw: 0 })), dents: 0, height: 0, best: 0, goalAt: null, jumps: 0, thunkJumps: 0,
      saves: 0, falls: [],
    moments: [], events: [], eventCount: 0,
  }
}

export const has = (s: RollState, bug: Bug): boolean => s.bugs.includes(bug)

export function tell(s: RollState, kind: RollEvent['kind'], k = 0.5,
  at: { x: number; y: number; z: number } = s): void {
  s.events.push({ n: ++s.eventCount, t: s.t, kind, x: at.x, y: at.y, z: at.z, k: clamp(k, 0, 1) })
  if (s.events.length > 16) s.events.shift()
}
export const moment = (s: RollState, kind: Moment['kind'], weight: number, drop?: number): void => {
  const w = clamp(Math.round(weight), 1, 5) as Moment['weight']
  s.moments.push(drop === undefined ? { t: s.t, kind, weight: w } : { t: s.t, kind, weight: w, drop })
}
