import { dot, turned, type V3 } from '../deadwatch/ending/mesh'
import { floor, ground, HEM, sectionAt } from './course'
import { along as line, mix, TAU } from './math'
import { spotAt } from './model'
import type { Arc, Course, Spot, Thing } from './types'

// What is in the way of somebody who flies through the Heap: its turns, what stands on them, the junk between them, and the
// other one of the two. A fall tries many arcs in the tick it begins, so whatever is the same for all of them is worked out once.

export function onArc({ t0, t1, from, to, rise, bow = 0 }: Arc, t: number) {
  const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0 || 1)))
  const k = 4 * u * (1 - u)
  return { turn: mix(from[0], to[0], u), out: mix(from[1], to[1], u) + bow * k, up: mix(from[2], to[2], u) + rise * k, u }
}

/** The few things of a course that have a top: a fall asks for them ten thousand times. */
const solid = new WeakMap<Course, readonly Thing[]>()
function solidOf(c: Course) {
  let list = solid.get(c)
  if (!list) solid.set(c, list = c.things.filter((t) => t.tops))
  return list
}
/** The top of what stands on the way at x, z, or up to `wide` beside it. Whoever rolls `below` the rail does not touch it. */
export function topAt(c: Course, x: number, z: number, wide = 0, below = false) {
  let y = 0
  for (const t of solidOf(c)) {
    if (!(below && t.kind === 'rail') && x >= t.x - wide && x <= t.x + t.long + wide && Math.abs(z - t.z) <= t.wide + wide)
      y = Math.max(y, line(t.tops!, x - t.x))
  }
  return ground(c, x, z) + y
}
/** How high the roof over the way is at x, z or within `wide` of it. */
export function roofAt(c: Course, x: number, z: number, wide: number) {
  const t = c.things.find((k) => k.roof && x > k.x - wide && x < k.x + k.roof[1] + wide && Math.abs(z + 0.45) < 1.5 + wide)
  return t ? floor(c, x) + t.roof![0] : Infinity
}

/** Counts what is in the way of an arc, and may stop at `most`. */
type Count = (a: Arc, most: number) => number
/** At so many places along an arc; to be in something there is worse than to be seen before it. */
const PLACES = 20, IN = 24

/**
 * For arcs from one place to another: at how many places something this `tall`, its foot on the arc, has a part of the Heap
 * within `r`, or less than `under` below it as it comes over an edge.
 */
export function blocked(c: Course, from: Spot, to: Spot, r: number, tall: number, under = 0.3): Count {
  // All arcs between the two turn round the Heap alike: at each place these turns of the way run along there.
  const places = Array.from({ length: PLACES }, (_, i) => {
    const turn = mix(from[0], to[0], (i + 0.5) / PLACES)
    const turns = []
    for (let a = turn - TAU * Math.floor(turn / TAU); c.shape.xAt(a) <= c.long; a += TAU) {
      const x = c.shape.xAt(a)
      const next = c.shape.xAt(a + TAU)
      const wide = sectionAt(c, x).wide
      // The wagon in the river stands up out of its gap.
      const cart = c.things.some((t) => t.kind === 'canvas' && x > t.x + HEM - r && x < t.x + t.long + r)
      turns.push({ x, wide: cart ? 2.1 : wide, deep: cart ? 3.2 : 0.9, rad: c.shape.rad(x), y: floor(c, x),
        gap: !cart && c.gaps.some((g) => x > g.from + r && x < g.to - r),
        // The junk leans from the inner edge of this turn to under the next one.
        junk: next > c.long || c.id === 'test' ? null
          : { from: c.shape.rad(x) - wide - 0.4, to: c.shape.rad(next) + sectionAt(c, next).wide - 1, y: floor(c, next) } })
    }
    return turns
  })
  return (arc, most) => {
    let n = 0
    for (let i = 0; i < PLACES && n < most; i++) {
      const p = onArc(arc, mix(arc.t0, arc.t1, (i + 0.5) / PLACES))
      for (const { x, wide, deep, rad, y, gap, junk } of places[i]) {
        const z = p.out - rad
        if (!gap && Math.abs(z) < wide + r && p.up + tall > y - deep && p.up < y + 8
          && p.up < topAt(c, x, z, r * 0.7) + (Math.abs(z) > wide * 0.6 ? under : 0.02)) n += IN
        const roof = roofAt(c, x, z, r * 0.7)
        if (p.up < roof + 0.6 && p.up + tall > roof - 0.3) n += IN
        if (!junk) continue
        const u = (p.up + tall / 2 - y) / (junk.y - y)
        if (u > 0 && u < 1 && p.out - r * 0.6 < mix(junk.from, junk.to, u)) n += IN
      }
    }
    return n
  }
}

/**
 * How long the two are one lump to the eye while the one flies along an arc and the other as `him` says: it should always be a
 * good metre off. Lying on each other counts most.
 */
export function close(him: (t: number) => Spot, from: number, until: number): Count {
  const track: { t: number; x: V3; y: V3; p: V3; at: readonly [number, number] }[] = []
  for (let t = from; t < until; t += 0.04) {
    const [turn, out, up] = him(t)
    const eye = turned([0, 0, 0], turn - 0.4, -0.37)
    const p = spotAt([turn, out, up + 0.85])
    track.push({ t, x: eye.x, y: eye.y, p, at: [dot(p, eye.x), dot(p, eye.y)] })
  }
  return (arc, most) => {
    let n = 0
    for (const { t, x, y, p, at } of track) {
      if (t < arc.t0 || t > arc.t1) continue
      const w = onArc(arc, t)
      const q = spotAt([w.turn, w.out, w.up + 1])
      const seen = Math.hypot(at[0] - dot(q, x), at[1] - dot(q, y))
      const near = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
      n += near < 1.6 ? IN : seen < 1.9 ? 12 : seen < 2.9 ? 2 : 0
      if (n >= most) break
    }
    return n
  }
}

/** At how many places an arc goes nearer than `r` to somebody who stands there. */
export const near = ([turn, out, up]: Spot, r: number): Count => (arc, most) => {
  let n = 0
  for (let i = 0; i < PLACES && n < most; i++) {
    const p = onArc(arc, mix(arc.t0, arc.t1, (i + 0.5) / PLACES))
    if (Math.hypot((p.turn - turn) * out, p.out - out, p.up + 1 - up) < r) n += IN
  }
  return n
}

/** The first arc with nothing in its way: higher and higher, straight if it can be, and else bowed outwards or inwards. */
export function first(make: (over: number, bow: number) => Arc, counts: readonly Count[], over: number, bows: readonly number[] = [0, 1, 2, 3.4, 5],
  steps = 12) {
  let best = { over, bow: 0 }
  let least = Infinity
  for (const bow of bows) for (let i = 0; i < steps; i++) {
    const a = make(over + i * 0.3, bow)
    let n = 0
    for (const count of counts) if (n < least) n += count(a, least - n)
    if (n >= least) continue
    ;[best, least] = [{ over: over + i * 0.3, bow }, n]
    if (!n) return best
  }
  return best
}
