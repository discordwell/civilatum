// Closed rings on a lathe, a curved patch, or a piece of thread. Each point is in
// the frame of one bone. The last four numbers travel with it as the cloth bends.
import { add, cross, mul, sub, unit, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import type { Model } from '../hero/bones'

export const cloth = {
  Face: 1, Coat: 2, Wool: 3, Ear: 4, Paw: 5, Cord: 6, Brow: 7, Thread: 8, Nose: 9, Glass: 10,
  Hat: 11, Tape: 12, Badge: 13, Mouth: 14, Tooth: 15, Tongue: 16, Whisker: 17, Seam: 18,
  Cheese: 19, Wax: 20, Crumb: 21, Hem: 22, Finger: 23, Stitch: 24, Collar: 25, Patch: 26, Lid: 27,
}
export const names = Object.entries(cloth).map(([name, k]) => `const int ${name}=${k};`).join('\n')
export const tau = Math.PI * 2
const cos = Math.cos, sin = Math.sin
export type Point = (a: number, t: number) => V3
type Attr = (a: number, t: number) => readonly number[]
type Range = { start: number; n: number }

export class Sculpt {
  p: Float32Array
  ix: Uint32Array
  count = 0
  used = 0
  parts = {} as Record<Model, Range>
  /** What lies before the rest of him, if it is on this side: ears and paws. For what one sees of him through things (skin.ts). */
  fronts: Range[] = []
  /** His whiskers, before everything else: they are as thin as a pixel and drawn like his down, over what is there already. */
  whiskers: Range = { start: 0, n: 0 }
  constructor(readonly level: number) {
    const room = [14000, 36000, 100000][level]!
    this.p = new Float32Array(room * 12)
    this.ix = new Uint32Array(room * 6)
  }

  part(which: Model, start: number) {
    this.parts[which] = { start, n: this.count - start }
  }

  front(start: number) {
    this.fronts.push({ start, n: this.count - start })
  }

  patch(b: number, k: number, w: number, h: number, point: Point, attr?: Attr, flip = false, normal?: Point) {
    const p = this.p, ix = this.ix, row = (w + 1) * 12, first = this.used, from = this.count
    if (first + row * (h + 1) > p.length) throw new Error('out of cloth')
    for (let i = 0; i <= h; i++) {
      const v = i / h
      for (let j = 0; j <= w; j++) {
        const u = j / w, at = this.used, l = at / 12
        const q = point(u, v)
        const n = normal ? normal(u, v) : WORLD.o
        const a = attr?.(u, v)
        p[at] = q[0]
        p[at + 1] = q[1]
        p[at + 2] = q[2]
        p[at + 3] = n[0]
        p[at + 4] = n[1]
        p[at + 5] = n[2]
        p[at + 6] = b
        p[at + 7] = k
        p[at + 8] = a?.[0] ?? u
        p[at + 9] = a?.[1] ?? v
        p[at + 10] = a?.[2] ?? 0
        p[at + 11] = a?.[3] ?? 0
        this.used += 12
        if (i > 0 && j > 0) {
          ix[this.count++] = l - w - 2
          ix[this.count++] = l - w - 1
          ix[this.count++] = l
          ix[this.count++] = l - w - 2
          ix[this.count++] = l
          ix[this.count++] = l - 1
        }
      }
    }
    if (!normal) this.slopes(first, w, h, k, point, flip)
    this.outward(from)
  }

  /** Seen through things he is drawn without the far half of anything (paint.ts `he`): every triangle runs the way round its normals say. */
  private outward(from: number) {
    const p = this.p, ix = this.ix
    let sum = 0
    for (let i = from; i < this.count; i += 3) {
      const a = ix[i]! * 12, b = ix[i + 1]! * 12, c = ix[i + 2]! * 12
      const x = p[b]! - p[a]!, y = p[b + 1]! - p[a + 1]!, z = p[b + 2]! - p[a + 2]!
      const u = p[c]! - p[a]!, v = p[c + 1]! - p[a + 1]!, t = p[c + 2]! - p[a + 2]!
      sum += (y * t - z * v) * p[a + 3]! + (z * u - x * t) * p[a + 4]! + (x * v - y * u) * p[a + 5]!
    }
    // Sleeves and the tail have no length before the shader gives them one: nothing to weigh, and they are right.
    if (sum < -1e-9) for (let i = from; i < this.count; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1]!, ix[i]!]
  }

  private slopes(first: number, w: number, h: number, k: number, point: Point, flip: boolean) {
    const p = this.p, row = (w + 1) * 12
    // Central differences. At the poles the meridian needs a point a hair from the tip.
    for (let i = 0, at = first; i <= h; i++) for (let j = 0; j <= w; j++, at += 12) {
      const a = j === 0 ? at + (w - 1) * 12 : at - 12
      const r = j === w ? at - (w - 1) * 12 : at + 12
      const s = i ? at - row : at, t = i < h ? at + row : at
      const x = p[r]! - p[a]!, y = p[r + 1]! - p[a + 1]!, z = p[r + 2]! - p[a + 2]!
      const u = p[t]! - p[s]!, v = p[t + 1]! - p[s + 1]!, l = p[t + 2]! - p[s + 2]!
      const nx = y * l - z * v, ny = z * u - x * l, nz = x * v - y * u
      const size = Math.sqrt(nx * nx + ny * ny + nz * nz)
      const inv = (flip ? -1 : 1) / (size || 1)
      if (size < 1e-10 || (k === cloth.Badge || k === cloth.Tape || k === cloth.Hem) && (!j || j === w)) {
        const d = 0.0002, f = j / w, g = i === 0 ? d : i === h ? 1 - d : i / h
        const dx = sub(point(f + d, g), point(f - d, g))
        const dy = sub(point(f, g + d), point(f, g - d))
        p.set(unit(flip ? cross(dy, dx) : cross(dx, dy)), at + 3)
      } else {
        p[at + 3] = nx * inv
        p[at + 4] = ny * inv
        p[at + 5] = nz * inv
      }
    }
  }

  ball(b: number, k: number, w: number, o: V3, r: V3, warp?: (p: V3) => V3, attr?: Attr) {
    this.patch(b, k, w, Math.ceil(w / 2), (u, v) => {
      const y = -cos(v * Math.PI), t = sin(v * Math.PI)
      const p: V3 = [o[0] + r[0] * cos(tau * u) * t, o[1] + r[1] * y, o[2] + r[2] * sin(tau * u) * t]
      return warp ? warp(p) : p
    }, attr, true)
  }

  line(b: number, k: number, w: number, h: number, path: (v: number) => V3, r: (v: number) => number,
    guide = WORLD.x, attr?: Attr) {
    const n = (u: number, v: number) => {
      const d = unit(sub(path(v + 0.0001), path(v - 0.0001)))
      const x = unit(cross(d, guide))
      return add(mul(x, cos(u * tau)), cross(x, d), sin(u * tau))
    }
    this.patch(b, k, w, h, (u, v) => add(path(v), n(u, v), r(v)), attr, false, n)
  }
}
