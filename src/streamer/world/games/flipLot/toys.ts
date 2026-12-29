import { atIn, mix3, turned } from '../../../deadwatch/ending/mesh'
import { ease, wrap } from '../../../roll/math'
import { aimCannon, BARREL, barrelOf, cannon, type CannonState } from '../../places/flips/cannon'
import { BUCKETS, CANNON, CANVAS, DECK, DOWN, edge, F, LOT, PIPE, PIPE_HIGH, PIPE_LIP } from '../../places/flips/plan'
import { box, type BoxState } from '../../places/flips/box'
import { bucket, HOP, inBucket, moon, MOON, moveBucket, type BucketState, type MoonState } from '../../places/flips/toys'
import { G, heart } from '../../ride/cars'
import { quatOf } from '../../ride/loose'
import { say } from '../../ride/moments'
import { throwOut } from '../../ride/thrown'
import type { Car, Input, State, V3, World } from '../../types'
import type { Did } from './go'
import { HALF, juryOf, rowOf } from './jury'
import { flying, lands, sitsUp } from './out'
import type { Evening } from './state'

// What he can come down in, and where the cannon sends him: the park has the things, the evening says which of them there are.

/** The third asks for less every evening: what he wants draws from further away. */
const DRAWS = [2, 3.4, 5]
const LOWER = [0, 10, 26]
const further = (r: Evening): number => DRAWS[Math.min(r.round, 2)]!

/** Where the bucket stands: first beside the way from the canvas to the pins, where one comes past in any case. */
const STANDS: readonly (readonly [number, number])[] = [[219, -157], ...BUCKETS.slice(1), BUCKETS[0]!]

/** At the beginning of an evening. */
export function setUp(r: Evening, s: State): void {
  const b = s.cast[bucket.id] as BucketState
  const [x, z] = STANDS[r.bucket % STANDS.length]!
  Object.assign(b, { shown: r.level >= 1, draws: r.wish === 'bucket' ? further(r) : 2, x, z })
  // Every evening it hangs lower.
  Object.assign(s.cast[moon.id] as MoonState, { shown: r.level === 3 || r.wish === 'moon', low: r.wish === 'moon' ? LOWER[Math.min(r.round, 2)] : 0 })
  ;(s.cast[box.id] as BoxState).dial = r.level === 3 ? 20 : 12
  aim(s)
}

/** On the deck, where the line begins: the way back up for whoever drives into the cannon. */
export const TOP: V3 = [139.6, F + DECK.high, DOWN.line]

/** The cannon points at the deck: so one gets up there again. */
export const aim = (s: State): void => aimCannon(s, TOP, 0)

/** With him alone in it, it turns: to the bucket, or to the three if he wants to see that, or else to the canvas. */
function turns(r: Evening, s: State, me: CannonState): void {
  const load = me.load!, t = s.tick - load.tick
  const j = juryOf(s), b = s.cast[bucket.id] as BucketState
  const to: V3 = r.wish === 'jury' && !r.seen && j ? j.at : b.shown ? [b.x, F + 2, b.z] : [CANVAS.x, F + CANVAS.high, CANVAS.z]
  Object.assign(load, { to, short: to === j?.at ? 2 : 5 })
  // Two ears come up over the lip, and turn.
  if (s.fall && t > 8) {
    const at = atIn(barrelOf(me), [BARREL.long - 1 + 1.05 * ease((t - 8) / 12) + (t > 30 ? 0.05 * Math.sin(t * 0.5) : 0), 0, 0])
    Object.assign(s.fall.him, { at, q: quatOf(turned(at, me.yaw, 0, BARREL.tilt - Math.PI / 2)) })
  }
  if (t > 6 && t < 48) me.yaw = wrap(me.yaw + wrap(Math.atan2(-(to[2] - CANNON.z), to[0] - CANNON.x) - me.yaw) * 0.14)
}

/** From the third evening on the bucket has had enough of waiting: it hops to where he comes down, and if he sits beside it all the same, over him. */
export function follow(r: Evening, s: State, w: World, key: Input): void {
  const f = flying(s), b = s.cast[bucket.id] as BucketState
  if (r.round < 2 || r.wish !== 'bucket' || r.seen) return void (r.scoop = 0)
  if (r.scoop) {
    if (s.tick < r.scoop) return void (s.fall && sitsUp(s.fall, s.ride.yaw))
    r.scoop = 0
    return s.fall ? inBucket(s) : undefined
  }
  if (r.go && s.fall?.still === s.tick && !s.moments.some((m) => m.tick === s.tick && m.kind === 'bucket') && edge(s.fall.him.at[0], s.fall.him.at[2]) < -1.5 && s.fall.him.at[1] < F + 2.2) {
    moveBucket(s, [s.fall.him.at[0], s.fall.him.at[2]])
    r.scoop = s.tick + HOP
    Object.assign(s.fall, { still: r.scoop + 1, up: r.scoop + 99 })
    return
  }
  if (!s.fall) inHisWay(r, s, w, b)
  if (!f || s.held || s.tick - b.since < 44) return
  const l = lands(w, f, key)
  if (!l || l.in < 0.45) return
  let [x, , z] = l.at
  for (let i = 0; i < 20 && edge(x, z) > -2.5; i++) [x, z] = [x + (LOT.x - x) * 0.03, z + (LOT.z - z) * 0.03]
  if (Math.hypot(x - b.x, z - b.z) > 2.5) moveBucket(s, [x, z])
}

/** And whoever stays in his seat for a quarter of a minute has it before his bonnet: the car stops, and he does not. */
function inHisWay(r: Evening, s: State, w: World, b: BucketState): void {
  const c = s.ride as Car
  if (r.t < 900 || s.tick - b.since < 480 || s.held || s.rail || c.air || c.v < 14) return
  const far = c.v * 1.05, x = c.at[0] + Math.cos(c.yaw) * far, z = c.at[2] - Math.sin(c.yaw) * far
  const g = w.solid.under(x, F + 5, z)
  if (edge(x, z) > -4 || Math.abs(c.at[1] - F) > 0.8 || !g || g.y > F + 0.3 || w.solid.ray(heart(c), [x, F + 1.4, z])) return
  moveBucket(s, [x, z])
}

/** The car is wider than the barrel: it goes in all the same, and sticks out of its mouth from the waist on, with him in it, and trembles. Shot, it is long and
 * thin first, and then itself again. */
const FITS: V3 = [0.86, 0.68, 0.68], LONG: V3 = [1.7, 0.6, 0.6], SPRINGS = 30
function squeeze(me: CannonState, s: State, c: Car): void {
  const t = me.load?.who === 'car' ? s.tick - me.load.tick : -1, shot = s.tick - me.fired
  if (t >= 0) {
    const f = barrelOf(me), u = ease((t - 6) / 22), k = ease(t / 9), shakes = t > 44 ? Math.sin(t * 2.1) * 0.05 : 0
    if (t > 6) c.at = atIn(f, [2 + (BARREL.long - 1.1) * u + shakes, -1.15, 0])
    Object.assign(c, { yaw: me.yaw, pitch: BARREL.tilt * ease(t / 9), roll: 0, v: 0, side: 0, vy: 0, squash: mix3([1, 1, 1], FITS, k) })
  } else if (c.squash) {
    const k = Math.exp(-shot / 7) * Math.cos(shot * 0.42)
    c.squash = shot < SPRINGS && shot >= 0 ? mix3([1, 1, 1], LONG, k) : undefined
  }
}

/** Whoever drives at its door need not aim: it draws him in. And he need not steer to come down on the deck. */
export function byCannon(r: Evening, s: State): void {
  const c = s.ride as Car
  const me = s.cast[cannon.id] as CannonState
  // From the third evening on it takes him and leaves the car at its door, if that is what the third wants to see.
  if (me.load?.who === 'car' && me.load.tick === s.tick && r.round > 1 && !r.seen && (r.wish === 'fly' || r.wish === 'bucket')) {
    throwOut(s, c, [0, 0, 0], { at: c.at, n: [0, 1, 0], hard: 0, floor: c.floor })
    s.moments.pop()
    Object.assign(c, { v: 0, side: 0, vy: 0 })
    Object.assign(me.load, { who: 'him', from: s.fall!.him.at })
  }
  if (me.load?.who === 'him') turns(r, s, me)
  squeeze(me, s, c)
  if (s.moments.some((m) => m.tick === s.tick && m.kind === 'bang') && !s.fall) r.shot = s.tick
  if (s.fall || s.rail) return void (r.shot = 0)
  if (r.shot) {
    // On the way to the deck.
    if (s.held) return
    const [dx, dz] = [TOP[0] - c.at[0], TOP[2] - c.at[2]]
    const high = c.at[1] - TOP[1], left = (c.vy + Math.sqrt(Math.max(0, c.vy ** 2 + 2 * G * Math.max(0, high)))) / G
    if (c.air > 3 && left > 0.05) {
      const [vx, vz] = [dx / left, dz / left], [cy, sy] = [Math.cos(c.yaw), Math.sin(c.yaw)]
      return void Object.assign(c, { v: vx * cy - vz * sy, side: vx * sy + vz * cy })
    }
    return
  }
  if (c.air > 3 || c.v < 1 || s.held) return
  const [cy, sy] = [Math.cos(me.yaw), -Math.sin(me.yaw)]
  const [x, z] = [c.at[0] - CANNON.x, c.at[2] - CANNON.z]
  const along = x * cy + z * sy, side = z * cy - x * sy
  if (along > -3 || along < -17 || Math.abs(side) > 1.2 - along * 0.32 || Math.abs(wrap(c.yaw - me.yaw)) > 0.8) return
  const k = 1 - (along + 17) / -14
  c.yaw = wrap(c.yaw + wrap(me.yaw + side / Math.max(4, -along) - c.yaw) * (0.05 + 0.1 * Math.abs(k)))
  c.at = [c.at[0] + sy * side * 0.03, c.at[1], c.at[2] - cy * side * 0.03]
}

/** What he runs into up there. */
export function meet(r: Evening, s: State, did: (what: Did) => void): void {
  const c = s.ride as Car
  const at = s.fall ? s.fall.him.at : heart(c)
  const flies = s.fall ? s.tick < s.fall.still : c.air > 3
  if (!flies || !r.go) return
  const m = s.cast[moon.id] as MoonState
  if (m.shown && !r.go.n.moon && Math.hypot(at[0] - MOON.x, at[1] - F - MOON.y + (m.low ?? 0), at[2] - MOON.z) < MOON.r + (r.wish === 'moon' ? further(r) : 1.4)) {
    m.hit = s.tick
    did('moon')
    say(s, 'moon', 5, at, 1, moon.id)
  }
  if (!r.go.n.lip && Math.abs(at[2] - PIPE.z) < PIPE_LIP + PIPE.deck && at[0] > PIPE.x0 && at[0] < PIPE.x1 && at[1] > F + PIPE_HIGH + 2.4) did('lip')
  jury(r, s, at, did)
}

/** Into the three of them. */
function jury(r: Evening, s: State, at: V3, did: (what: Did) => void): void {
  const me = juryOf(s)
  // Down on the floor it is they who come to him.
  if (!me || r.go!.n.jury || at[1] < F + 3.8) return
  const row = rowOf(me)
  const d: V3 = [at[0] - me.at[0], at[1] - me.at[1] - 1, at[2] - me.at[2]]
  const along = d[0] * row[0] + d[2] * row[2], deep = d[0] * Math.cos(me.yaw) - d[2] * Math.sin(me.yaw)
  const more = r.wish === 'jury' ? further(r) * 0.5 : 0.6
  if (Math.abs(along) > HALF[0] + more || Math.abs(deep) > HALF[2] + more || Math.abs(d[1]) > 1.6 + more) return
  did('jury')
  say(s, 'jury', 5, me.at)
  const it = s.fall ? s.fall.him : null
  const v: V3 = it ? it.v : [Math.cos(c(s).yaw) * c(s).v, c(s).vy, -Math.sin(c(s).yaw) * c(s).v]
  me.swayV += Math.sign(along || 1) * 0.02
  me.ducks.forEach((o, i) => Object.assign(o, { act: 'fly', hopV: 8.5 + 2 * ((i * 2 + 1) % 3), hop: 0.05, up: 0, toUp: 0 }))
  // They go up, and he goes on, a little slower and a little higher.
  if (it) it.v = [v[0] * 0.55, Math.max(4, v[1] * -0.4), v[2] * 0.55]
  else Object.assign(c(s), { v: c(s).v * 0.6, vy: Math.max(3, c(s).vy * -0.4) })
}
const c = (s: State): Car => s.ride as Car

/** After a go in the bucket it hops to its next place. */
export function moveOn(r: Evening, s: State): void {
  r.bucket++
  moveBucket(s, STANDS[r.bucket % STANDS.length]!)
}
