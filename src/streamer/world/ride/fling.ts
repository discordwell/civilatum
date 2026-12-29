import type { Fall, State, V3, Wheel, World } from '../types'
import { LATER, beginFall } from './fall'
import { say } from './moments'
import { newWheel } from './state'
import { DT, G, clamp } from './tuning'
import { add, leaning, spun, toQuat } from './turns'

// What others do to him: a place, a game or somebody who lives here calls these, and the engine does the rest.
//
//   throwHim(s, [x, y, z])          throws him, cheese, car and all, with that speed; `soft`: he lands well from any height
//   throwOff(w, s, [x, y, z])       throws him off his cheese, which rolls on alone
//   leapUp(s, 10, true)             he jumps that high, wherever he stands; on the thunk if one says so
//   shoot(s, from, to, 65)          out of a cannon, so many metres high: first the cheese, he behind it, on it again at the top; the keys
//                                   carry him up to 15 m aside; where he comes down it is soft
//   catchHim(s, at)                 something soft has him: he flies the last 3 m into it, sits up, and his cheese comes to him
//   board(w, s, 'neck')             puts him on a rail at once

export { board } from './rails'

export function throwHim(s: State, v: V3, soft = false): void {
  const r = s.ride
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  s.rail = null
  Object.assign(r, { v: v[0] * c - v[2] * n, side: v[0] * n + v[2] * c, vy: v[1], air: 14 })
  if (r.kind === 'wheel') Object.assign(r, { crouch: 0, wait: null, late: null, soft: soft || undefined, carried: null })
}

export function throwOff(w: World, s: State, v: V3): void {
  if (s.fall || s.ride.kind !== 'wheel') return
  s.rail = null
  beginFall(w, s, 'thrown')
  const f = s.fall as Fall | null
  if (f) f.him.v = v
}

export function leapUp(s: State, high: number, thunk = false): void {
  const r = s.ride
  if (s.fall) return
  s.rail = null
  r.vy = Math.sqrt(2 * G * high)
  r.air = 14
  if (r.kind === 'wheel') Object.assign(r, { crouch: 0, wait: null, soft: high > 5 || undefined })
  say(s, 'jump', 1, r.at, 1)
  if (thunk) say(s, 'thunk', 4, r.at, 1)
}

const LAG = 0.4
const ASIDE = { by: 6, most: 15 }

export function shoot(s: State, from: V3, to: V3, high = 60): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const yaw = Math.atan2(from[2] - to[2], to[0] - from[0])
  s.rail = null
  Object.assign(r, newWheel({ at: from, yaw }), { radius: r.radius, whole: r.whole })
  // Up to `high` above the mouth, and down to where it goes.
  const time = Math.sqrt((2 * high) / G) + Math.sqrt((2 * Math.max(0.5, from[1] + high - to[1])) / G)
  const q = toQuat(leaning(yaw, 0))
  s.fall = { kind: 'thrown', tick: s.tick, him: { at: from, q, v: [0, 0, 0], w: [0, 0, -7] }, thing: { at: from, q, v: [0, 0, 0], w: [0, 0, -4] },
    still: LATER, up: LATER, heave: LATER, on: LATER, alone: { yaw, lean: 0, turn: 0, v: 0, coin: LATER }, from: { at: from, yaw }, wet: false,
    shot: { from, to, time, aside: [0, 0] } }
  say(s, 'shot', 5, from, 1)
}

/** One tick between the mouth and the top; from there on he sits on it again, and it is an ordinary flight. */
export function flying(s: State, r: Wheel, f: Fall): void {
  const { from, to, time, aside } = f.shot!
  const t = (s.tick - f.tick) * DT
  const rise = (to[1] - from[1]) / time + (G * time) / 2
  const at = (t1: number): V3 => {
    const u = Math.max(0, t1) / time
    const y = from[1] + rise * Math.max(0, t1) - (G * Math.max(0, t1) ** 2) / 2
    return [from[0] + (to[0] - from[0]) * u + aside[0] * u, y, from[2] + (to[2] - from[2]) * u + aside[1] * u]
  }
  const { yaw } = f.from
  const { lean } = s.input
  const [ax, az] = [aside[0] + Math.sin(yaw) * lean * ASIDE.by * DT, aside[1] + Math.cos(yaw) * lean * ASIDE.by * DT]
  const k = Math.min(1, ASIDE.most / (Math.hypot(ax, az) || 1))
  aside[0] = ax * k
  aside[1] = az * k
  const top = rise / G
  // He is behind it out of the mouth, and has caught up at the top.
  const late = LAG * (1 - clamp(t / top) ** 2)
  const [it, him] = [at(t), at(t - late)]
  const axle: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
  const spin = (w: number): V3 => [-axle[0] * w, 0, -axle[2] * w]
  f.thing = { at: add(it, [0, 1, 0]), q: spun(f.thing.q, spin(5), DT), v: [0, 0, 0], w: spin(5) }
  const slow = clamp((top - t) / 0.5)
  f.him = { at: add(him, [0, 1 + 1.6 * clamp(t / top) ** 3, 0]), q: slow < 1 ? toQuat(leaning(yaw, 0)) : spun(f.him.q, spin(6), DT), v: [0, 0, 0], w: spin(6 * slow) }
  r.at = [f.him.at[0], f.him.at[1] - 0.6, f.him.at[2]]
  if (t < top) return
  // Its middle was where its lowest point is now: he comes down on it.
  s.fall = null
  Object.assign(r, newWheel({ at: it, yaw }), { radius: r.radius, whole: r.whole, vy: 0, air: 14, soft: true,
    v: Math.hypot(to[0] - from[0], to[2] - from[2]) / time, side: (Math.sin(yaw) * aside[0] + Math.cos(yaw) * aside[1]) / time })
  say(s, 'up', 1, r.at)
}

export function catchHim(s: State, at: V3): void {
  const f = s.fall
  if (!f || f.caught || f.shot || s.tick >= f.still) return
  f.caught = { from: f.him.at, at, tick: s.tick }
}

/** The last metres into something soft. */
export function caught(s: State, r: State['ride'], f: Fall): void {
  const c = f.caught!
  const u = clamp((s.tick - c.tick) / 16)
  const q = u < 1 ? spun(f.him.q, f.him.w, DT) : toQuat(leaning(f.from.yaw, 0))
  f.him = { at: [c.from[0] + (c.at[0] - c.from[0]) * u, c.from[1] + (c.at[1] + 0.6 - c.from[1]) * u + 0.8 * u * (1 - u), c.from[2] + (c.at[2] - c.from[2]) * u], q, v: [0, 0, 0], w: f.him.w }
  r.at = [f.him.at[0], f.him.at[1] - 0.6, f.him.at[2]]
  if (u < 1 || f.still !== LATER) return
  f.still = s.tick
  f.up = s.tick + 40
  say(s, 'caught', 3, f.him.at)
}
