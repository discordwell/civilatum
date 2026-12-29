import { hash, hills, mix, rise } from '../../land/noise'
import { beyond, patch } from '../../land/patch'
import { shore } from '../../land/shore'
import type { Paint, RGB, Road, V3 } from '../../types'

// The land of the desert: flat sand 12 m over the sea, an inlet beside the end of the road, and a corner of which only the plan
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
export const roads: readonly Road[] = [
  { id: 'exit.main', wide: 10, bridge: false, dish: 0.05, points: [[...GATE], [-165, HIGH, -130.3], [-200, HIGH, -158], [ex, HIGH, ez]] },
  { id: 'exit.side', wide: 7, dish: 0.05, points: LOOP },
]

/** The inlet: from beside the road out to the sea. Over its near end hangs the last wire. */
const [bay, mouth] = [by(114, 15.4), by(152, 34)]
export function toBay(x: number, z: number): number {
  const [ax, az] = [mouth[0] - bay[0], mouth[1] - bay[1]]
  const u = Math.max(0, Math.min(1, ((x - bay[0]) * ax + (z - bay[1]) * az) / (ax * ax + az * az)))
  return Math.hypot(bay[0] + ax * u - x, bay[1] + az * u - z) - (9.2 + u * 5) + hills(x / 4, z / 4, 61) * 0.7
}
/** Metres to the edge of the land; below 0 over the sea. */
function dry(x: number, z: number): number {
  const [along, right] = onRoad(x, z)
  // A tongue of land carries the road nearly to its end, and the caravan beside it.
  const tongue = 7.5 - Math.hypot(Math.max(0, along - 124), Math.max(0, Math.abs(right - 5) - 6))
  const end = along > 60 && Math.abs(right - 4) < 20 ? tongue : -99
  return Math.min(Math.max(shore(x, z).e, end), toBay(x, z))
}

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
  return mix(y, mix(-6, HIGH + dunes, rise(-2.4, 2.2, e)), mine)
}

export const SAND: RGB = [1, 0.66, 0.4]
const LIGHT: RGB = [1, 0.75, 0.5]
/** The cliffs in their layers, from the sea up. */
const LAYERS: readonly RGB[] = [[0.62, 0.3, 0.34], [0.86, 0.4, 0.28], [0.98, 0.58, 0.36], [0.9, 0.44, 0.3], [1, 0.66, 0.42]]
export const PAPER: RGB = [0.93, 0.91, 0.95]

export function paint(x: number, z: number, y: number, steep: number): Paint | null {
  if (patch({ x: -196, z: -150, rx: 94, rz: 78 }, x, z, 0, 5) < 0 && beyond(x, z) < 0.5) return null
  if (y !== y || gone(x, z) > 0) return { floor: 'paper', tint: PAPER }
  if (y < 0.9) return y > -1.5 && steep < 1 ? { floor: 'wet', tint: [0.86, 0.6, 0.44] } : { floor: 'stone', tint: LAYERS[0] }
  if (steep > 0.7) return { floor: 'stone', tint: LAYERS[Math.min(4, Math.floor((y + hills(x / 9, z / 9, 64)) / 2.6))] }
  if (garden(x, z)) return { floor: 'grass', tint: [0.62, 0.74, 0.36] }
  return { floor: 'sand', tint: hills(x / 23, z / 23, 65) + hills(x / 9, z / 9, 66) * 0.4 > 0.25 ? LIGHT : SAND }
}

// ---- the house in its frame: x out of its door, z to its right

export const HOUSE: { at: V3; yaw: number } = { at: [-227, HIGH, -103], yaw: 0.9 }
const [hc, hs] = [Math.cos(HOUSE.yaw), Math.sin(HOUSE.yaw)]
export const atHouse = (x: number, z: number): [number, number] => [HOUSE.at[0] + hc * x + hs * z, HOUSE.at[2] - hs * x + hc * z]
export const inHouse = (x: number, z: number): [number, number] => {
  const [a, b] = [x - HOUSE.at[0], z - HOUSE.at[2]]
  return [a * hc - b * hs, a * hs + b * hc]
}
export const LAWN = { from: 5, to: 12, left: -11, right: 7.4 }
function garden(x: number, z: number): boolean {
  const [a, b] = inHouse(x, z)
  return a > LAWN.from - 2 && a < LAWN.to && b > LAWN.left && b < LAWN.right
}
