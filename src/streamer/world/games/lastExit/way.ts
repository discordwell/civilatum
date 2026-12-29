// The road of Last Exit: one line, 1,545 m from the drive of the house to the end of the map. Everything in the game is said in metres
// along it (`way`) and metres to its right (`off`).
import type { V3 } from '../../types'

const deg = Math.PI / 180
/** So many metres straight on; or so many degrees round, within that radius: to the left above 0, to the right below. */
const arc = (round: number, r: number): readonly [number, number] => [round * deg * Math.abs(r), 1 / r]
const on = (long: number): readonly [number, number] => [long, 0]
const LEGS = {
  street: [on(52), arc(26, -150), arc(42, 130), on(30), arc(26, -150), on(34)],
  bridge: [on(44)],
  desert: [arc(34, -120), arc(58, 112), arc(44, -100), on(74), arc(30, 90)],
  climb: [on(56), arc(200, 36), on(46), arc(196, -36)],
  nothing: [on(16), arc(42, -84), arc(72, 80), arc(34, -84), on(72)],
  canyon: [on(34)],
  end: [on(108)],
} as const
export type Leg = keyof typeof LEGS
const START = { x: -528, z: -66 }
const STEP = 1

/** How high the road lies: metres along it, and up. In between it rises softly. */
const HIGH: readonly (readonly [way: number, y: number])[] = [[0, 3], [120, 4.2], [215, 3], [347, 3], [391, 3], [480, 5], [569, 3.6], [640, 4], [716, 4], [774, 5], [841, 8],
  [955, 13], [1001, 15], [1125, 20], [1190, 18], [1290, 14.5], [1350, 12.5], [1411, 12]]
/** The humped bridge and the lip of the canyon. */
const HUMP = { from: 353, to: 385, high: 2.5 }
const LIP = { long: 14, high: 3.4 }
/** The other side lies so much lower. */
const LOWER = 6

export interface Here { x: number; y: number; z: number; yaw: number; /** 1 over the radius, above 0 to the left. */ bend: number }
const points: Here[] = []
export const FROM = {} as Record<Leg, number>
{
  let { x, z } = START, yaw = 0, way = 0, left = 0
  const legs = Object.entries(LEGS).flatMap(([name, all]) => all.map((l, i) => [i ? null : (name as Leg), ...l] as const))
  let begun = 0
  for (const [name, long, bend] of legs) {
    if (name) FROM[name] = Math.round(begun)
    for (left += long; left >= STEP; left -= STEP) {
      points.push({ x, y: 0, z, yaw, bend })
      yaw += (bend * STEP) / 2
      x += Math.cos(yaw) * STEP
      z -= Math.sin(yaw) * STEP
      yaw += (bend * STEP) / 2
      way += STEP
    }
    begun += long
  }
  points.push({ x, y: 0, z, yaw, bend: 0 })
}
export const LONG = (points.length - 1) * STEP
/** The canyon, and where one lands. */
export const GAP = { from: FROM.canyon, to: FROM.end }

const soft = (u: number) => u * u * (3 - 2 * u)
points.forEach((p, i) => {
  const way = i * STEP
  let k = 1
  while (k < HIGH.length - 1 && HIGH[k]![0] < way) k++
  const [a, b] = [HIGH[k - 1]!, HIGH[k]!]
  p.y = a[1] + (b[1] - a[1]) * soft(Math.min(1, Math.max(0, (way - a[0]) / (b[0] - a[0]))))
  if (way > HUMP.from && way < HUMP.to) p.y += HUMP.high * Math.sin((Math.PI * (way - HUMP.from)) / (HUMP.to - HUMP.from)) ** 1.5
  if (way > GAP.from - LIP.long && way <= GAP.from) p.y += LIP.high * ((way - GAP.from + LIP.long) / LIP.long) ** 1.7
  // Beyond the canyon it goes on downhill for a moment, so that one lands softly.
  if (way > GAP.from) p.y += -LOWER + 3 * Math.max(0, 1 - (way - GAP.from) / 62) ** 1.5
})

const mix = (a: number, b: number, u: number) => a + (b - a) * u
/** The road at so many metres along it. */
export function at(way: number): Here {
  const u = Math.min(LONG - 1e-6, Math.max(0, way / STEP)), i = Math.floor(u), k = u - i
  const [a, b] = [points[i]!, points[i + 1]!]
  return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), yaw: mix(a.yaw, b.yaw, k), bend: a.bend }
}
/** A point beside it: `off` metres to the right, and up. */
export function beside(way: number, off: number, up = 0): V3 {
  const p = at(way)
  return [p.x + Math.sin(p.yaw) * off, p.y + up, p.z + Math.cos(p.yaw) * off]
}

/** Every way that passes near a point, sorted into squares, so that the land can ask 100,000 times. */
const CELL = 24, cells = new Map<number, number[]>()
const key = (i: number, j: number) => i * 1000 + j
points.forEach((p, i) => {
  if (i % 3) return
  const k = key(Math.floor(p.x / CELL), Math.floor(p.z / CELL))
  const list = cells.get(k)
  if (list) list.push(i)
  else cells.set(k, [i])
})

/** Metres along and beside, exactly, from a guess that is a few metres off. */
function exact(x: number, z: number, i: number): { way: number; off: number } {
  const p = points[i]!
  const [dx, dz] = [x - p.x, z - p.z]
  return { way: i * STEP + dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw), off: dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) }
}
/** Where a point is: near `guess`, as the road passes itself in the hairpins. */
export function along(x: number, z: number, guess: number): { way: number; off: number } {
  let best = Infinity, on = 0
  for (let i = Math.max(0, Math.round(guess) - 40), to = Math.min(points.length - 1, Math.round(guess) + 40); i <= to; i++) {
    const d = (points[i]!.x - x) ** 2 + (points[i]!.z - z) ** 2
    if (d < best) [best, on] = [d, i]
  }
  return exact(x, z, on)
}
/** The stretches of road within some 60 m of a point: each its nearest metre and how far off. */
export function near(x: number, z: number): { way: number; far: number; y: number }[] {
  const [i0, j0] = [Math.floor(x / CELL), Math.floor(z / CELL)]
  const all: { i: number; far: number }[] = []
  for (let i = i0 - 3; i <= i0 + 3; i++) for (let j = j0 - 3; j <= j0 + 3; j++) for (const p of cells.get(key(i, j)) ?? [])
    all.push({ i: p, far: Math.hypot(points[p]!.x - x, points[p]!.z - z) })
  all.sort((a, b) => a.far - b.far)
  const out: { way: number; far: number; y: number }[] = []
  for (const { i, far } of all) {
    if (out.length > 2) break
    // Another stretch, and not the next metre of the same one.
    if (out.some((o) => Math.abs(o.way - i * STEP) < 90)) continue
    out.push({ way: i * STEP, far, y: points[i]!.y })
  }
  return out
}

/** Whether no stretch of the road comes nearer to this point than so many metres. */
export const clear = (x: number, z: number, far: number): boolean => near(x, z).every((r) => r.far > far)

/** The road as one goes along it: there, or back. Every number is said in the way one goes. */
export interface Road { at: typeof at; beside: typeof beside; along: typeof along }
export const FORTH: Road = { at, beside, along }
export const BACK: Road = {
  at(way) {
    const h = at(LONG - way)
    return { ...h, yaw: h.yaw + Math.PI, bend: -h.bend }
  },
  beside: (way, off, up = 0) => beside(LONG - way, -off, up),
  along(x, z, guess) {
    const p = along(x, z, LONG - guess)
    return { way: LONG - p.way, off: -p.off }
  },
}
