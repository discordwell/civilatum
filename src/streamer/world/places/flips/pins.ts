import { cross, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { Distant, lathe } from '../../../roll/props/kit'
import { speedOf } from '../../ride/cars'
import { say } from '../../ride/moments'
import { about, times, toFrame } from '../../ride/turns'
import type { Actor, Loose, LooseKind, Quat, Site, State, World } from '../../types'
import { F, pins, PINS, PINS_LATER } from './plan'
import { beatOf, hopAt } from './quake'
import { C } from './shapes'

// Pins as big as a car. Whoever runs into them sends them flying, each its own way, and always one more falls, a second late. When
// nobody is among them any more they hop back into their places, one after the other.

const HIGH = 3
export const BIGPIN: LooseKind = {
  id: 'bigpin', shape: 'post', half: [1, HIGH, 1], mass: 0.4, bounce: 0.5, drag: 0.01, noise: 'pin', back: 0,
  draw: (s) => lathe(s, turned([0, -HIGH, 0], 0), [[0, 0.62], [0.3, 0.8], [1.5, 1.1], [2.5, 0.98], [3.45, 0.52, C.red], [3.72, 0.46, C.white], [3.95, 0.44, C.red], [4.2, 0.46], [4.95, 0.68],
    [5.5, 0.62], [5.9, 0.36], [6, 0.12]], C.white, s instanceof Distant ? 23 : 36, 1),
}

const T = {
  /** So hard a hit is a blow, m/s; how far it reaches, and how far it runs in a tick. */
  hard: 5.5, wide: 12, runs: 0.4,
  /** So fast all ten fall. */
  strike: 17,
  /** Ticks after the last hit until they begin to hop back, one so long after the other, and how long each hop takes; and how far off he has to be. */
  waits: 240, next: 3, hop: 22, far: 17,
  /** The late one stands there so long before it wobbles, and wobbles so long. */
  thinks: 34, wobbles: 62,
}
export interface PinsState {
  /** Those that have been hit, by their number among the loose things, and when. */
  hit: Record<number, number>
  last: number
  /** He has hit one himself since all ten stood. */
  his?: boolean
  /** The fastest he has been in the last few ticks. */
  came?: { v: V3; tick: number }
  late: { i: number; at: number } | null
  /** Hit hard, the blow runs through all of them from here, and lifts one after the other. `spares` are those it forgets: the harder it was, the fewer. */
  blow: { at: number; x: number; z: number; v: V3; spares: number[] } | null
  /** Hopping back: which, from where, since when. */
  hops: { i: number; from: V3; q: Quat; at: number } | null
  /** In the air since the car has landed (quake.ts), upright, each over its own place. */
  bobs?: number[]
}
const NEW = (): PinsState => ({ hit: {}, last: -9999, late: null, blow: null, hops: null })

const mine = new WeakMap<World, number[]>()
const numbers = (w: World): number[] => {
  let all = mine.get(w)
  if (!all) mine.set(w, all = w.loose.flatMap((l, i) => (l.kind === BIGPIN ? [i] : [])))
  return all
}
/** How many lie, or have been knocked out of their places. */
export const pinsDown = (w: World, s: State): number => s.loose.filter((l) => w.loose[l.i].kind === BIGPIN
  && (toFrame(l.q, l.at).y[1] < 0.75 || Math.hypot(l.at[0] - w.loose[l.i].at[0], l.at[2] - w.loose[l.i].at[2]) > 1.6)).length
/** Every pin back in its place at once: for a new evening. */
export function standPins(w: World, s: State): void {
  s.loose = s.loose.filter((l) => w.loose[l.i].kind !== BIGPIN)
  s.cast[pinsActor.id] = NEW()
}

/** The same dice for the same pin at the same tick. */
const roll = (i: number, tick: number, n: number): number => {
  const x = Math.sin(i * 12.9898 + tick * 78.233 + n * 37.719) * 43758.5453
  return x - Math.floor(x)
}

export const pinsActor: Actor<PinsState> = {
  id: 'flips.pins', at: [PINS.x + 6, F, PINS.z], wakes: 400,
  begin: NEW,
  step(me, s, w) {
    const him = s.fall?.him.at ?? s.ride.at
    // As fast as he came: the first pin has taken half of it before anybody asks.
    const now = moves(s), kept = me.came && s.tick - me.came.tick < 9 && Math.hypot(...me.came.v) > Math.hypot(...now), v = kept ? me.came!.v : now
    if (!kept) me.came = { v: now, tick: s.tick }
    for (const l of s.loose) {
      if (w.loose[l.i].kind !== BIGPIN || me.hit[l.i] !== undefined || me.hops?.i === l.i || me.late?.i === l.i || l.quiet >= 16) continue
      if (Math.hypot(...l.v) < 1.6) continue
      const near = Math.hypot(l.at[0] - him[0], l.at[2] - him[2]) < 5.5
      const fast = Math.hypot(...v), his = near && fast > T.hard
      // The first that falls, and his own first one: whatever had knocked one over before him had taken the strike away from him.
      if (!Object.keys(me.hit).length || (his && !me.his)) {
        say(s, 'strike', his ? 4 : 2, l.at, clamp(fast / 22), 'flips.pins')
        // The late one is one of the last row.
        if (his) {
          me.his = true
          const first = Math.floor(roll(l.i, s.tick, 9) * 4), flat = Math.hypot(v[0], v[2]), n = flat > T.strike ? 1 : flat > 12.5 ? 2 : 3
          // Of the ten he has run into.
          const ten = Math.floor(numbers(w).indexOf(l.i) / 10) * 10
          me.blow = { at: s.tick, x: him[0], z: him[2], v, spares: Array.from({ length: n }, (_, k) => numbers(w)[ten + 6 + ((first + k) % 4)]) }
        }
      }
      fly(me, s, l, near ? v : [l.v[0] * 1.6, 0, l.v[2] * 1.6], near ? him : [l.at[0] - l.v[0], 0, l.at[2] - l.v[2]])
    }
    if (me.blow) blow(me, s, w)
    bob(me, s, w, him)
    falls(me, s, w)
    // Home again.
    const down = numbers(w).filter((i) => me.hit[i] !== undefined)
    if (!down.length) me.his = false
    if (me.hops) hop(me, s, w)
    else if (down.length && s.tick - me.last > T.waits && Math.hypot(him[0] - w.loose[down[0]].at[0], him[2] - w.loose[down[0]].at[2]) > T.far) {
      const l = s.loose.find((o) => o.i === down[0])
      if (l) me.hops = { i: l.i, from: l.at, q: l.q, at: s.tick + T.next }
      else delete me.hit[down[0]]
    }
  },
  draw() {},
}

/** With every landing of the car those that stand hop where they stand. Whoever is near one finds it on its foot. */
function bob(me: PinsState, s: State, w: World, him: V3): void {
  const beat = beatOf(s), up = (me.bobs ??= [])
  if (!beat && !up.length) return
  for (const i of numbers(w)) {
    const { at, q } = w.loose[i], l = s.loose.find((o) => o.i === i), mine = up.includes(i)
    if (me.hit[i] !== undefined || me.late?.i === i || me.hops?.i === i || (l && !mine) || (l && l.quiet < 16)) {
      if (mine) up.splice(up.indexOf(i), 1)
      continue
    }
    const near = Math.hypot(at[0] - him[0], at[2] - him[2]) < 4.5, { up: high, u } = near ? { up: 0, u: 0 } : hopAt(beat, at[0], at[2], 0.95, 0.05 * roll(i, 0, 5))
    if (!high) {
      if (!mine) continue
      up.splice(up.indexOf(i), 1)
      s.loose = s.loose.filter((o) => o !== l)
      continue
    }
    // It sways a little up there, each its own way.
    const a = roll(i, 1, 6) * 6.28, turn = about([Math.cos(a), 0, Math.sin(a)], 0.13 * Math.sin(Math.min(1, u) * Math.PI * 2)), it = { at: [at[0], at[1] + high, at[2]] as V3, q: times(turn, q) }
    if (l) Object.assign(l, it)
    else {
      s.loose.push({ i, ...it, v: [0, 0, 0], w: [0, 0, 0], quiet: 16 })
      up.push(i)
    }
  }
}

/** How he moves, with or without what he rides. */
const moves = (s: State): V3 => (s.fall ? s.fall.him.v : s.ride.kind === 'car' ? speedOf(s.ride) : [Math.cos(s.ride.yaw) * s.ride.v, s.ride.vy, -Math.sin(s.ride.yaw) * s.ride.v])

function blow(me: PinsState, s: State, w: World): void {
  const b = me.blow!
  const far = (s.tick - b.at) * T.runs + 2.5
  if (far > T.wide) return void (me.blow = null)
  for (const i of numbers(w)) {
    if (me.hit[i] !== undefined || b.spares.includes(i)) continue
    let l = s.loose.find((o) => o.i === i)
    const { at, q } = l ?? w.loose[i]
    if (Math.hypot(at[0] - b.x, at[2] - b.z) > far) continue
    if (!l) s.loose.push(l = { i, at, q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
    fly(me, s, l, b.v, [b.x, 0, b.z])
  }
}

/** Up and away from whatever hit it, which came from there with this speed. */
function fly(me: PinsState, s: State, l: Loose, by: V3, from: V3): void {
  const fast = clamp(Math.hypot(...by), 5, 22)
  const [dx, dz] = [l.at[0] - from[0], l.at[2] - from[2]]
  const d = Math.hypot(dx, dz) || 1
  const [a, b, c] = [1, 2, 3].map((n) => roll(l.i, s.tick, n) * 2 - 1)
  const out: V3 = [by[0] * 0.35 + (dx / d) * fast * 0.5 + a * 2, 5 + fast * (0.5 + 0.28 * b), by[2] * 0.35 + (dz / d) * fast * 0.5 + c * 2]
  l.v = out
  const over = cross([0, 1, 0], out)
  const k = (1.8 + 2 * roll(l.i, s.tick, 4)) / (Math.hypot(...over) || 1)
  l.w = [over[0] * k + c, a * 1.6, over[2] * k + b]
  l.quiet = 0
  me.hit[l.i] = s.tick
  me.last = s.tick
}

/** One of those that still stand thinks it over, wobbles, and falls. */
function falls(me: PinsState, s: State, w: World): void {
  if (!me.late) {
    const gone = Object.keys(me.hit).length
    if (gone < 5 || s.tick - me.last !== 24) return
    const stands = numbers(w).find((i) => me.hit[i] === undefined)
    if (stands !== undefined) me.late = { i: stands, at: s.tick }
    return
  }
  const { i, at } = me.late
  const t = s.tick - at - T.thinks
  if (t < 0) return
  const { at: home, q } = w.loose[i]
  let l = s.loose.find((o) => o.i === i)
  if (!l) s.loose.push(l = { i, at: home, q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
  const a = roll(i, at, 1) * 6.28
  const axis: V3 = [Math.cos(a), 0, Math.sin(a)]
  if (t < T.wobbles) {
    // Round on its foot, wider and wider.
    const lean = 0.2 * (t / T.wobbles) ** 1.4 * Math.sin(t * 0.3)
    const turn = about(axis, lean)
    const f = toFrame(times(turn, q), home)
    Object.assign(l, { q: times(turn, q), at: [home[0] + f.y[0] * HIGH, home[1] - HIGH + f.y[1] * HIGH + Math.abs(lean), home[2] + f.y[2] * HIGH], v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
    return
  }
  const side = cross(axis, [0, 1, 0])
  l.w = [axis[0] * 1.5, 0, axis[2] * 1.5]
  l.v = [side[0] * 3, 0.5, side[2] * 3]
  l.quiet = 0
  me.hit[i] = s.tick
  me.last = s.tick
  me.late = null
}

function hop(me: PinsState, s: State, w: World): void {
  const { i, from, q, at } = me.hops!
  const t = (s.tick - at) / T.hop
  if (t < 0) return
  const l = s.loose.find((o) => o.i === i)
  const home = w.loose[i]
  if (!l || t >= 1) {
    s.loose = s.loose.filter((o) => o.i !== i)
    delete me.hit[i]
    me.hops = null
    say(s, 'knock', 1, home.at, 0.5, BIGPIN.noise)
    return
  }
  const u = ease(t)
  const turn = q.map((v, k) => v + (home.q[k] * (q.reduce((sum, a, n) => sum + a * home.q[n], 0) < 0 ? -1 : 1) - v) * ease(t * 1.3)) as unknown as Quat
  const long = Math.hypot(...turn) || 1
  l.q = turn.map((v) => v / long) as unknown as Quat
  l.at = [from[0] + (home.at[0] - from[0]) * u, from[1] + (home.at[1] - from[1]) * u + 4 * t * (1 - t) * 4.5, from[2] + (home.at[2] - from[2]) * u]
  l.v = [0, 0, 0]
  l.w = [0, 0, 0]
  l.quiet = 16
}

export const setPins = (later: boolean) => (site: Site): void => {
  for (const [x, z] of pins(PINS.x, later ? PINS_LATER.z : PINS.z)) site.loose(BIGPIN, x, z)
  site.actor(pinsActor)
}
