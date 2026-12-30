import type { V3 } from '../../types'

// The road that is only there to be ridden: how it runs, how it goes up and down, and how it is banked. All that lies on it, stands beside it or helps him along asks here. `s` is so many
// metres from its top, `u` so many to the right of its middle, for whoever rides down.

/** So wide is what one rides on, half of it. */
export const HALF = 3.3
/** A turn of the cheese: its thunk falls on every wide light stripe, and on both lips. */
export const BEAT = 2 * Math.PI
const STEP = 0.5

/** Straight on for so long, or round a bend of so many degrees (to the left above 0) and such a radius. The bend and its bank come in and go out over `EASE` metres. */
type Piece = { long: number } | { round: number; r: number }
const EASE = 7
const PIECES: readonly Piece[] = [{ long: 46 }, { round: -172, r: 13 }, { long: 19 }, { round: 170, r: 13 }, { long: 37 }, { round: -134, r: 15 }, { long: 9 }]
/** So far the tyre goes up beyond the rug, in each bend: high where there is only the hill behind it, and just over its edge where one looks out over the sea. */
const RIMS = [0.35, 1.5, 0.3] as const
export const rimAt = (s: number): number => RIMS[s < (FROM[2]! + FROM[3]!) / 2 ? 0 : s < (FROM[4]! + FROM[5]!) / 2 ? 1 : 2]!
/** Its top, and the way it sets off. */
export const TOP = { x: -73, z: 236, yaw: (192 * Math.PI) / 180, y: 31.2 } as const

const lengthOf = (p: Piece): number => ('long' in p ? p.long : (Math.abs(p.round) * Math.PI * p.r) / 180 + EASE)
const ENDS = PIECES.reduce<number[]>((all, p) => [...all, (all.at(-1) ?? 0) + lengthOf(p)], [])
export const LONG = ENDS.at(-1)!
/** Where each piece begins. */
export const FROM = [0, ...ENDS.slice(0, -1)] as const
const LEG = FROM[4]!

/** How steep it is, metres up for a metre along, straight in between; two for one point are an edge: from there he flies. */
export const LIPS = [4 * BEAT, 27 * BEAT] as const
/** Where the ground rises again in each hollow, from and to: Space let go there pushes him on. */
export const HOLLOWS = [[8.8, 13.4], [20.4, LIPS[0] - 1.9], [LEG + 7, LIPS[1] - 1.9]] as const
const STEEP: readonly (readonly [s: number, up: number])[] = [
  // A hollow, a hollow, and a crest with a slope down behind it.
  [0, -0.04], [3, -0.14], [5, -0.38], [6.6, -0.38], [11, 0.2], [12.6, 0.2], [17, -0.4], [18.4, -0.4], [23.4, 0.3], [LIPS[0], 0.3], [LIPS[0], -0.24], [LIPS[0] + 4, -0.32], [LIPS[0] + 14, -0.3], [FROM[1]! + 3, -0.05],
  // Round, and round the other way.
  [FROM[2]!, -0.05], [FROM[2]! + 7, -0.09], [LEG - 2, -0.05],
  // A deeper hollow, the crest one flies from longest, and the slope one comes down on.
  [LEG + 1.5, -0.12], [LEG + 4, -0.34], [LEG + 5.2, -0.34], [LEG + 11.4, 0.4], [LIPS[1], 0.4], [LIPS[1], -0.24], [LIPS[1] + 5, -0.36], [LIPS[1] + 19, -0.34], [FROM[5]! + 5, -0.04], [LONG, -0.02],
]

interface Here { x: number; z: number; y: number; yaw: number; bend: number; up: number; wall: number }
/** Every half metre of it. `bend`: one over its radius, to the left above 0. `wall`: how much of a wall it has on its outside, below 0 on its left; that begins well before the bend does. */
const LINE: readonly Here[] = (() => {
  const out: Here[] = []
  let { x, z, yaw, y }: { x: number; z: number; yaw: number; y: number } = TOP
  const bendAt = (s: number): number => {
    let i = 0
    while (i < ENDS.length - 1 && s >= ENDS[i]!) i++
    const p = PIECES[i]!
    if ('long' in p) return 0
    const [a, b] = [s - FROM[i]!, ENDS[i]! - s]
    return (Math.sign(p.round) / p.r) * Math.min(1, a / EASE, b / EASE)
  }
  const wallAt = (s: number): number => {
    let sum = 0
    for (let d = -6; d <= 12; d++) sum += Math.sign(bendAt(s + d))
    return Math.max(-1, Math.min(1, sum / 9))
  }
  const n = Math.round(LONG / STEP)
  const fine = 10
  for (let i = 0; i <= n; i++) {
    out.push({ x, z, y, yaw, bend: bendAt(i * STEP), up: upAt(i * STEP + 1e-6), wall: wallAt(i * STEP) })
    for (let k = 0; k < fine; k++) {
      const s = (i + (k + 0.5) / fine) * STEP, d = STEP / fine
      yaw += bendAt(s) * d
      x += Math.cos(yaw) * d
      z -= Math.sin(yaw) * d
      y += upAt(s) * d
    }
  }
  return out
})()
function upAt(s: number): number {
  let i = 1
  while (i < STEEP.length - 1 && STEEP[i]![0] <= s) i++
  const [[a, p], [b, q]] = [STEEP[i - 1]!, STEEP[i]!]
  return b > a ? p + (q - p) * Math.min(1, Math.max(0, (s - a) / (b - a))) : q
}

const mix = (a: number, b: number, u: number): number => a + (b - a) * u
export function on(s: number): Here {
  const f = Math.min(LINE.length - 1.0001, Math.max(0, s / STEP)), i = Math.floor(f), u = f - i
  const [a, b] = [LINE[i]!, LINE[i + 1]!]
  return { x: mix(a.x, b.x, u), z: mix(a.z, b.z, u), y: mix(a.y, b.y, u), yaw: mix(a.yaw, b.yaw, u), bend: mix(a.bend, b.bend, u), wall: mix(a.wall, b.wall, u), up: upAt(s) }
}

/** The inside of a bend is flat, its outside a wall that gets steeper and steeper: the faster, the higher up he rides on it. So round it is, and steeper than this it never gets. */
const ROUND = 4.6, STEEPEST = 1.08, FLAT = -1.2
const wall = (out: number): number => {
  const w = Math.max(0, out - FLAT), most = STEEPEST * ROUND, inner = Math.max(0, -out - 1.7)
  // On its inside there is a lip: whoever turns in too far rolls back.
  return (inner * inner) / 3.4 + (w < most ? (w * w) / (2 * ROUND) : (most * most) / (2 * ROUND) + (w - most) * STEEPEST)
}
/** How much higher than its middle it lies there. Where it is straight it is a shallow dish. */
export function across(side: number, u: number): number {
  const k = Math.abs(side), out = Math.abs(u) - 1.4
  const dish = out > 0 ? (out * out) / 6.4 : 0
  return k ? mix(dish, wall(u * Math.sign(side)) - wall(0), k) : dish
}
/** A point of it, `more` metres over it. */
export function point(s: number, u: number, more = 0): V3 {
  const p = on(s)
  return [p.x + Math.sin(p.yaw) * u, p.y + across(p.wall, u) + more, p.z + Math.cos(p.yaw) * u]
}

const CELL = 8
const cells = new Map<number, number[]>()
const cell = (x: number, z: number): number => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)
for (const [i, p] of LINE.entries()) {
  const seen = new Set<number>()
  for (const dx of [-CELL, 0, CELL]) for (const dz of [-CELL, 0, CELL]) seen.add(cell(p.x + dx, p.z + dz))
  for (const c of seen) {
    const had = cells.get(c)
    if (had) had.push(i)
    else cells.set(c, [i])
  }
}
/** Where on it a point is: null farther than 8 m from it. `y`: of two pieces that lie one over the other, the nearer. */
export function find(x: number, z: number): { s: number; u: number } | null {
  let [best, at] = [CELL * CELL, -1]
  for (const i of cells.get(cell(x, z)) ?? []) {
    const p = LINE[i]!, d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < best) [best, at] = [d, i]
  }
  if (at < 0) return null
  const p = LINE[at]!, [dx, dz] = [x - p.x, z - p.z]
  return { s: Math.min(LONG, Math.max(0, at * STEP + dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw))), u: dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) }
}
/** All of it, for whoever builds something out of it. */
export const POINTS: readonly Here[] = LINE
