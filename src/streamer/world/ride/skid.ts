import type { Fall, Quat, State, V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { groundAt } from './ground'
import { aside, before } from './room'
import { DT, WHEEL, clamp } from './tuning'
import { NONE, about, between, hubHeight, leaning, times, tipped, toQuat, unit } from './turns'

// What one sees of the cheese in a fall. Where it lies for the rules, and when he has it again, is in fall.ts, and that wheel stops in its tracks: it weighs nothing. This one weighs
// something. It goes on as fast as it went, on its side, and leaves a dark streak; it runs out, rocks like a coin somebody has dropped, never far off the ground, and lies there like a stone; and by
// the time he stands on it, it is where the other one is. Nothing in the rules reads it. It lives in the state, so that a film tells it again.

export type Show = NonNullable<Fall['show']>

const T = {
  /** Seconds it skids, whatever its speed, how many of them when he fell only just now, and never farther than this (m). */
  skids: 0.78, soon: 0.36, most: 4.2,
  /** Seconds until it has nearly run out and begins to rock, and from there until it lies dead still; and the same soon after another fall. */
  catches: 0.4, wobbles: 0.66, soonCatches: 0.16, soonWobbles: 0.38,
  /** How far it lies over when it skids; how far off the ground its one edge comes when it rocks, in radians, and in how many seconds. No higher: at twice that it hung over its own shadow, and
   * whoever saw it said a balloon (2026-12-31). What is heavy stays down. */
  lies: 1.45, rears: 0.2, up: 0.1,
  /** The coin: turns of its edge, radians a second, first and last. */
  round: [8, 34],
  g: 27,
  /** From here on it finds its way to where the other one lies: how much of the way in a tick, at most; and how much of that it goes round instead of straight. */
  homes: 0.018, bends: 0.3,
} as const

/** Ticks until it is down on its side. */
const SLAMS = 5

const poseOf = (yaw: number, lean: number, turn: number): Quat => times(toQuat(leaning(yaw, lean)), about([0, 0, 1], -turn))
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** He is off it: from where one saw it last (`from`), leaning like that, and as fast as it went. */
export function skids(s: State, f: Fall, r: Wheel, from: V3, v: V3): void {
  const fast = Math.hypot(v[0], v[2]), time = f.again ? T.soon : T.skids
  const most = Math.min(fast, (2 * T.most) / time)
  const k = fast ? most / fast : 0
  f.show = {
    tick: s.tick, at: from, q: poseOf(f.alone.yaw, f.alone.lean, f.alone.turn), v: [v[0] * k, 0, v[2] * k], brakes: most / time, vy: 0,
    yaw: f.alone.yaw, lean: f.alone.lean, turn: f.alone.turn, side: Math.sign(f.alone.lean) || 1, scrapes: 0, clacks: 0, rings: 1e9, now: s.tick, lay: f.thing.at,
    out: [f.thing.at[0] - from[0], f.thing.at[2] - from[2]], home: f.thing.at, foot: [from[0], from[1] - hubHeight(f.alone.lean) * r.radius, from[2]],
  }
}

/** Before the fall goes on: whoever has moved the one of the rules (the arrow, a canvas, somebody who sets him down) takes this one along; and far off, or after he has had it to himself, there is only his. */
export function moved(s: State, f: Fall): void {
  const c = f.show
  if (!c) return
  const by: V3 = [f.thing.at[0] - c.lay[0], f.thing.at[1] - c.lay[1], f.thing.at[2] - c.lay[2]]
  if (c.now < s.tick - 1 || Math.hypot(...by) > 3) return void (f.show = undefined)
  if (!by[0] && !by[1] && !by[2]) return
  const along = (p: V3): V3 => [p[0] + by[0], p[1] + by[1], p[2] + by[2]]
  Object.assign(c, { at: along(c.at), foot: along(c.foot), home: along(c.home) })
}

export function stepSkid(w: World, s: State, near: readonly Near[], r: Wheel, f: Fall): void {
  const c = f.show
  if (!c) return
  // It comes to him out of the sky, or lies in the water: there is only the one.
  if (f.wet || f.came) return void (f.show = undefined)
  ;[c.now, c.lay] = [s.tick, f.thing.at]
  const t = (s.tick - c.tick) * DT
  if (s.tick >= f.heave) return joins(s, f, c)
  const [catches, wobbles] = f.again ? [T.soonCatches, T.soonWobbles] : [T.catches, T.wobbles]
  const was = c.at
  // ---- along the ground
  const v = Math.hypot(c.v[0], c.v[2]), slower = v ? Math.max(0, v - c.brakes * DT) / v : 0
  c.v = [c.v[0] * slower, 0, c.v[2] * slower]
  // It leans about its low edge: its middle comes over to that side as it goes down.
  const over = Math.min(1, DT / (catches * 0.7)) * (t < catches * 0.7 ? 1 : 0)
  let [dx, dz] = [c.v[0] * DT + c.out[0] * over, c.v[2] * DT + c.out[1] * over]
  c.home = [c.home[0] + (f.thing.at[0] - c.home[0]) * 0.08, f.thing.at[1], c.home[2] + (f.thing.at[2] - c.home[2]) * 0.08]
  const homes = T.homes * clamp((t - catches) / 0.3) * (f.again ? 2 : 1)
  const [hx, hz] = [c.home[0] - c.at[0], c.home[2] - c.at[2]]
  // Round to him and not straight, the way a coin runs.
  const bends = T.bends * c.side * clamp(1.6 - t / (catches + wobbles) * 1.6)
  dx += (hx + hz * bends) * homes
  dz += (hz - hx * bends) * homes
  const to = before(w, near, c.at, [c.at[0] + dx, c.at[1], c.at[2] + dz])
  const free = aside(w, near, to, c.q, r.radius)
  if (free.n && c.v[0] * free.n[0] + c.v[2] * free.n[2] < 0) c.v = [c.v[0] * -0.3, 0, c.v[2] * -0.3]
  // ---- how it lies
  const u = clamp((t - catches) / wobbles), rears = clamp((t - catches) / T.up)
  const lies = T.lies + (Math.abs(f.alone.v) > 2 && t < catches ? 0.05 * Math.sin(t * 95) * clamp(v / 6) : 0)
  const high = T.rears * (0.55 + 0.45 * clamp(Math.hypot(...c.out) + v / 6))
  // First down on its side; then up on its edge, and round and round, flatter and quicker.
  const tilt = t < catches ? mix(Math.PI / 2 - Math.abs(c.lean), Math.PI / 2 - lies, 0.24) : mix(Math.PI / 2 - T.lies, high * (1 - u) ** 0.85, rears)
  c.lean = c.side * (Math.PI / 2 - tilt)
  const round = t < catches ? 1.6 + v * 0.12 : u < 1 ? T.round[0] + (T.round[1] - T.round[0]) * u * u : 0
  const half = Math.floor(c.yaw / Math.PI)
  c.yaw -= c.side * round * DT
  // Its edge runs round, and it itself hardly turns: so something heavy goes down.
  c.turn += t < catches ? (v / r.radius) * DT * 0.6 : round * Math.cos(tilt) * DT * 0.86
  // It slams down on its side; and each time its edge comes round it strikes the ground again.
  c.clacks = s.tick === c.tick + SLAMS ? 1 : u > 0 && u < 1 && Math.floor(c.yaw / Math.PI) !== half ? (1 - u) ** 0.5 : 0
  // ---- up and down
  const h = hubHeight(c.lean) * r.radius
  const ground = groundAt(w, near, free.at[0], c.foot[1] + WHEEL.climb, free.at[2])
  if (t >= catches && c.rings > s.tick) c.rings = s.tick
  c.vy -= T.g * DT
  const floor = (ground?.y ?? -Infinity) + h
  let y = c.at[1] + c.vy * DT
  if (y <= floor) [y, c.vy] = [Math.min(floor, c.at[1] + 14 * DT), 0]
  c.at = [free.at[0], y, free.at[2]]
  const q = poseOf(c.yaw, c.lean, c.turn), n = ground?.n ?? [0, 1, 0]
  // As flat as the ground is there.
  const k = clamp(1 - tilt * 1.5)
  c.q = ground && y - floor < 0.3 ? times(tipped(unit([n[0] * k, 1 - k + n[1] * k, n[2] * k])), q) : q
  c.foot = [c.at[0], c.at[1] - h, c.at[2]]
  // How hard it scrapes: as long as it is down and goes sideways over the ground.
  c.scrapes = y - floor < 0.08 ? clamp((flat(was, c.at) / DT - 0.8) / 4) * (t < catches ? 1 : 0.6 * (1 - u)) : 0
}

/** He has his paws on it: what is left between the two is gone before it stands. */
function joins(s: State, f: Fall, c: Show): void {
  const { q: [x, y, z, w] } = f.thing
  // Measured once: the other one turns under his paws meanwhile, and asked anew each tick for the shorter way round it would change its mind.
  c.left ??= { by: [c.at[0] - f.thing.at[0], c.at[1] - f.thing.at[1], c.at[2] - f.thing.at[2]], q: times([-x, -y, -z, w], c.q) }
  const u = clamp((s.tick - f.heave + 1) / Math.max(1, (f.on - f.heave) * 0.85)), k = 1 - u * u * (3 - 2 * u)
  c.at = [f.thing.at[0] + c.left.by[0] * k, f.thing.at[1] + c.left.by[1] * k, f.thing.at[2] + c.left.by[2] * k]
  c.q = times(f.thing.q, between(NONE, c.left.q, k))
  c.scrapes = c.clacks = 0
}
const mix = (a: number, b: number, u: number): number => a + (b - a) * u

/** It, if it is the one to be seen now: not while somebody else has them both in his hands (the sky, a cannon, the way up the Heap). */
export const skidOf = (s: State): Show | undefined => (s.fall?.show?.now === s.tick ? s.fall.show : undefined)
/** Ticks it rocks and rings before it lies there: for whoever makes the noise of it. */
export const wobbles = (f: Fall): number => Math.round((f.again ? T.soonWobbles : T.wobbles) / DT)
/** The cheese as one sees it while he is off it. */
export const cheeseOf = (s: State, f: Fall): Pick<Fall['thing'], 'at' | 'q'> => skidOf(s) ?? f.thing
