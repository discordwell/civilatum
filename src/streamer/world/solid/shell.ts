import { FLOATS } from '../../deadwatch/ending/mesh'
import type { Floor, Frame, Sink } from '../types'
import { floorNo } from './floors'

/** All that is solid and stands still, as triangles: nine numbers each, a floor, and whether one can stand on it. */
export class Shell {
  tri = new Float32Array(9 << 12)
  floor = new Uint8Array(1 << 12)
  /** 1: its painted side looks up, so it is ground. */
  top = new Uint8Array(1 << 12)
  /** 1: its painted side is the one from which its corners go round to the right. */
  turned = new Uint8Array(1 << 12)
  /** 1: the eye looks through it. */
  airy = new Uint8Array(1 << 12)
  /** What it is made of: the tenth number of its first corner (STUFF, ALP). For whoever wants to hear it. */
  stuff = new Uint8Array(1 << 12)
  n = 0

  /** Takes over the triangles a Sink has, from its number `from` on; set down in a frame whose axes carry its size. */
  add(s: Pick<Sink, 'data' | 'n'>, floor: Floor, f?: Frame, from = 0, airy = false): void {
    const more = Math.floor((s.n - from) / (3 * FLOATS))
    this.room(more)
    const no = floorNo(floor)
    const d = s.data
    const t = this.tri
    const fo = f?.o, fx = f?.x, fy = f?.y, fz = f?.z
    for (let k = 0; k < more; k++) {
      const o = this.n * 9
      let nx = 0, ny = 0, nz = 0
      for (let c = 0; c < 3; c++) {
        const i = from + (k * 3 + c) * FLOATS, p = o + c * 3, x = d[i]!, y = d[i + 1]!, z = d[i + 2]!
        nx += d[i + 3]!
        ny += d[i + 4]!
        nz += d[i + 5]!
        if (fo && fx && fy && fz) {
          t[p] = fo[0] + fx[0] * x + fy[0] * y + fz[0] * z
          t[p + 1] = fo[1] + fx[1] * x + fy[1] * y + fz[1] * z
          t[p + 2] = fo[2] + fx[2] * x + fy[2] * y + fz[2] * z
        } else {
          t[p] = x
          t[p + 1] = y
          t[p + 2] = z
        }
      }
      // The way out, by the painted side; its own way up by the corners.
      const ax = t[o + 3]! - t[o]!, ay = t[o + 4]! - t[o + 1]!, az = t[o + 5]! - t[o + 2]!, bx = t[o + 6]! - t[o]!, by = t[o + 7]! - t[o + 1]!, bz = t[o + 8]! - t[o + 2]!
      const gx = ay * bz - az * by, gy = az * bx - ax * bz, gz = ax * by - ay * bx
      const l = Math.sqrt(gx * gx + gy * gy + gz * gz)
      if (l < 1e-7) continue
      const out = fx && fy && fz ? gx * (fx[0] * nx + fy[0] * ny + fz[0] * nz) + gy * (fx[1] * nx + fy[1] * ny + fz[1] * nz) + gz * (fx[2] * nx + fy[2] * ny + fz[2] * nz) : gx * nx + gy * ny + gz * nz
      this.floor[this.n] = no
      this.top[this.n] = (out < 0 ? -gy : gy) / l > 0.05 ? 1 : 0
      this.turned[this.n] = out < 0 ? 1 : 0
      this.airy[this.n] = airy ? 1 : 0
      this.stuff[this.n] = d[from + k * 3 * FLOATS + 9]!
      this.n++
    }
  }

  /** Nothing comes any more: only as much room as it takes. */
  closed(): void {
    this.tri = this.tri.slice(0, this.n * 9)
    for (const k of ['floor', 'top', 'turned', 'airy', 'stuff'] as const) this[k] = this[k].slice(0, this.n)
  }

  private room(more: number): void {
    const need = this.n + more
    if (need <= this.floor.length) return
    const size = Math.max(need, this.floor.length * 2)
    const grow = <A extends Float32Array | Uint8Array>(was: A, now: A): A => (now.set(was), now)
    this.tri = grow(this.tri, new Float32Array(size * 9))
    this.floor = grow(this.floor, new Uint8Array(size))
    this.top = grow(this.top, new Uint8Array(size))
    this.turned = grow(this.turned, new Uint8Array(size))
    this.airy = grow(this.airy, new Uint8Array(size))
    this.stuff = grow(this.stuff, new Uint8Array(size))
  }
}
