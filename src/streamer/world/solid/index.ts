import type { Contact, Ground, Land, Piece, Solid, V3 } from '../types'
import { withCuts } from './cuts'
import { FLOORS } from './floors'
import { heightAt, landCut, landRay, landTouch, landUnder } from './land'
import { closest, slice } from './near'
import { Shell } from './shell'

// What one can stand on and bump into: the land, and every triangle that is drawn as solid, sorted into squares of two
// metres. Bridges, caves and rooms work, because everybody asks from the height he is at.
//
//   const shell = new Shell()
//   shell.add(sink, 'wood')              // shapes in the axes of the map
//   shell.add(propSink, 'card', frame)   // a prop set down; the frame's axes carry its size
//   const solid = yield* solidIn(land, shell)   // in slices; solidOf(land, shell) does it at once

export { FLOORS, floorNo } from './floors'
export { heightAt } from './land'
export { Shell }

const CELL = 2

interface Grid { side: number; half: number; from: Int32Array; list: Int32Array }

/** So many triangles are a ms or two. */
const SOME = 8000
/** Sorts the triangles into squares. */
function* sorted(half: number, shell: Shell): Generator<void, Grid, void> {
  const side = Math.ceil((2 * half) / CELL)
  const from = new Int32Array(side * side + 1)
  const cell = (x: number): number => Math.min(side - 1, Math.max(0, Math.floor((x + half) / CELL)))
  const { tri: t, n } = shell
  /** For each triangle one square after the other, and which triangle that was. */
  let squares = new Int32Array(n * 2), whose = new Int32Array(n * 2), all = 0
  const visit = (k0: number, k1: number): void => {
    for (let k = k0; k < k1; k++) {
      const o = k * 9, ax = t[o]!, az = t[o + 2]!, bx = t[o + 3]!, bz = t[o + 5]!, cx = t[o + 6]!, cz = t[o + 8]!
      const i0 = cell(Math.min(ax, bx, cx)), i1 = cell(Math.max(ax, bx, cx)), j0 = cell(Math.min(az, bz, cz)), j1 = cell(Math.max(az, bz, cz)), most = (i1 - i0 + 1) * (j1 - j0 + 1), large = (i1 - i0) * (j1 - j0) > 2
      if (all + most > squares.length) {
        const wider = (was: typeof squares): typeof squares => { const now = new Int32Array(Math.max(was.length * 2, all + most)); now.set(was); return now }
        squares = wider(squares)
        whose = wider(whose)
      }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!large || meets(ax, az, bx, bz, cx, cz, i * CELL - half, j * CELL - half)) {
        squares[all] = j * side + i
        whose[all++] = k
        from[j * side + i + 1]!++
      }
    }
  }
  for (let k = 0; k < n; k += SOME) {
    visit(k, Math.min(n, k + SOME))
    yield
  }
  for (let i = 0; i < side * side; i++) from[i + 1]! += from[i]!
  yield
  const next = from.slice(), list = new Int32Array(all)
  const gather = (q0: number, q1: number): void => { for (let q = q0; q < q1; q++) list[next[squares[q]!]!++] = whose[q]! }
  for (let q = 0; q < all; q += SOME * 20) {
    gather(q, Math.min(all, q + SOME * 20))
    yield
  }
  return { side, half, from, list }
}

/** Whether a big triangle, seen from above, comes into the square at (x, z): no side of it has the whole square outside. */
function meets(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, x: number, z: number): boolean {
  const turn = Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax))
  return !turn || (!outside(ax, az, bx, bz, x, z, turn) && !outside(bx, bz, cx, cz, x, z, turn) && !outside(cx, cz, ax, az, x, z, turn))
}
function outside(px: number, pz: number, qx: number, qz: number, x: number, z: number, turn: number): boolean {
  const ex = (qx - px) * turn, ez = (qz - pz) * turn
  // The corner of the square furthest inside.
  const sx = ez > 0 ? x : x + CELL, sz = ex > 0 ? z + CELL : z
  return ex * (sz - pz) - ez * (sx - px) < -1e-6
}

export function* solidIn(land: Land, shell: Shell): Generator<void, Solid, void> {
  const grid = yield* sorted(land.half, shell)
  return solidFrom(land, shell, grid)
}

export function solidOf(land: Land, shell: Shell): Solid {
  const work = solidIn(land, shell)
  for (;;) {
    const r = work.next()
    if (r.done) return r.value
  }
}

function solidFrom(land: Land, shell: Shell, { side, half, from, list }: Grid): Solid {
  const { tri: t, floor, top, turned, airy, stuff, n } = shell
  const cell = (x: number): number => Math.min(side - 1, Math.max(0, Math.floor((x + half) / CELL)))
  // A triangle lies in several squares: the last question that looked at it.
  const seen = new Uint32Array(n)
  let asked = 0

  function under(x: number, high: number, z: number): Ground | null {
    const ground = landUnder(land, x, high, z)
    let best = ground ? ground.y : -Infinity
    let found = -1
    const c = cell(z) * side + cell(x)
    for (let q = from[c]!, end = from[c + 1]!; q < end; q++) {
      const k = list[q]!
      if (!top[k]) continue
      const o = k * 9
      const [ax, az] = [t[o]!, t[o + 2]!]
      const [ux, uz, vx, vz] = [t[o + 3]! - ax, t[o + 5]! - az, t[o + 6]! - ax, t[o + 8]! - az]
      const all = ux * vz - uz * vx
      if (all > -1e-9 && all < 1e-9) continue
      const [px, pz] = [x - ax, z - az]
      // Parts of the way to its two other corners; a hair over its edge still counts, so that no seam lets one through.
      const s = (px * vz - pz * vx) / all
      if (s < -1e-4 || s > 1.0001) continue
      const r = (ux * pz - uz * px) / all
      if (r < -1e-4 || s + r > 1.0001) continue
      const y = t[o + 1]! + (t[o + 4]! - t[o + 1]!) * s + (t[o + 7]! - t[o + 1]!) * r
      if (y > high || y <= best) continue
      best = y
      found = k
    }
    return found < 0 ? ground : { y: best, n: upOf(found), floor: FLOORS[floor[found]!]!, stuff: stuff[found]! }
  }

  /** Its way out, turned up. */
  function upOf(k: number): V3 {
    const o = k * 9
    const [ux, uy, uz] = [t[o + 3]! - t[o]!, t[o + 4]! - t[o + 1]!, t[o + 5]! - t[o + 2]!]
    const [vx, vy, vz] = [t[o + 6]! - t[o]!, t[o + 7]! - t[o + 1]!, t[o + 8]! - t[o + 2]!]
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const l = (ny < 0 ? -1 : 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    return [nx * l, ny * l, nz * l]
  }

  function touch(p: V3, r: number): readonly Contact[] {
    const out: Contact[] = []
    landTouch(land, p, r, out)
    const mark = ++asked
    const [i1, j1] = [cell(p[0] + r), cell(p[2] + r)]
    for (let j = cell(p[2] - r); j <= j1; j++) for (let i = cell(p[0] - r); i <= i1; i++) {
      const c = j * side + i
      for (let q = from[c]!, end = from[c + 1]!; q < end; q++) {
        const k = list[q]!
        if (seen[k] === mark) continue
        seen[k] = mark
        const o = k * 9
        const [ay, by, cy] = [t[o + 1]!, t[o + 4]!, t[o + 7]!]
        if ((ay > p[1] + r && by > p[1] + r && cy > p[1] + r) || (ay < p[1] - r && by < p[1] - r && cy < p[1] - r)) continue
        const hit = closest(t, o, p, r, turned[k])
        if (hit) out.push({ ...hit, floor: FLOORS[floor[k]!]! })
      }
    }
    return out.length > 1 ? out.sort((a, b) => b.deep - a.deep) : out
  }

  function ray(a: V3, b: V3, into = false, eye = false): Contact | null {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    let best = 1
    let found = -1
    const mark = ++asked
    // From square to square along the line.
    let [i, j] = [Math.floor((a[0] + half) / CELL), Math.floor((a[2] + half) / CELL)]
    const [si, sj] = [Math.sign(d[0]), Math.sign(d[2])]
    const [ti, tj] = [Math.abs(CELL / d[0]), Math.abs(CELL / d[2])]
    let ui = d[0] ? ((i + (si > 0 ? 1 : 0)) * CELL - half - a[0]) / d[0] : Infinity
    let uj = d[2] ? ((j + (sj > 0 ? 1 : 0)) * CELL - half - a[2]) / d[2] : Infinity
    for (let u = 0; u <= best;) {
      if (i >= 0 && j >= 0 && i < side && j < side) {
        const c = j * side + i
        for (let q = from[c]!, end = from[c + 1]!; q < end; q++) {
          const k = list[q]!
          if (seen[k] === mark) continue
          seen[k] = mark
          if (eye && airy[k]) continue
          const w = crosses(k, a, d, into)
          if (w >= 0 && w < best) [best, found] = [w, k]
        }
      }
      if (ui < uj) [u, ui, i] = [ui, ui + ti, i + si]
      else [u, uj, j] = [uj, uj + tj, j + sj]
    }
    const onLand = landRay(land, a, b, into)
    const u = onLand && onLand.u < best ? onLand.u : found < 0 ? -1 : best
    if (u < 0) return null
    const at: V3 = [a[0] + d[0] * u, a[1] + d[1] * u, a[2] + d[2] * u]
    if (onLand && onLand.u <= u) return { at, n: onLand.n, deep: 0, floor: FLOORS[onLand.floor]! }
    const up = upOf(found)
    const k = up[0] * d[0] + up[1] * d[1] + up[2] * d[2] > 0 ? -1 : 1
    return { at, n: [up[0] * k, up[1] * k, up[2] * k], deep: 0, floor: FLOORS[floor[found]!]! }
  }

  /** Where along the line from `a` it goes through triangle `k`: 0 to 1, or -1. `into`: only from its painted side. */
  function crosses(k: number, a: V3, d: V3, into: boolean): number {
    const o = k * 9
    const [ux, uy, uz] = [t[o + 3]! - t[o]!, t[o + 4]! - t[o + 1]!, t[o + 5]! - t[o + 2]!]
    const [vx, vy, vz] = [t[o + 6]! - t[o]!, t[o + 7]! - t[o + 1]!, t[o + 8]! - t[o + 2]!]
    const [px, py, pz] = [d[1] * vz - d[2] * vy, d[2] * vx - d[0] * vz, d[0] * vy - d[1] * vx]
    const all = ux * px + uy * py + uz * pz
    if ((all > -1e-9 && all < 1e-9) || (into && all > 0 === turned[k]! > 0)) return -1
    const [wx, wy, wz] = [a[0] - t[o]!, a[1] - t[o + 1]!, a[2] - t[o + 2]!]
    const s = (wx * px + wy * py + wz * pz) / all
    if (s < 0 || s > 1) return -1
    const [qx, qy, qz] = [wy * uz - wz * uy, wz * ux - wx * uz, wx * uy - wy * ux]
    const r = (d[0] * qx + d[1] * qy + d[2] * qz) / all
    if (r < 0 || s + r > 1) return -1
    const u = (vx * qx + vy * qy + vz * qz) / all
    return u >= 0 && u <= 1 ? u : -1
  }

  function cut(p: V3, fx: number, fz: number, reach: number, high: number): readonly Piece[] {
    const out: Piece[] = []
    landCut(land, p, fx, fz, reach, high, out)
    const mark = ++asked
    const [i0, i1] = [cell(p[0] - Math.abs(fx) * reach), cell(p[0] + Math.abs(fx) * reach)]
    const [j0, j1] = [cell(p[2] - Math.abs(fz) * reach), cell(p[2] + Math.abs(fz) * reach)]
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const c = j * side + i
      for (let q = from[c]!, end = from[c + 1]!; q < end; q++) {
        const k = list[q]!
        if (!top[k] || seen[k] === mark) continue
        seen[k] = mark
        const o = k * 9
        if (t[o + 1]! > high && t[o + 4]! > high && t[o + 7]! > high) continue
        const piece = slice(t, o, p, fx, fz, reach)
        if (piece) out.push({ ...piece, floor: FLOORS[floor[k]!]! })
      }
    }
    return out
  }

  return withCuts({ under, touch, ray, cut }, (x, z) => heightAt(land, x, z))
}
