import { dice, hex, mix3, mul, turned, box, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe } from '../../../roll/props/kit'
import { write } from '../../signs'
import { smalls } from '../../things'
import { STUFF, type Site } from '../../types'
import { DEEP, PLATE, TOP } from './ground'
import { LANE, TITLE } from './plan'
import { fill, type P2 } from './shape'

// The plate of the island. Somebody has laid it of real bricks, two by four and two by eight, with whatever grey was in the box and now and then with what was not; and then used it for
// years. Every stud belongs to the floor's own paint (STUFF.studs has one in the middle of each square metre), so whatever is spilt or drawn here in that paint lies on the studs and
// between them.

const { x0, x1, z0, z1 } = PLATE
const greys: readonly RGB[] = [0xd6cfc0, 0xb3aea3, 0xebe3d2, 0x9c988f].map(hex)
const wrong: readonly RGB[] = [0xc8402f, 0xe0a52c, 0x74bd9c, 0x3f78b8, 0xe0a52c].map(hex)
/** One in so many bricks is of another colour; and how wide the joint is, and how deep its edge goes down. */
const ODD = 0.05, JOINT = 0.05, EDGE = 0.07

export interface Brick { x0: number; x1: number; z0: number; z1: number; c: RGB }
/** Tiles of eight metres, each in rows of two, along or across, with the joints shifted. */
function* laid(): Generator<Brick> {
  let n = 0
  for (let x = x0; x < x1; x += 8) for (let z = z0; z < z1; z += 8) {
    const t = Math.round((x - x0) / 8) * 31 + Math.round((z - z0) / 8), across = dice(t * 3 + 1) < 0.5
    for (let row = 0; row < 4; row++) {
      const way = dice(t * 7 + row * 13)
      const cuts = way < 0.3 ? [0, 8] : way < 0.72 ? [0, 4, 8] : [0, 2, 6, 8]
      for (let i = 1; i < cuts.length; i++) {
        const [a, b, c, d] = [cuts[i - 1]!, cuts[i]!, row * 2, row * 2 + 2], u = dice(n * 5 + 3)
        const tone = greys[Math.floor(dice(n * 3 + 7) * 4)]!, tint = u < ODD ? wrong[Math.floor((u / ODD) * wrong.length)]! : tone
        n++
        yield { ...(across ? { x0: x + c, x1: x + d, z0: z + a, z1: z + b } : { x0: x + a, x1: x + b, z0: z + c, z1: z + d }), c: mul(tint, 0.96 + 0.08 * dice(n)) }
      }
    }
  }
}
const up: V3 = [0, 1, 0]
function tops(s: Sink, all: readonly Brick[]): void {
  for (const b of all) s.quad([b.x0 + EDGE, TOP, b.z0 + EDGE], [b.x0 + EDGE, TOP, b.z1 - EDGE], [b.x1 - EDGE, TOP, b.z1 - EDGE], [b.x1 - EDGE, TOP, b.z0 + EDGE], up, b.c, STUFF.studs)
}
/** The bevel that runs down into the joint, and the dust in it. */
function edges(s: Sink, all: readonly Brick[]): void {
  const low = TOP - 0.11
  for (const b of all) {
    const [a, c, d, e] = [b.x0 + JOINT * 0.4, b.x1 - JOINT * 0.4, b.z0 + JOINT * 0.4, b.z1 - JOINT * 0.4]
    const [ax, cx, dz, ez] = [b.x0 + EDGE, b.x1 - EDGE, b.z0 + EDGE, b.z1 - EDGE], dark = mul(b.c, 0.72)
    s.quad([a, low, d], [ax, TOP, dz], [cx, TOP, dz], [c, low, d], [0, 0.6, -0.8], dark, STUFF.matt)
    s.quad([a, low, e], [c, low, e], [cx, TOP, ez], [ax, TOP, ez], [0, 0.6, 0.8], dark, STUFF.matt)
    s.quad([a, low, d], [a, low, e], [ax, TOP, ez], [ax, TOP, dz], [-0.8, 0.6, 0], dark, STUFF.matt)
    s.quad([c, low, d], [cx, TOP, dz], [cx, TOP, ez], [c, low, e], [0.8, 0.6, 0], dark, STUFF.matt)
  }
}
const dust = hex(0x5a5148)

export function floor(site: Site): void {
  const all = [...laid()]
  site.draw((s) => s.quad([x0, TOP - 0.12, z0], [x0, TOP - 0.12, z1], [x1, TOP - 0.12, z1], [x1, TOP - 0.12, z0], up, dust, STUFF.matt), { seen: 900, flat: true })
  // In pieces, so that what is behind one's back is not drawn; far away nobody sees the joints.
  for (let x = x0; x < x1; x += 32) for (let z = z0; z < z1; z += 44) {
    const here = all.filter((b) => b.x0 >= x && b.x0 < x + 32 && b.z0 >= z && b.z0 < z + 44)
    site.draw((s) => tops(s, here), { seen: 900, flat: true })
    site.draw((s) => edges(s, here), { seen: 110, flat: true })
  }
  const side = (s: Sink): void => {
    const low = TOP - DEEP
    const wall = (ax: number, az: number, bx: number, bz: number, n: V3): void => {
      const long = Math.hypot(bx - ax, bz - az), k = Math.round(long / 4)
      for (let i = 0; i < k; i++) {
        const [u, v] = [i / k + 0.006, (i + 1) / k - 0.006], p = (t: number, y: number): V3 => [ax + (bx - ax) * t, y, az + (bz - az) * t]
        s.quad(p(u, low), p(v, low), p(v, TOP - 0.02), p(u, TOP - 0.02), n, mul(greys[Math.floor(dice(i * 3 + ax + bz) * 4)]!, 0.82), STUFF.gloss)
      }
      s.quad([ax, low, az], [bx, low, bz], [bx, TOP - 0.03, bz], [ax, TOP - 0.03, az], n, dust, STUFF.matt)
    }
    wall(x0, z1, x1, z1, [0, 0, 1])
    wall(x1, z0, x0, z0, [0, 0, -1])
    wall(x1, z1, x1, z0, [1, 0, 0])
    wall(x0, z0, x0, z1, [-1, 0, 0])
  }
  site.draw(side, { seen: 500 })
  site.draw((s) => {
    const low = TOP - DEEP
    for (const [ax, az, bx, bz, n] of [[x0, z1, x1, z1, [0, 0, 1]], [x1, z0, x0, z0, [0, 0, -1]], [x1, z1, x1, z0, [1, 0, 0]], [x0, z0, x0, z1, [-1, 0, 0]]] as const)
      s.quad([ax, low, az], [bx, low, bz], [bx, TOP, bz], [ax, TOP, az], n as unknown as V3, dust, 0)
    s.quad([x0, low, z0], [x1, low, z0], [x1, low, z1], [x0, low, z1], [0, -1, 0], dust, 0)
    s.quad([x0, TOP, z0], [x0, TOP, z1], [x1, TOP, z1], [x1, TOP, z0], up, greys[0]!, 0)
  }, { solid: 'only', floor: 'plate' })
}

// ---- what was left on it

/** A patch in the floor's own paint: on the studs and between them. `lift` keeps one that lies on another above it. */
function patch(s: Sink, line: readonly P2[], c: RGB, lift = 1, stuff: number = STUFF.studs): void {
  const all = fill(line), y = TOP + 0.006 * lift
  s.room(all.length)
  // An outline is seen from the front: across it runs to the east here, and up to the north.
  for (const [x, z] of all) s.corner(x, y, -z, 0, 1, 0, c, stuff)
}
/** A blot about (x, z), nowhere quite round. */
const blot = (x: number, z: number, r: number, seed: number, wild = 0.2, long = 1): P2[] => Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * Math.PI * 2, q = r * (1 + wild * (Math.sin(a * 2 + seed) * 0.5 + Math.sin(a * 3 + seed * 2.3) * 0.4 + Math.sin(a * 7 + seed) * 0.16))
  return [x + Math.cos(a) * q * long, -z + Math.sin(a) * q] as const
})
/** A line of the marker, `wide`, through points; it shakes a little, and is thinner where the hand was quick. */
function pen(s: Sink, points: readonly (readonly [x: number, z: number])[], wide: number, c: RGB, seed = 1, lift = 2): void {
  const fine: [number, number][] = []
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7))
    for (let k = i > 1 ? 1 : 0; k <= n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  }
  const y = TOP + 0.006 * lift
  let last: [V3, V3] | null = null
  fine.forEach(([x, z], i) => {
    const [a, b] = [fine[Math.max(0, i - 1)]!, fine[Math.min(fine.length - 1, i + 1)]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], off = 0.1 * Math.sin(i * 0.61 + seed) + 0.05 * Math.sin(i * 1.7 + seed * 3), half = (wide / 2) * (0.82 + 0.3 * Math.sin(i * 0.37 + seed * 2) ** 2)
    const e: [V3, V3] = [[x + nx * (off - half), y, z + nz * (off - half)], [x + nx * (off + half), y, z + nz * (off + half)]]
    if (last) s.quad(last[0], last[1], e[1], e[0], up, c, STUFF.studs)
    last = e
  })
}
const ink = hex(0x2f2a38), tea = hex(0x774a22), blue = hex(0x2c67b4), brown = hex(0xb1804a), oil = hex(0x6f6a62)

/** The road somebody has drawn straight onto the studs, from where one begins to the title, and from the ramp's far end out of the gate. */
function road(s: Sink): void {
  const mid = (z: number): number => LANE.x + 0.5 * Math.sin(z * 0.21)
  for (const [from, to] of [[276, TITLE.z + 1.4], [TITLE.z - 2, LANE.from + 0.6], [LANE.to - 0.4, 191.4]] as const) {
    for (const side of [-1, 1]) {
      const line: [number, number][] = []
      for (let z = from; z > to; z -= 2.2) line.push([mid(z) + side * 3.05, z])
      line.push([mid(to) + side * 3.05, to])
      pen(s, line, 0.3, ink, side + from)
    }
    for (let z = from - 1.3; z > to + 1.4; z -= 3.4) pen(s, [[mid(z), z], [mid(z - 1.7), z - 1.7]], 0.26, ink, z)
  }
  // He went wrong here once, and made it good.
  for (let i = 0; i < 5; i++) pen(s, [[mid(252) + 3.2 + i * 0.42, 253.4], [mid(252) + 4.4 + i * 0.3, 250.6]], 0.13, ink, i)
}
/** Brown tape over a joint: it does not lie quite flat, and its ends are torn off. */
function tape(s: Sink, x: number, z: number, yaw: number, long: number, wide = 1.15): void {
  const f = turned([x, TOP + 0.025, z], yaw), n = Math.round(long / 0.5), at = (u: number, v: number, y = 0): V3 => [f.o[0] + f.x[0] * u + f.z[0] * v, f.o[1] + y, f.o[2] + f.x[2] * u + f.z[2] * v]
  const rise = (i: number): number => 0.018 + 0.016 * Math.sin(i * 1.9 + x)
  for (let i = 0; i < n; i++) {
    const [u, v] = [-long / 2 + (long * i) / n, -long / 2 + (long * (i + 1)) / n], k = 0.97 + 0.07 * Math.sin(i * 2.3)
    s.quad(at(u, -wide / 2, rise(i)), at(u, wide / 2, rise(i)), at(v, wide / 2, rise(i + 1)), at(v, -wide / 2, rise(i + 1)), up, mul(brown, k), STUFF.gloss)
  }
  for (const end of [-1, 1]) for (let i = 0; i < 6; i++) {
    const [a, b] = [-wide / 2 + (wide * i) / 6, -wide / 2 + (wide * (i + 1)) / 6], o = (end * long) / 2
    const p = [at(o, a, 0.02), at(o, b, 0.02), at(o + end * (0.1 + 0.16 * dice(i + x)), (a + b) / 2, 0.02)] as const
    s.room(3)
    for (const q of end > 0 ? [p[0], p[1], p[2]] : [p[1], p[0], p[2]]) s.corner(q[0], q[1], q[2], 0, 1, 0, mul(brown, 0.94), STUFF.gloss)
  }
}
/** Where a mug has stood, four metres... no, as large as a mug is: his whole cheese fits into it. */
function ring(s: Sink, x: number, z: number, r: number, gap: number): void {
  const n = 44
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2], k = Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap)))
    if (k < 0.34) continue
    const half = 0.14 + 0.1 * Math.sin(a * 2 + 1) ** 2, p = (t: number, q: number): V3 => [x + Math.cos(t) * q, TOP + 0.012, z + Math.sin(t) * q]
    s.quad(p(a, r - half), p(b, r - half), p(b, r + half), p(a, r + half), up, mix3(tea, greys[1]!, 0.05 + 0.15 * Math.sin(a * 3) ** 2), STUFF.studs)
  }
}
/** Three toes and a heel, once left, once right: somebody has been in the paint. */
function prints(s: Sink, from: readonly [number, number], to: readonly [number, number], n: number): void {
  const yaw = Math.atan2(to[1] - from[1], to[0] - from[0]), [c, d] = [Math.cos(yaw), Math.sin(yaw)]
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), side = i % 2 ? 1 : -1, x = from[0] + (to[0] - from[0]) * u - d * side * 0.34 + 0.2 * Math.sin(i), z = from[1] + (to[1] - from[1]) * u + c * side * 0.34
    const wet = mix3(blue, greys[0]!, u * 0.75)
    const at = (a: number, b: number): [number, number] => [x + c * a - d * b, z + d * a + c * b]
    patch(s, blot(...at(0, 0), 0.19, i, 0.05, 1.05), wet, 2)
    for (const t of [-1, 0, 1]) patch(s, blot(...at(0.31 - Math.abs(t) * 0.05, t * 0.17), 0.085, i + t, 0.05), wet, 2)
  }
}
const flat = (x: number, z: number, yaw: number) => ({ o: [x, TOP + 0.004, z] as V3, x: [Math.cos(yaw), 0, -Math.sin(yaw)] as V3, y: [-Math.sin(yaw), 0, -Math.cos(yaw)] as V3, z: up })

/** The marks, all of them flat. */
export function marks(site: Site): void {
  site.draw((s) => {
    road(s)
    write(s, flat(5.4, 264.2, 0.09), 'ROAD', { high: 1.5, colour: ink, stuff: STUFF.studs, seed: 4 })
    pen(s, [[3.7, 265], [4.4, 265.8], [3.6, 266]], 0.16, ink, 4)
  }, { seen: 120, flat: true })
  site.draw((s) => {
    // Something heavy stood here, and was pushed away.
    for (const [x, z, r, k, c] of [[-21, 262, 3.4, 2, 0.88], [31, 251, 4.2, 5, 0.9], [-9, 204, 2.6, 7, 0.86], [17, 209, 3, 3, 0.9], [45, 232, 3.8, 1, 0.88], [-52, 258, 4, 4, 0.88]] as const) patch(s, blot(x, z, r, k, 0.3, 1.25), mul(greys[1]!, c), 0.5)
    for (let i = 0; i < 7; i++) pen(s, [[14 + i * 0.35, 256.5 + i * 0.5], [20 + i * 0.5, 252.5 + i * 0.55]], 0.09, mul(oil, 1.15), i, 1)
    patch(s, blot(-19.4, 239.6, 1.2, 3, 0.25), oil, 1)
    ring(s, 10.5, 259.5, 2.05, 2.2)
    ring(s, 12.6, 257.4, 2.05, 5.2)
    prints(s, [-10.6, 256], [-3.4, 249.6], 10)
  }, { seen: 110, flat: true })
  site.draw((s) => {
    // Blue paint: thick in the middle, thin where it has run.
    patch(s, blot(-13, 257.8, 2.7, 2, 0.32, 1.2), mix3(blue, greys[1]!, 0.35), 1)
    patch(s, blot(-13, 257.8, 2.2, 2, 0.32, 1.2), blue, 6, STUFF.gloss)
    for (const [x, z, r] of [[-9.4, 259.8, 0.42], [-16.9, 256, 0.3], [-10.2, 255.1, 0.24], [-15.6, 260.7, 0.36]] as const) patch(s, blot(x, z, r, x, 0.1), blue, 5, STUFF.gloss)
    tape(s, 8, 247.5, 0.06, 6.4)
    tape(s, 7.4, 249.1, -0.12, 4.6)
    tape(s, -24, 251, Math.PI / 2 + 0.08, 7)
    tape(s, 24, 239.6, 0.7, 5)
    tape(s, -5.8, 194.6, 0.1, 5.2)
  }, { seen: 120, flat: true })
}

/** A brick of the box it all came out of, `n` studs long and `m` wide, worn round. It stands on the floor at (x, z). */
export function loner(s: Sink, x: number, z: number, yaw: number, n: number, m: number, high: number, c: RGB, tilt: readonly [number, number] = [0, 0], y = TOP): void {
  const f = turned([x, y + high / 2, z], yaw, tilt[0], tilt[1])
  block(s, f, [n / 2, high / 2, m / 2], c, 0.09, STUFF.gloss)
  // Rubbed pale along its upper edge, and grimy where it stands: it has been stepped on for years.
  const pale = mix3(c, [0.95, 0.88, 0.78], 0.32), grime = mul(c, 0.72)
  for (const [k, half, deep] of [[0, n / 2, m / 2], [1, m / 2, n / 2]] as const) for (const side of [-1, 1]) {
    const nrm = mul(k ? f.x : f.z, side), at = (u: number, v: number): V3 => {
      const [a, b] = k ? [(deep + 0.004) * side, -u * side] : [u * side, (deep + 0.004) * side]
      return [f.o[0] + f.x[0] * a + f.y[0] * v + f.z[0] * b, f.o[1] + f.x[1] * a + f.y[1] * v + f.z[1] * b, f.o[2] + f.x[2] * a + f.y[2] * v + f.z[2] * b]
    }
    const steps = Math.round(half * 9), edge = (i: number, seed: number): number => 0.05 + 0.09 * dice(i * 5 + seed + x) ** 2
    for (let i = 0; i < steps; i++) {
      const [u, v] = [i, i + 1].map((j) => -half + 0.1 + ((2 * half - 0.2) * j) / steps) as [number, number], [hi, lo] = [high / 2 - 0.09, -high / 2 + 0.09]
      s.quad(at(u, hi - edge(i, k)), at(v, hi - edge(i + 1, k)), at(v, hi), at(u, hi), nrm, pale, STUFF.gloss)
      s.quad(at(u, lo), at(v, lo), at(v, lo + edge(i + 1, 40 + k) * 1.6), at(u, lo + edge(i, 40 + k) * 1.6), nrm, grime, STUFF.matt)
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const at = (a: number, b: number, h: number): V3 => [f.o[0] + f.x[0] * a + f.y[0] * h + f.z[0] * b, f.o[1] + f.x[1] * a + f.y[1] * h + f.z[1] * b, f.o[2] + f.x[2] * a + f.y[2] * h + f.z[2] * b]
    lathe(s, { ...f, o: at(i + 0.5 - n / 2, j + 0.5 - m / 2, high / 2) }, [[0, 0.31], [0.16, 0.31], [0.2, 0.27]], c, 13, STUFF.gloss, 'top')
  }
}
/** Bricks nobody has put away, near his way but not in it. */
const LONERS: readonly (readonly [x: number, z: number, yaw: number, n: number, m: number, c: number, y?: number])[] = [
  [8.9, 262.9, 0.36, 4, 2, 0xc8452f], [-9.8, 266, 0.9, 4, 2, 0xcf9f38], [-10.6, 263.2, -0.3, 2, 2, 0x4f7cae], [17.4, 266.4, 1.2, 6, 2, 0x7fb29a], [18.2, 266, 0.2, 2, 2, 0xc9c2b0, 1.2],
  [-27, 262.6, 0.5, 4, 2, 0xb8453b], [28.6, 257.4, 0.1, 4, 2, 0x9c988f], [-12, 239.4, 1.1, 4, 2, 0x7fb29a], [38, 246, 2.1, 4, 2, 0xcf9f38], [9.6, 206.4, 0.8, 4, 2, 0x4f7cae], [-9.4, 207.4, 0.2, 2, 2, 0xcf9f38],
]
export function loners(site: Site): void {
  // On the one before the lens somebody has stuck a note.
  const [x, z, yaw, n] = LONERS[0]!, f = turned([x, TOP, z], yaw), k = 0.84, out: V3 = mul(f.x, -1)
  site.draw((s) => smalls.noteFix!.pose(s, { o: [x + out[0] * (n / 2 + 0.03), TOP + 0.62, z + out[2] * (n / 2 + 0.03)], x: mul([out[2], 0, -out[0]], k), y: mul(out, k), z: [0, -k, 0] }, {}), { seen: 60 })
  for (const [x, z, yaw, n, m, c, y = 0] of LONERS) {
    site.draw((s) => loner(s, x, z, yaw, n, m, 1.2, mul(hex(c), 0.95), [0, 0], TOP + y), { seen: 120 })
    site.draw((s) => box(s, turned([x, TOP + y + 0.68, z], yaw), [n / 2, 0.68, m / 2], hex(c)), { solid: 'only', floor: 'rubber' })
  }
}
