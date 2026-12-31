import { add, type Sink } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride'
import { heightAt } from '../../solid'
import type { Actor, Site, State, V3, Way, World } from '../../types'
import { BALL, crumpled, flat, meets, onTrack, rolled, trackOf, type Pressed, type Track } from './ball'
import { knocked, ready, summit } from './beetle'
import { gateOf } from './gate'
import { clamp } from '../../ride/tuning'
import { bear, bearing } from './shape'
import { spared } from './way/acts'
import { bed } from './way/bed'

// Somebody up in the sky throws paper at the basket, and nearly always misses. The mountain is what missed.

export const THROW = 'heap.throw'
const EVERY = 40 * 60
/** Seconds: from the clouds to the rim; from the rim to where it comes down; how long it is seen where it stays. */
const FLIGHT = 4.4, BOUNCE = 1.7, STAYS = 5
const G = 14.5, DT = 1 / 60
/** How fast it rolls down the gully, over the ring road, and into the sea. */
const ROLLS = 15
/** The clock begins when he has first come so near. */
const NEAR = 165

type Kind = 'beetle' | 'gully' | 'in' | 'him'
export interface Thrown {
  /** The next one is thrown at this tick; a number no clock reaches until he is there. */
  next: number
  n: number
  ball: { kind: Kind; tick: number; to: V3; /** It has splashed. */ wet?: boolean } | null
  pressed: Pressed | null
  now: number
}

/** Where they come from: over the plate, out of the clouds; and where they hit the rim. */
const CLOUD: V3 = [-26, 118, 330]
const RIM: Record<Kind, V3> = { beetle: bear(308, 22.6, 46.4 + BALL), gully: bear(286, 22.6, 46.4 + BALL), in: bear(330, 11, 58), him: bear(330, 22.6, 46.4 + BALL) }
const CLEFT: V3 = [-35, 38.9 + BALL, -6]

const arc = (a: V3, b: V3, long: number, t: number): V3 => {
  const u = t / long
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + (G * long * long * u * (1 - u)) / 2, a[2] + (b[2] - a[2]) * u]
}

/** Down the gully and straight on to the sea. */
const seaward: Way = { id: 'heap.paper', points: [[-35, 0, -6], [-40, 0, -8], [-66, 0, -12], [-91.6, 0, -16], [-124, 0, -21], [-164, 0, -29], [-200, 0, -36], [-250, 0, -45], [-296, 0, -52], [-330, 0, -58]] }
const track: Track = trackOf(seaward)
const last = track.long / ROLLS

interface Now { o: V3; go: V3; far: number; v: number; size: number }
/** Where the ball is, `t` seconds after it was thrown; null once there is nothing left to see. */
function at(b: NonNullable<Thrown['ball']>, w: World, t: number): Now | null {
  const rim = b.kind === 'him' ? b.to : RIM[b.kind]
  if (t < FLIGHT) {
    const o = arc(CLOUD, rim, FLIGHT, t)
    return { o, go: [0, 0, -1], far: t * 9, v: 0, size: 1 }
  }
  t -= FLIGHT
  if (b.kind === 'in') return null
  if (b.kind === 'him') {
    // It rolls on over him along the terrace, more or less the way it came; straight on it took him through the wires into the basket (2026-12-30). And not into the bite before the gate.
    const from = bearing(b.to[0], b.to[2]), r = clamp(Math.hypot(b.to[0], b.to[2]), 25.8, 31.5), k = (from < 180 || (from > 240 && from < 325)) ? 1 : -1, a = ((from * Math.PI) / 180) + (k * t * 7) / r
    const go: V3 = [Math.cos(a) * k, 0, -Math.sin(a) * k], o: V3 = [Math.sin(a) * r, b.to[1], Math.cos(a) * r]
    const y = heightAt(w.land, o[0], o[2])
    return t > 2.4 ? null : { o: [o[0], (y || o[1]) + BALL, o[2]], go, far: t * 7, v: 7, size: 1 - Math.max(0, t - 1.9) * 2 }
  }
  const down = b.kind === 'gully' ? CLEFT : b.to
  if (t < BOUNCE) return { o: arc(rim, down, BOUNCE, t), go: [-1, 0, -0.4], far: FLIGHT * 9 + t * 6, v: 0, size: 1 }
  t -= BOUNCE
  if (b.kind === 'beetle') {
    // It stays: a hop to the side, and it sinks into what is there already.
    if (t > STAYS) return null
    const u = Math.min(1, t / 0.9)
    const o = add(b.to, [-3.4, 0.4, 6.4], u)
    return { o: [o[0], o[1] + Math.sin(u * Math.PI) * 1.4 - Math.max(0, t - 1.5) * 0.9, o[2]], go: [-1, 0, 1], far: u * 6, v: 0, size: 1 }
  }
  if (t > last) return null
  const { at: p, go } = onTrack(track, t * ROLLS)
  const y = heightAt(w.land, p[0], p[2])
  // Over the bumps in small hops; and in the sea it floats, and is gone.
  const hop = Math.abs(Math.sin(t * 2.6)) * 1.1 * Math.min(1, t)
  return { o: [p[0], Math.max(y || 0, -1.2) + BALL + (y > 0.5 ? hop : 0), p[2]], go, far: t * ROLLS, v: ROLLS, size: 1 }
}

const actor: Actor<Thrown> = {
  id: THROW, at: [0, 40, 0], wakes: 1e9, seen: 1e9,
  begin: () => ({ next: 1e12, n: 0, ball: null, pressed: null, now: 0 }),
  step(me, s, w) {
    me.now = s.tick
    const [x, , z] = s.ride.at
    if (me.next === 1e12 && Math.hypot(x, z) < NEAR) me.next = s.tick + 100
    if (s.tick >= me.next) {
      const kind: Kind = me.n % 8 === 5 ? 'in' : ready(s) ? 'beetle' : 'gully'
      me.ball = { kind, tick: s.tick, to: summit(w) }
      me.n++
      // In 1.0 they come more often.
      me.next = s.tick + (gateOf(s)?.shut ? EVERY : EVERY * 0.7)
    }
    called(me, s)
    if (!me.ball) return
    const t = (s.tick - me.ball.tick) * DT
    const rim = me.ball.kind === 'him' ? me.ball.to : RIM[me.ball.kind]
    const passed = (sec: number): boolean => t >= sec && t - DT < sec
    if (passed(FLIGHT)) say(s, me.ball.kind === 'in' ? 'fup' : me.ball.kind === 'him' ? 'crump' : 'tonk', me.ball.kind === 'in' ? 4 : 2, rim, 0.8)
    if (me.ball.kind === 'beetle' && passed(FLIGHT + BOUNCE)) knocked(s)
    const now = at(me.ball, w, t)
    if (!now) {
      // Once: it had splashed anew in every tick as long as he was stuck to it.
      if (me.ball.kind === 'gully' && !me.ball.wet) say(s, 'splash', 1, [-330, 0, -58], 0.8)
      me.ball.wet = true
      me.ball = me.pressed ? me.ball : null
      if (me.pressed && flat(me.pressed, s, w, me.pressed.from, me.pressed.go, 99)) me.pressed = me.ball = null
      return
    }
    if (me.pressed) {
      if (flat(me.pressed, s, w, now.o, now.go, (t - (me.pressed.tick - me.ball.tick) * DT) * now.v)) me.pressed = null
      return
    }
    const hit = me.ball.kind !== 'him' && spared(s) ? null : meets(s, now.o, now.go, now.v, THROW)
    if (hit) me.pressed = { ...hit, bed: bed(w, hit.from, now.go, 0) }
  },
  draw(me, sink: Sink, s, _shot, w) {
    const now = me.ball && at(me.ball, w, (s.tick - me.ball.tick) * DT)
    if (now) crumpled(sink, rolled(now.o, now.go, now.far), now.size)
  },
}

export function throws(site: Site): void {
  site.actor(actor)
  // Whoever comes up from the plate looks up: the whole mountain, and what comes out of the sky at it.
  site.lens({ id: 'heap.arrive', at: [0, 10, 141], half: [18, 14, 26], blend: 1.3, eye(s) {
    const { at: [x, y, z], yaw } = s.ride
    if (s.fall || Math.sin(yaw) < 0.5) return null
    return { at: [x + 2.8, y + 2.1, z + 16], aim: [x * 0.5 + 3, y + 14.5, z - 40], up: [0, 1, 0], wide: 0.92 }
  } })
}

/** Whoever squeaks on the terrace is heard up there: the next one comes sooner, and it is meant for him. */
function called(me: Thrown, s: State): void {
  const [x, y, z] = s.ride.at
  if (me.ball || y < 39 || Math.hypot(x, z) > 40 || !s.moments.some((m) => m.kind === 'squeak' && m.tick === s.tick)) return
  me.ball = { kind: 'him', tick: s.tick, to: [x, y + BALL, z] }
  me.next = s.tick + EVERY
}
