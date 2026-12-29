import { clamp, mix } from '../../../roll/math'
import { inGiant } from '../../places/rally/giant'
import { JETTY } from '../../places/rally/jetty'
import { GRID } from '../../places/rally/marks'
import { CARS } from '../../ride/cars'
import { say } from '../../ride/moments'
import type { Car, Input, State, World } from '../../types'
import { stepBugs } from './bugs'
import { stepCare } from './care'
import { along, gap } from './course'
import { CUPS, LAPS, pinned, SHORT, trackFor, type Track } from './cups'
import { lineAt, planOf, steer, type Plan } from './driver'
import { WHO, type Who } from './ducks'
import { END, since, stepEnd } from './end'
import { FIELD, follow, newDuck } from './field'
import { byJetty, holeOf } from './jetty'
import { stepSeven } from './seven'
import { GO, stepStart } from './start'
import type { Field, Rally } from './state'
import { draw, kick, lead, stepTip } from './tip'
import { puddles } from './weather'
import { crossing } from './zebra'

// The race: who starts where, laps and gates, who is in front, and when it is over.

/** What he takes from one playtest to the next: his best time in each cup, in ticks, and whether the golden cone was his. */
export interface Records { best: number[]; gold: boolean[] }
export const recordsOf = (kept: unknown): Records => {
  const k = kept as Partial<Records> | undefined
  return { best: Array.isArray(k?.best) ? k.best : [], gold: Array.isArray(k?.gold) ? k.gold : [] }
}

/** Who stands where on the grid, from the front: the fifth square is his, the sixth number 7's. */
const SQUARES: readonly (Who | 'him' | 'seven')[] = ['one', 'tub', 'shoe', 'trolley', 'him', 'seven', 'cabinet']

export function begin(s: State, w: World, level: number, kept?: unknown): Rally {
  // Backwards is forwards then: he stands the other way round, face to face with those behind him.
  if (s.bugs.includes('reverseOnly')) s.ride.yaw += Math.PI
  const cup = level % CUPS.length
  s.night = CUPS[cup].dark ? 1 : 0
  const t = trackFor(w), [back, off] = GRID[SQUARES.indexOf('him')]
  s.cast[FIELD] = { ducks: WHO.map((who) => newDuck(w, who, ...GRID[SQUARES.indexOf(who)])) } satisfies Field
  // Nobody mops up the puddles.
  s.slick = puddles(t, cup).map(([x, z, r]) => ({ at: [x, w.solid.under(x, 40, z)?.y ?? 0, z], r, grip: 0.35, till: 1e9 }))
  const records = recordsOf(kept)
  return {
    level, cup, t: 0, go: 0, time: 0, place: 5, done: 0, order: [], paused: false,
    s: t.long + back, off, gone: back, laps: 0, gate: 0, roof: false, plank: -999,
    cork: null, out: {}, flew: 0,
    good: t.long + back, waits: {}, from: back, wrong: false, hop: null, back: '',
    w: false, pressed: 0, flying: false, raw: {}, knows: [level > 0, level > 0],
    spares: 0, moved: 0, cones: 0, coned: 0, seven: { gone: 0, id: '', done: 0 },
    records, best: records.best[cup] ?? 0,
    trees: false, sprung: 0, clouds: [], saw: {},
  }
}

export function step(r: Rally, s: State, w: World): void {
  // Everybody waits behind the cone, and the clock with them.
  if (r.paused) return
  const t = trackFor(w), ducks = (s.cast[FIELD] as Field).ducks
  r.t++
  if (r.t <= GO + 60) stepStart(r, s, w, r.raw)
  if (!r.go) return
  if (!r.done) r.time++
  else if (since(r, s) >= END.cut) return stepEnd(r, s, w)
  stepSeven(r, s, w)
  if (s.bugs.length) stepBugs(r, s, w)
  stepTip(r, s, w)
  if (s.ride.kind === 'car') {
    kick(s.ride, r.s, t)
    if (!r.flew) draw(s.ride, r.s, r.off, t)
    if (r.roof && !r.flew && !s.held && !s.fall && (r.raw.drive ?? 0) > 0 && !s.bugs.includes('reverseOnly')) lead(s.ride, r.s, t)
    if (r.flew && !s.ride.air && s.tick > r.flew + 40) r.flew = 0
  }
  for (; r.moved < s.loose.length; r.moved++) {
    const { at } = s.loose[r.moved]
    if (r.done || Math.hypot(at[0] - s.ride.at[0], at[1] - s.ride.at[1], at[2] - s.ride.at[2]) > 5) continue
    r.cones++
    // One he hits hard comes down on his head, now and then.
    if (r.time > 400 && s.ride.v > 20 && !s.held && !r.flew && r.coned <= 0 && s.tick + r.coned > CONED) {
      r.coned = s.tick
      say(s, 'coned', 3, s.ride.at, 1, 'plop')
    }
  }
  const was = r.gone
  if (!r.hop) whereabouts(r, s, t)
  stepCare(r, s, w)
  r.roof = inGiant(s.fall?.him.at ?? s.ride.at)
  // The gates in their order, and then the line.
  if (r.gate < t.gates.length && over(was, r.gone, r.laps * t.long + t.gates[r.gate])) r.gate++
  // Shuffled, the counter is full after the first of them, and the last one never comes.
  if (s.bugs.includes('gatesShuffled')) r.gate = Math.min(1, r.gate)
  if (r.gate === t.gates.length && over(was, r.gone, (r.laps + 1) * t.long)) {
    r.laps++
    r.gate = 0
    if (r.laps === LAPS && !r.done) r.done = s.tick
  }
  for (const d of ducks) if (!d.done && d.gone >= LAPS * t.long) d.done = s.tick
  if (r.done) stepEnd(r, s, w)
  // In the first cup number 7 is always last.
  const all: { done: number; gone: number }[] = r.cup ? [...ducks, r.seven] : ducks
  r.place = 1 + all.filter((o) => (r.done || o.done ? (o.done || Infinity) < (r.done || Infinity) : o.gone > r.gone)).length
}
/** Where he is on the track. Over the jetty it goes on as if it were the road. */
function whereabouts(r: Rally, s: State, t: Track) {
  const at = s.fall ? s.fall.him.at : s.ride.at, on = byJetty(at)
  if (on !== null && at[1] > 3.2) r.plank = s.tick
  if (on === null || t.less || t.way < 0 || s.tick > r.plank + 300) return void follow(t, r, at)
  const to = SHORT.from + 14 + ((SHORT.to - SHORT.from - 28) * Math.max(0, on)) / (JETTY.long + 3)
  if (Math.abs(gap(t, r.s, to)) > 60) return void follow(t, r, at)
  r.gone += gap(t, r.s, to)
  Object.assign(r, { s: to, off: 0 })
}
/** Ticks from one to the next. */
const CONED = 720

/** Past that point by now. Whoever cut a corner is still past it. */
const over = (was: number, now: number, at: number) => now >= at && was < at + 40

/** Whoever just holds W down is slowed for a bend he would not get round, less in each cup. Whoever slides knows what he does. */
const LIFTS = [1, 0.7, 0.5, 0.3]
const NO_HELP = ['iceRoad', 'reverseOnly', 'wheelsOff']
/** With neither A nor D for so many ticks the car follows the road by itself, with so much of the hands of somebody who can drive; and with more of them each time he had
 * to be set back. Whoever only held W had stood at the first wall and hopped until the evening was over (2026-12-29). */
const HANDS_OFF = { after: 30, share: 0.55, more: 0.2, least: 0.1 }
const LEISURE = { from: 270, over: 150, less: 0.3 }
export function keys(r: Rally, s: State, w: World, input: Input): Input {
  r.raw = input
  r.knows = [r.knows[0] || (input.drive ?? 0) > 0, r.knows[1] || !!input.lean]
  r.free = input.lean ? 0 : (r.free ?? 0) + 1
  if (!r.go) return { ...input, drive: 0, lean: 0, jump: false }
  // Over the line he lets it roll.
  if (r.done) return { drive: s.ride.v > 7 ? -0.5 : 0 }
  const c = s.ride
  if (c.kind !== 'car' || (input.drive ?? 0) <= 0 || c.drift || c.air || NO_HELP.some((id) => s.bugs.includes(id))) return input
  // Whoever lets it go by itself for longer than any straight is long gets there, and at his leisure: W alone had come in second to fourth, and somebody who steered sixth.
  const leisure = 1 - LEISURE.less * clamp((r.free - LEISURE.from) / LEISURE.over)
  const t = trackFor(w), much = c.v / (along(t, planHis(t).fast, r.s) * leisure) - 1.06
  const key = much > 0 ? { ...input, drive: mix(1, -0.8, clamp(much * 7) * LIFTS[r.cup]) } : input
  if (r.free < HANDS_OFF.after) return key
  const { lean } = steer(t, c, CARS[c.model], r.s, () => clamp(r.off, -2.5, 2.5) * 0.5, c.v), share = Math.min(1, HANDS_OFF.share + HANDS_OFF.more * (r.helped ?? 0))
  return Math.abs(lean) < HANDS_OFF.least ? key : { ...key, lean: lean * share * (s.bugs.includes('steerInverted') ? -1 : 1) }
}
/** The fastest he can go round at each point, along the best line. */
const his = new WeakMap<object, Plan>()
function planHis(t: Track): Plan {
  let p = his.get(t)
  if (!p) his.set(t, (p = planOf(t, { top: 31, left: 19, right: 19, brake: 17, line: 0.5 }, pinned(t))))
  return p
}

// ---- the autopilot

const mine = new WeakMap<object, Plan>()
export function bot(r: Rally, s: State, w: World): Input {
  const t = trackFor(w), car = s.ride as Car, k = CARS[car.model]
  if (!mine.has(t)) mine.set(t, planOf(t, { top: 30, left: 15, right: 15, brake: 14, line: 0.9 }, pinned(t)))
  const p = mine.get(t)!
  // What he holds as he flies is no somersault. He leaves with the third cone, nearly.
  if (car.air) return { drive: 1 }
  if (!r.go) return { drive: r.t >= GO - 10 ? 1 : 0 }
  // He waits for Mother, to the right of number 1.
  const left = gap(t, r.s, t.zebra), waits = left > 4 && left < 70 && crossing(s, t)
  const fast = Math.min(along(t, p.fast, r.s), waits ? Math.sqrt(20 * Math.max(0, left - 6)) : 99)
  // Who can only go backwards drives as if his boot were his nose.
  const back = s.bugs.includes('reverseOnly'), as: Car = back ? { ...car, yaw: car.yaw + Math.PI, v: -car.v, side: -car.side } : car
  const keys = steer(t, as, k, r.s, (at) => lineAt(t, p, at), fast)
  if (back) keys.lean *= -1
  // Over the hole in the jetty he hops.
  const on = byJetty(car.at), hole = on === null ? null : holeOf(s)
  if (hole && on! > hole.at - 2 - car.v * 0.3 && on! < hole.at - 1.6) return { ...keys, jump: true }
  if (s.bugs.includes('steerInverted')) keys.lean = -keys.lean!
  // Up the kicker with his foot down.
  return r.s > Math.min(t.tip - 14, t.foot - 4) && r.s < t.lip + 2 ? { ...keys, drive: 1 } : keys
}
