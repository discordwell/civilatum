import { PLACES } from '../places'
import { landBefore, mown, roadBefore } from '../places/runner/clear'
import { along, LONG } from '../places/ring/road'
import { basalt, berryBush, bush, chalk, fir, flowers, granite, oakTree, pebble, poplar, sandstone, shale } from '../things/grove'
import type { Prop, RGB, Site } from '../types'
import { CONES, invite } from './flags'
import { hills } from './noise'
import { land as island } from './height'
import { strokes } from './strokes'

// What grows on the land and belongs to no place: big soft trees by the road, close together and then a gap to look through,
// woods on the hills behind them, flowers at the edge, stones at the shore.

const blooms: Prop = { ...flowers, seen: 110 }
type Tree = readonly [prop: Prop, tint?: RGB]
const golden: RGB = [1.5, 1.02, 0.5]
const dusty: RGB = [1.15, 0.98, 0.7]
/** What grows where, at so many degrees from the east, by the south: up to there, these. The more often one is named the more there are. */
const KINDS: readonly (readonly [to: number, trees: readonly Tree[]])[] = [
  [24, [[oakTree], [oakTree], [poplar]]], [96, [[oakTree], [oakTree], [oakTree], [poplar]]], [128, [[oakTree], [poplar], [oakTree, golden]]],
  [186, [[poplar, golden], [oakTree, golden], [poplar, dusty]]], [206, [[oakTree, dusty], [poplar, dusty]]], [250, [[fir, dusty], [fir], [poplar, dusty]]],
  [282, [[fir], [oakTree]]], [326, [[fir], [fir], [fir], [oakTree]]], [360, [[oakTree], [fir], [poplar]]],
]
const kinds = (x: number, z: number): readonly Tree[] => {
  const a = ((Math.atan2(z, x) * 180) / Math.PI + 360) % 360
  return KINDS.find(([to]) => a <= to)![1]
}

/** Kept free: the toys by the road and the folders, and the air under the slide from the Heap to the plate. */
const FREE: readonly (readonly [x: number, z: number, r: number])[] = [
  [0, 181, 13], [-161, 82, 13], [-142, -112, 13], [0, -181, 13], [142, -112, 13], [161, 82, 13], [3, 163, 9], [-162, 54, 13], [-168, 25, 10], [-82, -156, 16],
  [32, -180, 14], [86, -153, 14], [170, 18, 19], [138, 111, 8], [97, 158, 9], [62, 150, 11], [38, 186, 13], [-147.6, -59, 8], [12, 97, 14], [-12, 80, 20],
  // The race flags and the cones (flags.ts), and the air before them for whoever looks there from the plate.
  [132, 63, 17], [149, 95, 7], [163, 66, 7], [CONES.x, CONES.z, 9],
]
const free = (x: number, z: number): boolean => {
  if (x > -13 && x < 35 && z > 86 && z < 208) return false
  if (FREE.some(([p, q, r]) => Math.hypot(x - p, z - q) < r)) return false
  return Math.hypot(x, z) < 183 || !PLACES.some((p) => !p.y && p.rx > 0 && p.id !== 'runner' && Math.abs(x - p.x) < p.rx + 2 && Math.abs(z - p.z) < p.rz + 2)
}

/** Woods, away from the ring road: middle, how wide, how many trees. */
const WOODS: readonly (readonly [x: number, z: number, wide: number, n: number])[] = [
  [68, -118, 24, 24], [-62, -120, 19, 13], [106, 28, 12, 8], [66, 116, 15, 8], [-54, 122, 16, 7], [-118, -58, 15, 9], [106, -64, 12, 8], [-108, 92, 12, 5],
  [150, 246, 26, 18], [176, 236, 18, 9], [-122, 228, 24, 14], [118, -236, 19, 14], [-118, -238, 19, 13], [246, -30, 24, 17], [-250, -26, 22, 12], [-228, -44, 14, 6],
]

/** Trees somebody's eye would stand in, where one stops to look, cuts across from BUS to the ring, or rolls along the ring's inner side: middle and radius. The dice fall for them all the same, or all the others
 * would stand somewhere else. */
const FELLED: readonly (readonly [x: number, z: number, r: number])[] = [[-144.2, 65.8, 3.4], [-14.7, 156.3, 2], [126.6, 85.1, 2], [-147.9, -46.6, 2],
  [-89.6, 137.7, 2], [41.3, 150.1, 2],
  // Where the rainbow comes down (places/ring/rainbow.ts).
  [-86, 129, 2], [-85, 132, 2], [-71, 147, 2]]

export function* grow(site: Site): Generator<void, void, void> {
  strokes(site)
  invite(site)
  yield
  const dice = site.dice
  // The road that is only there to be ridden came later (2026-12-30). In the books nothing has changed, or every tree behind it in the row would stand somewhere else: what would grow on it is
  // only not set.
  const road = roadBefore(site.road), high = landBefore(site.land, island)
  const trees: [x: number, z: number, r: number][] = []
  const room = (x: number, z: number, r: number): boolean =>
    free(x, z) && road(x, z) > r + 0.6 && high(x, z) > 2.4 && !trees.some(([p, q, o]) => Math.hypot(p - x, q - z) < (o + r) * 0.72)
  const plant = ([prop, tint]: Tree, x: number, z: number, size: number): boolean => {
    const r = (prop === oakTree ? 3.2 : prop === fir ? 2.6 : prop === poplar ? 1.9 : 1.6) * size
    if (!room(x, z, r)) return false
    trees.push([x, z, r])
    const k = 0.93 + dice() * 0.12
    const yaw = dice() * 6.28
    if (!mown(x, z, 7 + r) && !FELLED.some(([p, q, o]) => Math.hypot(x - p, z - q) < o)) site.put(prop, x, z, { yaw, size, y: -0.12, tint: [(tint?.[0] ?? 1) * k, (tint?.[1] ?? 1) * k, (tint?.[2] ?? 1) * k] })
    return true
  }
  const some = <T>(list: readonly T[]): T => list[Math.floor(dice() * list.length)]
  const tuft = (x: number, z: number): void => {
    if (!free(x, z) || road(x, z) <= 0.9 || high(x, z) <= 1.8) return
    const how = { yaw: dice() * 6.28, size: 0.55 + dice() * 0.35 }
    if (!mown(x, z, 0.8)) site.put(blooms, x, z, how)
  }

  // By the ring road: a group, a gap, a group on the other side.
  for (let s = 9, n = 0; s < LONG - 6; s += 15 + dice() * 9, n++) {
    const side = n % 3 === 2 ? 1 : n % 2 ? -1 : 1
    const p = along(s, side * (9.5 + dice() * 3))
    const list = kinds(p.x, p.z)
    if (n % 4 !== 3) {
      plant(some(list), p.x, p.z, 1 + dice() * 0.45)
      for (let i = 0; i < 1 + (n % 3); i++) {
        const q = along(s + (dice() - 0.5) * 13, side * (13 + dice() * 9))
        plant(some(list), q.x, q.z, 0.85 + dice() * 0.5)
      }
    }
    for (let i = 0; i < 2; i++) {
      const q = along(s + (dice() - 0.5) * 12, side * (7.6 + dice() * 4))
      plant([dice() < 0.35 ? berryBush : bush, list[0][1]], q.x, q.z, 0.75 + dice() * 0.5)
    }
    for (let i = 0; i < 4; i++) {
      const q = along(s + (dice() - 0.5) * 8, side * (5.2 + dice() * 1.8))
      tuft(q.x, q.z)
    }
    if (n % 12 === 0) yield
  }
  for (const [x0, z0, wide, n] of WOODS) {
    for (let i = 0, there = 0; i < n * 5 && there < n; i++) {
      const [a, r] = [dice() * 6.283, wide * Math.sqrt(dice())]
      const [x, z] = [x0 + Math.cos(a) * r, z0 + Math.sin(a) * r]
      // The outermost ones are bushes.
      if (plant(r > wide * 0.86 ? [bush, kinds(x, z)[0][1]] : some(kinds(x, z)), x, z, 0.8 + dice() * 0.55)) there++
    }
    yield
  }
  // Flowers: along the other roads, and in drifts in the meadows.
  for (let i = 0, tries = 0; i < 230 && tries < 9000; tries++) {
    const [a, r] = [dice() * 6.283, 96 + dice() * 86]
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const d = road(x, z)
    if (d < 1 || (d > 3.2 && hills(x / 15, z / 15, 61) < 0.62)) continue
    tuft(x, z)
    i++
    if (tries % 500 === 0) yield
  }
  yield
  for (let i = 0; i < 1500; i++) {
    if (i % 300 === 299) yield
    const [a, r] = [dice() * 6.283, 250 + dice() * 110]
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const [y, size, yaw] = [high(x, z), dice() ** 2, dice() * 6]
    if (y < -2.4 || y > 2 || !free(x, z)) continue
    const fall = Math.abs(high(x + 3, z) - high(x - 3, z)) + Math.abs(high(x, z + 3) - high(x, z - 3))
    // At the foot of a cliff lies what has come down from it; on a beach a stone now and then.
    const stone = fall > 5 ? some([granite, basalt, granite, shale]) : y > -0.6 && i % 5 === 0 ? some([pebble, shale, chalk]) : null
    if (!stone || mown(x, z, 3)) continue
    if (fall > 5) site.put(stone, x, z, { yaw, size: 0.7 + size * 1.4, y: -0.4 })
    else site.put(stone, x, z, { yaw, size: 0.6 + size, y: -0.12 })
  }
  for (const [prop, x, z, size] of [[granite, -104, -84, 1.5], [granite, -99, -81, 0.9], [sandstone, -118, 116, 1.4], [sandstone, -113, 119, 0.8], [chalk, 108, 22, 1.3], [granite, 92, -96, 1.4],
    [chalk, 146, 4, 1.1], [pebble, 143, 0, 1.4], [sandstone, -132, 70, 1.1]] as const) if (free(x, z) && road(x, z) > 3 && !mown(x, z, 2)) site.put(prop, x, z, { yaw: x, size, y: -0.15 })
}
