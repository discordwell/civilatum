import { add, cross, dice, dot, len, mix3, mul, sub, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import type { Many, Prop, Site } from '../../../types'
import { leans } from '../../foot'
import { sheet } from '../../grown'
import { place, twelve } from '../hut/timber'
import { GROUND, HOUSE } from './plan'
import { strawAt } from './straw'

// What hens lose: a quill that is bent, two vanes of barbs that cling to one another and have let go in two or three places, and down at its foot. Half a wheel long and no more. The one that sails through the picture is the one that lies there afterwards.

const WHEEL = 2.6, LONGEST = WHEEL / 2
/** White, brown, speckled, and the cock: each as it is at its foot and at its tip. */
export const COATS: readonly (readonly [RGB, RGB])[] = [[[0.84, 0.81, 0.75], [0.84, 0.81, 0.74]], [[0.5, 0.28, 0.14], [0.3, 0.15, 0.08]], [[0.76, 0.73, 0.67], [0.15, 0.14, 0.14]], [[0.05, 0.13, 0.1], [0.04, 0.17, 0.14]]]
const DOWN: RGB = [0.82, 0.8, 0.76], QUILL: RGB = [0.8, 0.74, 0.62]
/** So much of it is bare quill. */
const BARE = 0.17

/** One of them, its shaft along x, its middle in the origin, its upper side up. Each row of its net is a barb, out from the shaft and on towards the tip: so where two have let go of one another there is a gap as in a real one. `near`: 0 in the hand, 1 from across the path, 2 far away. */
function feather(s: Sink, f: Frame, long: number, seed: number, [c, tip]: readonly [RGB, RGB], near: 0 | 1 | 2): void {
  const d = (k: number): number => dice(seed * 7.3 + k), broad = long * (0.2 + 0.05 * d(1)), bow = 0.1 + 0.08 * d(2), aside = 0.09 * (d(3) - 0.5), CUP = Math.tan((15 * Math.PI) / 180)
  const shaft = (u: number): V3 => [long * (u - 0.5), long * bow * (4 * (u - 0.5) ** 2 - 0.3), long * aside * 4 * (u - 0.5) ** 2]
  for (const k of [1, -1] as const) {
    // One gap on one side and two on the other, each narrow, and none goes all the way in.
    const gaps = near === 2 ? [] : [0.3 + 0.2 * d(k + 11), ...((k > 0) === d(4) > 0.5 ? [0.62 + 0.16 * d(k + 13)] : [])], ends = [0, ...gaps, 1], wide = broad * (k > 0 ? 0.84 : 1.16)
    for (let g = 0; g + 1 < ends.length; g++) {
      const [a, b] = [ends[g]!, ends[g + 1]!], rows = Math.max(3, Math.round([26, 14, 7][near]! * (b - a))), opens = 0.035 + 0.05 * d(k + g * 3 + 21), deep = 0.3 + 0.3 * d(k + g + 27), lifts = (d(k + g * 5 + 31) - 0.5) * 0.22
      // (At its round end its rows lie closer together.)
      const along = (j: number): number => mix(a, b, g + 2 === ends.length ? 1 - (1 - j) ** 1.3 : j)
      sheet(s, (i, j) => {
        const q = (i + 1) / 2, v = along(j), t = Math.PI * (1 - v) ** 0.86, far = rise(deep, 1, q)
        // Its outline: a narrow foot, broadest past the middle, and a round end.
        const out = wide * Math.sin(t) ** 0.74 * (0.66 + 0.34 * rise(0, 0.55, v)) * (1 + 0.02 * Math.sin(v * 23 + seed + k) + 0.012 * Math.sin(v * 61 + seed)), on = long * (BARE - 0.5 + (1 - BARE) * (0.5 + 0.5 * Math.cos(t)) + 0.012), o = shaft(Math.min(0.995, BARE + (1 - BARE) * (v - 0.24 * Math.sin(Math.PI * v) ** 1.2 * (1 - 0.35 * v))))
        // Beside a gap the barbs are bent away from it, and worn short.
        const before = g ? Math.exp((-j * rows) / 1.6) : 0, after = g + 2 < ends.length ? Math.exp((-(1 - j) * rows) / 1.6) : 0, w = out * q * (1 - 0.1 * (before + after) * far)
        return place(f, [mix(o[0], on, q ** 1.12) + far * long * opens * (before * 0.9 - after * 0.35) * q, o[1] - CUP * w * q + lifts * w * q * q + 0.04 * w * Math.sin(v * 9 + seed), o[2] + k * w])
      }, { kind: 'vane', net: [[5, 2, 1][near]!, rows], flip: k < 0, as: (i, j) => [(k * (i + 1)) / 2, along(j)], c: (i, j) => { const v = along(j); return mix3(mix3(DOWN, c, rise(0, 0.22, v)), tip, rise(0.45, 0.95, v + 0.05 * (i + 1))) } })
    }
    // The down at its foot: single threads, each curled as it likes.
    for (let i = 0; i < [11, 5, 0][near]!; i++) {
      const own = i * 3 + k * 40, o = shaft(BARE - 0.05 + 0.012 * i * (near ? 2.2 : 1) + 0.02 * d(own)), l = long * (0.1 + 0.1 * d(own + 1)), a = 0.9 + 0.9 * d(own + 2), up = (d(own + 3) - 0.35) * 1.3, curl = (d(own + 4) - 0.5) * 3.4, r = long * (near ? 0.014 : 0.009)
      sheet(s, (j, v) => { const b = a + curl * v * v, w = r * (1 - v) ** 0.6 * j; return place(f, [o[0] + l * (Math.cos(a) * v - 0.3 * Math.sin(curl) * v * v) + w * Math.sin(b), o[1] + l * up * v * (1 - 0.5 * v) + Math.abs(w) * 0.4, o[2] + k * (l * Math.sin(b) * v - w * Math.cos(b))]) }, { kind: 'vane', net: [1, near ? 3 : 6], c: DOWN, as: (j) => [j * 0.2, 0.1] })
    }
  }
  sheet(s, (i, v) => { const o = shaft(v), r = long * 0.0125 * (v < 0.06 ? 0.55 + 7.5 * v : 1 - 0.82 * v ** 0.8), a = i * Math.PI; return place(f, [o[0], o[1] + Math.sin(a) * r + 0.004, o[2] + Math.cos(a) * r]) }, { kind: 'stalk', net: [near ? 3 : 6, [12, 6, 3][near]!], round: true, c: (_, v) => mix3(QUILL, c, v) })
}

/** Most of them white, for brown ones nobody sees on the earth: three that lie on their bellies and three smaller ones on their backs; each touches the ground (y = 0) and goes nowhere below it. */
export const LOST: readonly Prop[] = [0, 1, 2, 0, 2, 0].map((coat, i) => {
  const back = i > 2, f: Frame = back ? { o: [0, 0.125, 0], x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, -1] } : { ...WORLD, o: [0, 0.11, 0] }
  const draw = (near: 0 | 1 | 2) => (s: Sink): void => feather(s, f, LONGEST * (back ? 0.8 : 1), i + 1, COATS[coat]!, near)
  return { id: `hens.feather${i}`, plain: 12, seen: 90, between: { upto: 34, draw: draw(1) }, draw: draw(0), far: draw(2) }
})
/** Those that lie about: in the yard where the straw has been carried to, and in the house. */
export function lost(site: Site, strewn: (i: number) => readonly [x: number, z: number] | null): void {
  const ground = (x: number, z: number): number => site.land(x, z) + strawAt(x, z)
  for (let i = 0; i < 44; i++) { const p = strewn(i + 500), yaw = i * 2.3; if (p) site.put(LOST[i % LOST.length]!, p[0], p[1], { yaw, size: 0.72 + 0.28 * dice(i + 3), y: ground(...p) + 0.01, abs: true, tilt: leans(ground, p[0], p[1], yaw, 0.55) }) }
  for (let i = 0; i < 12; i++) site.put(LOST[i % LOST.length]!, HOUSE.x + (dice(i + 5) * 2 - 1) * 14, HOUSE.z + (dice(i + 15) * 2 - 0.8) * 8, { yaw: i * 2.3, y: HOUSE.floor + 0.14, abs: true, size: 0.9 })
}

// ---- how one comes down

/** Metres a second: 0.4 wheel. By so much it leans, this way and that, in so many radians a second, and goes so far to either side. */
const FALLS = 0.4 * WHEEL, LEANS = Math.PI / 6, SWINGS = 2.3, SIDE = 0.85
/** Seconds it is there: it comes down, and lies there for a while. */
export const STAYS = 16
/** What was thrown up: from where, how fast, and which. */
export interface Flying { at: V3; v: V3; seed: number }
/** The floor under a point: of the house for whoever is in it, or else the yard with its straw. */
const floorAt = (x: number, y: number, z: number): number => (y > HOUSE.floor - 0.4 && Math.abs(x - HOUSE.x) < HOUSE.hx && Math.abs(z - HOUSE.z) < HOUSE.hz ? HOUSE.floor + 0.14 : GROUND + strawAt(x, z)) + 0.02
/** Now and then one tips over onto its edge, for so many seconds, and back: of that many one, and not before it has been thrown, nor when it is nearly down. */
const EDGE = { of: 0.4, from: 0.45, later: 0.7, lasts: 0.6, soft: 0.2 } as const
/** How far it has turned round its shaft, in radians, after so many seconds of a fall that lasts `all`. */
function edgeOn(seed: number, t: number, all: number): number {
  const from = EDGE.from + EDGE.later * dice(seed * 3.1)
  return dice(seed * 1.9) > EDGE.of || all < from + EDGE.lasts + EDGE.soft * 2 ? 0 : (Math.PI / 2) * (dice(seed) < 0.5 ? 1 : -1) * rise(0, EDGE.soft, t - from) * rise(0, EDGE.soft, from + EDGE.lasts + EDGE.soft - t)
}
/** Where it is so many seconds after that, and how it lies in the air: thrown out first, and then from side to side like a boat on the water, its high side always the one it is going to. Once it is down it stays there. */
export function falls({ at, v, seed }: Flying, t: number): Frame {
  const out = (q: number): number => 1 - Math.exp(-q * 2.6), high = (q: number): number => at[1] + v[1] * 0.55 * out(q) - FALLS * (q - (1 - Math.exp(-q * 3)) / 3), end = floorAt(at[0] + v[0] * 0.7, at[1], at[2] + v[2] * 0.7)
  let [lo, hi] = [0, STAYS]
  for (let i = 0; i < 14; i++) { const q = (lo + hi) / 2; if (high(q) > end) lo = q; else hi = q }
  const q = Math.min(t, hi), k = out(q), p = SWINGS * q + seed, calm = rise(0, 0.5, q) * rise(0, 0.7, hi - t), a = seed * 2.4, [wx, wz] = [Math.cos(a), Math.sin(a)], lean = LEANS * Math.sin(p) * calm, yaw = seed * 1.7 + 0.45 * q
  const y: V3 = [-wx * Math.sin(lean), Math.cos(lean), -wz * Math.sin(lean)], level: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], x = unit(add(level, y, -dot(level, y))), roll = edgeOn(seed, q, hi), up = roll ? add(mul(y, Math.cos(roll)), cross(x, y), Math.sin(roll)) : y, s = SIDE * Math.sin(p) * rise(0, 0.5, q)
  return { o: [at[0] + v[0] * 0.7 * k + wx * s, Math.max(high(q), end) + 0.16 * Math.sin(p) ** 2 * calm, at[2] + v[2] * 0.7 * k + wz * s], x, y: up, z: cross(x, up) }
}

/** What it never comes between: the lens, by two wheels, and a face, so far round its middle. */
const LENS = 2 * WHEEL, FACE = 1.1
export interface Sight { lens: V3; faces: readonly V3[] }
/** So near something may be, and how near it is: from twice that on it is led away softly, and never comes nearer. */
const atLeast = (least: number, far: number): number => (far >= 2 * least ? far : least + (far * far) / (4 * least))
/** Where it is drawn. It goes back along the line of sight, so that it stays where it is in the picture and only gets smaller; and beside a face it goes round it (two art directors, 2027-01-01: one had lain over the eye of a hen, grey paper flew past the lens, and his best face was behind it). */
export function keepsOff(p: V3, { lens, faces }: Sight): V3 {
  let d = sub(p, lens)
  const far = len(d)
  d = far > 0.01 ? mul(d, atLeast(LENS, far) / far) : [0, LENS, 0]
  for (const face of faces) {
    const way = sub(face, lens), l = len(way), u = mul(way, 1 / (l || 1)), t = dot(d, u)
    if (t <= 0 || t > l + FACE) continue
    const off = sub(d, mul(u, t)), r = len(off), least = (FACE * Math.min(t, l)) / l + LONGEST / 2, to = r > 0.01 ? mul(off, 1 / r) : unit(cross(u, [0, 1, 0.01]))
    d = add(mul(u, t), to, atLeast(least, r))
  }
  return add(lens, d)
}
/** All that are in the air or have just come down, for the painter. `seconds`: how long each has been on its way. */
export function sailing(all: readonly (Flying & { seconds: number })[], sight: Sight | null): Many[] {
  return LOST.flatMap((prop, k) => {
    const mine = all.filter((f) => f.seed % LOST.length === k && f.seconds < STAYS)
    if (!mine.length) return []
    return [{ prop, n: mine.length, at: Float32Array.from(mine.flatMap((f) => {
      const g = falls(f, f.seconds), size = rise(0, 0.15, f.seconds) * (1 - rise(STAYS - 0.8, STAYS, f.seconds)) + 0.001
      return twelve(sight ? keepsOff(g.o, sight) : g.o, mul(g.x, size), mul(g.y, size), mul(g.z, size))
    })) }]
  })
}
