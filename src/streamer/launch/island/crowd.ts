import { dice, smooth, type V3 } from '../../deadwatch/ending/mesh'
import { waterAt } from '../../world/ride'
import { heightAt } from '../../world/solid'
import type { Many, Prop, World } from '../../world/types'
import { launch } from '../timing'
import { CHEESE, LOOKS, MICE, SHADE, STREAK, type Poses, type Rough } from './folk'

// Everybody who comes in: they fall out of the sky over the half of the island one sees from the top, bounce, and roll off,
// most of them the wrong way. When the counter sticks they stand still and turn to the top; when it is full all of them are
// thrown into the air, the nearest first, and then they hop to the hymn. All of it is worked out from the second alone.

const TAU = Math.PI * 2
/** How many, how fast they fall, and how long the squash after it lasts. */
const MANY = 2300, FALLS = 82, FLAT = 0.16
/** Out of the picture, from the top of the Heap: nobody has to come from higher. */
const HIGHEST = 130
/** They are all down so long before the counter sticks. */
const LAST = 0.12
/** Seconds between two hops: a beat of the hymn (sound.ts). */
const BEAT = 0.4
/** So far away one is a little of everything, and a speck. */
const ROUGH = 46, SPECK = 118
/** How far each second of the throw goes out over the island. */
const WAVE = 420

interface Track { points: Float32Array; far: Float32Array; long: number; loop: boolean; wide: number }
interface One {
  /** The second he is down, and how high up he comes into being. */
  at: number
  high: number
  look: number
  /** On a road: where on it, which way, and how far beside its middle. Else from (x, z) in a wide bend. */
  track: Track | null
  from: number
  way: number
  aside: number
  x: number
  z: number
  yaw: number
  bend: number
  v: number
  /** In the sea he floats, and the cheese lies flat under him. */
  wet: boolean
  dice: number
}

/** The roads one sees from up there, and how many of ten who land on a road take each. */
const ROADS: readonly [id: string, wide: number, share: number][] = [
  ['ring', 6, 0.3], ['foot', 5, 0.12], ['to-coast', 4, 0.06], ['to-flips', 4, 0.1], ['to-rally', 4, 0.1], ['rally.lap', 8, 0.2], ['rally.home', 5, 0.04], ['flips.tour', 8, 0.08],
]
/** What one sees from the top at one time or another, in degrees from the east towards the south. */
const VIEW = { from: -48, to: 122 }

function trackOf(w: World, id: string, wide: number): Track | null {
  const way = w.ways[id]
  if (!way) return null
  const points = Float32Array.from(way.points.flat())
  const far = new Float32Array(way.points.length)
  for (let i = 1; i < far.length; i++) {
    const [a, b] = [way.points[i - 1]!, way.points[i]!]
    far[i] = far[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  }
  return { points, far, long: far.at(-1)!, loop: !!way.loop, wide }
}
const spot = { x: 0, y: 0, z: 0, dx: 1, dz: 0 }
/** So many metres along it. Whoever comes to its end turns round. */
function along({ points, far, long, loop }: Track, d: number): typeof spot {
  let to = loop ? ((d % long) + long) % long : d
  if (!loop) {
    to = Math.abs(to) % (2 * long)
    if (to > long) to = 2 * long - to
  }
  let lo = 0, hi = far.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (far[mid]! <= to) lo = mid
    else hi = mid
  }
  const u = (to - far[lo]!) / (far[hi]! - far[lo]! || 1), a = lo * 3, b = hi * 3
  spot.dx = points[b]! - points[a]!
  spot.dz = points[b + 2]! - points[a + 2]!
  const l = Math.hypot(spot.dx, spot.dz) || 1
  spot.dx /= l
  spot.dz /= l
  spot.x = points[a]! + (points[b]! - points[a]!) * u
  spot.y = points[a + 1]! + (points[b + 1]! - points[a + 1]!) * u
  spot.z = points[a + 2]! + (points[b + 2]! - points[a + 2]!) * u
  return spot
}

/** Those who come, in the order in which they are down. A generator: it takes a few milliseconds. */
export function* gather(w: World, top: V3): Generator<void, readonly One[], void> {
  const tracks = ROADS.map(([id, wide]) => trackOf(w, id, wide))
  const angle = (x: number, z: number) => (Math.atan2(z - top[2], x - top[0]) * 180) / Math.PI
  const inView = (x: number, z: number) => {
    const a = angle(x, z)
    return a > VIEW.from && a < VIEW.to
  }
  const all: One[] = []
  for (let n = 0, tried = 0; n < MANY && tried < MANY * 12; tried++) {
    if (tried % 400 === 399) yield
    const r = (k: number) => dice(tried * 7.31 + k * 131.7 + 3)
    const share = ((n + 0.5) / MANY) ** (1 / 2.5) // one, a few, and then no end of them
    const at = launch.count + 0.35 + (launch.stick - LAST - launch.count - 0.35) * share
    const one: One = { at, high: 0, look: Math.floor(r(1) ** 1.4 * LOOKS.length), track: null, from: 0, way: r(2) < 0.5 ? -1 : 1, aside: 0, x: 0, z: 0, yaw: r(3) * TAU, bend: (r(4) - 0.5) * 0.5, v: 5 + 8 * r(5), wet: false, dice: r(6) }
    if (r(7) < 0.52) {
      let pick = r(8), i = 0
      while (i < ROADS.length - 1 && pick > ROADS[i]![2]) pick -= ROADS[i++]![2]
      const track = tracks[i]
      if (!track) continue
      const from = r(9) * track.long
      const p = along(track, from)
      if (!inView(p.x, p.z)) continue
      Object.assign(one, { track, from, aside: (r(10) - 0.5) * track.wide, x: p.x, z: p.z })
    } else {
      const a = ((VIEW.from + (VIEW.to - VIEW.from) * r(11)) * Math.PI) / 180
      const far = 62 + 250 * r(12) ** 0.8
      const [x, z] = [top[0] + Math.cos(a) * far, top[2] + Math.sin(a) * far]
      if (Math.max(Math.abs(x), Math.abs(z)) > w.map.half - 12) continue
      const y = heightAt(w.land, x, z), sea = waterAt(w, x, z) ?? -1e9
      const wet = !(y > sea + 0.1)
      // A few in the water are funny; more of them look as if they had missed.
      if (wet && r(13) < 0.8) continue
      Object.assign(one, { x, z, wet, v: wet ? 0 : one.v * 0.8 })
    }
    one.high = Math.min(HIGHEST, 34 + 0.5 * Math.hypot(one.x - top[0], one.z - top[2]) * (0.9 + 0.3 * r(14)))
    all.push(one)
    n++
  }
  return all
}

/** A list of frames for each kind of thing, filled anew for each picture. */
interface Heap { prop: Prop; at: Float32Array; n: number }
const heap = (prop: Prop, room: number): Heap => ({ prop, at: new Float32Array(room * 12), n: 0 })

/** Metres from the second he is down: he bounces, gets going, and stops when all do. */
const rolled = (v: number, t: number): number => v * (t < 0.5 ? t * t : t - 0.25)

export function crowd(w: World, all: readonly One[], top: V3) {
  const poses: readonly Poses[] = ['rides', 'up', 'looks']
  // Room for as many as there can be: a list that grew would be lost for a picture (draw/crowd.ts).
  const wheels = CHEESE.map((p, i) => heap(p, [420, 1100, MANY][i]!))
  const mice = MICE.map((m) => Object.fromEntries(poses.map((p) => [p, m[p].map((prop, i) => heap(prop, [160, 420, 900][i]!))])) as unknown as Record<Poses, Heap[]>)
  const shade = heap(SHADE, MANY), streak = heap(STREAK, MANY)
  const every = [...wheels, ...mice.flatMap((m) => poses.flatMap((p) => m[p])), shade, streak]
  let warm = 0

  const put = (h: Heap, x: number, y: number, z: number, yaw: number, lean: number, roll: number, k: number, tall = 1): void => {
    if ((h.n + 1) * 12 > h.at.length) return
    const [sy, cy, sp, cp, sr, cr] = [Math.sin(yaw), Math.cos(yaw), Math.sin(lean), Math.cos(lean), Math.sin(roll), Math.cos(roll)]
    const d = h.at
    let i = h.n++ * 12
    d[i++] = x
    d[i++] = y
    d[i++] = z
    d[i++] = (cy * cr + sy * sp * sr) * k
    d[i++] = cp * sr * k
    d[i++] = (-sy * cr + cy * sp * sr) * k
    d[i++] = (-cy * sr + sy * sp * cr) * k * tall
    d[i++] = cp * cr * k * tall
    d[i++] = (sy * sr + cy * sp * cr) * k * tall
    d[i++] = sy * cp * k
    d[i++] = -sp * k
    d[i] = cy * cp * k
  }

  /** Everybody at this second, for an eye that is there. */
  return (t: number, eye: V3): readonly Many[] => {
    for (const h of every) h.n = 0
    const moves = Math.min(t, launch.stick)
    const turns = smooth((t - launch.stick) / 0.22)
    for (const one of all) {
      const down = moves - one.at
      if (one.at - t > HIGHEST / FALLS) break // they are in the order in which they are down
      if (one.at - t > one.high / FALLS) continue
      const since = t - one.at
      let { x, z, yaw } = one
      let y: number
      const go = down > 0 ? rolled(one.v, down) : 0
      if (one.track) {
        const p = along(one.track, one.from + one.way * go)
        x = p.x - p.dz * one.aside
        z = p.z + p.dx * one.aside
        yaw = Math.atan2(-p.dz * one.way, p.dx * one.way)
        y = p.y
      } else if (one.wet) y = (waterAt(w, x, z) ?? 0) - 0.12
      else {
        // In a bend, and what it bends round lies far to its side.
        const turned = one.bend * go * 0.12
        const reach = Math.abs(turned) < 1e-3 ? go : (go * Math.sin(turned / 2)) / (turned / 2)
        x += Math.cos(yaw + turned / 2) * reach
        z -= Math.sin(yaw + turned / 2) * reach
        yaw += turned
        y = heightAt(w.land, x, z) || 0
      }
      const far = Math.hypot(x - eye[0], y - eye[1], z - eye[2])
      const rough: Rough = far < ROUGH ? 0 : far < SPECK ? 1 : 2
      const k = 1 + 0.35 * smooth((far - 60) / 160) // far off they are drawn a little larger, to be seen
      let high = 0, tall = 1, pose: Poses = 'rides', lean = 0, spins = -go
      // Which way the cheese stands, and which way he looks on it.
      let rolls = yaw
      if (since < 0) {
        high = -since * FALLS
        pose = 'up'
        lean = 0.5 * Math.sin(t * 9 + one.dice * 40)
        spins = t * 8
        // One sees the round side of what falls: it is how one knows it for a cheese.
        rolls = yaw = Math.atan2(z - eye[2], eye[0] - x) + 1.2 + 0.7 * one.dice
      } else if (since < FLAT) tall = 1 - 0.42 * Math.sin((since / FLAT) * Math.PI)
      else if (since < FLAT + 0.42) {
        const u = (since - FLAT) / 0.42
        high = one.wet ? 0 : 5 * u * (1 - u) * (0.5 + one.dice)
        pose = 'up'
      } else lean = 0.16 * Math.sin(t * 5 + one.dice * 30) * (1 - turns)
      if (t > launch.stick && since > 0) {
        // Everybody looks up to the top of the Heap, and turns the round side of his cheese to it.
        const to = Math.atan2(z - top[2], top[0] - x)
        const turnTo = (from: number, goal: number) => from + Math.atan2(Math.sin(goal - from), Math.cos(goal - from)) * turns
        yaw = turnTo(yaw, to)
        rolls = turnTo(rolls, to + Math.PI / 2 + (one.dice - 0.5) * 0.9)
        if (turns > 0.5) pose = 'looks'
        const age = t - launch.slam - Math.hypot(x - top[0], z - top[2]) / WAVE
        const air = 0.82 + 0.3 * one.dice
        if (age > 0) {
          pose = 'up'
          if (age < air) {
            const u = age / air
            high = 4 * u * (1 - u) * (5 + 6 * one.dice)
            spins += u * TAU * one.way
          } else {
            const beat = (age / BEAT) % 1
            high = 4 * beat * (1 - beat) * (1 + 0.9 * one.dice)
            tall = beat < 0.16 ? 1 - 0.2 * Math.sin((beat / 0.16) * Math.PI) : 1
          }
        }
      }
      const drawn = since < 0 ? k * 1.2 : k
      if (since < 0) put(streak, x, y + high + 2.6 * drawn, z, 0, 0, 0, 0.62 * drawn, (3.4 + 3.4 * one.dice) / 0.62)
      put(shade, x, y + 0.07, z, yaw, 0, 0, k * (since < 0 ? 1.2 * (1 - high / (one.high + 1)) : 1 - 0.05 * Math.min(8, high)))
      const o = y + high
      if (one.wet) {
        // The cheese is his boat.
        put(wheels[rough]!, x, o + 0.2, z, yaw, Math.PI / 2 + 0.1 * Math.sin(t * 2 + one.dice * 9), 0, k)
        put(mice[one.look]![pose][rough]!, x, o + 0.62 * k, z, yaw, 0, 0, k)
        continue
      }
      // It leans about where it touches the ground: the axle a radius up, and he on top of it.
      const [sl, cl] = [Math.sin(lean) * drawn * tall, Math.cos(lean) * drawn * tall]
      const [ax, az] = [Math.sin(rolls), Math.cos(rolls)]
      put(wheels[rough]!, x + ax * sl, o + cl, z + az * sl, rolls, lean, spins, drawn, tall)
      put(mice[one.look]![pose][rough]!, x + 2 * ax * sl, o + 2 * cl, z + 2 * az * sl, yaw, lean, 0, drawn, tall)
    }
    // One new kind of thing a picture, so that none of them is late: each has to be sent to the graphics card first.
    if (warm < every.length) for (const h of every.slice(warm, (warm += 2))) {
      h.at.fill(0, h.n * 12)
      return [...every.slice(0, warm - 1).filter((e) => e.n), { prop: h.prop, at: h.at, n: h.at.length / 12 }]
    }
    return every.filter((h) => h.n)
  }
}
