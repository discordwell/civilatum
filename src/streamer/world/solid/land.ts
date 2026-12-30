import type { Contact, Ground, Land, Piece, V3 } from '../types'
import { FLOORS } from './floors'
import { closest, slice } from './near'

// The land is a grid of heights. Each square of it is two triangles, cut from its corner (i, j) to its corner
// (i + 1, j + 1): whoever draws the land cuts it the same way, or he rolls beside what one sees. A height that is NaN is a
// hole: every square that touches it is open, and one falls through it, under the world.

const at = (land: Land, i: number, j: number): number => land.y[j * land.side + i]!

/** The square a point is in: its corner and how far into it, 0 to 1; null off the map. */
function square(land: Land, x: number, z: number): { i: number; j: number; u: number; v: number } | null {
  const [a, b] = [(x + land.half) / land.cell, (z + land.half) / land.cell]
  const last = land.side - 1
  if (!(a >= 0 && b >= 0 && a <= last && b <= last)) return null
  const [i, j] = [Math.min(Math.floor(a), last - 1), Math.min(Math.floor(b), last - 1)]
  return { i, j, u: a - i, v: b - j }
}

const floorAt = (land: Land, i: number, j: number, u: number, v: number): number =>
  land.floor[(j + (v > 0.5 ? 1 : 0)) * land.side + i + (u > 0.5 ? 1 : 0)]!

/** The land's height, NaN in a hole and off the map. */
export function heightAt(land: Land, x: number, z: number): number {
  const q = square(land, x, z)
  if (!q) return NaN
  const { i, j, u, v } = q
  const [a, d] = [at(land, i, j), at(land, i + 1, j + 1)]
  const [b, c] = [at(land, i + 1, j), at(land, i, j + 1)]
  const y = u >= v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v
  // A square with a corner missing is open all over, also where the other triangle would still be whole.
  return b + c === b + c ? y : NaN
}

export function landUnder(land: Land, x: number, from: number, z: number): Ground | null {
  const q = square(land, x, z)
  if (!q) return null
  const { i, j, u, v } = q
  const [a, b, c, d] = [at(land, i, j), at(land, i + 1, j), at(land, i, j + 1), at(land, i + 1, j + 1)]
  const [dx, dz] = u >= v ? [b - a, d - b] : [d - c, c - a]
  const y = a + dx * u + dz * v
  // NaN compares false: a hole is no ground.
  if (!(y <= from) || b + c !== b + c) return null
  const k = 1 / Math.hypot(dx, land.cell, dz)
  return { y, n: [-dx * k, land.cell * k, -dz * k], floor: FLOORS[floorAt(land, i, j, u, v)]! }
}

/** The two triangles of a square, as nine numbers each, into `out`; false for a hole. */
function corners(land: Land, i: number, j: number, second: boolean, out: Float64Array): boolean {
  const { half, cell } = land
  const [x0, z0] = [i * cell - half, j * cell - half]
  const [a, b, c, d] = [at(land, i, j), at(land, i + 1, j), at(land, i, j + 1), at(land, i + 1, j + 1)]
  if (Number.isNaN(a + b + c + d)) return false
  out[0] = x0; out[1] = a; out[2] = z0
  out[3] = x0 + cell; out[4] = d; out[5] = z0 + cell
  if (second) { out[6] = x0 + cell; out[7] = b; out[8] = z0 } else { out[6] = x0; out[7] = c; out[8] = z0 + cell }
  return true
}

const tri = new Float64Array(9)

export function landTouch(land: Land, p: V3, r: number, out: Contact[]): void {
  const last = land.side - 2
  const cellOf = (x: number): number => Math.min(last, Math.max(0, Math.floor((x + land.half) / land.cell)))
  if (Math.max(Math.abs(p[0]), Math.abs(p[2])) > land.half + r) return
  const [i1, j1] = [cellOf(p[0] + r), cellOf(p[2] + r)]
  for (let j = cellOf(p[2] - r); j <= j1; j++) for (let i = cellOf(p[0] - r); i <= i1; i++) {
    const [a, b, c, d] = [at(land, i, j), at(land, i + 1, j), at(land, i, j + 1), at(land, i + 1, j + 1)]
    if (Math.min(a, b, c, d) > p[1] + r || Math.max(a, b, c, d) < p[1] - r) continue
    for (const second of [false, true]) {
      if (!corners(land, i, j, second, tri)) break
      const hit = closest(tri, 0, p, r, second ? 0 : 1)
      if (hit) out.push({ ...hit, floor: FLOORS[floorAt(land, i, j, (hit.at[0] + land.half) / land.cell - i,
        (hit.at[2] + land.half) / land.cell - j)]! })
    }
  }
}

export function landCut(land: Land, p: V3, fx: number, fz: number, reach: number, high: number, out: Piece[]): void {
  const last = land.side - 2
  if (Math.max(Math.abs(p[0]), Math.abs(p[2])) > land.half) return
  const cellOf = (x: number): number => Math.min(last, Math.max(0, Math.floor((x + land.half) / land.cell)))
  const [rx, rz] = [Math.abs(fx) * reach, Math.abs(fz) * reach]
  const [i1, j1] = [cellOf(p[0] + rx), cellOf(p[2] + rz)]
  for (let j = cellOf(p[2] - rz); j <= j1; j++) for (let i = cellOf(p[0] - rx); i <= i1; i++)
    for (const second of [false, true]) {
      if (!corners(land, i, j, second, tri)) break
      if (tri[1]! > high && tri[4]! > high && tri[7]! > high) continue
      const piece = slice(tri, 0, p, fx, fz, reach)
      if (piece) out.push({ ...piece, floor: FLOORS[floorAt(land, i, j, 0.4, 0.4)]! })
    }
}

/** From `p` on, going by `d`: how far along the line the next multiple of the grid is, and how far apart they are. */
const lines = (p: number, d: number, cell: number): readonly [next: number, step: number] =>
  d ? [((d > 0 ? Math.floor(p / cell) + 1 : Math.ceil(p / cell) - 1) * cell - p) / d, Math.abs(cell / d)] : [Infinity, Infinity]

/**
 * The first point of a line on the land, as a part of its length; `n` is the land's way up there. `into`: only from above.
 * The land is flat between the lines of its grid and the diagonals of its squares: from one of those to the next, and the point is exact. Whoever
 * stops a hand before it is outside, also where the land is bent.
 */
export function landRay(land: Land, a: V3, b: V3, into = false): { u: number; n: V3; floor: number } | null {
  const { cell, half } = land
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const over = (u: number): number => a[1] + dy * u - heightAt(land, a[0] + dx * u, a[2] + dz * u)
  let [ux, sx] = lines(a[0] + half, dx, cell)
  let [uz, sz] = lines(a[2] + half, dz, cell)
  let [ud, sd] = lines(a[0] - a[2], dx - dz, cell)
  let [u0, over0] = [0, over(0)]
  while (u0 < 1) {
    const u1 = Math.min(1, ux, uz, ud)
    if (ux <= u1) ux += sx
    if (uz <= u1) uz += sz
    if (ud <= u1) ud += sd
    const next = over(u1)
    let [from, to] = [over0, next]
    // The edge of a hole: from two points in between.
    if (from + to !== from + to) {
      const [q, r] = [over(u0 + (u1 - u0) * 0.25), over(u0 + (u1 - u0) * 0.75)]
      ;[from, to] = [q - (r - q) / 2, r + (r - q) / 2]
    }
    if ((from > 0 && to <= 0) || (!into && from < 0 && to >= 0)) {
      const u = u0 + ((u1 - u0) * from) / (from - to)
      const [x, z] = [a[0] + dx * u, a[2] + dz * u]
      const g = landUnder(land, x, Infinity, z)
      if (g) return { u, n: g.n, floor: FLOORS.indexOf(g.floor) }
    }
    ;[u0, over0] = [u1, next]
  }
  return null
}
