import { add, atIn, box, clamp, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { ease, wrap } from '../../../roll/math'
import { cardWheel } from '../../cast'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Car, type State, type V3 } from '../../types'
import { sides } from './boxes'
import { faint, frameOf, green, newGreen, stepGreen, type Green } from './green'
import { laneAt, LANES, PLATE, turnOf } from './lanes'
import { board, DARK, pen, PEN, stroke, tape } from './paper'
import { FLIGHT_DOOR, type Plan } from './plan'
import { floats, overBridge } from './water'
import { nearest, pointAt, round, routeOf, type Route } from './route'

// Round four: the green thing has a car too. It sits in a box, and somebody is coming.

export const FLIGHT = 'flight'
const DT = 1 / 60
const SPEED = { first: 10.5, more: 0.8, near: 11.5, far: 7, leap: 27 }
/** After a hit it is off like a rabbit, for so many ticks, or until it is so many metres ahead. */
const FLEES = { ticks: 190, lead: 38 }
/** And it gets tired: from so many seconds after a hit on it goes slower and slower, and at last it stands there. So everybody has it in the end. */
const TIRES = { from: 10, over: 26 }
/** Hit so many times it faints, each at so many m/s or more. */
export const HITS = 3
const HARD = 2.6

export interface Runner {
  along: number
  v: number
  hits: number
  /** The tick of the last hit. */
  hit: number
  /** Over to a side, and how fast: it sways like a box on a car. */
  roll: number
  rollV: number
  y: number
  /** It has fainted: then it lies beside its box. */
  out: Green | null
  begun: boolean
  since: number
}

/** Down the first lane, over the bridge, through the door of the tall house, down the east side; and again without the first lane. */
const laid = (plan: Plan): Route => {
  const [a, b, c] = LANES as [typeof LANES[number], typeof LANES[number], typeof LANES[number]]
  const pool = plan.pools[0]
  const first = [a.at(46, 0), a.at(96, 0), a.at(103, 5 * turnOf(0)), a.at(106, 14.5 * turnOf(0))]
  const second = [b.at(4, 0), ...(pool ? pool.bridge.map(([u, w]) => b.at(u, w)) : [b.at(50, 0)]), b.at(96, 0), b.at(103, 5 * turnOf(1)), b.at(106, 14.5 * turnOf(1)), c.at(8, -2)]
  // The houses stand on one side; it takes the other.
  const m = plan.town && plan.flats[plan.town.first + 1]!.at[2] < c.at(0, 0)[2] ? 3.4 : -3.4
  const third = [c.at(16, m), c.at(FLIGHT_DOOR - 14, m), c.at(FLIGHT_DOOR - 3, 0), c.at(FLIGHT_DOOR + 4, 0), c.at(104, 6), c.at(106, 16), c.at(105, 26)]
  return routeOf([...first, ...second, ...third, b.at(4, 0)], first.length)
}
const ways = new WeakMap<Plan, Route>()
export const wayOf = (p: Plan): Route => {
  const w = ways.get(p) ?? laid(p)
  ways.set(p, w)
  return w
}

export const placeOf = (plan: Plan, me: Runner): Frame => {
  const p = pointAt(wayOf(plan), me.along, 4)
  return turned([p.at[0], me.y, p.at[2]], p.yaw, me.roll)
}
/** Metres it is ahead of him, along its way. */
export function lead(plan: Plan, me: Runner, him: V3): number {
  const w = wayOf(plan), his = nearest(w, him)
  const gap = me.along - his
  return gap < 0 && w.loop !== undefined ? gap + w.points.length - w.loop : gap
}

/** `off`: he has set off. `rammed` is told each time, `caught` once. */
export const flightActor = (plan: Plan, off: (s: State) => boolean, rammed: (s: State, hits: number) => void): Actor<Runner> => ({
  id: FLIGHT, at: [PLATE.x, PLATE.top, PLATE.z], wakes: 400, seen: 400,
  begin: () => ({ along: 1, v: 0, hits: 0, hit: -999, roll: 0, rollV: 0, y: PLATE.top, out: null, begun: false, since: 0 }),
  step(me, s, w) {
    const r = wayOf(plan)
    if (me.out) return stepGreen(me.out, s, floats(plan.pools, me.out.at, s.tick))
    const car = s.ride as Car, f = placeOf(plan, me)
    // It has not seen him until his title goes.
    if (!me.begun) {
      if (!off(s)) return
      me.begun = true
      me.since = s.tick
      say(s, 'eek', 3, f.o)
    }
    const ahead = lead(plan, me, s.fall?.him.at ?? car.at)
    const since = s.tick - me.hit
    const flees = since < FLEES.ticks && ahead < FLEES.lead
    const want = flees ? SPEED.leap - (since / FLEES.ticks) * 8 : ahead > 46 ? SPEED.far : ahead < 10 ? SPEED.near + me.hits * SPEED.more : SPEED.first + me.hits * SPEED.more
    // Over the bridge it goes carefully: it cannot swim either. There he has time to come closer. Just rammed it has no time for that.
    const bridge = plan.pools.some((q) => overBridge(q, ...LANES[q.lane]!.uw(f.o)) && LANES[q.lane]!.n === laneAt(f.o[2]))
    const tired = 1 - clamp((s.tick - Math.max(me.hit, me.since)) / 60 / TIRES.over - TIRES.from / TIRES.over)
    me.v += ((bridge && !flees ? Math.min(want, 6.2) : want) * tired - me.v) * 0.07
    const before = pointAt(r, me.along, 4).yaw
    me.along = round(r, me.along + me.v * DT)
    const bend = wrap(pointAt(r, me.along, 4).yaw - before) / DT
    me.rollV += (-me.roll * 90 - me.rollV * 5 + bend * me.v * 0.5) * DT
    me.roll = clamp(me.roll + me.rollV * DT, -0.4, 0.4)
    const ground = w.solid.under(f.o[0], PLATE.top + 2, f.o[2])?.y ?? PLATE.top
    me.y += (Math.max(PLATE.top, ground) - me.y) * 0.3
    // Rammed: from behind or from the side, as long as he comes at it.
    const [dx, dz] = [f.o[0] - car.at[0], f.o[2] - car.at[2]], d = Math.hypot(dx, dz)
    // Once it can go no further it is enough to come by: whoever cannot steer would else drive round it for ever.
    if (since < 150 || s.fall || d > 5.6 + (1 - tired) * 4.5 || Math.abs(car.at[1] - me.y) > 2.4) return
    const [cy, sy] = [Math.cos(car.yaw), Math.sin(car.yaw)]
    const closing = ((car.v * cy + car.side * sy) * dx + (-car.v * sy + car.side * cy) * dz) / (d || 1) - (me.v * (f.x[0] * dx + f.x[2] * dz)) / (d || 1)
    if (closing < HARD * (2 * tired - 1)) return
    me.hits++
    me.hit = s.tick
    me.rollV += 5 * (Math.sin(s.tick) > 0 ? 1 : -1)
    car.v *= 0.72
    car.dent = 1
    say(s, 'bump', 3, f.o, clamp(closing / 14))
    if (me.hits >= HITS) {
      me.out = newGreen(add(f.o, f.z, 0.6), car.yaw)
      faint(s, me.out, Math.atan2(-f.z[2], f.z[0]))
    }
    rammed(s, me.hits)
  },
  heard(me) { if (!me.out) me.rollV += 4 },
  draw(me, sink, s) {
    const f = placeOf(plan, me)
    const since = s.tick - me.hit
    const t = s.tick / 60
    // Behind the box one sees it jump about.
    const over = me.out ? ease(since / 24) * 1.45 : 0
    const g = over ? turned(f.o, Math.atan2(-f.x[2], f.x[0]), over) : f
    carton(sink, g, me)
    if (me.out) return green(sink, frameOf(me.out, s), me.out.squash)
    const hop = Math.abs(Math.sin(t * 9)) * (since < 60 ? 0.9 : 0.16)
    green(sink, turned(atIn(f, [-0.2, 0.95 + hop, 0]), Math.atan2(-f.x[2], f.x[0]) + Math.sin(t * 5) * 0.12, me.roll * 0.6), 0.1 * Math.sin(t * 18), 0.92)
  },
})

/** The box it sits in: four sides, no top, its name on them, and wheels that somebody else has cut out. */
function carton(s: Sink, f: Frame, me: Runner): void {
  const half: V3 = [2.3, 0.72, 1.5], wall = 0.07
  const o = atIn(f, [0, 1.12, 0]), b: Frame = { ...f, o }
  const c = board(7), torn = Math.min(2, me.hits)
  for (const z of [-1, 1]) box(s, { ...b, o: atIn(b, [0, 0, z * half[2]]) }, [half[0], half[1], wall], c, STUFF.card)
  for (const x of [-1, 1]) {
    // The back flap hangs open after the first hit, and is gone after the second.
    if (x < 0 && torn === 2) continue
    const flap = x < 0 && torn === 1 ? turned([0, 0, 0], 0, 0, 0.7) : turned([0, 0, 0], 0)
    const at: Frame = { o: atIn(b, [x * half[0], -half[1], 0]), x: along(b, flap.x), y: along(b, flap.y), z: along(b, flap.z) }
    box(s, { ...at, o: atIn(at, [0, half[1], 0]) }, [wall, half[1], half[2]], c, STUFF.card)
    if (x < 0) pen(s, { o: atIn(at, [-wall, half[1], 0]), x: at.z, y: at.y, z: [-at.x[0], -at.x[1], -at.x[2]] }, 'GREEN CAR', { high: 0.62, wide: 2.7, crowd: true, seed: 4 })
  }
  box(s, { ...b, o: atIn(b, [0, -half[1] + 0.05, 0]) }, [half[0], 0.05, half[2]], DARK, STUFF.card)
  const n = sides(b, [half[0], half[1], half[2] + wall])
  for (const side of [n.left, n.right]) {
    pen(s, side, 'GREEN CAR', { high: 0.78, wide: 4, crowd: true, seed: 9 })
    tape(s, side, 1.9, 0.4, 0.9, 0.24, 0.7)
    if (me.hits) stroke(s, side, [[-2, 0.5], [-1.4, 0.1], [-1.6, -0.2], [-1.1, -0.5]], 0.03, PEN)
  }
  const turn = me.along / 0.67
  for (const x of [-1.5, 1.5]) for (const z of [-1.72, 1.72]) {
    const w = atIn(f, [x, -0.02, z])
    cardWheel(s, z > 0 ? { ...f, o: w } : { o: w, x: [-f.x[0], -f.x[1], -f.x[2]], y: f.y, z: [-f.z[0], -f.z[1], -f.z[2]] }, { turn: z > 0 ? turn : -turn })
  }
}
const along = (f: Frame, v: V3): V3 => {
  const p = atIn(f, v)
  return [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
}
