import type { Car, Input, State, World } from '../../types'
import { along } from './course'
import { CUPS, LAPS, pinned, trackFor } from './cups'
import { lineAt, planOf, steer, type Plan } from './driver'
import { FIELD, follow, newDuck } from './field'
import type { Who } from './ducks'
import type { Field, Rally } from './state'
import { kick, stepTip } from './tip'
import { CARS } from '../../ride/cars'

// The race: who starts where, laps and gates, who is in front, and when it is over.

/** The squares on the grid: metres behind the gate, and to the right of the middle. His is the fifth, number 7's the sixth. */
export const GRID = [[4, -3], [4, 3], [12, -3], [12, 3], [20, 3], [20, -3], [28, 3]] as const
const FIRST: readonly Who[] = ['one', 'tub', 'shoe', 'trolley', 'cabinet']
const HIS = 4
const LAST = 6

export function begin(s: State, w: World, level: number): Rally {
  const t = trackFor(w), [back, off] = GRID[HIS]
  s.cast[FIELD] = { ducks: FIRST.map((who, i) => newDuck(w, who, -GRID[i < 4 ? i : LAST][0], GRID[i < 4 ? i : LAST][1])) } satisfies Field
  return { level, cup: level % CUPS.length, t: 0, go: 0, s: t.long - back, off, gone: -back, laps: 0, gate: 0, time: 0, place: 5, done: 0, cork: null, out: {}, flew: 0 }
}

const GO = 240

export function step(r: Rally, s: State, w: World): void {
  const t = trackFor(w), ducks = (s.cast[FIELD] as Field).ducks
  r.t++
  if (!r.go) {
    if (r.t >= GO) r.go = s.tick
    return
  }
  if (!r.done) r.time++
  stepTip(r, s, w)
  if (s.ride.kind === 'car') {
    kick(s.ride, r.s, t)
    if (r.flew && !s.ride.air && s.tick > r.flew + 40) r.flew = 0
  }
  const was = r.gone
  follow(t, r, s.ride.at)
  // The gates in their order, and then the line.
  if (r.gate < t.gates.length && over(was, r.gone, r.laps * t.long + t.gates[r.gate])) r.gate++
  if (r.gate === t.gates.length && over(was, r.gone, (r.laps + 1) * t.long)) {
    r.laps++
    r.gate = 0
    if (r.laps === LAPS && !r.done) r.done = s.tick
  }
  for (const d of ducks) if (!d.done && d.gone >= LAPS * t.long) d.done = s.tick
  r.place = 1 + ducks.filter((d) => (r.done || d.done ? (d.done || Infinity) < (r.done || Infinity) : d.gone > r.gone)).length
}
/** Past that point by now. Whoever cut a corner is still past it. */
const over = (was: number, now: number, at: number) => now >= at && was < at + 40

export function keys(r: Rally, input: Input): Input {
  return r.go ? input : { ...input, drive: 0, lean: 0, jump: false }
}

// ---- the autopilot

const mine = new WeakMap<object, Plan>()
export function bot(r: Rally, s: State, w: World): Input {
  const t = trackFor(w), car = s.ride as Car, k = CARS[car.model]
  if (!mine.has(t)) mine.set(t, planOf(t, { top: 30, left: 15, right: 15, brake: 14, line: 0.9 }, pinned(t)))
  const p = mine.get(t)!
  return steer(t, car, k, r.s, (at) => lineAt(t, p, at), along(t, p.fast, r.s))
}
