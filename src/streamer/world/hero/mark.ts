import { clamp } from '../../roll/math'
import { bodiesNear } from '../ride/bodies'
import { groundAt } from '../ride/ground'
import { G, jumpWeighs } from '../ride/tuning'
import { skinAt } from '../ride/water'
import type { State, V3, World } from '../types'

/**
 * Where he will come down: his own shadow, on whatever is straight below him, smaller and darker the nearer it is. Round it the lamp somebody holds for him lights the ground, so one sees it on dark tarmac and at night
 * too (draw/below.ts). It had been a white ring, "from another game" (an art director, 2026-12-31).
 * `form`: he on his wheel, he alone, or a car; `high`: metres up to him; `much`: how much of it there is, 0 to 1.
 */
export interface Below { at: V3; n: V3; yaw: number; form: 'rides' | 'alone' | 'car'; high: number; much: number }

/** Ticks in the air from which on it comes, and in which it is all there: over a bump there is only the dark under his wheel (draw/light.ts `touch`). */
const FROM = 8, COMES = 14
/** Lower than this he is as good as down, and has the dark under his wheel; and with so many metres of nothing below him one wants to know where the edge is that he may still reach. */
const DOWN = 0.7, ABYSS = 4
/** Ticks from one look to the next along his way, and how many. */
const STEP = 3, LOOKS = 46

// The ride starts a jump with a few ticks of air already on the clock to prevent a second takeoff.
function timeAloft(s: State): number {
  if (s.foot && s.act && ['fly', 'sail', 'dive'].includes(s.act.kind)) return s.tick - s.act.tick
  if (s.fall) return s.tick < s.fall.still ? s.tick - s.fall.tick : 0
  const { air } = s.ride
  if (air <= 30) return air
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const { kind, tick } = s.moments[i]!
    if (s.tick - tick >= air) break
    if (kind === 'jump' || kind === 'boing' || kind === 'ringUp' || kind === 'off') return s.tick - tick
  }
  return air
}

/** Over an abyss: the ground on which his way through the air ends, if that is not as deep down. And how soon, in seconds. */
function ledge(s: State, w: World, deep: number): { at: V3; n: V3; left: number } | null {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.foot) return null
  const near = bodiesNear(w, s), [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], dt = STEP / 60
  let [[x, y, z], vy] = [r.at, r.vy]
  for (let i = 1; i <= LOOKS; i++) {
    const was = y
    vy -= G * (r.leapt ? jumpWeighs(vy) : 1) * (s.carry?.light ?? 1) * dt
    if (s.carry) vy = Math.max(vy, -s.carry.falls)
    ;[x, y, z] = [x + (c * r.v - n * r.side) * dt, y + vy * dt, z + (n * r.v + c * r.side) * dt]
    if (vy > 0) continue
    const under = groundAt(w, near, x, was + 0.6, z)
    if (under && under.y >= y - 0.05) return under.y > deep + ABYSS / 2 ? { at: [x, under.y, z], n: under.n, left: i * dt } : null
    if (y < deep) return null
  }
  return null
}

/** Straight below him, also over a wave, on somebody who moves, on a bridge; null while he is down, or over nothing at all. */
export function landing(s: State, w: World): Below | null {
  const r = s.ride, f = s.fall, air = timeAloft(s)
  if (air <= FROM || s.hang || s.rail) return null
  const [x, y, z] = s.foot?.o ?? f?.him.at ?? r.at, floor = groundAt(w, bodiesNear(w, s), x, y, z), water = skinAt(w, s, x, z)
  const sea = water !== null && water < y && (!floor || water > floor.y), level = sea ? water : floor?.y ?? null
  const form = r.kind === 'car' && !f ? 'car' : f || s.foot ? 'alone' : 'rides', yaw = r.yaw, much = clamp((air - FROM) / COMES)
  const edge = level === null || y - level > ABYSS ? ledge(s, w, level ?? y - 40) : null
  if (edge) return { at: edge.at, n: edge.n, yaw, form, high: Math.max(0, y - edge.at[1]), much: much * clamp((1.5 - edge.left) / 0.5) }
  if (level === null) return null
  const high = y - level
  return high < 0.05 ? null : { at: [x, level, z], n: sea ? [0, 1, 0] : floor!.n, yaw, form, high, much: much * clamp(high / DOWN) }
}
