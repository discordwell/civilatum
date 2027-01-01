import { clamp, hills, mix, rise } from '../land/noise'
import type { Water } from '../types'

// The brook: from the spring under the rocks over a fall into its pool, through a small gorge, under the wheel of the mill, and in the south-east over the edge. As every brook up there it goes down in steps: a pool, whose
// water hardly slopes at all, and then over stones into the next one. How it looks is draw/alp/brook.ts, what lies in it places/brook/.

/** One point of its way after the other: where, how high its water stands, half as wide as that is, and how deep in its middle. Between two points of nearly the same height it is a pool, else it falls. */
interface Point { x: number; z: number; y: number; wide: number; deep: number }
const at = (x: number, z: number, y: number, wide: number, deep: number): Point => ({ x, z, y, wide, deep })
/** From the spring to the lip of the fall; and from the pool under it to the edge, where it goes out into the air. */
export const SPRING: readonly Point[] = [
  // The spring.
  at(189, -308, 100.1, 4.4, 1.1), at(189, -297, 100, 5.4, 1.4), at(187, -284, 99.7, 3.2, 0.8), at(185, -271, 99.3, 3, 0.7), at(183.4, -260, 99, 3.8, 0.55), at(182.8, -253.6, 98.8, 4.4, 0.45),
]
export const RUN: readonly Point[] = [
  // The pool under the fall, and out of it.
  at(183, -251, 75.5, 12, 3.6), at(182.5, -237, 75.5, 15.5, 4.2), at(183.5, -224, 75.45, 11.5, 2.4), at(185, -216.5, 75.3, 6.4, 0.8), at(186, -211, 72.4, 5.6, 1.3), at(188.5, -203, 72.25, 6.2, 1.7),
  at(189.5, -198.5, 69.3, 5.4, 1.4), at(189, -189, 69.1, 7, 1.8), at(187, -184.5, 66.3, 6, 1.1),
  // The bend with the stepping stones.
  at(183.5, -176, 66.15, 8.4, 1.3), at(181.5, -166, 66, 8.6, 1.4), at(184, -156, 65.8, 6.4, 0.9),
  // Down through the gorge.
  at(188, -149, 61.7, 5.2, 1.3), at(191.5, -140, 61.5, 6.4, 1.8), at(193, -133, 57.6, 5.2, 1.3), at(192.5, -122, 57.4, 6.8, 1.9), at(190, -115, 53.7, 5.4, 1.3), at(189, -104, 53.4, 6.6, 1.7), at(192, -96, 49.9, 6, 1.3),
  // Under the wheel.
  at(200, -83, 49.55, 9, 2.2), at(209, -70, 49.5, 12.5, 2.8), at(216, -57, 49.45, 9.5, 1.7), at(219.5, -49, 49.3, 6.4, 0.7), at(222.5, -42, 42.6, 5.6, 1.4), at(227.5, -29, 42.3, 7.6, 1.9), at(230, -22, 37.6, 5.8, 1.3),
  at(235, -10, 37.3, 7.4, 1.8), at(239, -2, 36.9, 6, 0.9), at(241.5, 4, 31.8, 5.6, 1.4), at(246.5, 16, 31.4, 8, 2), at(249, 23, 25.6, 5.8, 1.3), at(254.5, 34, 25.2, 7.8, 1.9), at(258, 41, 21.8, 5.8, 1.3), at(264, 52, 21.4, 7.2, 1.7),
  at(266.5, 58, 19.5, 6.4, 1.6), at(271, 68, 19.2, 10.5, 2.6), at(276.5, 80, 19.1, 8.4, 1.8),
  at(283.3, 90.6, 18.8, 6, 0.5),
]

/** Numbers of each metre of a line: x, z, y, half as wide as it is, how deep, which way it goes (two), and how high it is on the whole there, without its steps: that is what its banks go by. */
const N = 8
/** So far from its middle it still says something of itself; so many metres are one square of the map in which it is looked for. */
const REACH = 44, CELL = 2
const [X0, Z0, X1, Z1] = [120, -352, 340, 150], WIDE = (X1 - X0) / CELL
interface Line { n: number; d: Float32Array; nearest: Int16Array; /** How far its middle is from there, squared. */ far: Float32Array }
/** In steps of a metre, softly rounded. */
function lined(course: readonly Point[]): Line {
  const fine: number[][] = [], get = (i: number): Point => course[clamp(i, 0, course.length - 1)]!
  for (let i = 0; i < course.length - 1; i++) {
    const [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)], parts = 24
    const soft = (k: 'x' | 'z', t: number): number => b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k] + t * (3 * (b[k] - c[k]) + e[k] - a[k])))
    for (let k = 0; k < parts; k++) {
      const t = k / parts, falls = b.y - c.y
      // Down a step it goes in two: over a first stone, across a hollow no longer than a hand, and over a second one.
      const y = falls < 1 ? mix(b.y, c.y, t) : b.y - falls * (0.55 * rise(0, 0.44, t) + 0.45 * rise(0.5, 1, t))
      fine.push([soft('x', t), soft('z', t), y, mix(b.wide, c.wide, rise(0, 1, t)), mix(b.deep, c.deep, rise(0, 1, t))])
    }
  }
  const far = [0]
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1]! + Math.hypot(fine[i]![0]! - fine[i - 1]![0]!, fine[i]![1]! - fine[i - 1]![1]!))
  const n = Math.floor(far.at(-1)!) + 1, d = new Float32Array(n * N)
  for (let k = 0, i = 0; k < n; k++) {
    while (i < fine.length - 2 && far[i + 1]! < k) i++
    const u = (k - far[i]!) / (far[i + 1]! - far[i]! || 1)
    for (let a = 0; a < 5; a++) d[k * N + a] = mix(fine[i]![a]!, fine[i + 1]![a]!, u)
  }
  for (let k = 0; k < n; k++) {
    const [p, q] = [Math.max(0, k - 2) * N, Math.min(n - 1, k + 2) * N], [x, z] = [d[q]! - d[p]!, d[q + 1]! - d[p + 1]!], l = Math.hypot(x, z) || 1
    d[k * N + 5] = x / l
    d[k * N + 6] = z / l
    let [sum, much] = [0, 0]
    for (let i = -16; i <= 16; i++) if (d[(k + i) * N + 2] !== undefined) [sum, much] = [sum + d[(k + i) * N + 2]! * (17 - Math.abs(i)), much + 17 - Math.abs(i)]
    d[k * N + 7] = sum / much
  }
  // Which metre of it is the nearest to each square of the map: the bed is asked for some hundred thousand points.
  const nearest = new Int16Array(WIDE * ((Z1 - Z0) / CELL)).fill(-1), best = new Float32Array(nearest.length).fill(REACH * REACH)
  for (let k = 0; k < n; k++) {
    const [x, z] = [d[k * N]!, d[k * N + 1]!]
    for (let j = Math.max(0, Math.floor((z - Z0 - REACH) / CELL)); j < Math.min(nearest.length / WIDE, (z - Z0 + REACH) / CELL); j++) for (let i = Math.max(0, Math.floor((x - X0 - REACH) / CELL)); i < Math.min(WIDE, (x - X0 + REACH) / CELL); i++) {
      const dx = X0 + (i + 0.5) * CELL - x, dz = Z0 + (j + 0.5) * CELL - z, dd = dx * dx + dz * dz
      if (dd < best[j * WIDE + i]!) [best[j * WIDE + i], nearest[j * WIDE + i]] = [dd, k]
    }
  }
  return { n, d, nearest, far: best }
}
const lines = [lined(SPRING), lined(RUN)] as const
/** How long each of the two is, in metres. */
export const LONG = [lines[0].n - 1, lines[1].n - 1] as const

/** What the brook is at a point: how far that is from its middle and on which side (`aside`, more than 0 on its left bank, which is the eastern one), how high the water stands there and on the whole (`even`), half as wide as it is and how deep; metres from where its line begins (`i`), which of the two
 * lines that is; and the way it goes. */
export interface Brook { d: number; aside: number; y: number; even: number; wide: number; deep: number; i: number; run: 0 | 1; x: number; z: number }
const NONE: Brook = { d: Infinity, aside: Infinity, y: 0, even: 0, wide: 1, deep: 0, i: 0, run: 0, x: 0, z: 1 }
/** The same of one of the two lines. `most`: whoever is farther from its middle than so many metres is told nothing, and quickly. */
export function along(run: 0 | 1, x: number, z: number, most = REACH): Brook {
  if (x < X0 || z < Z0 || x >= X1 || z >= Z1) return NONE
  const { d, n, nearest, far: off } = lines[run]!, cell = Math.floor((z - Z0) / CELL) * WIDE + Math.floor((x - X0) / CELL), near = nearest[cell]!
  if (near < 0 || off[cell]! > (most + CELL) ** 2) return NONE
  let [best, at, t] = [Infinity, 0, 0]
  for (let k = Math.max(0, Math.min(n - 2, near - 3)); k < Math.min(n - 1, near + 3); k++) {
    const p = k * N, [a, b] = [d[p + N]! - d[p]!, d[p + N + 1]! - d[p + 1]!], u = clamp(((x - d[p]!) * a + (z - d[p + 1]!) * b) / (a * a + b * b || 1))
    const dx = x - d[p]! - a * u, dz = z - d[p + 1]! - b * u, dd = dx * dx + dz * dz
    if (dd < best) [best, at, t] = [dd, k, u]
  }
  const p = at * N, q = p + N, u = 1 - t, far = Math.sqrt(best), wx = d[p + 5]! * u + d[q + 5]! * t, wz = d[p + 6]! * u + d[q + 6]! * t
  const left = (x - d[p]! * u - d[q]! * t) * wz - (z - d[p + 1]! * u - d[q + 1]! * t) * wx > 0
  return { d: far, aside: left ? far : -far, y: d[p + 2]! * u + d[q + 2]! * t, even: d[p + 7]! * u + d[q + 7]! * t, wide: (d[p + 3]! * u + d[q + 3]! * t) * (1 + hills(x / 7, z / 7, 7) * 0.13), deep: d[p + 4]! * u + d[q + 4]! * t, i: at + t, run, x: wx, z: wz }
}
export function brook(x: number, z: number): Brook {
  const [a, b] = [along(0, x, z), along(1, x, z)]
  return a.d < b.d ? a : b
}
/** The middle of it, so many metres from where that line begins. */
export function middle(run: 0 | 1, i: number): { x: number; z: number; y: number; wide: number; deep: number; way: readonly [number, number] } {
  const { d, n } = lines[run], f = clamp(i, 0, n - 1.001), k = Math.floor(f) * N, on = (a: number): number => mix(d[k + a]!, d[k + N + a]!, f % 1)
  return { x: on(0), z: on(1), y: on(2), wide: on(3), deep: on(4), way: [on(5), on(6)] }
}

/** Which metre of the run lies nearest to a point. */
export function metreAt(x: number, z: number): number {
  const { d, n } = lines[1]
  let [best, at] = [Infinity, 0]
  for (let k = 0; k < n; k++) { const far = (d[k * N]! - x) ** 2 + (d[k * N + 1]! - z) ** 2; if (far < best) [best, at] = [far, k] }
  return at
}

/** The pool under the fall, and the wall round it: from so many degrees to so many it stands, going round from the east by the south. */
export const POOL = { x: 182.5, z: -237.5, r: 15.5, y: 75.5, lip: 98.8, from: 170, to: 370 } as const
/** So many metres behind the edge of the pool the land begins to go up where the wall stands, and so many more where that is hollow; behind `to` it is up. */
export const WALL = { from: 5.8, hollow: 3.4, to: 11.8 } as const
/** How much of a wall stands at that angle round the pool: 1 behind the fall, 0 where one comes in. */
export function walled(x: number, z: number): number {
  const a = ((Math.atan2(z - POOL.z, x - POOL.x) * 180) / Math.PI + 360) % 360, b = a < 90 ? a + 360 : a
  return rise(POOL.from, POOL.from + 22, b) * (1 - rise(POOL.to - 22, POOL.to, b))
}

/** The bed of one of the two lines in the land: gravel in the pools, a bank a hand high, and from there up to where the land was, in the gorge steeper than below. */
function dug({ d, aside, y, even, wide, deep }: Brook, x: number, z: number, land: number): number {
  if (d > wide + 32) return land
  // To the west the shore is of gravel and shelves: there whoever has fallen in is washed up. To the east it is a bank.
  const rough = hills(x / 3.1, z / 3.1, 12) * 0.14 * Math.min(1, deep)
  if (aside < 0 && d < wide * 1.02) {
    // Its deep lies on the other side of its middle. On this one it is soon no deeper than he swims, and from there so flat that the water takes him up it: where it went up steeply he had rolled back as fast as it pushed him, for eighteen seconds.
    const t = d / (wide * 1.02), swims = Math.min(1.3, deep)
    return y - (t < 0.22 ? mix(deep, swims, rise(0, 0.22, t)) : mix(swims, -0.3, (t - 0.22) / 0.78)) + rough * (1 - t)
  }
  const under = y - deep * (1 - 0.78 * rise(wide * 0.27, wide * 0.97, d)) + rough
  if (d < wide) return mix(under, y + 0.35, rise(wide * 0.85, wide * 1.02, d))
  // Beside the water the bank goes down its steps with it; a few metres off it is a slope.
  const over = land - even, far = over > 0 ? mix(30, 18, clamp(over / 9)) : 26, bank = mix(y + 0.35, even + 0.7, rise(wide + 0.5, wide + 7, d))
  return mix(bank, land, rise(wide + 1, wide + far, d))
}
/** A still pool beside it, no deeper than a hand, where the frog lives (places/brook/plants.ts has its reed). */
export const POND = { x: 268, z: -16, r: 7.2, y: 36.4 } as const
/** How far from its middle a point is, as if it were round. */
export const inPond = (x: number, z: number): number => Math.hypot(x - POND.x, (z - POND.z) * 1.15) + hills(x / 3.4, z / 3.4, 15) * 0.9
/** The land with its bed in it, and the pond. */
export function bed(x: number, z: number, land: number): number {
  if (Math.abs(x - POND.x) < 20 && Math.abs(z - POND.z) < 20) {
    const d = inPond(x, z), { r, y } = POND
    land = d < r ? y - 1.25 * (1 - (d / r) ** 2) + 0.12 * rise(r * 0.8, r, d) : mix(y + 0.12, land, rise(r, r + 9, d))
  }
  // To both sides of the fall the mountain has a step of rock, and does not come down there as a slope: it stays high for thirty metres, and only then runs out.
  if (Math.abs(x - POOL.x) < 60 && z > -290 && z < -222) {
    const off = Math.abs(x - POOL.x), step = 98.2 - 0.011 * Math.max(0, off - 12) ** 2 - 0.8 * Math.max(0, z + 251 - 0.1 * off) + hills(x / 9, z / 9, 16) * 0.7 + hills(x / 4, z / 4, 17) * 0.3, over = step - land
    if (over > -3) land += over > 3 ? over : (over + 3) ** 2 / 12
  }
  const top = z < POOL.z ? mix(dug(along(0, x, z), x, z, land), land, rise(POOL.z - POOL.r - 1, POOL.z - 2, z)) : land, far = Math.hypot(x - POOL.x, z - POOL.z)
  const run = along(1, x, z), below = z > POOL.z - 6 ? dug(run, x, z, top) : top
  if (far > POOL.r + 28 || z > POOL.z + 16) return below
  // Behind the fall the rock goes straight up (places/brook/rocks.ts `wall`): the land stays back behind it, and to both sides runs out in the slope.
  const w = walled(x, z), deep = WALL.from + WALL.hollow * Math.exp(-(((x - POOL.x) / 7.5) ** 2))
  const west = rise(-2, 5, POOL.x - x), low = far < POOL.r ? mix(mix(POOL.y - 4.2, POOL.y - mix(0.4, 0.8, west), rise(POOL.r * 0.3, POOL.r * mix(1, 0.72, west), far)), POOL.y - mix(0.4, -0.2, west), clamp((far - POOL.r * 0.72) / (POOL.r * 0.28)) * west) : mix(POOL.y + 0.4, top, rise(POOL.r + mix(0.5, deep, w), POOL.r + mix(27, deep + 2.6, w), far))
  return mix(low, below, rise(POOL.z + 4, POOL.z + 16, z))
}

/** How fast it goes there, in metres a second: slowly in the wide and deep, fast down the steps, hardly at its edge. */
export function speed(b: Brook): number {
  const { d, n } = lines[b.run], k = clamp(Math.floor(b.i), 1, n - 2) * N, drop = Math.max(0, d[k - N + 2]! - d[k + N + 2]!)
  return (Math.min(4.6, 15 / (b.wide * Math.max(0.5, b.deep))) + Math.min(5, drop * 2.2)) * (1 - 0.8 * clamp(b.d / b.wide) ** 2)
}

/** What he swims in: as high at each point as the water stands there. */
const wet = (id: string, run: 0 | 1, box: Water['box'], y: number, above?: number): Water => ({
  id: `brook.${id}`, y, box, own: true, above,
  inside: (x, z) => { const b = along(run, x, z); return b.d < b.wide + 0.4 && b.i > 0.01 && b.i < LONG[run] - 0.01 },
  at: (x, z) => along(run, x, z).y,
  // Whoever swims is taken along, and over to the gravel.
  flow: (x, z) => { const b = along(run, x, z), v = speed(b) * 0.6, over = run ? 4.2 + clamp(b.aside / b.wide) : 0.6; return [b.x * v - b.z * over, b.z * v + b.x * over] },
})
export const WATERS: readonly Water[] = [
  { id: 'brook.pond', y: POND.y, own: true, box: [POND.x - 10, POND.z - 10, POND.x + 10, POND.z + 10], inside: (x, z) => inPond(x, z) < POND.r + 0.6 },
  wet('spring', 0, [170, -324, 204, -252], 99.5, 97),
  wet('run', 1, [160, -253, 304, 104], 60),
]
