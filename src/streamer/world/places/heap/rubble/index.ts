import { add, dice, mix3, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { river } from '../../../land/river'
import type { PlaceId, Put, Site } from '../../../types'
import { WAY } from '../down'
import { bear, bearing, FOOT, hollow, layerAt, outAt, TERRACE, UP, VIEW } from '../shape'
import { BAGS, COVERS, KNOWN, LEFT, PRESSED, TRODDEN, type Junk } from './junk'

// The mountain's skin: nowhere is it bare. Large sheets first, each half under the one above it like the slates of a roof, bin bags between them, and on top what one knows. It has its own
// dice, not the place's: the road, what stands on it and what one can bump into stay where they are. Nobody bumps into any of this: it lies flat, and whoever slides over it slides on the mountain.

/** The way up and to the side on the ground there. */
function normalAt(site: Site, x: number, z: number): V3 {
  const e = 1.2
  return unit([site.land(x - e, z) - site.land(x + e, z), 2 * e, site.land(x, z - e) - site.land(x, z + e)])
}
/** Yaw and tilt of a thing whose way up is `up` and that is turned by `turn` about it. */
export function lies(up: V3, turn: number): Pick<Put, 'yaw' | 'tilt'> {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  // Any level line across it, turned about its own way up.
  const a = unit([up[1], -up[0], 0]), b: V3 = [a[1] * up[2] - a[2] * up[1], a[2] * up[0] - a[0] * up[2], a[0] * up[1] - a[1] * up[0]]
  const x: V3 = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s]
  const z: V3 = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]]
  const pitch = Math.asin(Math.max(-1, Math.min(1, -z[1])))
  return { yaw: Math.atan2(z[0], z[2]), tilt: [pitch, Math.atan2(x[1], up[1])] }
}

/** Bearings and heights where something else is and nothing may lie: the folder, the shelf, the screen, the paper's track. And where only what is flat may: the tape and the ruler go over it, the
 * bottle lies on it. */
const FULL = [[344.5, 11.5, 0, 24], [100, 121, 23, 29], [160, 200, 0, 34], [252, 266, 0, 41]] as const, LOW = [[14, 40, 18, 41], [54, 72, 0, 26], [88, 112, 27, 42], [272, 300, 0, 21]] as const
const among = (list: readonly (readonly [number, number, number, number])[], b: number, y: number): boolean => list.some(([a, c, low, high]) => y > low && y < high && (a < c ? b > a && b < c : b > a || b < c))
/** Something may stand there. */
export const clear = (b: number, y: number): boolean => !among(FULL, b, y) && !among(LOW, b, y)
/** What lies there reaches so high: does he, on his way up or down, go through it? */
const inTheWay = (x: number, z: number, room: number, top: number): boolean =>
  UP.some((p) => p[1] < top + 1.7 && Math.hypot(p[0] - x, p[2] - z) < room + 4.4) || onPaper(x, z, room, top)
/** The receipt he comes down on. */
export const onPaper = (x: number, z: number, room: number, top: number): boolean => WAY.some((p) => Math.hypot(p[0] - x, p[2] - z) < room + 3 && p[1] < top + 0.6)
/** Behind the folder and the screen there is no room for anything. */
export const behind = (b: number, y: number): boolean => among([FULL[0], FULL[2]], b, y)

/** On the ground before the folder, which leans back; and beside the pad, before the screen. */
const beforeIt = (x: number, y: number, z: number, room: number): boolean => (Math.abs(x + 4) < 26 && z > 86.4 - (y - 8) * 0.584 + room * 0.7) || (z < -71 - room * 0.8 && Math.abs(x) > 12.4 + room * 0.9)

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
  of(b: number, y: number): readonly Junk[]
  /** Only so far from the road. */
  near?: number
  /** It stands out so high, for each metre of its size. */
  high: number
  /** Only where the road has slid away; only on the level ground beside the mouse pad. */
  pit?: true
  court?: true
  /** From and to so many metres from the axis; left out, all of the slope. */
  out?: readonly [number, number]
}
const SORTS: readonly Sort[] = [
  // The ground of the pits, where the road has slid away: what lay deep in the mountain, pressed flat.
  { seed: 7, tries: 5200, size: [0.9, 1.5], apart: 0.55, lifts: 0.12, uneven: 0.14, sunk: 0, high: 0.12, pit: true, of: () => PRESSED },
  { seed: 11, tries: 170, size: [0.8, 1.5], apart: 1.6, lifts: 1.6, uneven: 0.3, sunk: 1.1, high: 0.8, of: () => BAGS },
  { seed: 23, tries: 3200, size: [0.95, 1.6], apart: 0.62, lifts: 0.55, uneven: 0.2, sunk: 0.05, high: 0.3, of: (b, y) => LEFT[layerAt(y + 1.6 * Math.sin(b * 0.11)).id as keyof typeof LEFT] },
  { seed: 37, tries: 1100, size: [0.8, 1.35], apart: 0.95, lifts: 0.7, uneven: 0.25, sunk: 0, high: 0.3, of: () => COVERS },
  { seed: 53, tries: 900, size: [0.9, 1.25], apart: 1.1, lifts: 0.8, uneven: 0.35, sunk: 0.02, high: 0.4, of: () => KNOWN },
  // Beside the road, where one sees each of them.
  { seed: 71, tries: 1600, size: [0.85, 1.1], apart: 1, lifts: 0.7, uneven: 0.3, sunk: 0, high: 0.4, near: 9, out: [33, 95], of: () => KNOWN },
  // The bank between the road and the foot, and the terrace: he rolls over what lies there, so it is trodden flat.
  { seed: 89, tries: 1500, size: [0.8, 1.2], apart: 0.72, lifts: 0.3, uneven: 0.12, sunk: 0, high: 0.2, near: 9, out: [70, 96], of: () => COVERS },
  { seed: 113, tries: 900, size: [0.8, 1.2], apart: 0.9, lifts: 0.4, uneven: 0.2, sunk: 0, high: 0.4, near: 9, out: [80, 96], of: () => KNOWN },
  { seed: 101, tries: 500, size: [0.7, 1], apart: 0.8, lifts: 0, uneven: 0.012, sunk: 0.035, high: 0, out: [70, 92], court: true, of: () => TRODDEN },
  // Under the birds. They have to be seen, and it must not be bare there.
  { seed: 127, tries: 2600, size: [0.7, 1.1], apart: 0.8, lifts: 0, uneven: 0.02, sunk: 0.02, high: 0, near: 11, out: [36, 70], of: () => TRODDEN },
  { seed: 97, tries: 700, size: [0.7, 1.1], apart: 0.74, lifts: 0, uneven: 0.012, sunk: 0.035, high: 0, out: [24, 34], of: () => TRODDEN },
]

/** Squares of so many metres, for the question who lies next to it. */
const CELL = 8

type Room = readonly (readonly [x: number, z: number, room: number])[]
/** `alive`: whoever stands there and has to be seen. `read`: where a page will open. */
export function* rubble(site: Site, alive: Room, read: Room): Generator<void, void, void> {
  const grid = new Map<number, [x: number, z: number, r: number][]>()
  const cell = (x: number, z: number): number => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)
  for (const { seed, tries, size, apart, lifts, uneven, sunk, high, of, near, pit, court, out: [from, to] = [TERRACE.r, FOOT.r] } of SORTS) {
    const top = to <= 34 || court
    grid.clear()
    for (let i = 0; i < tries; i++) {
      if (i % 150 === 149) yield
      const d = (k: number): number => dice(seed * 977 + i * 7 + k)
      // As many to a square metre everywhere.
      const r = Math.sqrt(from ** 2 + d(0) * (to ** 2 - from ** 2)), [x, , z] = bear(d(1) * 360, r, 0)
      if ((pit && !hollow(x, z)) || (court && !(z < 0 && Math.abs(x) > 13.8 && Math.abs(x) < 17.5))) continue
      const b = bearing(x, z), y = site.land(x, z)
      const list = of(b, y), it = list[Math.floor(d(3) * list.length)]!, k = size[0] + d(4) ** 2 * (size[1] - size[0]), room = it.r * k
      const road = site.road(x, z)
      // The ramp to the gate is no road, and has to be as free as one.
      if (road < room * 0.92 + 0.5 || (!top && UP.some((p) => Math.abs(p[1] - y) < 5 && Math.hypot(p[0] - x, p[2] - z) < room * 0.92 + 4.2)) || (near && road > near + room) || river(x, z).d < (high < 0.4 ? 10 + room * 0.6 : 14.5 + room) || (!top && outAt(x, z) < TERRACE.r + room * 0.7)) continue
      if ((!court && among(FULL, b, y) && !beforeIt(x, y, z, room)) || (high > 0.5 && among(LOW, b, y))) continue
      // Where the road has slid away there is none to keep off: planks and canvases go over it.
      if ((hollow(x, z) || among(LOW, b, y)) && inTheWay(x, z, room, y + room * high)) continue
      // What is trodden flat may lie under their feet; nothing that stands out before a page, or before the view.
      if (high && alive.some(([a, c, q]) => Math.hypot(a - x, c - z) < q * 0.75 + room)) continue
      if (high > 0.3 && (read.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + room * 0.7) || Math.hypot(x - VIEW[0], z - VIEW[1]) < VIEW[2] + room)) continue
      let free = true
      for (let u = -1; free && u < 2; u++) for (let v = -1; free && v < 2; v++) for (const [p, q, o] of grid.get(cell(x + u * CELL, z + v * CELL)) ?? []) if (Math.hypot(p - x, q - z) < (o + room) * 0.5 * apart) { free = false; break }
      if (!free) continue
      const key = cell(x, z), there = grid.get(key)
      if (there) there.push([x, z, room])
      else grid.set(key, [[x, z, room]])
      // Beside the road it lies along the slope: one has to see where the road ends.
      const tame = road < room + 3.5 ? 0.2 : 1
      const up = unit(add(add(normalAt(site, x, z), [0, 1, 0], tame * lifts * (0.3 + 0.7 * d(5))), [d(6) - 0.5, 0, d(8) - 0.5], uneven * 2 * Math.sqrt(tame)))
      // Dark, so that from afar it is one shape, and white is what opens (pages/).
      const dull = (top ? 0.72 : 0.5) + 0.3 * d(9) ** 1.4
      site.put(it.prop, x, z, { ...lies(up, d(10) * 6.283), size: k, y: 0.05 - sunk * k, of: layerAt(y).id as PlaceId, tint: mix3([dull, dull, dull], [dull * 0.84, dull * 0.78, dull * 0.96], d(11)) })
    }
  }
}
