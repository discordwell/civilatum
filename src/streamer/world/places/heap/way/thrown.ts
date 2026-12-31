import { add, mix3, mul } from '../../../../deadwatch/ending/mesh'
import { LATER, roll, say } from '../../../ride'
import { newWheel } from '../../../ride/state'
import { DT, clamp } from '../../../ride/tuning'
import { about, between, leaning, spun, times, toQuat, wheelFrame } from '../../../ride/turns'
import type { State, V3, Wheel } from '../../../types'
import { ACTS } from './acts'

// Over the edge. He hangs there a moment and looks at you; something soft has him, he sinks into it and is thrown back, all the
// way to where the act begins, and sits there; his cheese goes the same way a little later, comes down behind him and takes him along. All of it is
// worked out when it begins, as in the climb (roll/arcs.ts).

export interface Arc { t0: number; t1: number; a: V3; b: V3; rise: number }
export interface Off {
  tick: number
  act: number
  /** Which of its catchers has him, how deep he sinks into it, and what he lands on. */
  catcher: number
  him: Arc[]
  it: Arc[]
  /** Seconds: he is on it, and off it again; the cheese is; he sits; it has him; he rolls. */
  hit: number
  leaves: number
  lands: number
  sits: number
  scoop: number
  last: number
  seat: V3
  yaw: number
  /** How fast he turns over, about which axes. */
  spin: V3
  onHead: boolean
  /** The key that led him over the edge, 1 D and -1 A, as long as he has not let go of it: he wants off (referee.ts). */
  holds: -1 | 0 | 1
  /** He had turned to the valley and gone over with W: he wants off as well, if he does not brake or steer back. */
  goes?: -1 | 0 | 1
  /** From where one sees all of it (eye.ts): so much farther along the way, out and up than usual. */
  from?: [number, number, number]
}
const T = { hang: 0.17, sinks: 0.17, sits: 0.42, rolls: 0.24, late: 0.34, middle: 0.6, g: 23 }

const arc = (t0: number, t1: number, a: V3, b: V3, rise = 0): Arc => ({ t0, t1, a, b, rise })
/** Thrown at t0, there at t1, as high as that takes. */
const toss = (t0: number, t1: number, a: V3, b: V3): Arc => arc(t0, t1, a, b, (T.g * (t1 - t0) ** 2) / 8)
export function along(arcs: readonly Arc[], t: number): V3 {
  let i = 0
  while (i < arcs.length - 1 && t >= arcs[i]!.t1) i++
  const { t0, t1, a, b, rise } = arcs[i]!
  const u = t1 > t0 ? clamp((t - t0) / (t1 - t0)) : 1
  return add(mix3(a, b, u), [0, 1, 0], rise * 4 * u * (1 - u))
}

/** `soft`: the top of what catches him, `gives` how deep he sinks into it; `seat` where he goes on, facing `yaw`; `out` is away from the mountain. */
export function begin(s: State, act: number, catcher: number, soft: V3, gives: number, seat: V3, yaw: number, out: V3): Off {
  const r = s.ride as Wheel
  const f = s.fall
  // Where he is as he goes, however far over he hangs.
  const wheel = wheelFrame(s, r)
  const him: V3 = f ? f.him.at : add(wheel.o, wheel.y, r.radius + T.middle)
  const thing: V3 = f ? f.thing.at : wheel.o
  const ahead: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)]
  const hangs = add(add(him, out, 0.9), [0, 1, 0], f ? 0 : 0.7)
  const down = hangs[1] - soft[1]
  const hit = T.hang + clamp(Math.sqrt((2 * Math.max(1, down)) / T.g) + 0.16, 0.42, 0.85)
  const leaves = hit + T.sinks
  const on = add(soft, [0, 1, 0], T.middle)
  const lands = hit + T.late
  // Beside where he was: there it still wobbles.
  const beside = add(add(soft, ahead, 0.7), [0, 1, 0], 0.95)
  const off: Off = { tick: s.tick, act, catcher, hit, leaves, lands, sits: 0, scoop: 0, last: 0, seat, yaw, spin: [-out[2] * 9 + ahead[0] * 3, roll(s) * 4 - 2, out[0] * 9 + ahead[2] * 3], onHead: roll(s) < 0.34, holds: 0,
    him: [arc(0, T.hang, him, hangs, 0.15), toss(T.hang, hit, hangs, on), arc(hit, leaves, on, on, -gives)],
    it: [arc(0, 0.24, thing, add(add(thing, ahead, Math.max(1, Math.abs(r.v)) * 0.24), out, 1.1), 0.1)] }
  const rolled = off.it[0]!.b
  off.it.push(toss(0.24, lands, rolled, beside), arc(lands, lands + 0.15, beside, beside, -gives * 0.8))
  onward(off, seat, yaw, r.radius)
  const q = f?.him.q ?? toQuat(leaning(r.yaw, r.lean))
  s.fall = { kind: 'thrown', tick: s.tick, him: { at: him, q, v: [0, 0, 0], w: [0, 0, 0] }, thing: { at: thing, q: f?.thing.q ?? times(toQuat(leaning(r.yaw, r.lean)), about([0, 0, 1], -r.turn)), v: [0, 0, 0], w: [0, 0, 0] },
    still: LATER, up: LATER, heave: LATER, on: LATER, alone: { yaw: r.yaw, lean: 0, turn: r.turn, v: 0, coin: LATER }, from: { at: r.at, yaw: r.yaw }, wet: false }
  Object.assign(r, { v: 0, side: 0, vy: 0, crouch: 0, wait: null, trouble: 0, danger: 0, air: 0, lean: 0, leanV: 0 })
  return off
}

/** From what has caught him to where he goes on. Until it has let go of him that can still become another place. */
export function onward(off: Off, seat: V3, yaw: number, radius: number): void {
  const { leaves, lands } = off, on = off.him[2]!.a, beside = off.it[2]!.a
  const back = Math.hypot(seat[0] - on[0], seat[2] - on[2]), down = Math.max(0, on[1] - seat[1] - T.middle)
  const sits = leaves + 0.95 + back * 0.013 + 0.6 * Math.sqrt((2 * down) / T.g)
  const scoop = sits + T.sits, last = scoop + T.rolls
  const sat = add(seat, [0, 1, 0], T.middle)
  const behind = add(add(seat, [Math.cos(yaw), 0, -Math.sin(yaw)], -2.7), [0, 1, 0], 1)
  const top = add(sat, [0, 1, 0], 1.75)
  const its = off.onHead ? [toss(lands + 0.15, sits + 0.12, beside, top), arc(sits + 0.12, scoop, top, behind, 0.7)] : [toss(lands + 0.15, scoop - 0.06, beside, behind), arc(scoop - 0.06, scoop, behind, behind)]
  Object.assign(off, { sits, scoop, last, seat, yaw,
    him: [...off.him.slice(0, 3), toss(leaves, sits, on, sat), arc(sits, scoop, sat, sat), arc(scoop, last, sat, add(seat, [0, 1, 0], 2 * radius + T.middle), 0.5)],
    it: [...off.it.slice(0, 3), ...its, arc(scoop, last, behind, add(seat, [0, 1, 0], 1), 0)] })
}

/** One tick of it. True when he rolls again. */
export function step(off: Off, s: State): boolean {
  const f = s.fall!
  const r = s.ride as Wheel
  const t = (s.tick - off.tick) * DT
  const now = (at: number): boolean => t >= at && t - DT < at
  const upright = toQuat(leaning(off.yaw, 0))
  const ahead: V3 = [Math.cos(off.yaw), 0, -Math.sin(off.yaw)]
  // He turns over all the way, and comes down on his bottom.
  const slow = clamp((off.sits - t) / 0.3)
  const spins = t < T.hang ? 0.15 : t < off.hit ? 1 : t < off.leaves ? 0.1 : 1.3
  f.him = { ...f.him, at: along(off.him, t), q: slow < 1 ? between(f.him.q, upright, 0.25) : spun(f.him.q, mul(off.spin, spins), DT) }
  const homes = t > off.scoop - 0.12
  const axle: V3 = [Math.sin(off.yaw), 0, Math.cos(off.yaw)]
  f.thing = { ...f.thing, at: along(off.it, t), q: homes ? between(f.thing.q, upright, 0.3) : spun(f.thing.q, t < 0.24 ? mul(axle, -8) : add(mul(axle, 7), ahead, 3), DT) }
  r.at = add(f.him.at, [0, 1, 0], -T.middle)
  if (now(off.hit)) {
    say(s, 'boing', 4, f.him.at, 0.9)
    say(s, 'edge', 3, f.him.at, Math.max(0, f.from.at[1] - f.him.at[1] + T.middle), ACTS[off.act]!.id)
  }
  if (now(off.lands)) say(s, 'boing', 1, f.thing.at, 0.5)
  if (now(off.sits)) {
    f.still = s.tick
    say(s, 'land', 2, f.him.at, 0.7, 'him')
  }
  if (off.onHead && now(off.sits + 0.12)) say(s, 'bump', 3, f.thing.at, 0.8, 'head')
  if (now(off.scoop - 0.02)) f.on = s.tick + Math.round((off.last - t) / DT)
  if (t < off.last) return false
  s.fall = null
  Object.assign(r, newWheel({ at: off.seat, yaw: off.yaw }), { help: 60, v: 3.2, radius: r.radius, whole: r.whole, turn: 1.2 })
  say(s, 'up', 1, r.at)
  return true
}
