import { CANVAS, courseOf, floor, sectionAt } from './course'
import { along as line, mix, wrap } from './math'
import { dice, dt, record } from './state'
import { bowl, clear, judge } from './things'
import { T } from './tuning'
import type { Arc, Catcher, Course, Fall, FallKind, Section, Spot, State } from './types'

// Falling is the show. Every arc is worked out when it begins, in the Heap's own space: he hangs there a moment, comes down
// on something that throws him up again, sits on the way lower down, and the cheese comes after him and takes him along.

const catchers: Record<Section['id'], Catcher> = {
  grey: 'void', plate: 'floor', trail: 'ox', road: 'tyres', ramps: 'spring', family: 'mattress', storm: 'umbrella',
  tower: 'grandma',
}
const spot = (c: Course, x: number, z: number, y: number): Spot => [c.shape.bearing(x), c.shape.rad(x) + z, y]

/** A throw under gravity `g` that goes `over` metres above the higher of its two ends. */
function toss(t0: number, from: Spot, to: Spot, over: number, g: number): Arc {
  const top = Math.max(from[2], to[2]) + over
  const time = Math.sqrt((2 * (top - from[2])) / g) + Math.sqrt((2 * (top - to[2])) / g)
  return { t0, t1: t0 + time, from, to, rise: (g * time * time) / 8 }
}
const stay = (t0: number, t1: number, at: Spot, to = at, rise = 0): Arc => ({ t0, t1, from: at, to, rise })

/** Where something thrown along these is after `t` seconds; `i` says on which of them, `u` how far along it. */
export function along(arcs: readonly Arc[], t: number) {
  let i = 0
  while (i < arcs.length - 1 && t >= arcs[i].t1) i++
  const { t0, t1, from, to, rise } = arcs[i]
  const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0 || 1)))
  return { turn: mix(from[0], to[0], u), out: mix(from[1], to[1], u), up: mix(from[2], to[2], u) + 4 * rise * u * (1 - u), i, u }
}

/** The cheese comes down this far behind him, on whatever is there. */
const BEHIND = 2.4
const lies = (c: Course, x: number) => c.things.reduce((y, t) =>
  t.kind === 'car' && x > t.x && x < t.x + t.long ? floor(c, x) + line(t.tops!, x - t.x) : y, floor(c, Math.max(0, x)))
/** The nearest place to `to` where one can stand up in peace: not at an edge, nor on a car. Who has crossed a gap has
 * crossed it, and so has his cheese. */
function rest(c: Course, from: number, to: number) {
  const room = BEHIND + 1.1
  let x = Math.max(0, to)
  for (const g of c.gaps) if (x > g.from - 6.5 && x < g.to + room) x = from > g.to ? g.to + room : g.from - 8
  for (const t of c.things) {
    if (t.kind !== 'car' && t.kind !== 'bar' && t.kind !== 'wagon') continue
    const end = t.x + t.long
    if (x > t.x - 2.5 && x < end + 1.6) x = from > end + 0.5 && t.kind !== 'wagon' ? end + 1.6 : t.x - 3.2
  }
  return Math.max(0, x)
}

/** Off he goes. */
export function begin(s: State, kind: FallKind, wanted?: Catcher) {
  const c = courseOf(s)
  const side = Math.sign(s.lean || s.z || 1) as 1 | -1
  const here = sectionAt(c, s.x)
  const gap = wanted !== undefined
  const by: Catcher = kind === 'drop' ? 'car' : kind !== 'slip' ? 'canvas'
    : side < 0 && !gap && here.id !== 'plate' && here.id !== 'grey' && here.id !== 'tower' ? 'junk' : wanted ?? catchers[here.id]
  const far = kind === 'drop' ? T.drop : T.well
  const to = by === 'floor' ? s.x : kind === 'up' ? T.well
    : rest(c, s.x, kind === 'slip' ? s.x - T.slip.back - dice(s) * T.slip.more : s.x - s.feel.cost * (s.x - far))
  const onHead = kind !== 'up' && by !== 'floor' && dice(s) < 1 / 3
  const f: Fall = { kind, by, side, onHead, from: s.x, to, time: 0, last: 0, hang: 0, hit: 0, seat: 0, scoop: 0, drop: 0, deep: 0,
    mouse: [], wheel: [] }
  plan(c, s, f)
  s.fall = f
  if (kind !== 'up') {
    s.falls.push({ tick: s.tick, kind, by, from: f.from, to, drop: f.drop, deep: f.deep })
    record(s, 'fall', kind === 'slip' ? 2 : kind === 'drop' || s.x < 160 ? 4 : 5, f.deep / 24)
    judge(s, true)
    s.hat = false
  }
  s.speed = s.vy = s.charge = s.air = 0
  s.peril = s.jumping = s.boost = false
  s.wait = s.gust = null
}

/**
 * Seconds that a fall lasts, and in them that he hangs there first, sits, and takes to get on again. The rest he flies, and
 * gravity is made to fit. The well lasts longer the deeper it goes.
 */
const CLOCK = {
  floor: { lasts: 1.2, hang: 0.14, sits: 0.12, rolls: 0.2 },
  void: { lasts: 1.9, hang: 0.14, sits: 0.24, rolls: 0.2 },
  slip: { lasts: 1.7, hang: 0.14, sits: 0.24, rolls: 0.2 },
  drop: { lasts: 2.5, hang: 0.24, sits: 0.34, rolls: 0.26 },
  well: { lasts: [[6, 2.6], [13, 3.4], [21, 4.8]], hang: 0.24, sits: 0.34, rolls: 0.26 },
} as const

/** The arcs of each kind. The mouse's end where he sits, the wheel's where it has him on it. */
function plan(c: Course, s: State, f: Fall) {
  const at = spot(c, f.from, s.z, s.height)
  const down = floor(c, f.to)
  const edge = f.side * sectionAt(c, f.from).wide
  // The Heap's turns lie over each other: the same bearing, some whole turns on.
  const near = (p: Spot): Spot => [at[0] + wrap(p[0] - at[0]), p[1], p[2]]
  const end = near(spot(c, f.to, 0, down))
  f.drop = Math.max(0, s.height - down)
  if (f.kind === 'up') {
    // One throw, the mouse on his wheel.
    const up = toss(0, at, end, 3, T.gravity)
    f.seat = f.scoop = up.t1
    f.last = f.seat + 0.05
    f.mouse = f.wheel = [up, stay(f.seat, f.last, end)]
    return
  }
  const hung: Spot = [at[0], at[1], at[2] + 0.25]
  let low: Spot
  let over = 1.5
  switch (f.by) {
    case 'floor':
      low = spot(c, f.from + 0.3, s.z - f.side * 0.6, s.height)
      over = 0.7
      break
    case 'void':
      low = [at[0], at[1] + 1.5, at[2] - 9]
      break
    case 'junk':
      low = spot(c, f.from - 0.4, edge - 0.5, s.height + 0.9)
      over = 0.8
      break
    case 'car':
      low = near(spot(c, 89.4, -0.5, floor(c, 89.4) + 1.95))
      over = 1.4
      break
    case 'canvas':
      low = near(spot(c, 61.8, 0, floor(c, 61.8) + CANVAS))
      over = 2
      break
    default:
      low = spot(c, f.from + 0.8, f.side * (sectionAt(c, f.from).wide + 1.7), s.height - 2.9)
  }
  f.deep = Math.max(0, s.height - low[2])
  const { lasts, hang, sits, rolls } = CLOCK[f.by === 'floor' || f.by === 'void' ? f.by : f.kind]
  // Out of the world he is gone for a blink, and falls in from above.
  const gone = f.by === 'void' ? 0.08 : 0
  const throws = (g: number) => {
    const off = toss(hang, hung, low, f.by === 'floor' || f.by === 'junk' ? 0.5 : 0, g)
    return [off, gone ? toss(off.t1 + gone, [end[0], end[1], end[2] + 8], end, 0, g) : toss(off.t1, low, end, over, g)]
  }
  const flies = (typeof lasts === 'number' ? lasts : line(lasts, f.deep)) - hang - gone - sits - rolls
  const g = ((throws(1)[1].t1 - hang - gone) / flies) ** 2
  const [off, back] = throws(g)
  f.hang = hang
  f.hit = off.t1
  f.seat = back.t1
  f.scoop = f.seat + sits
  f.last = f.scoop + rolls
  f.mouse = [stay(0, hang, at, hung), off, back, stay(f.seat, f.last, end)]
  f.wheel = wheels(c, f, at, low, end, near, g)
}

/** The cheese comes after him: over the edge a little later, off the same thing, down behind him, and in under him. */
function wheels(c: Course, f: Fall, at: Spot, low: Spot, end: Spot, near: (p: Spot) => Spot, g: number): Arc[] {
  const behind = near(spot(c, f.to - BEHIND, 0, lies(c, f.to - BEHIND)))
  if (f.by === 'floor') return [toss(0.05, at, behind, 0.4, g), stay(f.scoop, f.last, behind, end)]
  const aside: Spot = [low[0] - 0.09, low[1] + 0.5, low[2]]
  const first = f.by === 'junk' ? toss(0.1, at, aside, 0.3, g) : toss(0.05, at, aside, 0.2, g)
  const late = Math.max(first.t1, f.hit)
  if (f.by === 'void') return [first, fit(f.hit + 0.1, f.seat + 0.1, [behind[0], behind[1], behind[2] + 8], behind, g),
    stay(f.scoop, f.last, behind, end)]
  // On his helmet, or just past it; then it lies where he will be.
  const head: Spot = [end[0], end[1], end[2] + 1.3]
  const second = fit(late, f.seat + 0.1, aside, f.onHead ? head : behind, g)
  return [first, second, ...(f.onHead ? [stay(f.seat + 0.1, f.scoop, head, behind, 0.5)] : []), stay(f.scoop, f.last, behind, end)]
}
/** A throw that has to be there at t1. */
const fit = (t0: number, t1: number, from: Spot, to: Spot, g: number): Arc =>
  ({ t0, t1, from, to, rise: (g * (t1 - t0) ** 2) / 8 })

/** One tick of it. */
export function falling(s: State) {
  const f = s.fall!
  const before = f.time
  f.time += dt
  const at = along(f.mouse, f.time)
  s.height = at.up
  if (before < f.hit && f.time >= f.hit) {
    record(s, f.by === 'canvas' ? 'boing' : f.by === 'car' ? 'honk' : f.by === 'junk' ? 'bonk' : 'land', 1, 1)
    courseOf(s).things.forEach((t, i) => {
      if (t.kind === f.by) s.things[i].hit = s.tick
    })
  }
  if (before < f.seat && f.time >= f.seat) bowl(s, f.to - BEHIND - 1.5, f.to + 1.5)
  if (f.time < f.last) return
  if (f.onHead || f.deep > 10) s.dents++
  s.fall = null
  s.x = f.to
  s.z = s.lean = s.omega = 0
  s.height = floor(courseOf(s), f.to)
  s.on = -1
  s.speed = f.by === 'floor' ? 1.2 : 2.2
  s.landed = s.reset = s.tick
  s.angle = s.x + T.phase
  clear(s)
}
