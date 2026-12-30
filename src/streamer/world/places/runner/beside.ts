import { add, box, hex, mul, tube, turned, unit } from '../../../deadwatch/ending/mesh'
import { seagull } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { hash } from '../../land/noise'
import { say } from '../../ride'
import { sign } from '../../signs'
import { basalt, bush, granite, shale } from '../../things/grove'
import { STUFF, type Actor, type Frame, type Prop, type RGB, type Site, type State, type V3 } from '../../types'
import { FROM, HALF, LONG, on, point, rimAt } from './line'

// What stands so near the road that one sees how fast one is: a fence of pencils, stuck into the ground by somebody, a thread from one to the next with little flags on it; and gulls on the
// pencils, who turn their heads after him.

const WOOD = hex(0xe8bd84), TIN = hex(0xc4cbd4), PINK = hex(0xe98a94)
const LACQUER = [0xf2b632, 0xd8452f, 0x2f7f8a, 0xf2b632, 0x4d8f56].map(hex)
/** It stands on its sharp end. */
const pencil: Prop = {
  id: 'runner.pencil', floor: 'wood', seen: 260,
  draw(s) {
    const ring = (y: number, r: number) => ({ o: [0, y, 0] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r, rz: r })
    tube(s, [ring(-0.45, 0.01), ring(0, 0.16)], { c: WOOD, segs: 6, caps: false })
    tube(s, [ring(0, 0.165), ring(2.25, 0.165)], { c: [1, 1, 1], stuff: STUFF.gloss, segs: 6, caps: false })
    tube(s, [ring(2.25, 0.175), ring(2.36, 0.155), ring(2.42, 0.175), ring(2.52, 0.175)], { c: TIN, stuff: STUFF.metal, segs: 8, caps: false })
    tube(s, [ring(2.52, 0.16), ring(2.72, 0.16), ring(2.78, 0.12)], { c: PINK, segs: 8 })
  },
}

interface Post { at: V3; s: number; u: number }
/** From where to where, and how far beside the road. */
const FENCES: readonly (readonly [from: number, to: number, u: number])[] = [[4.5, FROM[2]! - 3, -(HALF + 1.3)], [FROM[2]! + 2, FROM[3]! - 5, -(HALF + 1.4)], [FROM[4]! + 7, LONG - 6, -(HALF + 1.25)], [FROM[3]! - 5, FROM[4]! + 1, HALF + 1.3]]
/** Round the first bend somebody has hung out his washing on it: socks, and what one blows one's nose on. */
const WASHING = [FROM[1]! - 2, FROM[2]!] as const, LINEN = [0xfff6e4, 0x2f6ea8, 0xd8452f, 0xfff6e4, 0xf0a92e, 0x2f8a7a].map(hex)
const EVERY = 3.6, TOP = 2.6

const FLAGS = [0xf6e7c4, 0xe2523c, 0xf0b13a, 0x3d8a90, 0xf6e7c4, 0xd98a7a].map(hex)
/** Who sits where: on which fence, on which of its pencils. */
const GULLS = [[0, 2], [0, 7], [0, 17], [1, 1], [2, 2], [2, 9], [2, 16], [3, 6]] as const
interface Gull { look: number; duck: number; up: number }

/** What has come down from the cliffs, and what holds on half way up: x, z, how large; the last a bush. */
const FALLEN: readonly (readonly [x: number, z: number, size: number, kind: 0 | 1 | 2 | 3])[] = [
  [-145, 253, 0.8, 2], [-139, 258, 1.5, 1], [-128, 261, 2.6, 0], [-121, 262, 1.1, 2], [-112, 260, 1.7, 1], [-101, 259, 2.4, 0], [-94, 260, 1.2, 2], [-83, 257, 2, 1], [-73, 254, 1.5, 0],
  [-61, 247, 2.1, 0], [-59.5, 238, 1.2, 2], [-60, 226, 1.6, 1], [-62, 214, 1.1, 0],
  [-104, 252, 1.2, 3], [-92, 250, 0.9, 3], [-132, 253, 1, 3], [-66, 232, 1.1, 3], [-67, 243, 0.8, 3],
]
export function beside(site: Site): void {
  // Where it ends: to the right one is up there again.
  const end = on(LONG), [ax, , az] = point(LONG, HALF + 2.1)
  sign(site, 'again →', 'arrow', ax + Math.cos(end.yaw) * 3, az - Math.sin(end.yaw) * 3, { yaw: end.yaw + Math.PI + 0.25, high: 0.62, post: 1.3 })
  for (const [x, z, size, kind] of FALLEN) site.put([granite, basalt, shale, bush][kind]!, x, z, { size, yaw: x, y: kind === 3 ? -0.2 : -0.45 * size })
  const fences = FENCES.map(([from, to, u], f) => Array.from({ length: Math.floor((to - from) / EVERY) + 1 }, (_, i): Post => {
    // In a bend they are stuck into the shoulder of the tyre, out over the water.
    const s = from + i * EVERY, rim = HALF + rimAt(s), stuck = on(s).wall * u > 0 && Math.abs(on(s).wall) > 0.5
    const [x, , z] = point(s, stuck ? Math.sign(u) * (rim + 0.42) : u), at: V3 = [x, stuck ? point(s, Math.sign(u) * rim)[1] - 0.12 : site.land(x, z), z], k = f * 31 + i
    // Nobody has a level at hand: each leans its own way.
    site.put(pencil, x, z, { y: at[1] + 0.1, abs: true, yaw: hash(k, 1, 81) * 6, tilt: [(hash(k, 2, 81) - 0.5) * 0.16, (hash(k, 3, 81) - 0.5) * 0.16], tint: LACQUER[k % LACQUER.length] })
    return { at, s, u }
  }))
  const top = (p: Post): V3 => add(p.at, [0, 1, 0], TOP)
  site.draw((s) => {
    for (const all of fences) for (let i = 1; i < all.length; i++) {
      const [a, b] = [top(all[i - 1]!), top(all[i]!)]
      const line = (u: number): V3 => add(add(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u), [0, 1, 0], -0.5 * 4 * u * (1 - u))
      for (let k = 0; k < 4; k++) {
        const [p, q] = [line(k / 4), line((k + 1) / 4)], x = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])
        const f: Frame = { o: mul(add(p, q), 0.5), x, y: unit([-x[1] * x[0], 1 - x[1] * x[1], -x[1] * x[2]]), z: unit([-x[2], 0, x[0]]) }
        box(s, f, [Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 2, 0.025, 0.025], hex(0xf6e7c4), STUFF.matt)
      }
    }
  }, { seen: 160 })
  const mid = on(FROM[2]!)
  site.actor({
    id: 'runner.flags', at: [mid.x, mid.y, mid.z], wakes: 120, seen: 130,
    begin: () => 0, step() {},
    draw(_me, sink, s: State, shot) {
      const t = s.tick / 60
      for (const [n, all] of fences.entries()) for (let i = 1; i < all.length; i++) {
        const [a, b] = [top(all[i - 1]!), top(all[i]!)]
        if (Math.hypot(a[0] - shot.at[0], a[2] - shot.at[2]) > 75) continue
        const x = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), out = unit([-x[2], 0, x[0]])
        // Whoever comes by fast makes them fly.
        const by = Math.hypot(s.ride.at[0] - a[0], s.ride.at[2] - a[2]), blown = 0.35 + (by < 9 ? (1 - by / 9) * Math.min(1, Math.abs(s.ride.v) / 12) * 1.1 : 0)
        for (let k = 0; k < 3; k++) {
          const u = (k + 0.5) / 3, o = add(add(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u), [0, 1, 0], -0.5 * 4 * u * (1 - u) - 0.03)
          const swing = blown * (0.6 + 0.4 * Math.sin(t * 7 + k * 1.7 + i * 2.3)) + 0.16 * Math.sin(t * 11 + i + k)
          const down: V3 = add(mul([0, -1, 0], Math.cos(swing)), out, Math.sin(swing) )
          const way = unit([down[1] * x[2] - down[2] * x[1], down[2] * x[0] - down[0] * x[2], down[0] * x[1] - down[1] * x[0]])
          const flat = (at: readonly V3[], c: RGB, stuff: number = STUFF.matt): void => {
            sink.room((at.length - 2) * 6)
            for (const side of [1, -1]) for (let m = 1; m < at.length - 1; m++) for (const v of side > 0 ? [at[0]!, at[m]!, at[m + 1]!] : [at[0]!, at[m + 1]!, at[m]!]) sink.corner(v[0], v[1], v[2], way[0] * side, way[1] * side, way[2] * side, c, stuff)
          }
          const s0 = all[i]!.s
          if (n || s0 < WASHING[0] || s0 > WASHING[1]) {
            flat([add(o, x, -0.36), add(o, x, 0.36), add(o, down, 0.85)], FLAGS[(n * 2 + i * 3 + k) % FLAGS.length]!, STUFF.cloth)
            continue
          }
          const c = LINEN[(i * 5 + k * 2) % LINEN.length]!, at = (a: number, b: number): V3 => add(add(o, x, a * 1.3), down, b * 1.3)
          if ((i * 3 + k) % 4 === 1) flat([at(-0.42, 0), at(0.42, 0), at(0.4, 0.82), at(-0.4, 0.78)], c)
          else {
            // A sock, hung up by its cuff, with a heel and a toe of another colour.
            const other = LINEN[(i + k * 3 + 1) % LINEN.length]!
            flat([at(-0.2, 0), at(0.2, 0), at(0.2, 0.16), at(-0.2, 0.16)], other)
            flat([at(-0.2, 0.16), at(0.2, 0.16), at(0.2, 0.78), at(-0.2, 0.86)], c)
            flat([at(0.2, 0.6), at(0.5, 0.72), at(0.48, 0.98), at(-0.02, 1.02), at(-0.2, 0.86)], c)
            flat([at(0.4, 0.68), at(0.58, 0.78), at(0.56, 0.94), at(0.4, 0.99)], other)
          }
        }
      }
    },
  } satisfies Actor<number>)

  const seats = GULLS.map(([f, i]) => ({ at: add(fences[f]![Math.min(i, fences[f]!.length - 1)]!.at, [0, 1, 0], TOP + 0.24), yaw: on(fences[f]![Math.min(i, fences[f]!.length - 1)]!.s).yaw - 1.2 }))
  site.actor({
    id: 'runner.gulls', at: [mid.x, mid.y, mid.z], wakes: 120, seen: 150,
    begin: (): Gull[] => GULLS.map(() => ({ look: 0, duck: 0, up: 0 })),
    step(me, s) {
      const r = s.ride
      for (const [i, g] of me.entries()) {
        const { at, yaw } = seats[i]!, d: V3 = [r.at[0] - at[0], r.at[1] + 2 - at[1], r.at[2] - at[2]], far = Math.hypot(...d)
        const want = far < 45 ? Math.atan2(-d[2], d[0]) - yaw : Math.sin(s.tick / 140 + i * 2) * 0.7
        const to = Math.max(-2.7, Math.min(2.7, Math.atan2(Math.sin(want), Math.cos(want))))
        g.look += (to - g.look) * 0.16
        // He comes by at full speed, and it all but falls off.
        const near = far < 6.5 && Math.abs(r.v) > 7
        if (near && g.up < 0.05) say(s, 'gull', 1, at, 0.7)
        g.up += ((near ? 1 : 0) - g.up) * (near ? 0.3 : 0.05)
      }
    },
    draw(me, sink, s, shot) {
      for (const [i, g] of me.entries()) {
        const { at, yaw } = seats[i]!, far = Math.hypot(at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2])
        if (far > 130) continue
        const flap = g.up > 0.08 ? g.up * (0.5 + 0.5 * Math.sin(s.tick * 0.62)) : 0
        seagull(sink, turned([at[0], at[1] + g.up * 0.5, at[2]], yaw, 0, g.up * 0.25), { look: g.look, flap, live: lives(s, me, i) })
      }
    },
  } satisfies Actor<Gull[]>)
}
