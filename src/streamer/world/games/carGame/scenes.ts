import { wrap } from '../../../roll/math'
import { newCar } from '../../ride/car'
import { say } from '../../ride/moments'
import type { Car, State } from '../../types'
import { FLATS, lies, sway, topple, type Flats } from './flats'
import { FLIGHT, HITS, type Runner } from './flight'
import { GREENS, standing, type Greens } from './green'
import { LANE, laneAt, LANES, onPlate, PLATE, turnOf } from './lanes'
import { quiet, utter } from './mouth'
import { planOf, type Plan } from './plan'
import { TALL } from './rooms'
import { DT, enter, going, type Rules } from './state'
import type { Prey } from './sun'

// The moments in which nobody is at the wheel: the tall house, a HOLE, the edge of the plate, the SUN, the night, the end. Each is
// one function that is asked once a tick while it is his scene.

export const praise = (r: Rules): string => `YOU WIN\n(${r.time * DT < planOf(r.round).good ? 'definitely' : 'probably'})`

/** The tall house: a nudge, a creak, and all of it comes down on him. He is in the doorway. */
export const HOUSE = { stops: 60, creaks: 74, goes: 104, down: 188, looks: 240, over: 330, sunset: 250 }
export function house(r: Rules, s: State, c: Car, plan: Plan): void {
  const { lane, flat } = plan.tall!
  const l = LANES[lane]!, t = s.tick - r.since
  const [u, w] = l.uw(c.at)
  // He has both paws up; the car knows by itself where it has to stand.
  const left = TALL.stop - u, { v, yaw, way } = going(s)
  c.v = way * (left > 0.3 ? Math.max(3, Math.min(v, Math.sqrt(2 * 13 * left) + 0.4)) : v * 0.6)
  c.side *= 0.8
  c.yaw = wrap(c.yaw + wrap(l.yaw - yaw) * 0.09)
  const now = (s.cast[FLATS] as Flats).now[flat]!
  // It moves over a little, so that he is where its door is.
  if (t > HOUSE.stops - 30 && now[3] === 0) now[2] += (Math.max(-3.4, Math.min(3.4, w)) - now[2]) * 0.07
  if (t === HOUSE.creaks) {
    sway(s, flat, 1.5)
    utter(r.mouth, s, 'creak', 0.6)
  }
  if (t === HOUSE.goes) {
    topple(s, plan.flats, flat, 1, 0.35)
    utter(r.mouth, s, 'whistle', 0.8)
  }
  if (t > HOUSE.goes && lies(s, flat) && t < HOUSE.looks) quiet(r.mouth, s)
  // While he still looks to the left and to the right, the SUN sets off.
  if (t >= (plan.sun ? HOUSE.sunset : HOUSE.over)) done(r, s, plan)
}

// ---- HOLE

const HOLE = { goes: 20, falls: 68, over: 92 }
export function holes(r: Rules, s: State, c: Car, plan: Plan): void {
  if (s.fall) return
  const in_ = plan.holes.findIndex(({ at, r: wide }) => Math.hypot(at[0] - c.at[0], at[2] - c.at[2]) < wide * 0.78)
  if (in_ < 0) {
    const old = plan.holes[r.hole]
    if (old && Math.hypot(old.at[0] - c.at[0], old.at[2] - c.at[2]) > old.r + 2.5) r.hole = -1
    return
  }
  if (in_ === r.hole || c.at[1] > PLATE.top + 0.35) return
  r.hole = in_
  enter(r, s, 'hole')
  utter(r.mouth, s, 'hush', 0, 1, HOLE.goes)
  say(s, 'hole', 3, c.at)
}
/** Nothing is there. He does it all himself. */
export function fallen(r: Rules, s: State, c: Car): void {
  const t = s.tick - r.since
  Object.assign(c, { v: c.v * 0.55, side: c.side * 0.55, drift: 0, push: 0 })
  if (t === HOLE.goes) utter(r.mouth, s, 'hole', 1)
  if (t === HOLE.falls) utter(r.mouth, s, 'pff', 0.7)
  if (t >= HOLE.over) enter(r, s, 'drive')
}

// ---- over the edge

const OFF = { hangs: 38, sky: 60, high: 16, near: 1, slow: 3, clings: 40 }
export function edge(r: Rules, s: State, c: Car): void {
  if (onPlate(c.at, 5) && !c.air && !s.fall && s.tick % 10 === 0) {
    const l = LANES[laneAt(c.at[2])]!
    const [u, w] = l.uw(c.at)
    const flight = !!planOf(r.round).flight, n = flight ? r.greens : standing(s), missed = LANES[n]!
    // Once the way is open he comes down with his nose towards it.
    const open = n > l.n && l.n < 2 && u > 70
    // One he has driven past: he comes down before that one, or he would look for it in the wrong lane for ever.
    r.spot = !flight && n < l.n ? { at: missed.at(Math.max(6, missed.uw((s.cast[GREENS] as Greens).all[n]!.at)[0] - 24), 0), yaw: missed.yaw }
      : { at: l.at(Math.max(6, Math.min(LANE.long - 14, u)), w * 0.6), yaw: open ? l.yaw - turnOf(l.n) * 1.4 : l.yaw }
  }
  // Two wheels over nothing and hardly any way on him: he would lie there for seconds and go over after all.
  r.clings = !s.fall && !c.air && Math.abs(c.v) < OFF.slow && !onPlate(c.at, OFF.near) ? r.clings + 1 : 0
  if (s.fall || (onPlate(c.at, -0.8) && r.clings < OFF.clings)) return
  Object.assign(r, { clings: 0, lost: r.lost + 1 })
  enter(r, s, 'off')
  utter(r.mouth, s, 'hang', 0)
  say(s, 'off', 4, c.at)
}
/** He hangs there until he has seen it. Then he drops, and comes down out of the sky. */
export function over(r: Rules, s: State, c: Car): void {
  const t = s.tick - r.since
  if (t < OFF.hangs) {
    c.at = [c.at[0] + c.v * Math.cos(c.yaw) * DT * 0.3, Math.max(c.at[1], PLATE.top) + Math.sin(t * 0.5) * 0.01, c.at[2] - c.v * Math.sin(c.yaw) * DT * 0.3]
    Object.assign(c, { v: c.v * 0.86, side: 0, vy: 0, pitch: c.pitch * 0.8, roll: c.roll * 0.8, spin: [0, 0, 0], air: 1 })
    return
  }
  if (t === OFF.hangs) utter(r.mouth, s, 'fall', 1)
  if (t < OFF.sky) {
    c.vy = Math.min(c.vy, -(t - OFF.hangs) * 1.6)
    return
  }
  const { at, yaw } = r.spot
  s.ride = { ...newCar(c.model, { at: [at[0], at[1] + OFF.high, at[2]], yaw: going(s).way < 0 ? wrap(yaw + Math.PI) : yaw }), vy: -14, air: 30, bug: c.bug }
  s.safe = { at, yaw }
  r.drops = true
  enter(r, s, 'drive')
}
/** Down from there he lands as cardboard does: a small hop, and that was it. */
export function lands(r: Rules, s: State, c: Car): void {
  if (c.vy > 4) c.vy = 4
  if (!c.air && s.tick - r.since > 70) r.drops = false
}

// ---- the SUN

/** What it has to know of him (sun.ts). */
export function hunted(s: State): Prey {
  const r = s.game as Rules | null
  if (!r) return { open: false, runs: true, way: 1, busy: false, hunted: false, won: false, off: null }
  return {
    open: r.scene === 'drive' && !s.fall && s.tick - r.since > 40 && s.tick - r.tada > 60,
    // Whoever lifts his foot for a moment, or pushes against a wall, is no easy prey yet.
    runs: s.input.drive > 0 || going(s).v > 3, way: going(s).way,
    busy: r.scene === 'house', hunted: r.scene === 'drive' || r.scene === 'flat', won: r.scene === 'dusk' || r.scene === 'won', off: r.began === null ? null : s.tick - r.began,
  }
}
/** It has got him. He is as flat as paper; then he pops up. */
export function flatten(r: Rules, s: State): void {
  enter(r, s, 'flat')
  utter(r.mouth, s, 'splat', 1)
}
const FLAT = 62
export function paper(r: Rules, s: State, c: Car): void {
  const t = s.tick - r.since
  Object.assign(c, { v: c.v * 0.6, side: 0 })
  c.bug.flat = t < FLAT ? Math.min(1, t / 4) : 0
  if (t < FLAT) return
  c.vy = 6.5
  c.dent = 1
  utter(r.mouth, s, 'pop', 1)
  enter(r, s, 'drive')
}
/** It rolls past him, slowly, and over the edge. It gets dark, and he makes his own light. */
export const LIGHTS = { on: 60, over: 164 }
export function dusk(r: Rules, s: State, c: Car): void {
  c.v *= 0.93
  if (r.dark === null) return
  const t = s.tick - r.dark
  s.night = Math.min(1, t / 50)
  if (t === LIGHTS.on) utter(r.mouth, s, 'plink', 0.9)
  if (t === LIGHTS.over) win(r, s)
}
/** The last green thing has fainted. If he has just come down on it out of the air, he first gets back into his car. */
export function done(r: Rules, s: State, plan: Plan): void {
  if (s.fall) {
    if (r.scene !== 'lands') enter(r, s, 'lands')
  } else if (plan.sun) enter(r, s, 'dusk')
  else win(r, s)
}

// ---- the green car

/** It has been rammed. The third time it faints, and he looks whether it is all right. */
export function rammed(r: Rules, s: State, hits: number): void {
  r.greens = hits
  utter(r.mouth, s, 'bonk', 1)
  say(s, 'green', 3 + Number(hits === HITS), s.ride.at, 1, `${hits}`)
  if (hits === HITS) enter(r, s, 'sorry')
}
const SORRY = { stirs: 96, over: 136 }
export function sorry(r: Rules, s: State, c: Car): void {
  const t = s.tick - r.since
  c.v *= 0.9
  if (t > 26 && t < SORRY.stirs) quiet(r.mouth, s)
  const out = (s.cast[FLIGHT] as Runner | undefined)?.out
  if (t === SORRY.stirs && out) {
    // It is.
    out.squashV = -14
    r.tada = s.tick
    utter(r.mouth, s, 'tada', 1)
  }
  if (t === SORRY.over) win(r, s)
}

// ---- the end of a round

function win(r: Rules, s: State): void {
  enter(r, s, 'won')
  const t = r.time * DT, old = r.best[r.round]
  r.best[r.round] = Math.round(Math.min(old ?? Infinity, t) * 100) / 100
  utter(r.mouth, s, 'fanfare', 1)
  say(s, 'won', 5, s.ride.at, t)
}
/** Every flat that still stands falls over, the nearest first. */
export function cheer(r: Rules, s: State, c: Car, plan: Plan): void {
  const t = s.tick - r.since
  c.v *= 0.93
  // The lamp that is turned on him takes some of the night away.
  if (s.night) s.night = Math.max(0.42, s.night - 0.02)
  plan.flats.forEach((f, i) => {
    if (f.hangs) return
    const d = Math.hypot(f.at[0] - c.at[0], f.at[2] - c.at[2])
    if (t === Math.round(26 + d * 1.7)) topple(s, plan.flats, i, (i * 7) % 3 ? -1 : 1, 0.7)
  })
}

