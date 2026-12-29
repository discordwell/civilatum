// The long map of Last Exit: a street, a desert, two hairpins up a red cliff, a plain with nothing on it, a canyon, and the end of the map.
import { hex } from '../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../land/noise'
import type { MapDef, Paint, Weather } from '../../types'
import { desert } from './desert'
import { back } from './home'
import { nothing } from './nothing'
import { DRIVE, street } from './street'
import { at, FROM, GAP, LONG, near, type Leg } from './way'

/** How the land lies beside each stretch: flat for so many metres, then so high within so many more. */
const BESIDE: Record<Leg, readonly [flat: number, high: number, over: number]> = {
  street: [34, 7, 34], bridge: [9, -7, 14], desert: [21, 17, 34], climb: [10, 3, 40], nothing: [48, 5, 60], canyon: [40, 4, 40], end: [30, 0, 40],
}
const LEGS = Object.keys(FROM) as Leg[]
const legAt = (way: number): Leg => LEGS.filter((l) => FROM[l] <= way).at(-1) ?? 'street'
/** One stretch runs into the next. */
function besides(way: number): readonly [number, number, number] {
  const i = LEGS.indexOf(legAt(way)), a = BESIDE[LEGS[i]!], next = LEGS[i + 1]
  if (!next) return a
  const u = rise(-26, 0, way - FROM[next]), b = BESIDE[next]
  return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
}

const [WEST, EAST] = [at(GAP.from).x, at(GAP.to).x]
/** How far inside the canyon a point is: above 0 it falls. */
export const canyon = (x: number, z: number): number => {
  const jag = hills(z / 11, 3.3, 7) * 3.4 + hills(z / 41, 1.1, 8) * 9 * rise(8, 60, Math.abs(z - at(GAP.from).z))
  return Math.min(x - (WEST + 0.5 + jag), EAST - 0.5 + jag * 0.8 - x)
}
/** Here the map is over. */
export const END = at(LONG).x + 15
const ends = (z: number) => END + hills(z / 9, 5.5, 3) * 5

function land(x: number, z: number): number {
  if (x > ends(z)) return NaN
  const c = canyon(x, z)
  if (c > 0) return mix(12, -46, rise(0, 5, c)) + hills(x / 12, z / 12, 5) * 4 * rise(3, 12, c)
  const all = near(x, z)
  // What lies far from every road.
  const plain = x < WEST ? mix(5, 11, rise(-200, 330, x)) : 5
  const wild = plain + hills(x / 46, z / 46, 11) * 7 + 13 * rise(0.1, 0.4, hills(x / 58, z / 58, 21)) * rise(-240, -120, x) * (1 - rise(200, 300, x))
  if (!all.length) return wild
  let sum = 0, all_ = 0
  for (const r of all) {
    const w = 1 / Math.max(r.far - 7.4, 0.35) ** 2.4
    sum += r.y * w
    all_ += w
  }
  const [{ far, way }] = all as [typeof all[0]]
  const [flat, high, over] = besides(way!)
  const up = rise(flat, flat + over, far)
  let y = mix(sum / all_, Math.max(wild, sum / all_ - 4), rise(flat + over * 0.4, 78, far)) + high * up * (0.75 + 0.5 * hills(x / 23, z / 23, 4))
  y += 0.5 * hills(x / 8, z / 8, 6) * rise(9, 20, far)
  // Under the asphalt it stays down.
  return y - 0.45 * (1 - rise(6.6, 9.4, far))
}

const lawn: Paint = { floor: 'grass', tint: hex(0x77b254) }, sand: Paint = { floor: 'sand', tint: hex(0xf2a05c) }, dune: Paint = { floor: 'sand', tint: hex(0xe98a4b) }
const red: Paint = { floor: 'stone', tint: hex(0xc7573c) }, ash: Paint = { floor: 'sand', tint: hex(0xb87061) }, dark: Paint = { floor: 'stone', tint: hex(0x7f4550) }, new_: Paint = { floor: 'sand', tint: hex(0xffd9a0) }
function paint(x: number, z: number, _y: number, steep: number): Paint {
  if (x > EAST) return steep > 0.9 ? red : new_
  const east = x + hills(x / 14, z / 14, 9) * 9
  if (east < at(FROM.bridge + 12).x) return steep > 0.75 ? red : lawn
  if (steep > 0.62) return east > 210 ? dark : red
  if (east > 200) return ash
  return hills(x / 26, z / 26, 2) > 0.15 ? dune : sand
}

/** The light of the three acts, and of the end. */
export const LIGHT = {
  street: { top: [0.36, 0.42, 0.72], low: [1, 0.7, 0.42], sun: [0.75, 0.62, 0.35], glow: [1.22, 1.02, 0.78], shade: [0.6, 0.56, 0.8], haze: [90, 420], clouds: 0.35, rain: 0 },
  desert: { top: [0.34, 0.24, 0.54], low: [1, 0.54, 0.29], sun: [0.7, 0.5, 0.45], glow: [1.26, 0.88, 0.66], shade: [0.6, 0.46, 0.76], haze: [80, 360], clouds: 0.35, rain: 0 },
  nothing: { top: [0.16, 0.12, 0.3], low: [0.86, 0.25, 0.18], sun: [0.75, 0.42, 0.3], glow: [1.22, 0.7, 0.62], shade: [0.55, 0.42, 0.7], haze: [60, 260], clouds: 0.6, rain: 0.7 },
  end: { top: [0.9, 0.92, 0.95], low: [0.98, 0.95, 0.87], sun: [0.3, 1, 0.25], glow: [1.1, 1.06, 0.98], shade: [0.74, 0.74, 0.88], haze: [70, 300], clouds: 0, rain: 0 },
} satisfies Record<string, Weather>

type Air = Weather
const blend = (a: Air, b: Air, u: number): Air => {
  const v = (p: readonly number[], q: readonly number[]) => p.map((x, i) => mix(x, q[i]!, u)) as unknown as Air['top']
  return { top: v(a.top, b.top), low: v(a.low, b.low), sun: v(a.sun, b.sun), glow: v(a.glow, b.glow), shade: v(a.shade, b.shade), haze: [mix(a.haze[0], b.haze[0], u), mix(a.haze[1], b.haze[1], u)],
    clouds: mix(a.clouds, b.clouds, u), rain: mix(a.rain, b.rain, u) }
}
/** At night one sees as far as the lamp on the roof shines. Without it there are the headlights (`Look.beam`), and now and then a flash of
 * lightning, 0 to 1. The car is always bright enough to see who sits in it. */
const night = (lamp: number, flash: number): Weather => ({
  top: [0.05 + 0.5 * flash, 0.05 + 0.45 * flash, 0.16 + 0.6 * flash], low: [0.09 + 0.7 * flash, 0.08 + 0.6 * flash, 0.22 + 0.7 * flash], sun: [0.4, 0.75, 0.55],
  glow: [0.92 + 0.2 * lamp + flash, 0.8 + 0.1 * lamp + flash, 0.86 + flash], shade: [0.5 + 0.3 * flash, 0.44 + 0.3 * flash, 0.62 + 0.4 * flash], haze: [16 + 12 * lamp + 40 * flash, 70 + 66 * lamp + 160 * flash], clouds: 0, rain: 0,
})
/** The light so far along the road; `lamp`: it is night, and how brightly it shines; `there`: seconds since they came down beyond the canyon. */
export function light(way: number, there = -1, lamp: number | null = null, flash = 0): Weather {
  const evening = blend(LIGHT.street, LIGHT.desert, rise(FROM.bridge - 40, FROM.desert + 90, way))
  const late = blend(evening, LIGHT.nothing, rise(FROM.climb + 250, FROM.nothing + 90, way))
  if (lamp !== null) return blend(night(lamp, flash), LIGHT.end, there < 0 ? 0 : rise(0, 2.2, there))
  return there < 0 ? late : blend(late, LIGHT.end, rise(0, 2.2, there))
}

export const exitMap: MapDef = {
  id: 'lastExit', half: 640, cell: 4, sea: null, land, paint, weather: LIGHT.desert, places: [street, desert, nothing],
  start: { at: [DRIVE.x, at(0).y, DRIVE.z], yaw: DRIVE.yaw },
}
/** For the way home. */
export const homeMap: MapDef = { ...exitMap, id: 'lastExit.home', places: [...exitMap.places, back] }
