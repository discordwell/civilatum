import { add, cross, dot, len, mul, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { LIT, RUNS } from '../../draw/wire'
import { fallIn } from '../../isle/sky'
import { LATER, leaning, say, toQuat } from '../../ride'
import { spun } from '../../ride/turns'
import type { State } from '../../types'
import type { PoseId } from './cat'
import { DEEP, FLOORS, LAST, type Box } from './plan'

// What the cat does. It is asleep; a second squeak wakes it. It only moves when it is dark: whoever lights it finds it stock still, looking at something quite different. It means him no harm, and it is not
// hungry. When he stands on the last square, or at some other edge for too long, it does with him what a cat does with a glass on a table.

/** It is modelled a little smaller than it is. */
export const LARGE = 1.2
export const sized = (f: Frame, k = LARGE): Frame => ({ o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) })

interface Seat {
  at: V3
  yaw: number
  pose: PoseId
  /** What it looks at while there is light on it. */
  sees: V3
  /** So wide it is there for whoever rolls into it. */
  wide: number
}
const on = (x: number, y: number, z: number): V3 => [x, DEEP + y, z]
export const SEATS: readonly Seat[] = [
  { at: on(26.6, 0, 209.6), yaw: 2.4, pose: 'asleep', sees: on(12, 3, 196), wide: 4.6 },
  { at: on(49.5, 0, 208.5), yaw: 1.9, pose: 'sits', sees: on(62, 15, 190), wide: 3.1 },
  { at: on(27.5, 0, 240.5), yaw: 1.7, pose: 'sits', sees: on(44, 14, 236), wide: 3.1 },
  { at: on(1.5, 0.5, 243), yaw: 2.2, pose: 'sits', sees: on(-14, 13, 246), wide: 3.1 },
  { at: on(-5.5, 1.5, 218.2), yaw: Math.PI, pose: 'steps', sees: on(-26, 8, 208), wide: 2.6 },
  { at: on(-15.5, 1.5, 242.5), yaw: 1.9, pose: 'sits', sees: on(-4, 1, 236), wide: 3.1 },
  { at: on(-24.2, 1.5, 223.3), yaw: -Math.PI / 2, pose: 'peeks', sees: on(-12, 9, 236), wide: 1.6 },
]
export interface Wave { at: V3; tick: number }
/** It pushes him off: since when, when it touched him, when he went over the edge; where it stands and which way it looks; which way it pushes; where he stood; and where its paw is now. */
export interface Push { since: number; touch: number; off: number; o: V3; ahead: V3; way: V3; from: V3; paw: V3; /** Where he went over. */ rim?: V3 }
export interface CatMe {
  seat: number
  /** The tick at which it came there, and at which it goes on to the next one; 0: not yet. */
  came: number
  hop: number
  next: number
  /** The tick at which its eyes open for the first time, 0 as long as it sleeps, and how many squeaks it has heard; the tick at which he bumped into it. */
  woke: number
  heard: number
  bump: number
  /** Ticks he has stood about at an edge. */
  idle: number
  push: Push | null
}
export const asleep = (): CatMe => ({ seat: 0, came: 0, hop: 0, next: 0, woke: 0, heard: 0, bump: -1e4, idle: 0, push: null })

/** In ticks from the first: the eyes come up; the paw comes out of the dark and waits beside him; it touches him. Then from there: it waits, as cats do, and pushes. And from when he is over the edge: it stands there and looks after him; the sky. */
export const T = { rise: 26, up: 84, arm: 88, waits: 128, touches: 164, looks: 44, gone: 12, falls: 156, dawdles: 11 * 60 } as const
const BLINK = 14
/** Whoever has him in his hands (State.held). */
export const PAW = 'paw'

/** The tick at which a sound comes by there. */
export const comes = (v: Wave, p: V3): number => v.tick + (len(sub(p, v.at)) / RUNS) * 60
/** The middle of it, and so far round that there is something of it. */
const ROUND: Readonly<Record<PoseId, readonly [high: number, size: number]>> = { asleep: [2.6, 6], sits: [5.4, 6.4], steps: [5, 6.4], peeks: [2.6, 4.6] }
export const headAt = (c: CatMe): V3 => add(SEATS[c.seat]!.at, [0, 3, 0])
export const wholeOf = (c: CatMe): { at: V3; size: number } => { const { at, pose } = SEATS[c.seat]!, [high, size] = ROUND[pose]; return { at: add(at, [0, high, 0]), size } }
const HIM = (s: State): V3 => s.fall?.him.at ?? s.ride.at
/** Somebody could see it, or will in a moment. */
const lit = (c: CatMe, waves: readonly Wave[], s: State): boolean =>
  len(sub(HIM(s), headAt(c))) < SEATS[c.seat]!.wide + 5 || waves.some((v) => { const t = s.tick - comes(v, headAt(c)); return t > -BLINK - 2 && t < LIT * 60 })

/** Nearer than where it is, not too near, and somewhere before him: there he sees it with the next squeak. */
function nextSeat(c: CatMe, s: State): number {
  const him = HIM(s), ahead: V3 = [Math.cos(s.ride.yaw), 0, -Math.sin(s.ride.yaw)], far = (i: number): number => len(sub(SEATS[i]!.at, him)), want = Math.max(11, Math.min(far(c.seat) * 0.6, 20))
  let [best, least] = [c.seat, Infinity]
  for (let i = 1; i < SEATS.length; i++) {
    const d = far(i), to = sub(SEATS[i]!.at, him), behind = 1 - dot(unit(to), ahead)
    if (i === c.seat || d < SEATS[i]!.wide + 6) continue
    const k = Math.abs(d - want) + 9 * behind
    if (k < least) [best, least] = [i, k]
  }
  return best
}

const over = (b: Box, x: number, z: number, by = 0): boolean => Math.abs(x - b.at[0]) <= b.half[0] + by && Math.abs(z - b.at[2]) <= b.half[2] + by
/** The way off this floor from where he stands, if that is not far. */
export function edge(at: V3, near: number): { way: V3; far: number } | null {
  const b = FLOORS.find((f) => over(f, at[0], at[2]) && Math.abs(at[1] - f.at[1] - f.half[1]) < 0.4)
  if (!b) return null
  let best: { way: V3; far: number } | null = null
  for (const way of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const) {
    const far = way[0] ? b.half[0] - (at[0] - b.at[0]) * way[0] : b.half[2] - (at[2] - b.at[2]) * way[2]
    if (far > near || (best && best.far <= far)) continue
    const p = add(at, way, far + 1.6)
    if (!FLOORS.some((f) => over(f, p[0], p[2], 0.8))) best = { way, far }
  }
  return best
}

/** It stands beyond an edge and looks along it at him; its arm comes round on the side away from the drop. */
function pushes(s: State, way: V3, far: number, last: boolean): Push {
  const { at } = s.ride
  // On the last square it comes up behind him, for whoever looks on: he has come from the east.
  const ahead: V3 = last ? [1, 0, 0] : [-Math.abs(way[2]), 0, -Math.abs(way[0])]
  const o: V3 = last ? [LAST.at[0] - LAST.half[0] - 1.6, at[1], Math.max(LAST.at[2] - 5, Math.min(LAST.at[2], at[2] - 3.5))] : add(add(at, ahead, -6.2), way, far + 1.2)
  return { since: s.tick, touch: 0, off: 0, o, ahead, way, from: at, paw: add(add(o, way, -3), [0, -6, 0]) }
}
/** The axes in which it stands there: its right arm is the one away from the drop. */
export const stand = (p: Push, low = 0): Frame => sized({ o: add(p.o, [0, -low, 0]), x: p.ahead, y: [0, 1, 0], z: mul(p.way, -1) })
/** Where its paw lies against him; and where it waits, beside him and a little higher. */
const AGAINST = 1.46
const against = (p: Push, him: V3, by = AGAINST): V3 => add(add(him, p.way, -by), [0, 1.3, 0])

function shoves(c: CatMe, p: Push, waves: Wave[], s: State): void {
  const r = s.ride, t = s.tick - p.since
  if (r.kind !== 'wheel') return void (c.push = null)
  if (p.off) {
    if (s.held !== PAW || !s.fall) return
    // He falls, and the cheese with him: nobody else has them now.
    const dt = 1 / 60, { him, thing } = s.fall, down = (v: V3): V3 => [v[0] * 0.992, Math.max(-21, v[1] - 13 * dt), v[2] * 0.992], drop = <B extends typeof him>(b: B): B => ({ ...b, at: add(b.at, b.v, dt), v: down(b.v), q: spun(b.q, b.w, dt) })
    s.fall = { ...s.fall, tick: s.tick - 30, him: drop(him), thing: drop(thing) }
    r.at = s.fall.him.at
    if (s.tick === p.off + 16) waves.push({ at: r.at, tick: s.tick })
    if (s.tick - p.off >= T.falls) fallIn(s, 0, 200)
    return
  }
  if (r.at[1] < p.from[1] - 1.2 || s.fall) {
    // He has gone over by himself. It would have done it.
    if (r.at[1] < p.from[1] - 1.2) c.push = { ...p, off: s.tick, rim: [r.at[0], p.from[1], r.at[2]] }
    return
  }
  const hover = add(add(against(p, r.at, 3.2), p.ahead, 1.6), [0, 1.5, 0]), goal = t < T.arm ? p.paw : t < T.waits + 10 || p.touch ? hover : against(p, r.at)
  if (!p.touch) {
    if (len(sub(r.at, p.o)) > 13) return void Object.assign(c, { push: null, idle: 0 })
    const to = sub(goal, p.paw), d = len(to), fast = t < T.waits ? 0.24 : 0.085
    p.paw = d > fast ? add(p.paw, to, Math.max(fast, d * (t < T.waits ? 0.05 : 0.03)) / d) : goal
    if (t >= T.touches && len(sub(p.paw, against(p, r.at))) < 0.12 && !r.air && !s.held && !s.rail) {
      Object.assign(p, { touch: s.tick, from: r.at })
      s.held = PAW
      Object.assign(r, { v: 0, side: 0, lean: 0, leanV: 0, crouch: 0, wait: null })
      s.act = { kind: 'look', tick: s.tick }
      say(s, 'paw', 3, p.paw, 1)
    }
    return
  }
  if (s.held !== PAW) return void Object.assign(c, { push: null, idle: 0 })
  // The first touch only says hello; the cheese rocks. Then slowly, and it does not stop.
  const k = s.tick - p.touch, u = Math.max(0, k - T.looks) / 60, gone = u < 1.15 ? 1.2 * u * u : 1.587 + (u - 1.15) * 2.76
  r.at = add(p.from, p.way, gone)
  r.lean = 0
  p.paw = against(p, r.at, AGAINST + (k < T.looks ? 0.35 * Math.sin((Math.PI * Math.min(k, 30)) / 30) : 0))
  if (k === T.looks) {
    s.act = { kind: 'where', tick: s.tick }
    say(s, 'paw-shoves', 2, r.at, 1)
  }
  if (FLOORS.some((f) => over(f, r.at[0], r.at[2], 0.2))) return
  Object.assign(p, { off: s.tick, rim: add(r.at, p.way, -0.25) })
  const v = add(mul(p.way, 2.4), [0, 1.6, 0]), q = toQuat(leaning(r.yaw, 0)), turn = cross([0, 1, 0], p.way)
  s.act = null
  s.fall = {
    kind: 'drop', tick: s.tick, him: { at: add(r.at, [0, 2.1, 0]), q, v, w: mul(turn, 1.1) }, thing: { at: add(r.at, [0, 1, 0]), q, v: add(v, p.ahead, -1.9), w: add(mul(turn, 2.6), [0.6, 0.4, 0]) },
    still: LATER, up: LATER, heave: LATER, on: LATER, alone: { yaw: r.yaw, lean: 1.2, turn: 0, v: 0, coin: LATER }, from: { at: r.at, yaw: r.yaw }, wet: false,
  }
  say(s, 'paw-off', 5, r.at, 1)
}

/** One tick. `took`: he has just taken what stands on the last square. */
export function thinks(c: CatMe, waves: Wave[], s: State, took: boolean): void {
  const r = s.ride, { tick } = s
  if (c.push) return shoves(c, c.push, waves, s)
  // Whoever makes no noise wakes it all the same, once he has left the yard.
  if (!c.woke && HIM(s)[0] < 9) c.woke = tick
  if (!c.woke) return
  const free = !s.held && !s.fall && !s.rail && r.kind === 'wheel' && !r.air
  if (took || (free && c.idle > T.dawdles)) {
    const last = over(LAST, r.at[0], r.at[2]), to = last ? { way: [0, 0, 1] as V3, far: 0 } : edge(r.at, 2.6)
    if (to) return void (c.push = pushes(s, to.way, to.far, last))
  }
  c.idle = free && Math.abs(r.v) < 1.3 && (over(LAST, r.at[0], r.at[2]) || edge(r.at, 2.6)) ? c.idle + 1 : Math.max(0, c.idle - 4)
  if (c.next) {
    if (tick < c.next - BLINK || !lit(c, waves, s)) {
      if (tick >= c.next) Object.assign(c, { seat: c.hop, came: tick, next: 0 })
    } else c.next = tick + BLINK + 4
    return
  }
  // It has been seen here, and now it is dark again, and it has looked at him for a while: it goes on.
  const since = Math.max(c.came, c.woke, ...waves.map((v) => comes(v, headAt(c)) + LIT * 60))
  const shown = waves.some((v) => comes(v, headAt(c)) > Math.max(c.came, c.woke - 40)), left = len(sub(HIM(s), headAt(c))) > 26
  if ((shown || left) && tick - since > (shown ? 34 : 130) && !lit(c, waves, s)) {
    const to = nextSeat(c, s)
    if (to !== c.seat) Object.assign(c, { hop: to, next: tick + BLINK })
    else c.came = tick
  }
}
/** He squeaked: the first one it sleeps through, at the second it turns an ear, and opens its eyes when there is light on it. */
export function hears(c: CatMe, v: Wave, s: State): void {
  c.heard++
  if (c.heard < 2 || c.woke) return
  c.woke = Math.round(comes(v, headAt(c))) + 34
  say(s, 'cat-wakes', 2, headAt(c), 1)
}
