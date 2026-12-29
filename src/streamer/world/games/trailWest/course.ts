import type { RGB } from '../../../deadwatch/ending/mesh'
import { COLOURS } from '../../draw/old'
import { hills, mix, rise } from '../../land/noise'
import { track } from './track'

// Where the trail goes and how the land lies on the long map of Trail West: 222 m of trail, a river one floats down for 155 m, 209 m more, and a grey plate at the end
// of the world. It goes from east to west, and north is to his right.

/** The sixteen colours of this machine (draw/old.ts), by name: whatever is painted with one of them stays flat and clean. */
const [black, white, blue, sky, ice, dark, green, lime, yellow, orange, brown, umber, red, rose, purple, grey] = COLOURS as readonly RGB[] as readonly [RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB, RGB]
export const TINT = { black, white, blue, sky, ice, dark, green, lime, yellow, orange, brown, umber, red, rose, purple, grey } as const

export const HALF = 330
/** The height of the river, and of its bed: so deep that a wagon on it is under water, hats and all. */
export const WATER = 0.35
export const BED = -8
/** An island for one ox. */
export const ISLET = 0.55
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
/** The sign on it: THE WEST. */
export const SIGN = { x: -304, z: -6 }

export function land(x: number, z: number): number {
  if (x < EDGE - 1) return Math.abs(x - PLATE.x) <= PLATE.half + 1 && Math.abs(z - PLATE.z) <= PLATE.half + 1 ? PLATE.y : NaN
  let y = 3.8 + hills(x / 46, z / 46, 3) * 1.1
  // The hill that hides the river until he stands on it, and the three crests after it.
  y += 5.6 * Math.exp(-(((x - 101) / 19) ** 2)) * Math.exp(-(((z - 10) / 70) ** 2))
  for (const at of [-150, -182, -214]) if (Math.abs(x - at) < 13) y += 3 * Math.cos(((x - at) / 26) * Math.PI) ** 2 * Math.exp(-(((z + 2) / 46) ** 2))
  y = mix(y, PLATE.y, rise(-228, -248, x))
  const off = Math.abs(river.near(x, z, 54).u)
  if (off > 54) return y
  // The beach lies on the outside of the bend and rises slowly.
  const beach = 1 - rise(16, 34, Math.hypot(x + 84, z - 46))
  // It goes down steeply, but not where a wagon drives in, or out.
  const ford = 1 - rise(14, 36, Math.hypot(x - 58, z - 8.7))
  const bank = mix(BED, 0.75, rise(mix(mix(8.5, 2, ford), 3, beach), mix(BANKS + 1, 19, beach), off))
  return mix(bank, y, rise(BANKS + 3, mix(38, 52, beach), off))
}

/** Something 2.2 m tall that Greg wants, 6 to 12 m beside the trail. `d` is where on the way, `side` 1 to the right. */
export const DAISIES: readonly { x: number; z: number }[] = [
  ...([[132, 8.5, 1], [176, 8, -1]] as const).map(([d, u, side]) => flower(east, d, u * side)),
  ...([[76, 9, 1], [114, 8, -1]] as const).map(([d, u, side]) => flower(west, d, u * side)),
]
function flower(t: ReturnType<typeof track>, d: number, u: number): { x: number; z: number } {
  const { x, z } = t.at(d, u)
  return { x, z }
}
/**
 * The footbridge: how far along the way he floats; how high its planks hang, and how much higher for each ox: a hand above a flat
 * tower, and in the middle of one that sits (tower.ts FLAT). From `from` metres before it to `to` behind it they stay down:
 * then it is over the eye as well, and no tower stands up through its planks.
 */
export const BRIDGE = { d: 137, over: 4.95, each: 0.82, from: 3.2, to: 11 }
/** Where a shed stands over each lane. */
export const SHEDS = { x: 222, z: [9, -7] as const }
export const GATE = { x: -246, z: -4 }
