import { add, atIn, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { puff } from '../../cast/paint'
import { frameOf } from '../../ride/cars'
import { roll } from '../../ride/dice'
import { STOP } from '../../places/rally/racers'
import { say } from '../../ride/moments'
import { STUFF, type Car, type Input, type State, type V3, type World } from '../../types'
import { throwCone } from './cones'
import { gap } from './course'
import type { Track } from './cups'
import type { Duck, Rally } from './state'

// What is wrong with each of them. The tub slops foam into the bends, the shoe limps, the trolley pulls to the left and takes
// every cone along, the cabinet obeys the sign, and number 1 waves to the stand and does not look where he goes.

const Q = {
  /** The shoe hops once in so many ticks. */
  limp: 72,
  /** Foam: one lump in so many ticks, for so many, so many at once, so wide, and what the tyres hold on it. */
  slop: 34, foam: 240, most: 14, wide: 1.7, grip: 0.3,
  basket: 9,
  /** The cabinet stands at the sign for so many ticks. */
  stands: 60,
}
/** The sign is from before the road went under; it says something only to those who come the way of cup 1. */
export const STOP_AT = STOP

/** The keys as this one presses them; and how far it still is to where he has to stop, or null. */
export function quirk(d: Duck, key: Input, r: Rally, s: State, w: World, t: Track): Input {
  const c = d.car, i = s.tick
  if (s.bugs.includes('hornStuck')) {
    // All of them turn round and glare.
    const him = s.ride.at, a = Math.atan2(c.at[2] - him[2], him[0] - c.at[0]) - c.yaw, to = Math.atan2(Math.sin(a), Math.cos(a))
    d.look += (clamp(to, -2.7, 2.7) - d.look) * 0.08
  }
  if (d.who === 'shoe' && i % Q.limp < 3 && c.v > 6) return { ...key, jump: true }
  if (d.who === 'tub' && Math.abs(c.steer) > 0.4 && c.v > 11 && !c.air && i % Q.slop === 0) {
    r.foam.push({ at: atIn(frameOf(c), [-2, 0.05, c.steer > 0 ? -0.7 : 0.7]), until: i + Q.foam })
    if (r.foam.length > Q.most) r.foam.shift()
  }
  if (d.who === 'trolley' && i % 3 === 0 && !d.held && !d.flew) gather(d, s, w)
  if (d.who === 'one') {
    // The stand is on his right, and his public is in it.
    const at = t.way > 0 ? gap(t, 0, d.s) : -gap(t, 0, d.s)
    const waves = !d.hat && r.go && s.tick > r.go + 600 && at > -34 && at < 24
    d.look += ((waves ? -1.35 * t.way : 0) - d.look) * 0.1
    d.waves = Math.max(0, Math.min(1, d.waves + (waves ? 0.06 : -0.06)))
    if (waves) return { ...key, lean: clamp((key.lean ?? 0) - 0.09 * t.way, -1, 1) }
  }
  return key
}

/** Metres to the sign, for the one who obeys it: null once he has. */
export function toSign(d: Duck, t: Track): number | null {
  if (d.who !== 'cabinet' || t.way < 0) return null
  const left = STOP_AT - d.s, lap = Math.floor(d.gone / t.long)
  if (left < -1 || left > 40 || d.told > lap) return null
  if (left < 1 && d.car.v < 1 && ++d.waits > Q.stands) {
    d.told = lap + 1
    d.waits = 0
  }
  return Math.max(0, left - 0.6)
}

/** Whatever stands or lies near its basket goes into it. */
function gather(d: Duck, s: State, w: World) {
  if (d.bag.length >= Q.basket) return
  const at = d.car.at, moved = new Map(s.loose.map((l) => [l.i, l.at]))
  for (let i = 0; i < w.loose.length; i++) {
    const { kind } = w.loose[i]
    if (kind.noise !== 'cone' || kind.mass > 0.12) continue
    const p = moved.get(i) ?? w.loose[i].at
    if ((p[0] - at[0]) ** 2 + (p[2] - at[2]) ** 2 > 3.4 || Math.abs(p[1] - at[1]) > 2.4) continue
    throwCone(s, i, [p[0], -60, p[2]], [0, 0, 0], [0, 0, 0])
    s.loose.find((l) => l.i === i)!.quiet = 99
    d.bag.push(i)
    say(s, 'takes', 1, at, d.bag.length / Q.basket, 'tk')
    return
  }
}
/** And as it comes down after the great jump it loses all of them. */
export function spill(d: Duck, s: State) {
  const f = frameOf(d.car)
  d.bag.forEach((i, k) => {
    const a = k * 2.4 + roll(s), v = 3 + 3 * roll(s)
    throwCone(s, i, add(f.o, [Math.cos(a) * 1.2, 2.6 + k * 0.3, Math.sin(a) * 1.2]), [d.car.v * Math.cos(d.car.yaw) * 0.6 + Math.cos(a) * v, 2 + v * 0.7, -d.car.v * Math.sin(d.car.yaw) * 0.6 + Math.sin(a) * v],
      [roll(s) * 8 - 4, roll(s) * 8 - 4, roll(s) * 8 - 4])
  })
  if (d.bag.length) say(s, 'spill', 2, f.o, d.bag.length / Q.basket)
  d.bag = []
}

/**
 * On foam and in puddles the tyres hold a third of what they should: what he did a tick ago goes on. `was` is how he moved
 * then, [x, z].
 */
export function slip(r: Rally, s: State, c: Car, wet: readonly (readonly [x: number, z: number, r: number])[]) {
  const now: [number, number] = [c.v * Math.cos(c.yaw) + c.side * Math.sin(c.yaw), c.side * Math.cos(c.yaw) - c.v * Math.sin(c.yaw)]
  r.foam = r.foam.filter((f) => f.until > s.tick)
  const [x, , z] = c.at
  const on = !c.air && (r.foam.some((f) => Math.hypot(f.at[0] - x, f.at[2] - z) < Q.wide + 0.9) || wet.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr))
  if (on && r.goes) {
    const [vx, vz] = [r.goes[0] + (now[0] - r.goes[0]) * Q.grip, r.goes[1] + (now[1] - r.goes[1]) * Q.grip]
    c.v = vx * Math.cos(c.yaw) - vz * Math.sin(c.yaw)
    c.side = vx * Math.sin(c.yaw) + vz * Math.cos(c.yaw)
    if (!r.slips) say(s, 'slips', 1, c.at, 1, 'hiss')
    r.goes = [vx, vz]
  } else r.goes = now
  r.slips = on
}

export function drawFoam(sink: Sink, r: Rally, s: State) {
  for (const [i, f] of r.foam.entries()) {
    const age = clamp((Q.foam - (f.until - s.tick)) / 14), left = clamp((f.until - s.tick) / 40), k = age * left
    for (let j = 0; j < 6; j++) {
      const a = j * 1.05 + i * 2, q = j ? 0.95 : 0
      puff(sink, turned([f.at[0] + Math.cos(a) * q * k, f.at[1], f.at[2] + Math.sin(a) * q * k] as V3, a), [(j ? 0.55 : 0.95) * k + 0.01, (0.2 + 0.07 * (j % 3)) * k + 0.01, (j ? 0.5 : 0.85) * k + 0.01], j % 3 ? white : pale, 9, STUFF.matt)
    }
  }
}
const white = hex(0xffffff), pale = hex(0xd9f4fb)
