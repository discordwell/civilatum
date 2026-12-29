import { turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { honey, ink, lathe, line, oak, sides } from '../../../roll/props/kit'
import { say } from '../../ride'
import type { Actor, Body, Site, State, World } from '../../types'
import { at, part, put } from './bake'
import { HILL, TRACK } from './ground'
import { ox } from './oxen'
import { peg } from './pegs'
import { gangway, gangwaySolid, roofOf, wagon, WAGON } from './river'
import { faceOf, wheat } from './town'
import { clamp, dampen, wrap } from './sums'
import { words } from './words'

// The wagon train goes round the hill of daisies: one ox, three wagons on bars, and a driver who has been asleep since 1985. From
// the hill a platform leads out over it, and one can drop onto a roof, and jump from roof to roof.

const SPEED = 3
/** From the middle of a wagon to the next: 3 m between two roofs. */
const LINK = WAGON.long * 2 + 3
interface TrainMe { d: number; v: number; sag: number[]; sagV: number[]; on: number; wakes: number; waits: number; f: Frame[]
  /** He goes as fast as the wagon he has left. */
  given: boolean }

interface Track { at: Float32Array; n: number; long: number }
const tracks = new WeakMap<World, Track>()
/** The track as points 1 m apart. */
function trackOf(w: World): Track {
  let t = tracks.get(w)
  if (t) return t
  const p = w.ways['trail.track']!.points
  const far = [0]
  for (let i = 1; i < p.length; i++) far.push(far[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![2] - p[i - 1]![2]))
  const long = far[far.length - 1]!
  const n = Math.round(long)
  t = { at: new Float32Array(n * 3), n, long }
  for (let k = 0, i = 1; k < n; k++) {
    const d = (k / n) * long
    while (i < p.length - 1 && far[i]! < d) i++
    const u = (d - far[i - 1]!) / (far[i]! - far[i - 1]! || 1)
    for (let a = 0; a < 3; a++) t.at[k * 3 + a] = p[i - 1]![a]! + (p[i]![a]! - p[i - 1]![a]!) * u
  }
  tracks.set(w, t)
  return t
}
function pointAt(t: Track, d: number): V3 {
  const x = (((d / t.long) * t.n) % t.n + t.n) % t.n
  const i = Math.floor(x), j = (i + 1) % t.n, u = x - i
  return [0, 1, 2].map((a) => t.at[i * 3 + a]! + (t.at[j * 3 + a]! - t.at[i * 3 + a]!) * u) as unknown as V3
}
/** Something with its front and back on the track. */
function onTrack(t: Track, d: number, half: number): Frame {
  const [a, b] = [pointAt(t, d + half), pointAt(t, d - half)]
  const flat = Math.hypot(a[0] - b[0], a[2] - b[2])
  return turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.atan2(b[2] - a[2], a[0] - b[0]), 0, Math.atan2(a[1] - b[1], flat))
}
/** The ox, and then the wagons. */
const framesAt = (w: World, d: number): Frame[] => {
  const t = trackOf(w)
  return [onTrack(t, d + WAGON.long + 4.6, 1.2), ...[0, 1, 2].map((k) => onTrack(t, d - k * LINK, 2.88))]
}

const actor: Actor<TrainMe> = {
  id: 'trail.train', at: [HILL.x, 8, HILL.z], wakes: 170, seen: 330,
  begin: () => ({ d: 0, v: SPEED, sag: [0, 0, 0], sagV: [0, 0, 0], on: -1, wakes: -1e6, waits: 0, f: [], given: false }),
  step(me, s, w) {
    // The ox stops for whoever stands before him. Not for long.
    const nose = me.f[0]
    const r = s.ride
    const ahead = nose ? at(nose, [4.4, 0, 0]).o : null
    const blocked = !!ahead && Math.hypot(r.at[0] - ahead[0], r.at[2] - ahead[2]) < 3 && Math.abs(r.at[1] - ahead[1]) < 2.4
    me.waits = blocked ? me.waits + 1 : 0
    me.v = dampen(me.v, blocked && me.waits < 200 ? 0 : SPEED, 0.05)
    me.d = (me.d + me.v / 60) % trackOf(w).long
    me.f = framesAt(w, me.d)
    const was = me.on
    me.on = -1
    if (!s.fall) for (let k = 0; k < 3; k++) {
      const f = me.f[k + 1]!
      const [dx, dy, dz] = [r.at[0] - f.o[0], r.at[1] - f.o[1], r.at[2] - f.o[2]]
      const [x, z] = [dx * f.x[0] + dz * f.x[2], dx * f.z[0] + dz * f.z[2]]
      if (Math.abs(x) < WAGON.long + 0.4 && Math.abs(z) < 1.7 && dy > 3.2 && dy < roofOf(me.sag[k]! * 0.8) + 0.5) me.on = k
    }
    // Whoever jumps off a wagon goes on with it.
    if (me.on >= 0 && r.air === 0) me.given = false
    if (was >= 0 && r.air && !s.fall && !me.given && me.f[was + 1]!.o[1] + 3 < r.at[1]) {
      me.given = true
      shove(s, me.f[was + 1]!, me.v)
    }
    for (let k = 0; k < 3; k++) {
      // Slowly, or it would fall away under him.
      me.sagV[k] = me.sagV[k]! + (((me.on === k ? 0.26 : 0) - me.sag[k]!) * 42 - me.sagV[k]! * 7) / 60
      me.sag[k] = clamp(me.sag[k]! + me.sagV[k]! / 60, 0, 0.95)
    }
  },
  body(me) {
    const out: Body[] = []
    me.f.forEach((f, i) => {
      const v: V3 = [f.x[0] * me.v, 0, f.x[2] * me.v], turn = -me.v / 28
      if (!i) return void out.push({ shape: 'box', f: at(f, [-0.2, 1.4, 0]), half: [1.8, 1.2, 1], floor: 'cloth', v, turn })
      const top = roofOf(me.sag[i - 1]! * 0.8)
      out.push({ shape: 'box', f: at(f, [0, 2.1, 0]), half: [WAGON.long, 1.1, 2.05], floor: 'wood', v, turn })
      out.push({ shape: 'box', f: at(f, [0, top - 0.3, 0]), half: [WAGON.long, 0.3, 0.85], floor: 'cloth', v, turn })
      for (const z of sides) out.push({ shape: 'box', f: at(f, [0, top - 0.95, z * 1.28], 0, z * 0.95), half: [WAGON.long, 0.3, 0.75], floor: 'cloth', v, turn })
    })
    return out
  },
  hit(me, i, hard, s) {
    const k = Math.floor((i - 1) / 4)
    if (i < 1 || (i - 1) % 4 === 0 || s.ride.at[1] < me.f[k + 1]!.o[1] + 3) return
    // The canvas takes him along, takes the fall, and gives half of it back.
    const f = me.f[k + 1]!
    shove(s, f, -me.v)
    s.ride.side *= 0.35
    if (Math.abs(s.ride.v) > 3) s.ride.v *= 0.85
    me.given = false
    if (hard < 2.5) return
    shove(s, f, me.v)
    me.given = true
    me.sagV[k] = me.sagV[k]! + Math.min(9, hard * 0.95)
    s.ride.vy = Math.min(7, hard * 0.52)
    say(s, 'canvas', 2, s.ride.at, clamp(hard / 12))
  },
  heard(me, s) { me.wakes = s.tick },
  draw(me, sink, s, shot) {
    const t = s.tick / 60
    me.f.forEach((f, i) => {
      const e = Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2])
      if (!i) {
        const still = me.v < 1
        return ox(sink, f, { coat: 4, step: me.d * 2.6, stride: clamp(me.v / SPEED), look: still ? Math.sin(t * 1.2) * 0.2 : Math.sin(t * 0.5) * 0.25, nod: still ? 0.25 : -0.05, lids: 0.45,
          chew: 0.5 - 0.5 * Math.cos(t * 4), tail: Math.sin(t * 2.2) * 0.5, ears: Math.sin(t * 0.8) * 0.3 }, e > 48)
      }
      const plain = e > 95
      wagon(sink, f, me.sag[i - 1]! * 0.8, plain, me.d / 1.2)
      if (!plain) put(sink, i === 1 ? part('train yoke', yoke) : part('train bar', bar), f)
      if (!plain && i === 3) put(sink, part('train sign', sign), f)
      if (i === 1 && e < 130) driver(sink, f, me, s)
    })
  },
}
/** So much faster the way a wagon goes. */
function shove(s: State, f: Frame, v: number): void {
  const r = s.ride
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  r.v += (f.x[0] * c - f.x[2] * n) * v
  r.side += (f.x[0] * n + f.x[2] * c) * v
}
/** The bar to the one ahead. */
const bar = (s: Sink): void => {
  line(s, WORLD, [WAGON.long, 1.25, 0], [WAGON.long + 3, 1.25, 0], 0.1, oak)
  for (const x of [WAGON.long + 0.2, WAGON.long + 2.8]) lathe(s, at(WORLD, [x, 1.02, 0]), [[0, 0.2], [0.46, 0.2]], ink, 6)
}
const yoke = (s: Sink): void => {
  for (const z of sides) line(s, WORLD, [WAGON.long, 1.3, z * 0.5], [WAGON.long + 5.6, 2, z * 1.12], 0.09, oak)
  line(s, WORLD, [WAGON.long + 5.6, 2.05, -1.3], [WAGON.long + 5.6, 2.05, 1.3], 0.13, honey, 8)
  // His bench.
  for (const z of sides) line(s, WORLD, [WAGON.long - 0.2, 2.3, z * 1.2], [WAGON.long + 0.7, 2.62, z * 1.2], 0.09, oak)
  line(s, WORLD, [WAGON.long + 0.6, 2.72, -1.4], [WAGON.long + 0.6, 2.72, 1.4], 0.2, honey, 6)
}
const sign = (s: Sink): void => {
  const f = at(WORLD, [-WAGON.long - 0.16, 1.95, 0], Math.PI, 0.03)
  for (let i = 0; i < 2; i++) line(s, f, [0, -0.3 + i * 0.62, -1.75], [0, -0.3 + i * 0.62, 1.75], 0.31, wheat, 4)
  words(s, faceOf(f, [0.33, 0, 0]), 'WEST, PROBABLY', { high: 0.46, colour: ink, wide: 3.2 })
}
/** Asleep since 1985. A squeak, and he sits up, looks at the hill, looks at you, and is asleep. */
function driver(sink: Sink, f: Frame, me: TrainMe, s: State): void {
  const u = (s.tick - me.wakes) / 60
  const awake = u > 0.15 && u < 3.2
  const t = s.tick / 60
  const seat = at(f, [WAGON.long + 0.55, 2.86, 0.5])
  const hill = Math.atan2(seat.o[2] - HILL.z, HILL.x - seat.o[0])
  const you = Math.atan2(seat.o[2] - s.ride.at[2], s.ride.at[0] - seat.o[0])
  const base = Math.atan2(-f.x[2], f.x[0])
  const yaw = awake ? (u < 1.5 ? hill : you) - base : 0
  const snore = Math.sin(t * 1.7)
  peg(sink, at(seat, [0, awake && u < 0.4 ? 0.3 : 0, 0], wrap(yaw), awake ? 0 : 0.42 + snore * 0.05, awake ? 0 : -0.2), { colour: 6, hat: 'cowboy', lids: awake ? 0 : 1, squash: awake ? -0.06 : 0.05 + snore * 0.04 })
}

export function train(site: Site): void {
  site.actor(actor)
  // From the top of the hill out over the track, and 0.9 m above the roofs.
  const [z0, z1] = [HILL.z + 2.5, HILL.z + TRACK.rz - 2.6]
  const top = site.land(HILL.x, z0) + 0.1
  const high = site.land(HILL.x, HILL.z + TRACK.rz) + WAGON.roof + 0.9
  const f = turned([HILL.x, top, z0], -Math.PI / 2, 0, Math.atan2(high - top, z1 - z0))
  const long = Math.hypot(z1 - z0, high - top)
  site.draw((s) => gangway(s, f, long, 3))
  site.draw((s) => gangwaySolid(s, f, long, 3), { solid: 'only', floor: 'wood' })
  site.draw((s) => {
    for (const z of [HILL.z + 12, z1 - 0.8]) for (const x of [-1.2, 1.2]) {
      const y = top + ((high - top) * (z - z0)) / (z1 - z0)
      line(s, WORLD, [HILL.x + x, site.land(HILL.x + x, z) - 0.3, z], [HILL.x + x, y - 0.16, z], 0.16, oak, 6)
    }
  }, { solid: true, floor: 'wood' })
}
