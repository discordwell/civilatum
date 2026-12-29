import { hills, mix, rise } from '../../land/noise'
import type { Paint, RGB } from '../../types'
import { DOCK, HILL, ROCK, WAY, beachAt, shoreZ } from './plan'

// The shape of the bay: dunes one comes through, a beach that falls to the water, a hill to the west, a rock in the sea.

const SAND: RGB = [1, 0.915, 0.735]
const DUNE: RGB = [1, 0.94, 0.79]
const WET: RGB = [0.87, 0.72, 0.52]
const GRASS: RGB = [0.62, 0.84, 0.5]
const STONE: RGB = [0.8, 0.72, 0.76]

/** Metres up the beach that the sea has just been to. */
export const WETS = 9.5

export function land(x: number, z: number, y: number): number {
  let out = beachAt(x, z)
  // The dunes: a bank along the land side, and the road is a cut through it.
  const back = rise(-216, -188, z)
  if (back > 0) {
    const gap = rise(6, 17, Math.abs(x - 0.4))
    const crest = rise(-216, -204, z) * (1 - rise(-203, -186, z) * 0.55)
    const high = 3.6 + hills(x / 13, z / 10, 31) * 1.3 + hills(x / 5.5, z / 5.5, 32) * 0.35
    out = mix(out, Math.max(y, 5.6), back) + crest * gap * high
  }
  // Small swells in the dry sand.
  const dry = rise(12, 26, z - shoreZ(x))
  if (dry > 0) out += dry * (1 - back) * Math.max(-0.1, hills(x / 11, z / 7, 33) - 0.25) * 0.5 * rise(3, 9, Math.abs(WAY.near(x, z).off))
  // Under the pier the sea has washed the sand out: whoever goes along the water has room there for his helmet.
  const washed = (1 - rise(3.5, 8, Math.abs(x - DOCK.x))) * (1 - rise(-263, -259.5, z))
  if (washed > 0) out = Math.min(out, mix(out, -0.42, washed))
  const hill = Math.hypot(x - HILL.x, (z - HILL.z) * (z < HILL.z ? 1.45 : 1)) + hills(x / 8, z / 8, 34) * 1.2
  if (hill < HILL.r) out = Math.max(out, mix(out, HILL.y, 1 - rise(HILL.r * 0.28, HILL.r, hill)))
  const rock = Math.hypot(x - ROCK.x, z - ROCK.z) + hills(x / 3.5, z / 3.5, 35) * 1.4
  if (rock < ROCK.r * 1.4) out = Math.max(out, mix(-6, ROCK.y, 1 - rise(ROCK.r * 0.62, ROCK.r * 1.4, rock)))
  return out
}

export function paint(x: number, z: number, y: number, steep: number): Paint | null {
  const up = z - shoreZ(x)
  if (Math.hypot(x - ROCK.x, z - ROCK.z) < ROCK.r * 1.5) return { floor: 'stone', tint: STONE }
  if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 3 && y > 1.7) return steep > 1 ? { floor: 'stone', tint: STONE } : { floor: 'grass', tint: GRASS }
  if (z > -190 && y > 5.2) return null
  if (up < WETS + hills(x / 9, 0, 36) * 1.1) return { floor: 'wet', tint: WET }
  return { floor: 'sand', tint: y > 4 ? DUNE : SAND }
}
