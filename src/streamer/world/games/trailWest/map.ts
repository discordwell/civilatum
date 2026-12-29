import { hex } from '../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../land/noise'
import type { MapDef, Paint, V3 } from '../../types'
import { town } from './town'
import { over, track } from './track'

// The long map of Trail West: 222 m of trail, a river one floats down for 155 m, 209 m more, and a grey plate at the end
// of the world. It goes from east to west, and north is to his right. The colours are those of a home computer of 1985.

export const EGA = {
  black: hex(0), blue: hex(0x0000aa), green: hex(0x00aa00), cyan: hex(0x00aaaa), red: hex(0xaa0000), purple: hex(0xaa00aa), brown: hex(0xaa5500), grey: hex(0xaaaaaa),
  dark: hex(0x555555), sky: hex(0x5555ff), lime: hex(0x55ff55), ice: hex(0x55ffff), rose: hex(0xff5555), pink: hex(0xff55ff), yellow: hex(0xffff55), white: hex(0xffffff),
} as const

export const HALF = 330
/** The height of the river, and of its bed. */
export const WATER = 0.35
const BED = -2.4
/** Half its width, from bank to bank. */
export const BANKS = 13

export const river = track([[95, -160], [46, -10], [38, 30], [12, 58], [-28, 66], [-66, 58], [-84, 84], [-90, 160]])
/** The way the wagon takes: into the water, down the middle, and in the bend straight on, up the beach. */
export const drift = track([[66, 9], [56, 8.7], [44, 13], [36, 33], [12, 58], [-28, 65.5], [-60, 59], [-84, 48], [-97, 39.5]])
/** From the start to the water, and from the beach to the West. */
export const east = track([[292, 14], [276, 10], [258, 6], [245, 1], [222, 1], [200, 0], [165, -14], [130, -6], [100, 10], [76, 10], [58, 8.5], [43, 8]])
export const west = track([[-78, 51], [-97, 39.5], [-110, 30], [-140, 10], [-182, 0], [-214, -4], [-246, -4], [-290, -4]])
/** Where it splits round the porch: two lanes, `side` -1 to the left (the south). */
export const lane = (side: 1 | -1) => track([[262, 7], [246, 4 - side * 4.4], [236, 1 - side * 8], [222, 1 - side * 8], [208, 1 - side * 7.4], [196, -0.5]])

/** Behind this line in x there is no more grass; the plate lies at x from -318 to it, and as wide. */
export const EDGE = -258
export const PLATE = { x: -288, z: -4, half: 30, y: 3 }

export function land(x: number, z: number): number {
  if (x < EDGE - 1) return Math.abs(x - PLATE.x) <= PLATE.half + 1 && Math.abs(z - PLATE.z) <= PLATE.half + 1 ? PLATE.y : NaN
  let y = 3.8 + hills(x / 46, z / 46, 3) * 1.1
  // The hill that hides the river until he stands on it, and the three crests after it.
  y += 5.6 * Math.exp(-(((x - 101) / 19) ** 2)) * Math.exp(-(((z - 10) / 70) ** 2))
  for (const at of [-150, -182, -214]) if (Math.abs(x - at) < 13) y += 3 * Math.cos(((x - at) / 26) * Math.PI) ** 2 * Math.exp(-(((z + 2) / 46) ** 2))
  y = mix(y, PLATE.y, rise(-228, -248, x))
  const off = Math.abs(river.near(x, z).u)
  if (off > 62) return y
  // The beach lies on the outside of the bend and rises slowly.
  const beach = 1 - rise(16, 34, Math.hypot(x + 84, z - 46))
  const bank = mix(BED, 0.75, rise(mix(9.5, 5, beach), mix(BANKS + 1, 19, beach), off))
  return mix(bank, y, rise(BANKS + 3, mix(38, 52, beach), off))
}

const GRASS: Paint = { floor: 'grass', tint: EGA.green }
const SAND: Paint = { floor: 'sand', tint: EGA.yellow }
const TRAIL: Paint = { floor: 'dirt', tint: EGA.brown }

export const trailwest: MapDef = {
  id: 'trailwest',
  half: HALF,
  cell: 4,
  land,
  paint: (x, z) => {
    if (x < EDGE) return { floor: 'plate', tint: EGA.grey }
    const off = Math.abs(river.near(x, z).u)
    return off < BANKS + 2.6 || Math.hypot(x + 88, z - 44) < 17 ? SAND : GRASS
  },
  sea: null,
  weather: {
    top: EGA.sky, low: EGA.ice, sun: [0.35, 0.8, 0.45], glow: [1, 1, 1], shade: [0.55, 0.55, 0.72], haze: [150, 520], clouds: 0.3, rain: 0,
  },
  places: [],
  build: (site) => town(site),
  roads: [
    ...([-1, 1] as const).map((side) => ({ id: side < 0 ? 'left' : 'right', points: over(lane(side), 0, lane(side).long, land), wide: 6, paint: TRAIL, dish: 0 })),
    { id: 'east', points: over(east, 0, 32, land), wide: 7, paint: TRAIL, dish: 0 },
    { id: 'river', points: over(east, 94, east.long - 8, land), wide: 7, paint: TRAIL, dish: 0, bridge: false },
    { id: 'west', points: over(west, 16, west.long - 38, land), wide: 7, paint: TRAIL, dish: 0 },
  ],
  waters: [{
    id: 'river', y: WATER, box: [-120, -165, 110, 165], inside: (x, z) => Math.abs(river.near(x, z).u) < BANKS + 1.4,
    flow: (x, z) => {
      const { yaw } = river.at(river.near(x, z).d)
      return [Math.cos(yaw) * 5, -Math.sin(yaw) * 5]
    },
  }],
  start: { at: [286, 5, 12.6] as V3, yaw: Math.PI - 0.24 },
}

/** Something 2.2 m tall that Greg wants, 6 to 12 m beside the trail. `d` is where on the way, `side` 1 to the right. */
export const DAISIES: readonly { x: number; z: number }[] = [
  ...([[132, 8.5, 1], [176, 8, -1]] as const).map(([d, u, side]) => flower(east, d, u * side)),
  ...([[52, 9, 1], [98, 8, -1], [138, 9, 1]] as const).map(([d, u, side]) => flower(west, d, u * side)),
]
function flower(t: ReturnType<typeof track>, d: number, u: number): { x: number; z: number } {
  const { x, z } = t.at(d, u)
  return { x, z }
}
/** Where a shed stands over each lane. */
export const SHEDS = { x: 222, z: [9, -7] as const }
export const GATE = { x: -246, z: -4 }
