import { add, atIn, cross, dirIn, mul } from '../../deadwatch/ending/mesh'
import { clamp, wrap } from '../../roll/math'
import type { Car, Input, State, Tumbler, V3, World } from '../types'
import { DT, type Felt, type Road } from './carbody'
import { CARS, frameOf, G, speedOf, turnsOf } from './cars'
import { quatOf, spun } from './loose'
import { say } from './moments'

// What is broken about the cars, each a switch on `s.bugs` (their words are in builds/bugs.ts). Each is funny at once, and one
// can go on playing: it has a beginning and an end, or one finds the trick of it. `c.bug` remembers how far each has got.

/** fallThrough: every so many ticks the floor is gone for so many. */
const FLOOR = { every: 480, gone: 80, sky: 26 }
/** wheelsOff: at this speed they go, for so many ticks, and it crawls at this much of its top. */
const WHEELS = { at: 9, gone: 240, back: 50, rest: 600, low: 0.34 }
const HOLE = null
/** iceRoad: what its tyres hold sideways and how they still pull; how hard its tail wags, rad/s², and how fast, rad/s. */
const ICE = { grip: 0.06, claws: 0.6, wags: 42, beat: 7 }

/** Before it drives: what the keys and the road have become. */
export function oddly(w: World, s: State, c: Car, key: Input, road: Road): Input {
  const has = (id: string) => s.bugs.includes(id)
  const input = { ...key }
  const b = c.bug
  if (has('steerInverted')) input.lean = -(key.lean ?? 0)
  if (has('reverseOnly')) {
    input.drive = -(key.drive ?? 0)
    road.back = CARS[c.model].top * 0.6
  }
  if (has('iceRoad') && c.floor === 'road') {
    road.grip = ICE.grip
    road.claws = ICE.claws
    // With his foot down its tail wags, as a dog's does on a kitchen floor.
    const wags = c.air ? 0 : (key.drive ?? 0) * (1 - 0.7 * clamp(Math.abs(c.v) / 18))
    c.spin = [c.spin[0], c.spin[1] + ICE.wags * wags * Math.cos(s.tick * DT * ICE.beat) * DT, c.spin[2]]
  }
  if (has('hornStuck')) {
    s.input.squeak = true
    if (s.tick % 48 === 1) say(s, 'honk', 1, c.at)
  }
  if (has('fallThrough')) {
    const t = s.tick % FLOOR.every, opens = FLOOR.every - FLOOR.gone
    if (t === opens && !c.air) {
      Object.assign(b, { hole: 1, x: c.at[0], y: c.at[1], z: c.at[2] })
      say(s, 'gone', 4, c.at)
    }
    if (b.hole) {
      road.under = () => HOLE
      road.touch = () => []
      road.ray = () => null
      // Somebody may have held it when that was over.
      if (t < opens) {
        delete b.hole
        c.at = [b.x + c.v * Math.cos(c.yaw) * 0.6, b.y + FLOOR.sky, b.z - c.v * Math.sin(c.yaw) * 0.6]
        Object.assign(c, { vy: -4, spin: [2.2, 0, 1.4], air: 20 })
        say(s, 'sky', 3, c.at)
      }
    }
  }
  if (b.off) {
    road.fast = (road.fast ?? 1) * (4 / CARS[c.model].top)
    road.low = WHEELS.low
  }
  if (b.free) {
    b.free--
    road.g = b.free > 60 ? -1.7 : G * 0.4
    if (!b.free) delete b.free
    c.v *= 0.992
  }
  if (b.top) road.grip = 0.02
  void w
  return input
}

/** After it has driven. */
export function afterwards(w: World, s: State, c: Car, felt: Felt, key: Input) {
  const has = (id: string) => s.bugs.includes(id)
  const b = c.bug
  const hard = felt.landed && felt.up > 12 ? felt.landed : 0
  const turned = hard > 0 && Math.max(...turnsOf(c)) > 0

  if (has('wheelsOff')) {
    if (b.ready) b.ready--
    if (!c.lost.length && !b.ready && !s.fall && (Math.abs(c.v) > WHEELS.at || hard > 9)) {
      const f = frameOf(c), v = speedOf(c)
      c.lost = CARS[c.model].wheels.map((at, i): Tumbler => {
        const away = dirIn(f, [i < 2 ? 5 : 1, 5 + i, at[2] > 0 ? 3 + i : -3 - i])
        return { at: atIn(f, at), q: quatOf(f), v: add(mul(v, 1.15), away), w: [0, 0, 0] }
      })
      b.off = WHEELS.gone
      say(s, 'wheels', 4, c.at)
    }
    if (b.off) rollOff(w, s, c)
  }
  if (has('spinForever')) {
    if (turned && !b.top) {
      b.top = 210
      say(s, 'spins', 3, c.at)
    }
    if (b.top) {
      b.top--
      c.trick = [0, 0]
      const v = speedOf(c)
      // In the end its nose finds the way it goes.
      const off = wrap(Math.atan2(-v[2], v[0]) - c.yaw)
      c.spin = [c.spin[0], b.top > 24 ? 11 : off * 8, c.spin[2]]
      // It goes round in circles, and where one steers all the same.
      const a = -((key.lean ?? 0) * 1.5 + 0.7) * DT
      const [vx, vz] = [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[2] * Math.cos(a) - v[0] * Math.sin(a)]
      const fast = Math.hypot(vx, vz) || 1
      const want = clamp(fast + (key.drive ?? 0) * 8 * DT, 4, 18) / fast
      setSpeed(c, [vx * want, v[1], vz * want])
      if (!b.top) delete b.top
    }
  }
  if (has('bounceDoubles') && hard > 2.5 && !b.spent) {
    c.vy = Math.min(62, hard * 2)
    c.air = 1
    if (c.vy > 55) b.spent = 1
  }
  if (b.spent && c.air && c.at[1] > 110 && !b.space) {
    b.space = 1
    say(s, 'space', 5, c.at)
  }
  if (b.spent && hard && b.space) {
    delete b.spent
    delete b.space
    c.vy = 0
    c.dent = 1
  }
  if (has('gravityQuits')) {
    if (turned) b.light = 1
    if (b.light && felt.hopped) {
      delete b.light
      b.free = 270
      say(s, 'floats', 4, c.at)
    }
  }
  if (has('landingExplodes')) {
    if (hard > 5 && felt.up > 24 && !b.apart) {
      b.apart = 1
      say(s, 'apart', 4, c.at)
    }
    if (b.apart) {
      const t = (b.apart++ - 1) * DT
      c.burst = t < 0.25 ? 1 - (1 - t / 0.25) ** 2 : t < 0.7 ? 1 : Math.max(0, 1 - ((t - 0.7) / 0.4) ** 2)
      if (t > 1.1) {
        c.burst = 0
        delete b.apart
        say(s, 'whole', 2, c.at)
      }
    }
  }
}

function setSpeed(c: Car, v: V3) {
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw)
  c.v = v[0] * cy - v[2] * sy
  c.side = v[0] * sy + v[2] * cy
  c.vy = v[1]
}

/** Four wheels that are free at last. Then they come back, one after the other, and jump on. */
function rollOff(w: World, s: State, c: Car) {
  const b = c.bug
  b.off--
  const f = frameOf(c), k = CARS[c.model]
  c.lost.forEach((t, i) => {
    const r = k.wheels[i][1]
    const home = atIn(f, k.wheels[i])
    const left = b.off - i * 9
    if (left < WHEELS.back) {
      const u = clamp(1 / Math.max(1, left))
      t.at = [0, 1, 2].map((j) => t.at[j] + (home[j] - t.at[j]) * u + (j === 1 && left > 12 ? 0.12 : 0)) as unknown as V3
      t.w = mul(f.z, -14)
    } else {
      let v = add(t.v, [0, -G * DT, 0])
      let at = add(t.at, v, DT)
      const g = w.solid.under(at[0], at[1] + 1, at[2])
      if (g && at[1] < g.y + r) {
        at = [at[0], g.y + r, at[2]]
        v = [v[0] * 0.997, v[1] < -2 ? -v[1] * 0.55 : 0, v[2] * 0.997]
      }
      for (const hit of w.solid.touch(at, r * 0.8)) if (hit.n[1] < 0.6) {
        const into = v[0] * hit.n[0] + v[2] * hit.n[2]
        if (into < 0) v = add(v, hit.n, -1.7 * into)
      }
      // Each has a way of its own, round and round.
      const a = (i - 1.5) * 0.5 * DT
      v = [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], v[2] * Math.cos(a) - v[0] * Math.sin(a)]
      t.at = at
      t.v = v
      t.w = mul(cross([0, 1, 0], v), 1 / r)
    }
    t.q = spun(t.q, t.w, DT)
  })
  if (b.off > 0) return
  c.lost = []
  delete b.off
  b.ready = WHEELS.rest
  c.vy += 3
  say(s, 'wheelsBack', 2, c.at)
}
