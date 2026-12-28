// Falling is the show. The moment there is nothing under the wheel the rest is a small set piece: the wheel drops, the
// mouse hangs there a moment and looks at you, lies back with its paws behind its helmet, bounces off something silly
// and lands sitting on a lane lower down; the wheel comes clanking after it, rolls up behind it and takes it along.
// Every arc is worked out here, at the start.
import { CATCHES, FAR, SHORT } from './course'
import { onWay } from './way'
import type { Catch } from './course'
import { tell } from './state'
import { FALL, TICK, WHEEL } from './tuning'
import type { Arc, Fall, FallKind, RollState } from './types'

type Spot = readonly [number, number, number]
const spot = (x: number, y: number, z: number): Spot => [Math.atan2(x, z), Math.hypot(x, z), y]

/** From one place to another in `time` seconds. */
function arc(t0: number, from: Spot, to: Spot, time: number): Arc {
  let turn = to[0] - from[0]
  if (turn > Math.PI) turn -= 2 * Math.PI
  if (turn < -Math.PI) turn += 2 * Math.PI
  return { t0, t1: t0 + time, from, to: [from[0] + turn, to[1], to[2]], rise: (FALL.g * time * time) / 8 }
}
/** How long it takes when it goes this far above the higher of the two. */
const over = (from: Spot, to: Spot, by: number): number => {
  const top = Math.max(from[2], to[2]) + by
  return Math.sqrt((2 * (top - from[2])) / FALL.g) + Math.sqrt((2 * (top - to[2])) / FALL.g)
}

/** Where an arc is at `t` seconds, as x, y, z. */
export function alongArcs(arcs: readonly Arc[], t: number): { x: number; y: number; z: number; i: number; u: number } {
  let i = 0
  while (i < arcs.length - 1 && t >= arcs[i]!.t1) i++
  const a = arcs[i]!
  const u = Math.min(1, Math.max(0, (t - a.t0) / (a.t1 - a.t0)))
  const at = (k: 0 | 1 | 2): number => a.from[k] + (a.to[k] - a.from[k]) * u
  const r = at(1)
  return { x: r * Math.sin(at(0)), y: at(2) + 4 * a.rise * u * (1 - u), z: r * Math.cos(at(0)), i, u }
}

/**
 * The lane that catches it: the last one that begins behind it and lower; but off the last stretch, all the way down.
 */
function catchFor(s: RollState): number {
  if (s.s > FAR.from) return FAR.to
  let i = FAR.to - 1
  while (i > 0 && (CATCHES[i]!.s > s.s - 3 || CATCHES[i]!.y > s.stood - 0.4)) i--
  return i
}

/** Starts the fall and says how far down it goes. */
export function beginFall(s: RollState, kind: FallKind): number {
  const side = Math.sign(s.lean) || Math.sign(s.d) || 1
  const right: [number, number] = [Math.cos(s.yaw), Math.sin(s.yaw)]
  const base = { kind, t: s.t, side }
  let it: Fall
  if (kind === 'tip') {
    // Over on its side: the mouse rolls off, stamps on the rim, and the wheel flips up under it.
    const p = onWay(s.s, 0)
    const d = Math.max(-1.6, Math.min(1.6, s.d))
    const back = onShort(s) ? { x: s.x, z: s.z, yaw: s.yaw } : { x: p.x - p.tz * d, z: p.z + p.tx * d, yaw: p.yaw }
    const beside = (k: number, up: number): Spot => spot(s.x + right[0] * side * k, s.y + up, s.z + right[1] * side * k)
    const first = arc(0, spot(s.x, s.y + 1.2, s.z), beside(0.95, 0.1), 0.3)
    const second = arc(first.t1, beside(0.95, 0.1), beside(1.3, 0), 0.18)
    it = { ...base, ticks: Math.round(FALL.tip / TICK), mouse: [first, second], wheel: [], scoop: 0, drop: 0,
      bouncer: -1,
      to: { s: s.s, d: onShort(s) ? s.d : d, x: back.x, y: s.y, z: back.z, yaw: back.yaw } }
  } else {
    const bouncer = catchFor(s)
    const c: Catch = CATCHES[bouncer]!
    const from = spot(s.x, s.y + 1.1, s.z)
    const thing = spot(c.thing.x, c.thing.y + 0.75, c.thing.z)
    const [fx, fz] = [Math.sin(c.yaw), -Math.cos(c.yaw)]
    const seat = spot(c.x, c.y, c.z)
    const m0 = arc(0, from, from, FALL.hang)
    const m1 = arc(m0.t1, from, thing, over(from, thing, 0.05))
    const m2 = arc(m1.t1, thing, seat, over(thing, seat, 1.5))
    const m3 = arc(m2.t1, seat, seat, 0.14)
    const low = spot(c.thing.x + fx * 1.1, c.thing.y + WHEEL.r, c.thing.z + fz * 1.1)
    const behind = (k: number): Spot => spot(c.x - fx * k, c.y + WHEEL.r, c.z - fz * k)
    const w1 = arc(0, spot(s.x, s.y + WHEEL.r, s.z), low, m1.t1 - 0.08)
    const w2 = arc(w1.t1, low, behind(2.9), m2.t1 + FALL.later - w1.t1)
    const w3 = arc(w2.t1, behind(2.9), behind(2.3), 0.2)
    it = { ...base, ticks: Math.round((w3.t1 + FALL.scoop) / TICK), mouse: [m0, m1, m2, m3], wheel: [w1, w2, w3],
      scoop: w3.t1,
      drop: Math.max(0, s.stood - c.y), bouncer, to: { s: c.s, d: c.d, x: c.x, y: c.y, z: c.z, yaw: c.yaw } }
  }
  s.mode = 'fall'
  s.fall = it
  s.crouch = 0
  s.danger = 0
  return it.drop
}

const onShort = (s: RollState): boolean => s.strip >= SHORT

/** One tick of it: what is heard and seen on the way. */
export function fallOn(s: RollState): void {
  const f = s.fall!
  const at = (t: number): boolean => s.t - f.t === Math.round(t / TICK)
  if (s.t - f.t >= f.ticks) return endFall(s)
  if (f.kind === 'tip') {
    if (at(0.2)) tell(s, 'clank', 0.5)
    return
  }
  const [m, w] = [f.mouse, f.wheel]
  if (at(m[1]!.t1)) tell(s, 'bounce', 0.8, alongArcs(m, m[1]!.t1))
  if (at(m[2]!.t1)) tell(s, 'land', 0.3, alongArcs(m, m[2]!.t1))
  if (at(w[1]!.t1)) tell(s, 'clank', 1, alongArcs(w, w[1]!.t1))
}

function endFall(s: RollState): void {
  const { to, kind } = s.fall!
  const tip = kind === 'tip'
  Object.assign(s, { ...to, mode: 'roll', v: tip ? 0.6 : 2.6, vy: 0, turn: tip ? s.turn : 3.5 + FALL.scoop * 5, lean: 0,
    leanV: 0, stood: to.y, slipped: 0, fall: null, help: 60, shift: 0, face: 1, height: to.y })
  tell(s, 'up', 0.5)
}
