import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import type { Prop, V3, World } from '../types'

// What one rolls through and does not see through: a leaf of butterbur, beans, a shock of straw, nettles. Nothing solid knows of it, and the painter takes nothing away for him on the alp: so the lens has to know where it stands, or a leaf as large as half the sky hangs before his hat
// (two art directors, 2027-01-02). Each kind is cut once into small boxes, and a box counts when enough of something lies in it: past a stalk one sees him.

/** So large such a box is, in metres of the thing as it was drawn, and larger where there would be more of them than that from one end to the other; it is full from so much of something in it on, as a part of one of its sides; and what is smaller than that, half of its second longest side and all of its height, hides nobody. */
const CELL = 0.4, MOST = 20, FULL = 0.5, LEAST = 0.45, LOW = 1.1
interface Cells { low: V3; n: V3; cell: number; full: Uint8Array; mid: V3; r: number }
interface Soft { o: V3; r: number; f: Float32Array; size: number; cells: Cells }
/** In squares of so many metres; and half as far as a lens ever is from him, for it is asked in the middle between the two. */
const YARD = 12, REACH = 8

function cellsOf(prop: Prop): Cells | null {
  const s = new Sink()
  ;(prop.far ?? prop.draw)(s)
  const low: [number, number, number] = [Infinity, Infinity, Infinity], high: [number, number, number] = [-Infinity, -Infinity, -Infinity], d = s.data
  for (let i = 0; i < s.n; i += FLOATS) for (let k = 0; k < 3; k++) { const v = d[i + k]!; low[k] = Math.min(low[k]!, v); high[k] = Math.max(high[k]!, v) }
  const half = [0, 1, 2].map((k) => (high[k]! - low[k]!) / 2).sort((a, b) => b - a)
  if (!(half[1]! > LEAST) || high[1] < LOW) return null
  const cell = Math.max(CELL, (half[0]! * 2) / MOST), n = [0, 1, 2].map((k) => Math.max(1, Math.ceil((high[k]! - low[k]!) / cell))) as unknown as V3, much = new Float32Array(n[0] * n[1] * n[2]), step = cell / 2
  for (let i = 0; i < s.n; i += FLOATS * 3) {
    const [j, h] = [i + FLOATS, i + FLOATS * 2], [x, y, z] = [d[i]!, d[i + 1]!, d[i + 2]!], [ux, uy, uz] = [d[j]! - x, d[j + 1]! - y, d[j + 2]! - z], [vx, vy, vz] = [d[h]! - x, d[h + 1]! - y, d[h + 2]! - z]
    const p = Math.ceil(Math.sqrt(ux * ux + uy * uy + uz * uz) / step) || 1, q = Math.ceil(Math.sqrt(vx * vx + vy * vy + vz * vz) / step) || 1, each = Math.sqrt((uy * vz - uz * vy) ** 2 + (uz * vx - ux * vz) ** 2 + (ux * vy - uy * vx) ** 2) / 2 / (p * q)
    // In points all over it.
    for (let a = 0; a < p; a++) for (let b = 0; b < q; b++) {
      let e = (a + 0.5) / p, f = (b + 0.5) / q
      if (e + f > 1) (e = 1 - e), (f = 1 - f)
      const cx = Math.min(n[0] - 1, Math.floor((x + ux * e + vx * f - low[0]) / cell)), cy = Math.min(n[1] - 1, Math.floor((y + uy * e + vy * f - low[1]) / cell)), cz = Math.min(n[2] - 1, Math.floor((z + uz * e + vz * f - low[2]) / cell))
      much[(cz * n[1] + cy) * n[0] + cx]! += each
    }
  }
  const full = Uint8Array.from(much, (m) => +(m > FULL * cell * cell))
  return full.some(Boolean) ? { low, n, cell, full, mid: [0, 1, 2].map((k) => (low[k]! + high[k]!) / 2) as unknown as V3, r: Math.hypot(...half) } : null
}
/** One number for each square. */
const yard = (x: number, z: number): number => (Math.floor(x / YARD) + 512) * 1024 + Math.floor(z / YARD) + 512
const all = new WeakMap<World, { yards: Map<number, Soft[]>; next: number }>()
/** The lens learns them by and by, so many kinds with each look: all four hundred at once were a third of a second. */
const EACH = 3
export function learns(w: World): void {
  let it = all.get(w)
  if (!it) all.set(w, (it = { yards: new Map(), next: 0 }))
  for (let more = EACH; more > 0 && it.next < w.copies.length; it.next++) {
    const { prop, at, n } = w.copies[it.next]!
    if (prop.solid) continue
    more--
    const cells = cellsOf(prop)
    if (!cells) continue
    for (let i = 0; i < n * 15; i += 15) {
      // Twelve numbers of a frame, already sized, and three of its tint.
      const f = at.slice(i, i + 12), size = Math.hypot(f[6]!, f[7]!, f[8]!), { mid } = cells, o = [0, 1, 2].map((k) => f[k]! + f[3 + k]! * mid[0] + f[6 + k]! * mid[1] + f[9 + k]! * mid[2]) as unknown as V3, r = cells.r * size, soft: Soft = { o, r, f, size, cells }
      for (let x = Math.floor((o[0] - r - REACH) / YARD); x * YARD <= o[0] + r + REACH; x++) for (let z = Math.floor((o[2] - r - REACH) / YARD); z * YARD <= o[2] + r + REACH; z++) {
        const key = yard(x * YARD, z * YARD), own = it.yards.get(key)
        if (own) own.push(soft)
        else it.yards.set(key, [soft])
      }
    }
  }
}
/** How far one sees from a towards b, 0 to 1: as far as the first box of one of these that is full. Asked some hundred times in a look: plain numbers and no lists. */
export function throughSofts(w: World, [ax, ay, az]: V3, [bx, by, bz]: V3): number {
  const list = all.get(w)?.yards.get(yard((ax + bx) / 2, (az + bz) / 2))
  if (!list) return 1
  const dx = bx - ax, dy = by - ay, dz = bz - az, long2 = dx * dx + dy * dy + dz * dz || 1e-6
  let least = 1
  for (let i = 0; i < list.length; i++) {
    const { o, r, f, size, cells } = list[i]!, qx = o[0] - ax, qy = o[1] - ay, qz = o[2] - az, u = Math.max(0, Math.min(1, (qx * dx + qy * dy + qz * dz) / long2)), x = qx - dx * u, y = qy - dy * u, z = qz - dz * u
    if (x * x + y * y + z * z > r * r) continue
    // Both ends as the thing was drawn.
    const k = 1 / (size * size * cells.cell), ex = ax - f[0]!, ey = ay - f[1]!, ez = az - f[2]!, [nx, ny, nz] = cells.n, { low, cell, full } = cells
    const px = (ex * f[3]! + ey * f[4]! + ez * f[5]!) * k - low[0] / cell, py = (ex * f[6]! + ey * f[7]! + ez * f[8]!) * k - low[1] / cell, pz = (ex * f[9]! + ey * f[10]! + ez * f[11]!) * k - low[2] / cell
    const wx = (dx * f[3]! + dy * f[4]! + dz * f[5]!) * k, wy = (dx * f[6]! + dy * f[7]! + dz * f[8]!) * k, wz = (dx * f[9]! + dy * f[10]! + dz * f[11]!) * k
    let from = 0, to = least
    const a0 = -px / (wx || 1e-9), a1 = (nx - px) / (wx || 1e-9), b0 = -py / (wy || 1e-9), b1 = (ny - py) / (wy || 1e-9), c0 = -pz / (wz || 1e-9), c1 = (nz - pz) / (wz || 1e-9)
    from = Math.max(from, Math.min(a0, a1), Math.min(b0, b1), Math.min(c0, c1))
    to = Math.min(to, Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1))
    if (from >= to) continue
    const steps = Math.ceil(Math.sqrt(wx * wx + wy * wy + wz * wz) * (to - from) * 1.3), each = (to - from) / (steps + 1)
    for (let n = 0, t = from + each / 2; n <= steps; n++, t += each) {
      const cx = Math.min(nx - 1, Math.max(0, Math.floor(px + wx * t))), cy = Math.min(ny - 1, Math.max(0, Math.floor(py + wy * t))), cz = Math.min(nz - 1, Math.max(0, Math.floor(pz + wz * t)))
      if (full[(cz * ny + cy) * nx + cx]) { least = t; break }
    }
  }
  return least
}
/** And how near the lens stands to any of them, in metres, `most` at the most: of what lies between its two sides, and not of what it has behind it. */
export function gapToSofts(w: World, p: V3, him: V3, most: number): number {
  const a = Math.atan2(him[2] - p[2], him[0] - p[0])
  let least = most
  for (const [turn, up] of LOOKS) least = Math.min(least, throughSofts(w, p, [p[0] + Math.cos(a + turn) * most, p[1] + up * most, p[2] + Math.sin(a + turn) * most]) * most)
  return least
}
const LOOKS = [[0, 0], [0.35, 0.1], [-0.35, 0.1], [0.8, 0], [-0.8, 0], [0.5, 0.4], [-0.5, 0.4], [0, -0.3]] as const
