import { mix3 } from '../../../deadwatch/ending/mesh'
import { blots, hash, hills, mix, rise } from '../../land/noise'
import { beyond, patch } from '../../land/patch'
import { shore } from '../../land/shore'
import type { Paint, RGB, Road, V3 } from '../../types'

// The land of the desert: flat sand 12 m over the sea, a beach down into it beside the end of the road, and a corner of which only the plan
// is left. Most things here stand by the main road: `along` metres from the folder, `right` metres to the right of its middle.

export const HIGH = 12
export const YAW = 2.47
const [dx, dz] = [Math.cos(YAW), -Math.sin(YAW)]
export const GATE = [-142, -112] as const
export const by = (along: number, right: number): [x: number, z: number] => [GATE[0] + dx * along - dz * right, GATE[1] + dz * along + dx * right]
/** The other way about. */
export const onRoad = (x: number, z: number): [along: number, right: number] => {
  const [a, b] = [x - GATE[0], z - GATE[1]]
  return [a * dx + b * dz, -a * dz + b * dx]
}
/** The road ends in the air here, and the land under it a little before. */
export const END = 134

const [ex, ez] = by(END, 0)
export const LOOP = [[-165, -130], [-178, -123], [-197, -115], [-218, -118], [-228, -137], [-225, -160], [-223, -176]] as const
/** Nobody has made this road in one day: older and newer pieces, two paler tracks where the wheels go, sand that the rain has washed onto it. `right`: metres from its middle. */
function asphalt(x: number, z: number, right: number): RGB {
  const old = blots(x / 7.5, z / 7.5, 75) * 0.5 + hills(x / 2.1, z / 2.1, 76) * 0.5, side = Math.abs(right)
  const track = Math.max(0, 1 - Math.abs(Math.abs(side - 2.4) - 0.95) / 0.7) * (right ? 1 : 0)
  const washed = Math.max(0, blots(x / 5, z / 5, 77) * 1.1 + hills(x / 1.5, z / 1.5, 78) * 0.45 - 0.1 + (side > 3.6 ? 0.25 : 0))
  const k = 0.36 * (1 + 0.42 * old + 0.2 * track), u = Math.min(0.62, washed * 0.75)
  return [k * 1.02 + (0.72 - k) * u, k * 0.97 + (0.5 - k) * u, k * 1.12 + (0.42 - k * 1.12) * u]
}
export const roads: readonly Road[] = [
  { id: 'exit.main', wide: 10, bridge: false, dish: 0.05, points: [[...GATE], [-165, HIGH, -130.3], [-200, HIGH, -158], [ex, HIGH, ez]], paint: (x, z) => ({ floor: 'road', tint: asphalt(x, z, onRoad(x, z)[1]) }) },
  { id: 'exit.side', wide: 7, dish: 0.05, points: LOOP, paint: (x, z) => ({ floor: 'road', tint: asphalt(x, z, 0) }) },
]

/** The inlet under the last wire: a beach that begins in the land beside the road and runs down into the sea, open at its far end. So
 * whoever falls off up there has the way out before him and nothing over his head. Nearer to the road the land is that road's bank. */
const BEACH = { top: by(90, 17.4), mouth: by(152, 24.4), up: Math.tan((26 * Math.PI) / 180), wide: 11.4 }
const [ax, az] = [BEACH.mouth[0] - BEACH.top[0], BEACH.mouth[1] - BEACH.top[1]]
const along = Math.hypot(ax, az)
/** The way up it, for whoever comes out of the water. */
export const UP = Math.atan2(az, -ax)
/** `d` metres down it from its top, `off` metres to the right of its middle. */
export const onBeach = (x: number, z: number): [d: number, off: number] => {
  const [a, b] = [x - BEACH.top[0], z - BEACH.top[1]]
  return [(a * ax + b * az) / along, (b * ax - a * az) / along]
}
export const fromBeach = (d: number, off: number): [x: number, z: number] => [BEACH.top[0] + (ax * d - az * off) / along, BEACH.top[1] + (az * d + ax * off) / along]
/** How high it is there. */
export const slopes = (d: number): number => HIGH - BEACH.up * Math.max(0, d)
/** Metres to its side; below 0 in it. */
export function toBay(x: number, z: number): number {
  const [d, off] = onBeach(x, z)
  return Math.max(-d, Math.abs(off) - BEACH.wide) + hills(x / 4, z / 4, 61) * 0.7
}
/** Metres to the edge of the land; below 0 over the sea. */
function dry(x: number, z: number): number {
  const [along, right] = onRoad(x, z)
  // A tongue of land carries the road nearly to its end, and the caravan beside it.
  const tongue = 7.5 - Math.hypot(Math.max(0, along - 124), Math.max(0, Math.abs(right - 5) - 6))
  return Math.max(shore(x, z).e, along > 60 && Math.abs(right - 4) < 20 ? tongue : -99)
}
/** Where the storm spits one out: the sand between the first pole and the beach. */
export const SPIT = by(82, 20)

// ---- what the storm has eaten

/** The line up to which it came, through the middle of the house, and a rag of whole squares along it. */
const FRONT = [-203, -82] as const
export const SQUARE = 4
export const eaten = (x: number, z: number): number => (x - FRONT[0]) * -0.622 + (z - FRONT[1]) * 0.783
/** Metres behind that line, for the square of 4 m round this point; below 0 all is well. */
export function gone(x: number, z: number): number {
  const [i, j] = [Math.round(x / SQUARE), Math.round(z / SQUARE)]
  const [px, pz] = [i * SQUARE, j * SQUARE]
  const along = (px - FRONT[0]) * -0.783 + (pz - FRONT[1]) * -0.622
  const reach = Math.min(along + 14, 92 - along, pz + 158, -66 - pz)
  return Math.min(eaten(px, pz) + (hash(i, j, 71) - 0.5) * 6, reach * 0.8)
}
/** A square that has dropped out. Its middle is a point of the land's grid, so all of it is open. */
export function missing(x: number, z: number): boolean {
  const far = gone(x, z)
  return far > 3 && hash(Math.round(x / SQUARE), Math.round(z / SQUARE), 72) < (far - 3) / 22
}

const LEVEL = [[-256, -153, 22], [-172, -155, 17], [-227, -103, 17], [-213, -153, 6]] as const

export function land(x: number, z: number, y: number): number {
  const mine = beyond(x, z)
  if (mine <= 0) return y
  if (missing(x, z)) return Math.abs(x / SQUARE - Math.round(x / SQUARE)) < 0.01 && Math.abs(z / SQUARE - Math.round(z / SQUARE)) < 0.01 ? NaN : HIGH
  const e = dry(x, z)
  // Level where something large stands: by the storm, the station, the house.
  const calm = Math.min(...LEVEL.map(([a, b, r]) => rise(r, r + 9, Math.hypot(x - a, z - b))))
  const dunes = gone(x, z) > -8 ? 0 : (hills(x / 19, z / 19, 62) * 0.5 + hills(x / 8, z / 8, 63) * 0.16) * calm
  const all = mix(-6, HIGH + dunes, rise(-2.4, 2.2, e))
  return mix(y, mix(Math.min(all, Math.max(-6, slopes(onBeach(x, z)[0]))), all, rise(-2.4, 2.2, toBay(x, z))), mine)
}

export const SAND: RGB = [1, 0.66, 0.4]
const LIGHT: RGB = [1, 0.77, 0.53], DAMP: RGB = [0.72, 0.42, 0.29]
/** The cliffs in their layers, from the sea up. */
const LAYERS: readonly RGB[] = [[0.62, 0.3, 0.34], [0.86, 0.4, 0.28], [0.98, 0.58, 0.36], [0.9, 0.44, 0.3], [1, 0.66, 0.42]]
export const PAPER: RGB = [0.93, 0.91, 0.95]

export function paint(x: number, z: number, y: number, steep: number): Paint | null {
  if (patch({ x: -196, z: -150, rx: 94, rz: 78 }, x, z, 0, 5) < 0 && beyond(x, z) < 0.5) return null
  if (y !== y || gone(x, z) > 0) return { floor: 'paper', tint: PAPER }
  if (toBay(x, z) < -2 && steep < 0.7) return y < 5 ? { floor: 'wet', tint: [0.9, 0.62, 0.42] } : { floor: 'sand', tint: LIGHT }
  if (y < 0.9) return y > -1.5 && steep < 1 ? { floor: 'wet', tint: [0.86, 0.6, 0.44] } : { floor: 'stone', tint: LAYERS[0] }
  if (steep > 0.7) return { floor: 'stone', tint: LAYERS[Math.min(4, Math.floor((y + hills(x / 9, z / 9, 64)) / 2.6))] }
  if (garden(x, z)) return { floor: 'grass', tint: [0.62, 0.74, 0.36] }
  const [a, r] = onRoad(x, z)
  if (forecourt(a, r) + hills(x / 1.6, z / 1.6, 68) * 0.5 > 0) return { floor: 'road', tint: YARD }
  // Dry grass, where the rain runs off the road and nobody goes: in tufts, with the sand between them.
  if (straw(x, z, a, r)) return { floor: 'grass', tint: hills(x / 5, z / 5, 70) > 0 ? [0.86, 0.66, 0.34] : [0.78, 0.6, 0.36] }
  // Pale where the wind has been, dark where the rain still stands in it.
  const wind = hills(x / 23, z / 23, 65) + hills(x / 9, z / 9, 66) * 0.4, rain = blots(x / 11, z / 11, 72) * 0.8 + hills(x / 3.1, z / 3.1, 73) * 0.35
  const pale = mix3(SAND, LIGHT, Math.max(0, Math.min(1, wind * 1.6 + 0.2)))
  return { floor: 'sand', tint: mix3(pale, DAMP, Math.max(0, Math.min(0.85, (rain - 0.12) * 1.7))) }
}

const YARD: RGB = [0.56, 0.47, 0.5]
/** Metres in from the edge of what is paved at the filling station: more than nothing on it. */
const forecourt = (a: number, r: number): number => Math.min(a - 36, 63 - a, r - 4.5, 29.5 - r)
function straw(x: number, z: number, a: number, r: number): boolean {
  const side = Math.abs(r)
  // Not under the storm: it came up through the floor of its mouth.
  if (Math.hypot(x + 256, z + 150) < 27 || Math.hypot(x + 213, z + 153) < 9) return false
  // Not where one rides beside it, lands or is shot to.
  const free = a > 2 && a < 132 && side > 5.6 && side < 13 && !(r < 0 && a > 58 && a < 104) && !(r > 0 && a > 14 && a < 66)
  const thick = free ? 0.34 - Math.abs(side - 7.4) * 0.07 : side < 60 ? -0.03 : -1
  return !(r > 0 && a > 80 && r < 40) && blots(x / 4.2, z / 4.2, 69) * 0.8 + hills(x / 1.4, z / 1.4, 71) * 0.35 + thick > 0.42
}

/** Paved, or grown over: it looks so, and he rolls there as on the sand that was here before (wear.ts). It brakes whoever leaves the road, and without it twice as many beginners
 * ran into the posts of the station (2026-12-30). */
export function dressed(x: number, z: number, y: number): boolean {
  const floor = paint(x, z, y, 0)?.floor
  // Nearer to the middle of the island the ground is the ring's.
  return !garden(x, z) && (floor === 'road' || floor === 'grass') && Math.hypot(x, z) > 182
}

// ---- the house in its frame: x out of its door, z to its right

export const HOUSE: { at: V3; yaw: number } = { at: [-227, HIGH, -103], yaw: 0.9 }
const [hc, hs] = [Math.cos(HOUSE.yaw), Math.sin(HOUSE.yaw)]
export const inHouse = (x: number, z: number): [number, number] => {
  const [a, b] = [x - HOUSE.at[0], z - HOUSE.at[2]]
  return [a * hc - b * hs, a * hs + b * hc]
}
export const LAWN = { from: 5, to: 12, left: -11, right: 7.4 }
function garden(x: number, z: number): boolean {
  const [a, b] = inHouse(x, z)
  return a > LAWN.from - 2 && a < LAWN.to && b > LAWN.left && b < LAWN.right
}
