import { dice, mix3, turned, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { blots, clamp, hills, mix, rise } from '../../../land/noise'
import type { Paint, Road, Site } from '../../../types'
import { ALP } from '../../stuff'
import { high, mown, nothing, trodden, type Sown } from '../../flora/sown'
import { BARREL, HOIST, WALL, WEDGE } from './plan'
import { each, moss, MOSS, ROCK, stone, WARM } from './timber'

// The ground the hut stands on, and the wedge behind it: whoever built here had seen what comes down that slope in winter, and has laid stones and turf against it as high as the roof. The snow goes over the hut; and so does a mouse.

/** The middle line of the wedge at a point north of the house, how high it is there, and half of how wide it is on top. */
const crest = (z: number): { x: number; y: number; half: number } => {
  const u = clamp((z - WEDGE.foot) / (WEDGE.head - WEDGE.foot))
  return { x: -3.5 * (1 - rise(0, 0.7, u)) + 2.4 * Math.sin(u * 5.2) * (1 - u), y: mix(68.6, WEDGE.top, u ** 0.96), half: mix(4.6, WEDGE.half, u) }
}
/** How steep its sides are, metres for a metre; and how far it is from its head to the wall of the house. */
const SIDE = 1.75, HEAD = 3.4
function wedgeAt(x: number, z: number, y: number): number {
  if (z > WEDGE.head + 16 || z < WEDGE.foot) return y
  const c = crest(z), off = Math.abs(x - c.x) - c.half + hills(x / 5, z / 5, 71) * 0.9
  const top = c.y + 0.35 * hills(x / 6, z / 7, 72) - 0.6 * rise(-2.5, 0, off)
  const side = top - Math.max(0, off) * (SIDE + 0.35 * hills(z / 9, x / 9, 73)), front = top - Math.max(0, z - WEDGE.head + hills(x / 4, 3, 74) * 0.6) * HEAD
  return Math.max(y, Math.min(side, front))
}
const land = (x: number, z: number, y: number): number => {
  // In the house there is no ground: the cellar and the rooms are there.
  if (Math.abs(x) < WALL.x - 3 && Math.abs(z) < WALL.z - 3) return WALL.foot
  let out = y
  // To the west somebody has cut a level place into the slope, for the wood.
  if (x < -30) {
    const west = rise(-76, -66, x), north = rise(-25, -17, z)
    out = mix(y, 22.5 + 0.35 * hills(x / 6, z / 6, 75), west * north)
  }
  return wedgeAt(x, z, out)
}
const turf: RGB = [0.4, 0.58, 0.2], shady: RGB = [0.27, 0.42, 0.18], rock: RGB = [0.3, 0.285, 0.25]
function paint(x: number, z: number, _y: number, steep: number): Paint | null {
  if (Math.abs(x) < WALL.x && Math.abs(z) < WALL.z) return { floor: 'dirt', tint: [0.4, 0.34, 0.27] }
  if (z < WEDGE.head + 17 && z > WEDGE.foot && Math.abs(x) < 40) {
    if (steep > 1.25) return { floor: 'stone', tint: rock }
    // Under the plank it is damp and dark.
    if (z > WEDGE.head) return { floor: 'dirt', tint: [0.36, 0.32, 0.24] }
    return { floor: 'grass', tint: mix3(turf, shady, clamp(0.4 + blots(x / 9, z / 9, 76))) }
  }
  if (x < -WALL.x && x > -70 && z > -17 && z < 52) return { floor: 'dirt', tint: [0.6, 0.47, 0.31] }
  return null
}
export const ground = { land, paint }
/** Up its back: trodden by whoever goes up there to see to the roof. */
export const up: Road = { id: 'hut.up', wide: 4.4, steep: 17, paint: { floor: 'dirt', tint: [0.6, 0.49, 0.37] }, points: [[36, -160], [15, -158], [-1, -150], ...[-140, -128, -116, -104, -92, -86, -81].map((z): V3 => [crest(z).x, crest(z).y, z])] }

/** And from the path beside the house to the hole in the wood: narrow, for only one goes there. (Straight before the hole the board to the bench of the yard goes by.) It leads nobody: the rail round the corner does, and a road would call him back out of the wood. */
export const into: Road = { id: 'hut.in', wide: 3, steep: 16, pull: () => 0, paint: { floor: 'dirt', tint: [0.6, 0.48, 0.33] }, points: [[-79, 50.5], [-72, 48.2], [-62, 47.2], [-52, 47.8]] }

/** Its sides are laid of stones without mortar, the largest below, course upon course, and between them grows what always grows there. */
export function* wedge(site: Site): Generator<void, void, void> {
  const all: { o: V3; r: V3; yaw: number; roll: number; seed: number }[] = []
  const lay = (at: (u: number, y: number) => V3 | null, from: number, to: number, low: number, high: number, face: number): void => {
    for (let y = low, row = 0; y < high; row++) {
      const tall = 2.7 - 1.25 * ((y - low) / Math.max(1, high - low)) + 0.5 * dice(row * 3 + face)
      for (let u = from + dice(row + face) * 2, i = 0; u < to; i++) {
        const seed = Math.round(face * 100) + row * 97 + i, long = tall * (0.95 + 1.1 * dice(seed)), p = at(u + long / 2, y + tall / 2)
        if (p) all.push({ o: p, r: [long * 0.62, tall * 0.68, 1.35 + 0.4 * dice(seed + 1)], yaw: face + 0.12 * (dice(seed + 2) - 0.5), roll: 0.07 * (dice(seed + 3) - 0.5), seed })
        u += long
      }
      y += tall
    }
  }
  // From the turf outwards to where the ground is as low as the stone: there it lies, half in the slope. It ends under the turf, and where the wedge comes out of the meadow.
  const out = (from: V3, dx: number, dz: number, y: number): V3 | null => {
    for (let d = 0; d < 34; d += 0.25) if (site.land(from[0] + dx * d, from[2] + dz * d) < y) return d < 0.3 || site.land(from[0] + dx * (d + 3.4), from[2] + dz * (d + 3.4)) > y - 1.2 ? null : [from[0] + dx * (d - 0.35), y, from[2] + dz * (d - 0.35)]
    return null
  }
  const side = (k: 1 | -1) => (z: number, y: number): V3 | null => { const c = crest(Math.min(z, WEDGE.head)); return z > WEDGE.head + 2.5 || y > c.y - 0.5 ? null : out([c.x + k * (c.half - 1.5), y, z], k, 0, y) }
  lay(side(1), WEDGE.foot + 4, WEDGE.head + 4, 57, 86, 0)
  lay(side(-1), WEDGE.foot + 4, WEDGE.head + 4, 53, 86, Math.PI)
  yield
  lay((x, y) => (y > WEDGE.top - 0.5 ? null : out([x, y, WEDGE.head - 1], 0, 1, y)), -24, 24, 52, 86, -Math.PI / 2)
  yield
  for (let from = 0; from < all.length; from += 30) {
    const some = all.slice(from, from + 30)
    site.draw((s) => some.forEach(({ o, r, yaw, roll, seed }) => {
      // Its long side lies along the face, and the face looks to `yaw` from there.
      stone(s, turned(o, yaw + Math.PI / 2, 0, roll), r, each(mix3(ROCK, WARM, dice(seed + 5)), seed, 0.2), seed, { stuff: ALP.rock, fine: 8, flat: 5, square: 0.13 })
      if (dice(seed * 3) > 0.62) moss(s, turned([o[0] + Math.cos(yaw) * 0.7, o[1] + r[1] * 0.86, o[2] - Math.sin(yaw) * 0.7], seed), r[0] * 0.62, 0.4, seed, each(MOSS, seed, 0.2))
    }), { seen: 520 })
    // To bump into them their corners will do.
    site.draw((s) => some.forEach(({ o, r, yaw, roll, seed }) => stone(s, turned(o, yaw + Math.PI / 2, 0, roll), r, ROCK, seed, { fine: 5, flat: 3, square: 0.13 })), { solid: 'only', floor: 'stone' })
    yield
  }
}

/** What grows there: nothing under the house, the wood and the barrel; short turf up the wedge, which the goats keep, and high grass at its foot, where nobody mows between the stones. */
export const flora: readonly Sown[] = [
  // What flowers at the hut flowers on its balcony.
  { at: [0, -30], size: [66, 100], soft: 6, flowers: 0.12 },
  high(-24, -98, [7, 26], 5), high(25, -92, [5, 18], 4.5),
  ...[-138, -122, -106, -92, -84].map((z) => mown(crest(z).x, z, crest(z).half + 1.5, 9)),
  nothing(0, 0, WALL.x + 2.5, WALL.z + 3), trodden(0, -60, 34, 8), nothing(-60, 16, 17, 32), nothing(BARREL.x, BARREL.z, 6.6), trodden(HOIST.x, HOIST.z + 5, 5, 8),
]
