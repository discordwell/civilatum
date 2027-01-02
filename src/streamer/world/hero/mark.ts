import { smooth } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { bodiesNear, type Near } from '../ride/bodies'
import { groundAt } from '../ride/ground'
import { DRIVE, DT, jumpWeighs } from '../ride/tuning'
import { skinAt } from '../ride/water'
import { gravity } from '../ride/wheel'
import type { State, V3, Wheel, World } from '../types'

/**
 * Where he will come down: his own shadow. As he takes off it runs out from under him to that point and waits for him there, smaller and darker the nearer he is. Round it the lamp somebody holds for him lights the ground, so one sees it on dark tarmac and at night
 * too (draw/below.ts). It had been a white ring, "from another game" (an art director, 2026-12-31).
 * `form`: he on his wheel, he alone, or a car; `high`: metres up to him; `much`: how much of it there is, 0 to 1.
 */
export interface Below { at: V3; n: V3; yaw: number; form: 'rides' | 'alone' | 'car'; high: number; much: number }

/** Ticks in the air from which on it comes, and in which it is all there: over a bump there is only the dark under his wheel (draw/light.ts `touch`). */
const FROM = 5, COMES = 12
/** Lower than this he is as good as down, and has the dark under his wheel. */
const DOWN = 0.7
/** Ticks in which it runs ahead; and it does so only for the last so many seconds of a long flight, coming out from under him within half of one. */
const RUNS = 14, SOON = 1.7
/** So many ticks of his way it goes through at the most, and every so many it looks whether he is down. */
const TICKS = 110, LOOKS = 2

// The ride starts a jump with a few ticks of air already on the clock to prevent a second takeoff: how long he has been up there is told by the jump itself, from its first tick on.
function timeAloft(s: State): number {
  if (s.foot && s.act && ['fly', 'sail', 'dive'].includes(s.act.kind)) return s.tick - s.act.tick
  if (s.fall) return s.tick < s.fall.still ? s.tick - s.fall.tick : 0
  const { air } = s.ride
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const { kind, tick } = s.moments[i]!
    if (s.tick - tick >= air) break
    if (kind === 'jump' || kind === 'boing' || kind === 'ringUp' || kind === 'off') return s.tick - tick
  }
  return air
}

/** Where his way through the air ends, and in how many seconds; null: not soon, or he falls or drives and one cannot tell. */
function ends(s: State, w: World, near: readonly Near[]): { at: V3; n: V3; left: number } | null {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.foot || s.held) return null
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  let [[x, y, z], vy, v, was] = [r.at, r.vy, r.v, r.at[1]]
  // As the ride has it (ride/leap.ts `inAir`): tick by tick, for on the way he weighs now more and now less.
  for (let i = 1; i <= TICKS; i++) {
    vy -= gravity(s) * (r.leapt ? jumpWeighs(vy) : 1) * (s.carry?.light ?? 1) * DT
    if (s.carry) vy = Math.max(vy, -s.carry.falls)
    if (s.input.drive > 0 && v < DRIVE.air) v += DRIVE.push * s.input.drive * DT
    ;[x, y, z] = [x + (c * v - n * r.side) * DT, y + vy * DT, z + (n * v + c * r.side) * DT]
    if (vy > 0 || i % LOOKS) continue
    const under = groundAt(w, near, x, was + 0.3, z), sea = skinAt(w, s, x, z)
    was = y
    if (sea !== null && sea >= y && !(under && under.y > sea)) return { at: [x, sea, z], n: [0, 1, 0], left: i * DT }
    if (under && under.y >= y) return { at: [x, under.y, z], n: under.n, left: i * DT }
  }
  return null
}

/** On the alp it does not wait until he is in the air: as his cheese rolls over the end of a board there is nothing below its middle any more, and in a picture of that it stood over a step of air without a shadow (the ramp of the yard: two
 * art directors, 2027-01-01). So far back the board may end, in radii; and over so many metres of nothing all of it is there. */
const ENDS = { back: 0.7, looks: 7, deep: 1.2 } as const
/** How much of it there is because of that, 0 to 1; from his jumps it stays away, for they have their own time. */
export function offTheEnd({ solid }: Pick<World, 'solid'>, r: Pick<Wheel, 'at' | 'yaw' | 'v' | 'air' | 'leapt' | 'radius'>, level: number | null): number {
  const [x, y, z] = r.at, deep = level === null ? 0 : clamp((y - level - DOWN) / ENDS.deep)
  if (!deep || r.leapt) return 0
  if (r.air) return deep
  const way = Math.sign(r.v) || 1
  for (let i = 1; i <= ENDS.looks; i++) {
    const back = (i / ENDS.looks) * ENDS.back * r.radius * way
    if ((solid.under(x - Math.cos(r.yaw) * back, y + 0.5, z + Math.sin(r.yaw) * back)?.y ?? -Infinity) > y - 0.3) return deep * (i / ENDS.looks)
  }
  return 0
}

/** Also on a wave, on somebody who moves, on a bridge, on the far side of a gap; null while he is down, or over nothing at all. */
export function landing(s: State, w: World): Below | null {
  const r = s.ride, f = s.fall, air = timeAloft(s)
  const rolls = !!w.map.level && r.kind === 'wheel' && !f && !s.foot && !r.wet
  if ((air <= FROM && !rolls) || s.hang || s.rail) return null
  const near = bodiesNear(w, s), [x, y, z] = s.foot?.o ?? f?.him.at ?? r.at, floor = groundAt(w, near, x, y, z), water = skinAt(w, s, x, z)
  const sea = water !== null && water < y && (!floor || water > floor.y), level = sea ? water : floor?.y ?? null
  const form = r.kind === 'car' && !f ? 'car' : f || s.foot ? 'alone' : 'rides', yaw = r.yaw, much = Math.max(clamp((air - FROM) / COMES), rolls ? offTheEnd(w, r, level) : 0)
  if (!much) return null
  const end = ends(s, w, near), ahead = end ? smooth((air - FROM) / RUNS) * clamp((SOON - end.left) / 0.5) : 0
  if (end && ahead > 0) {
    // On its way there it lies on whatever is between; over a gap it is on the far side at once.
    const px = x + (end.at[0] - x) * ahead, pz = z + (end.at[2] - z) * ahead, on = ahead < 1 ? groundAt(w, near, px, Math.max(y, end.at[1]) + 0.6, pz) : null
    const at: V3 = on && Math.abs(on.y - end.at[1]) < 1.5 ? [px, on.y, pz] : end.at, high = Math.max(0, y - at[1])
    return { at, n: on && at !== end.at ? on.n : end.n, yaw, form, high, much: much * clamp(Math.max(high / DOWN, end.left / 0.12)) }
  }
  if (level === null) return null
  const high = y - level
  return high < 0.05 ? null : { at: [x, level, z], n: sea ? [0, 1, 0] : floor!.n, yaw, form, high, much: much * clamp(high / DOWN) }
}
