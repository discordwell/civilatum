import { add, dice, mix3, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { river } from '../../../land/river'
import type { PlaceId, Put, Site } from '../../../types'
import { bear, bearing, FOOT, hollow, layerAt, outAt, TERRACE } from '../shape'
import { kept } from '../strata'
import { BAGS, COVERS, KNOWN, LEFT, type Junk } from './junk'

// The mountain's skin: nowhere is it bare. Large sheets first, each half under the one above it like the slates of a roof, bin bags between them, and on top what one knows. It has its own
// dice, not the place's: the road, what stands on it and what one can bump into stay where they are. Nobody bumps into any of this: it lies flat, and whoever slides over it slides on the mountain.

/** The way up and to the side on the ground there. */
function normalAt(site: Site, x: number, z: number): V3 {
  const e = 1.2
  return unit([site.land(x - e, z) - site.land(x + e, z), 2 * e, site.land(x, z - e) - site.land(x, z + e)])
}
/** Yaw and tilt of a thing whose way up is `up` and that is turned by `turn` about it. */
function lies(up: V3, turn: number): Pick<Put, 'yaw' | 'tilt'> {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  // Any level line across it, turned about its own way up.
  const a = unit([up[1], -up[0], 0]), b: V3 = [a[1] * up[2] - a[2] * up[1], a[2] * up[0] - a[0] * up[2], a[0] * up[1] - a[1] * up[0]]
  const x: V3 = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s]
  const z: V3 = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]]
  const pitch = Math.asin(Math.max(-1, Math.min(1, -z[1])))
  return { yaw: Math.atan2(z[0], z[2]), tilt: [pitch, Math.atan2(x[1], up[1])] }
}

interface Sort {
  seed: number
  /** So many are tried. */
  tries: number
  size: readonly [number, number]
  /** How near to each other they may lie, in shares of their size: under 1 they overlap. */
  apart: number
  /** How far out of the slope its lower edge stands, how unevenly it lies, and how deep it is in. */
  lifts: number
  uneven: number
  sunk: number
  of(b: number, y: number, k: number): readonly Junk[]
  /** Only so far from the road. */
  near?: number
}
const SORTS: readonly Sort[] = [
  { seed: 11, tries: 170, size: [0.8, 1.5], apart: 1.6, lifts: 1.6, uneven: 0.3, sunk: 1.1, of: () => BAGS },
  { seed: 23, tries: 3200, size: [0.95, 1.6], apart: 0.62, lifts: 0.55, uneven: 0.2, sunk: 0.05, of: (b, y) => LEFT[layerAt(y + 1.6 * Math.sin(b * 0.11)).id as keyof typeof LEFT] },
  { seed: 37, tries: 1100, size: [0.8, 1.35], apart: 0.95, lifts: 0.7, uneven: 0.25, sunk: 0, of: () => COVERS },
  { seed: 53, tries: 900, size: [0.9, 1.25], apart: 1.1, lifts: 0.8, uneven: 0.35, sunk: 0.02, of: () => KNOWN },
  // Beside the road, where one sees each of them.
  { seed: 71, tries: 1600, size: [0.85, 1.1], apart: 1, lifts: 0.7, uneven: 0.3, sunk: 0, near: 9, of: () => KNOWN },
]

/** Squares of so many metres, for the question who lies next to it. */
const CELL = 8

export function* rubble(site: Site): Generator<void, void, void> {
  const grid = new Map<number, [x: number, z: number, r: number][]>()
  const cell = (x: number, z: number): number => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)
  for (const { seed, tries, size, apart, lifts, uneven, sunk, of, near } of SORTS) {
    grid.clear()
    for (let i = 0; i < tries; i++) {
      if (i % 150 === 149) yield
      const d = (k: number): number => dice(seed * 977 + i * 7 + k)
      // As many to a square metre everywhere.
      const r = Math.sqrt(TERRACE.r ** 2 + d(0) * (FOOT.r ** 2 - TERRACE.r ** 2)), [x, , z] = bear(d(1) * 360, r, 0)
      const b = bearing(x, z), y = site.land(x, z)
      const list = of(b, y, d(2)), it = list[Math.floor(d(3) * list.length)]!, k = size[0] + d(4) ** 2 * (size[1] - size[0]), room = it.r * k
      const road = site.road(x, z)
      if (road < room * 0.92 + 0.5 || (near && road > near + room) || kept(b, y) || outAt(x, z) < TERRACE.r + room * 0.7 || river(x, z).d < 15 + room || (hollow(x, z) && room > 2)) continue
      let free = true
      for (let u = -1; free && u < 2; u++) for (let v = -1; free && v < 2; v++) for (const [p, q, o] of grid.get(cell(x + u * CELL, z + v * CELL)) ?? []) if (Math.hypot(p - x, q - z) < (o + room) * 0.5 * apart) { free = false; break }
      if (!free) continue
      const key = cell(x, z), there = grid.get(key)
      if (there) there.push([x, z, room])
      else grid.set(key, [[x, z, room]])
      const up = unit(add(add(normalAt(site, x, z), [0, 1, 0], lifts * (0.3 + 0.7 * d(5))), [d(6) - 0.5, 0, d(8) - 0.5], uneven * 2))
      const dull = 0.72 + 0.3 * d(9)
      site.put(it.prop, x, z, { ...lies(up, d(10) * 6.283), size: k, y: 0.05 - sunk * k, of: layerAt(y).id as PlaceId, tint: mix3([dull, dull, dull], [dull * 0.86, dull * 0.8, dull * 0.95], d(11)) })
    }
  }
}
