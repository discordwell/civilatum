import { lives } from '../../cast/craft/alive'
import { turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, honey, ink, lathe, line, oak, sides } from '../../../roll/props/kit'
import { say } from '../../ride'
import { G } from '../../ride/tuning'
import { sign as board } from '../../signs'
import type { Actor, Body, Lens, Site, State, Wheel, World } from '../../types'
import { at, part, put } from './bake'
import { HILL, TRACK } from './ground'
import { groove, hollow } from '../../isle/lines/soft'
import { drives as goesOn, HALT_AT, hopsOn, justCame, line0, nextRoof, offers, onLine, springs } from './line'
import { ropes } from './ropes'
import { ox } from './oxen'
import { peg } from './pegs'
import { gangway, gangwaySolid, roofOf, wagon, WAGON } from './river'
import { faceOf, wheat } from './town'
import { clamp, dampen, wrap } from './sums'
import { words } from './words'

// The wagon train goes round the hill of daisies: one ox, three wagons on bars, and a driver who has been asleep since 1985. From
// the hill a platform leads out over it. Whoever stands on its end is a passenger: the ox gallops until a wagon is under it, and waits.
// One drops onto the roof, and jumps from roof to roof.

const SPEED = 3
/** For a passenger he runs so fast, stops so far from the middle of a roof at most, and waits so many ticks before the next wagon has its turn. */
const CALLED = { fast: 13, near: 0.35, waits: 540, leaves: 100 }
const BACK = { most: 60, fast: 7 }
/** From the middle of a wagon to the next: 3 m between two roofs. */
const LINK = WAGON.long * 2 + 3
interface TrainMe { d: number; v: number; sag: number[]; sagV: number[]; on: number; wakes: number; waits: number; f: Frame[]
  /** Ticks he has stood under the platform, and metres he then goes on before he stops again; and until when he stands there, for somebody who
   * has just got on. */
  halts: number; passes: number; stays: number
  /** His speed is counted from the wagon: he has been on one, and has touched nothing else since. */
  along: boolean
  /** The wagon he was on last, and the tick at which a rope tripped him up there. */
  last?: number; trip?: number }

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
/** Where on the track the end of the platform is over it. */
const stops = new WeakMap<Track, number>()
function stopOf(t: Track): number {
  let d = stops.get(t)
  if (d === undefined) {
    let near = Infinity
    for (let i = 0; i < t.n; i++) {
      const far = Math.hypot(t.at[i * 3]! - HILL.x, t.at[i * 3 + 2]! - HILL.z - TRACK.rz)
      if (far < near) [near, d] = [far, (i / t.n) * t.long]
    }
    stops.set(t, d!)
  }
  return d!
}
/** Where on it the middle of a wagon is beside the bales. */
const bales = new WeakMap<Track, number>()
function baleOf(t: Track): number {
  let d = bales.get(t)
  if (d === undefined) {
    let near = Infinity
    for (let i = 0; i < t.n; i++) {
      const far = Math.hypot(t.at[i * 3]! - HALT_AT[0], t.at[i * 3 + 2]! - HALT_AT[2])
      if (far < near) [near, d] = [far, (i / t.n) * t.long]
    }
    bales.set(t, d!)
  }
  return d!
}
/** Somebody stands on the platform, not far from its end, or is just rolling off it. */
const PLATFORM = { from: HILL.z + 4, to: HILL.z + TRACK.rz + 0.4, wide: 1.9 } as const
const calls = (s: State): boolean => !s.fall && Math.abs(s.ride.at[0] - HILL.x) < PLATFORM.wide && s.ride.at[2] > PLATFORM.from && s.ride.at[2] < PLATFORM.to
  && s.ride.at[1] > HILL.high + 4

/** The ox, and then the wagons. */
const framesAt = (w: World, d: number): Frame[] => {
  const t = trackOf(w)
  return [onTrack(t, d + WAGON.long + 4.6, 1.2), ...[0, 1, 2].map((k) => onTrack(t, d - k * LINK, 2.88))]
}

const actor: Actor<TrainMe> = {
  id: 'trail.train', at: [HILL.x, 8, HILL.z], wakes: 170, seen: 330, traffic: true,
  begin: () => ({ d: 0, v: SPEED, sag: [0, 0, 0], sagV: [0, 0, 0], on: -1, wakes: -1e6, waits: 0, halts: 0, passes: 0, stays: -1, f: [], along: false }),
  step(me, s, w) {
    // The ox stops for whoever stands before him. Not for long.
    const nose = me.f[0]
    const r = s.ride
    const ahead = nose ? at(nose, [4.4, 0, 0]).o : null
    const blocked = !!ahead && Math.hypot(r.at[0] - ahead[0], r.at[2] - ahead[2]) < 3 && Math.abs(r.at[1] - ahead[1]) < 2.4
    me.waits = blocked ? me.waits + 1 : 0
    const track = trackOf(w)
    let [want, soon] = [SPEED, 0.05]
    if (s.tick < me.stays) want = 0
    else if (!me.along && calls(s)) {
      // How far it still is until the next roof is under him. One that has waited long enough goes on, and the next one has its turn.
      const gap = Math.min(...offers(s).map((k) => {
        const g = (((stopOf(track) - me.d + k * LINK) % track.long) + track.long) % track.long
        return g > track.long - CALLED.near && !me.passes ? g - track.long : g
      }))
      const there = gap < CALLED.near && !me.passes
      want = there ? 0 : Math.min(CALLED.fast, Math.sqrt(9 * Math.max(gap, me.passes)))
      soon = gap < 4 && !me.passes ? 0.3 : 0.05
      if (there && !me.halts) say(s, 'bell', 2, [HILL.x, 11, HILL.z + TRACK.rz])
      me.halts = there ? me.halts + 1 : 0
      if (me.halts > CALLED.waits) me.passes = 2
      me.passes = Math.max(0, me.passes - Math.max(0, me.v) / 60)
      // It has only just gone by: the ox walks backwards.
      const back = track.long - gap
      if (!there && !me.passes && back < BACK.most && onLine(s)) [want, soon] = [-Math.min(BACK.fast, Math.sqrt(6 * back)), back < 4 ? 0.3 : 0.05]
    } else {
      [soon, me.halts, me.passes] = [0.02, 0, 0]
      // With somebody on the line on its roof it goes to where the oxen drink, and waits there (line.ts).
      const to = goesOn(s, me.on, me.v, (((baleOf(track) + 2 * LINK - me.d) % track.long) + track.long) % track.long, track.long)
      if (to !== null) [want, soon] = [me.v + clamp(to - me.v, -0.12, 0.08), 1]
    }
    me.v = dampen(me.v, blocked && me.waits < 200 ? 0 : want, blocked ? 0.05 : soon)
    me.d = (me.d + me.v / 60 + track.long) % track.long
    me.f = framesAt(w, me.d)
    const was = me.on
    me.on = -1
    if (!s.fall) for (let k = 0; k < 3; k++) {
      const f = me.f[k + 1]!
      const [dx, dy, dz] = [r.at[0] - f.o[0], r.at[1] - f.o[1], r.at[2] - f.o[2]]
      const [x, z] = [dx * f.x[0] + dz * f.x[2], dx * f.z[0] + dz * f.z[2]]
      if (Math.abs(x) < WAGON.long + 0.4 && Math.abs(z) < 1.7 && dy > 3.2 && dy < roofOf(me.sag[k]! * 0.8) + 0.5) me.on = k
    }
    if (s.fall || (r.air === 0 && me.on < 0)) me.along = false
    if (me.on >= 0 && was < 0 && me.v < 1) me.stays = s.tick + CALLED.leaves
    if (me.on >= 0 && r.air === 0) {
      hammock(s, me.f[me.on + 1]!)
      if (onLine(s)) settles(s, me)
    }
    if (me.on >= 0) me.last = me.on
    // A rope has tripped him up (ropes.ts): he comes down on the same roof again. That hop had counted for rolling off its end, and the last hoop threw him beside the train (2026-12-31).
    const trips = !!me.trip && s.tick - me.trip < 70 && !!r.air && !s.fall && me.last !== undefined
    if (trips) returns(s, me.f[me.last! + 1]!, me.v)
    // On the line there are roofs to jump to, and canvas throws whoever jumps off it.
    if (was >= 0 && springs(s) && s.moments.some((m) => m.tick === s.tick && m.kind === 'jump')) r.vy += 2.6
    if (me.on < 0 && r.air && !s.fall && !trips && me.along && springs(s)) {
      // The last hoop of a roof is a spring: whoever rolls off its end the right way is thrown over to the next.
      if (was >= 0 && r.vy < 2.4 && -speedOf(s, me.f[was + 1]!.x) > HELPS.from && Math.abs(asideFrom(s, me.f[was + 1]!)) < 1.7) {
        r.vy = Math.max(5.8, throws(s, me))
        say(s, 'boing', 1, r.at, 0.4)
      }
      reaches(s, me)
    }
    if (me.on < 0 && r.air && !s.fall && !trips && me.along && me.v > 0.8 && hopsOn(s)) returns(s, me.f[3]!, me.v)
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
  // The eye makes way before one of them drives through between him and it. Whoever is up there sees over them.
  hides: (me) => (me.on >= 0 || me.along ? [] : me.f.slice(1).map((f): Body => ({ shape: 'box', f: at(f, [0, 3, 0]), half: [WAGON.long + 0.2, 2.1, 2.1], floor: 'wood', v: [f.x[0] * me.v, 0, f.x[2] * me.v] }))),
  hit(me, i, hard, s) {
    const k = Math.floor((i - 1) / 4)
    if (i < 1 || (i - 1) % 4 === 0 || s.ride.at[1] < me.f[k + 1]!.o[1] + 3) return
    // The canvas takes him along (from now on ride/ carries him), takes the fall, and gives half of it back.
    const f = me.f[k + 1]!
    if (!me.along) push(s, f.x, -me.v)
    me.along = true
    // On the line it keeps him, and does not throw him on over its end.
    const line = onLine(s)
    push(s, f.x, (line ? -0.55 : drives(s) ? -0.12 : -0.5) * speedOf(s, f.x))
    if (line) push(s, f.z, -0.95 * speedOf(s, f.z))
    if (hard < 2.5) return push(s, f.z, -0.7 * speedOf(s, f.z))
    if (s.ride.kind === 'wheel') s.ride.carried = [f.x[0] * me.v, f.x[2] * me.v]
    me.sagV[k] = me.sagV[k]! + Math.min(9, hard * 0.95)
    s.ride.vy = line ? Math.min(2, hard * 0.16) : Math.min(7, hard * 0.52)
    // Back to its middle, where the target is.
    push(s, f.z, clamp(-asideFrom(s, f) / ((2 * s.ride.vy) / G), -3.5, 3.5) - speedOf(s, f.z))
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
          chew: 0.5 - 0.5 * Math.cos(t * 4), tail: Math.sin(t * 2.2) * 0.5, ears: Math.sin(t * 0.8) * 0.3, straw: true, live: lives(s, me, 24) })
      }
      const plain = e > 95
      wagon(sink, f, me.sag[i - 1]! * 0.8, plain, me.d / 1.2)
      if (!plain) put(sink, i === 1 ? part('train yoke', yoke) : part('train bar', bar), f)
      if (!plain && i === 3) put(sink, part('train sign', sign), f)
      if (i === 1 && e < 130) driver(sink, f, me, s)
    })
  },
}
/** On the line: it takes the run out of whoever has just come over, and on the last roof he lies in the middle of it while they drive. */
function settles(s: State, me: TrainMe): void {
  // Where it stands beside the hay he gets off over its side.
  if (me.on < 2 || Math.abs(me.v) > 0.6) groove(s, me.f[me.on + 1]!.z, asideFrom(s, me.f[me.on + 1]!), 1.15)
  if (me.on === 2) {
    // Round as it is he does not go over on the spot, only off its edge.
    if (s.ride.kind === 'wheel') s.ride.help = Math.max(s.ride.help, 4)
    return hollow(s, me.f[3]!, me.f[3]!.o, me.v > 0.8 ? 1.7 : 0.6)
  }
  if (justCame(s) && Math.abs(s.ride.v) > 1.5) s.ride.v *= 0.9
}
/** On the line, between two roofs: whoever has jumped off in the right place at about the right speed gets there, and to the middle of it. */
const HELPS = { from: 0.8, most: 8.6, on: 1.2, far: 9.4 }
function reaches(s: State, me: TrainMe): void {
  const r = s.ride, f = me.f[nextRoof(s) + 1]
  if (!f) return
  const [dx, dy, dz] = [r.at[0] - f.o[0], r.at[1] - f.o[1] - roofOf(0), r.at[2] - f.o[2]]
  const ahead = dx * f.x[0] + dz * f.x[2] - (WAGON.long - HELPS.on), fast = -speedOf(s, f.x)
  if (dy < -0.3 || ahead > HELPS.far || ahead < -WAGON.long || fast < HELPS.from) return
  const left = (r.vy + Math.sqrt(Math.max(0, r.vy * r.vy + 2 * G * Math.max(0, dy)))) / G
  const need = ahead / Math.max(0.12, left)
  if (need > fast && need < HELPS.most) push(s, f.x, -(need - fast))
  push(s, f.z, clamp(-asideFrom(s, f) / Math.max(0.25, left) - speedOf(s, f.z), -0.8, 0.8))
}
/** So hard it has to throw him, m/s, that he gets there however slowly he rolled off: some do, and had come down between the two. */
function throws(s: State, me: TrainMe): number {
  const r = s.ride, f = me.f[nextRoof(s) + 1]
  if (!f) return 0
  const ahead = (r.at[0] - f.o[0]) * f.x[0] + (r.at[2] - f.o[2]) * f.x[2] - (WAGON.long - HELPS.on), t = Math.max(0.1, ahead) / clamp(-1.6 * speedOf(s, f.x), 6.2, 8)
  return Math.min(10, (G * t) / 2 - (r.at[1] - f.o[1] - roofOf(0)) / t)
}
/** In the air over a wagon that drives round a bend: it stays under him. */
function returns(s: State, f: Frame, v: number): void {
  const r = s.ride as Wheel, high = r.at[1] - f.o[1] - roofOf(0), left = Math.max(0.15, (r.vy + Math.sqrt(Math.max(0, r.vy * r.vy + 2 * G * Math.max(0, high)))) / G)
  r.carried = [f.x[0] * v, f.x[2] * v]
  const along = (r.at[0] - f.o[0]) * f.x[0] + (r.at[2] - f.o[2]) * f.x[2]
  push(s, f.x, clamp(-along / left - speedOf(s, f.x), -0.6, 0.6))
  push(s, f.z, clamp(-asideFrom(s, f) / left - speedOf(s, f.z), -0.6, 0.6))
}
/** The canvas hangs down under him: hands off he lies in the middle of it, and whoever wants to gets out. */
function hammock(s: State, f: Frame): void {
  const [far, v] = [asideFrom(s, f), speedOf(s, f.z)]
  push(s, f.z, clamp(drives(s) ? -3.2 * far - 1.2 * v : -7 * far - 3.4 * v, -14, 14) / 60)
}
const drives = (s: State): boolean => Math.abs(s.input.drive) > 0.1
/** How far to the wagon's right he is. */
const asideFrom = ({ ride: { at: [x, , z] } }: State, f: Frame): number => (x - f.o[0]) * f.z[0] + (z - f.o[2]) * f.z[2]
/** How fast he goes one way of the wagon's, along it (its x) or over its side (its z); and so much faster that way. */
function speedOf({ ride: { yaw, v, side } }: State, way: V3): number {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  return (c * v + n * side) * way[0] + (c * side - n * v) * way[2]
}
function push(s: State, way: V3, v: number): void {
  const r = s.ride
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  r.v += (way[0] * c - way[2] * n) * v
  r.side += (way[0] * n + way[2] * c) * v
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
  for (let i = 0; i < 2; i++) block(s, at(f, [0.1, -0.38 + i * 0.74, i * 0.06], 0, (i - 0.5) * 0.02), [0.1, 0.36, 2.05], i ? wheat : [wheat[0] * 0.93, wheat[1] * 0.92, wheat[2] * 0.9], 0.05)
  words(s, faceOf(f, [0.23, 0, 0]), 'WEST, PROBABLY', { high: 0.44, colour: ink, wide: 3.1 })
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
  peg(sink, at(seat, [0, awake && u < 0.4 ? 0.3 : 0, 0], wrap(yaw), awake ? 0 : 0.42 + snore * 0.05, awake ? 0 : -0.2), { colour: 6, hat: 'cowboy', lids: awake ? 0 : 1, squash: awake ? -0.06 : 0.05 + snore * 0.04, live: awake ? lives(s, me) : undefined })
}

/** From the platform one looks over his shoulder down the track, to the side from which it comes; and on the roof until it has carried him clear
 * of the planks. */
const beside: Lens = {
  id: 'trail.platform', at: [HILL.x, HILL.high + 6.6, HILL.z + 19], half: [8, 4.4, 10], blend: 1,
  eye(s) {
    // The line shows him all of itself from here.
    if (onLine(s) && !s.fall && line0(s)) return null
    const o = s.fall ? s.fall.him.at : s.ride.at
    if (o[2] < HILL.z + TRACK.rz - 3.8 && (Math.abs(o[0] - HILL.x) > 2.6 || o[1] < HILL.high + 3.6)) return null
    return { at: [o[0] - 7.4, o[1] + 5.6, o[2] - 9.4], aim: [o[0] + 1.6, o[1] - 0.6, o[2] + 4.6], up: [0, 1, 0], wide: 0.94 }
  },
}

export function train(site: Site): void {
  site.actor(actor)
  ropes(site)
  site.lens(beside)
  // From the top of the hill out over the track, and 0.9 m above the roofs: so far that whoever only steps off it comes down on the middle of
  // one, and that whoever comes by on one still gets past.
  const [z0, z1] = [HILL.z + 2.5, HILL.z + TRACK.rz - 1.1]
  const top = site.land(HILL.x, z0) + 0.1
  const high = site.land(HILL.x, HILL.z + TRACK.rz) + WAGON.roof + 0.9
  const f = turned([HILL.x, top, z0], -Math.PI / 2, 0, Math.atan2(high - top, z1 - z0))
  const long = Math.hypot(z1 - z0, high - top)
  site.draw((s) => gangway(s, f, long, 3))
  site.draw((s) => gangwaySolid(s, f, long, 3), { solid: 'only', floor: 'wood' })
  // On a pole at its left edge, some way before the end: nothing stands before the roof one looks at.
  const [px, pz] = [HILL.x + 1.68, z1 - 6.5]
  site.draw((s) => line(s, WORLD, [px, high - 0.7, pz], [px, high + 3.2, pz], 0.09, oak, 6))
  board(site, 'wait here', 'wood', px - 0.06, pz - 0.14, { yaw: Math.PI / 2 + 0.35, y: high + 2.75, abs: true, post: 0, under: 'he is coming' })
  site.draw((s) => {
    for (const z of [HILL.z + 12, HILL.z + TRACK.rz - 3.2]) for (const x of [-1.2, 1.2]) {
      const y = top + ((high - top) * (z - z0)) / (z1 - z0)
      line(s, WORLD, [HILL.x + x, site.land(HILL.x + x, z) - 0.3, z], [HILL.x + x, y - 0.16, z], 0.16, oak, 6)
    }
  }, { solid: true, floor: 'wood' })
}
