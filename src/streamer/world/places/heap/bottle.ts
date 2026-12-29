import { add, along, ball, cross, hex, mul, tube, turned, unit, type Ring, type Sink } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride'
import { STUFF, type Actor, type Site, type V3 } from '../../types'

// The bottle of an office water cooler. It lies on its side in the west, its neck over the edge, and the island's river runs out of
// it, in gulps, as from every bottle.

const BACK: V3 = [-60.5, 17.6, 6.5], MOUTH: V3 = [-75.6, 12.9, 20.6]
const POOL: V3 = [-79.6, 0.45, 23.4]
/** Seconds between two gulps. */
const EVERY = 6
const glass = hex(0x8fd4f5), rim = hex(0x5fb4e6), cap = hex(0x2374de), water = hex(0x39b6e8), foam = hex(0xf4fbff)

const go = unit([MOUTH[0] - BACK[0], MOUTH[1] - BACK[1], MOUTH[2] - BACK[2]])
const side = unit(cross(go, [0, 1, 0])), up = cross(side, go)
const long = Math.hypot(MOUTH[0] - BACK[0], MOUTH[1] - BACK[1], MOUTH[2] - BACK[2])
const ring = (d: number, r: number, c = glass, stuff: number = STUFF.glass): Ring => ({ o: add(BACK, go, d), x: side, z: up, rx: r, rz: r, c, stuff })

/** Along it: how far, and how thick. Three ribs round its belly. */
const SHAPE: readonly (readonly [number, number])[] = [[0, 3.6], [0.5, 4.3], [1.6, 4.5], [3.6, 4.5], [3.9, 4.15], [4.4, 4.15], [4.7, 4.5], [6.8, 4.5], [7.1, 4.15], [7.6, 4.15], [7.9, 4.5], [10.4, 4.5],
  [10.7, 4.15], [11.2, 4.15], [11.5, 4.5], [13.4, 4.4], [15.3, 3.4], [16.6, 2.1], [17.4, 1.7], [long - 1.4, 1.65]]

function draw(s: Sink): void {
  tube(s, SHAPE.map(([d, r], i) => ring(d, r, i % 6 === 4 || i % 6 === 5 ? rim : glass)), { c: glass, segs: 26 })
  tube(s, [ring(long - 1.4, 1.95, cap, 1), ring(long - 0.3, 1.95, cap, 1), ring(long - 0.3, 1.5, cap, 1), ring(long - 1, 1.5, cap, 1)], { c: cap, segs: 20 })
}

const fall: Actor<{ glug: number }> = {
  id: 'heap.bottle', at: MOUTH, wakes: 150, seen: 320, begin: () => ({ glug: 0 }),
  step(me, s) {
    if (s.tick % (EVERY * 60)) return
    me.glug = s.tick
    say(s, 'glug', 1, MOUTH)
  },
  draw(me, sink, s) {
    const t = s.tick / 60, age = (s.tick - me.glug) / 60
    // A gulp swells down through the stream; and a great bubble goes up through the bottle.
    const from = add(MOUTH, up, -0.35)
    const points: V3[] = [], thick: number[] = []
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      const y = from[1] + (POOL[1] - from[1]) * u ** 1.75
      points.push([from[0] + (POOL[0] - from[0]) * u ** 0.62, y, from[2] + (POOL[2] - from[2]) * u ** 0.62])
      const gulp = Math.exp(-(((age * 1.15 - 0.1 - u) / 0.16) ** 2))
      thick.push(0.62 + 0.34 * u + 0.62 * gulp + 0.07 * Math.sin(u * 19 - t * 13))
    }
    tube(sink, along(points, (u) => thick[Math.round(u * 12)]!, side), { c: water, stuff: STUFF.water, segs: 10, caps: false })
    tube(sink, along(points.map((p): V3 => add(p, [-0.2, 0, 0.55])), (u) => thick[Math.round(u * 12)]! * 0.28, side), { c: foam, stuff: STUFF.flat, segs: 5, caps: false })
    // Where it comes down it foams.
    const hit = Math.exp(-(((age * 1.15 - 1.15) / 0.3) ** 2))
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 2 * Math.PI + t * 0.4
      const r = 1.2 + 0.5 * Math.sin(t * 5 + i * 2.4) + hit * 1.5
      ball(sink, turned([POOL[0] + Math.cos(a) * r, POOL[1] + 0.1 + hit * 0.7 * Math.abs(Math.sin(i * 3 + t * 9)), POOL[2] + Math.sin(a) * r], 0), [0.55, 0.42 + hit * 0.3, 0.55], foam, STUFF.flat, 8)
    }
    for (let i = 0; i < 3; i++) {
      const u = age * 0.42 - i * 0.12
      if (u < 0 || u > 1) continue
      const o = add(add(BACK, go, long * (0.94 - 0.8 * u)), up, 1.5 + i * 0.5 + u * 1.2)
      ball(sink, turned(o, 0), mul([1, 1, 1], 0.5 + 0.6 * Math.sin(u * Math.PI) - i * 0.12) as V3, foam, STUFF.flat, 9)
    }
  },
}

export function bottle(site: Site): void {
  site.draw(draw, { solid: true, floor: 'glass', seen: 900 })
  site.actor(fall)
}
