import { CANVAS, courseOf, floor, sectionAt } from './course'
import { mix, wrap } from './math'
import { dice, dt, record } from './state'
import { clear, judge } from './things'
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

/** The nearest place at or before `to` where one can stand up in peace: not at an edge, nor on a car. */
function rest(c: Course, from: number, to: number) {
  let x = Math.max(0, to)
  for (const g of c.gaps) if (x > g.from - 6.5 && x < g.to + 1) x = from > g.to + 2 ? g.to + 1 : g.from - 8
  for (const t of c.things) {
    if (t.kind !== 'car' && t.kind !== 'bar' && t.kind !== 'wagon') continue
    const end = t.x + t.long
    if (x > t.x - 2.5 && x < end + 0.5) x = from > end + 0.5 && t.kind !== 'wagon' ? end + 0.6 : t.x - 3.2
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
    s.falls.push({ tick: s.tick, kind, from: f.from, to, drop: f.drop })
    record(s, 'fall', kind === 'slip' ? 2 : kind === 'drop' || s.x < 160 ? 4 : 5, f.deep / 24)
    judge(s, true)
    s.hat = false
  }
  s.speed = s.vy = s.charge = s.air = 0
  s.peril = s.jumping = s.boost = false
  s.wait = s.gust = null
}

/** The arcs of each kind. The mouse's end where he sits, the wheel's where it has him on it. */
function plan(c: Course, s: State, f: Fall) {
  const at = spot(c, f.from, s.z, s.height)
  const down = floor(c, f.to)
  const seat = spot(c, f.to, 0, down)
  const edge = f.side * sectionAt(c, f.from).wide
  // The Heap's turns lie over each other: the same bearing, some whole turns on.
  const near = (p: Spot): Spot => [at[0] + wrap(p[0] - at[0]), p[1], p[2]]
  f.hang = f.kind === 'slip' ? 0.14 : f.kind === 'up' ? 0 : 0.24
  const g = f.kind === 'slip' ? 25 : f.kind === 'drop' ? 17 : T.gravity
  const hung: Spot = [at[0], at[1], at[2] + 0.25]
  const path: Arc[] = f.hang ? [stay(0, f.hang, at, hung)] : []
  let low: Spot
  let over = 1.5
  switch (f.by) {
    case 'floor':
      low = spot(c, f.from + 0.3, s.z - f.side * 0.6, s.height)
      over = 0.7
      break
    case 'void':
      low = [at[0], at[1] + 1.5, at[2] - 17]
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
      low = f.kind === 'up' ? at : near(spot(c, 61.8, 0, floor(c, 61.8) + CANVAS))
      over = f.kind === 'up' ? 3 : 2
      break
    default:
      low = spot(c, f.from + 0.8, f.side * (sectionAt(c, f.from).wide + 1.7), s.height - 2.9)
  }
  const top = f.hang ? hung : at
  if (f.kind !== 'up') path.push(toss(f.hang, top, low, f.by === 'floor' || f.by === 'junk' ? 0.5 : 0, g))
  f.hit = path[path.length - 1]?.t1 ?? 0
  const end = near(seat)
  if (f.by === 'void') path.push(toss(f.hit + 0.25, [end[0], end[1], end[2] + 13], end, 0, g))
  else path.push(toss(f.hit, low, end, over, g))
  f.seat = path[path.length - 1].t1
  f.scoop = f.seat + (f.kind === 'up' ? 0 : f.by === 'floor' ? 0.12 : 0.34)
  f.last = f.scoop + (f.kind === 'up' ? 0.05 : 0.26)
  path.push(stay(f.seat, f.last, end))
  f.mouse = path
  f.wheel = wheels(c, f, at, low, end, near, g)
  f.drop = Math.max(0, s.height - down)
  f.deep = Math.max(0, s.height - low[2])
}

/** The cheese comes after him: over the edge a little later, off the same thing, down behind him, and in under him. */
function wheels(c: Course, f: Fall, at: Spot, low: Spot, end: Spot, near: (p: Spot) => Spot, g: number): Arc[] {
  const behind = near(spot(c, f.to - 2.4, 0, floor(c, Math.max(0, f.to - 2.4))))
  if (f.kind === 'up') return [toss(0, at, end, 3, g), stay(f.seat, f.last, end)]
  if (f.by === 'floor') return [toss(0.05, at, behind, 0.4, g), stay(f.scoop, f.last, behind, end)]
  const aside: Spot = [low[0] - 0.09, low[1] + 0.5, low[2]]
  const first = f.by === 'junk' ? toss(0.1, at, aside, 0.3, g) : toss(0.05, at, aside, 0.2, g)
  const late = Math.max(first.t1, f.hit)
  if (f.by === 'void') return [first, toss(f.hit + 0.35, [behind[0], behind[1], behind[2] + 13], behind, 0, g),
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
