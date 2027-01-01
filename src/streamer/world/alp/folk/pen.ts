import { add, atIn, cross, mul, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { coloursOf, type Figure } from '../../cast/craft/figure'
import type { Herd, RGB } from '../../types'

/** Many of one figure at once, as the painter takes them (`Actor.herds`): put them in anew for every picture. */
export class Pen {
  at = new Float32Array(0)
  own = new Float32Array(0)
  n = 0
  readonly herd: Herd
  private readonly bones: readonly { name: string; j: V3 }[]
  constructor(it: Figure, paints?: Partial<Record<string, RGB>>) {
    this.bones = it.names.map((name) => ({ name, j: it.bones[name]! }))
    const colours = paints && it.colours.map((c, i) => paints[c] ?? coloursOf(it)[i])
    this.herd = { it, at: this.at, own: this.own, n: 0, ...(colours && { mien: { paints: colours } }) }
  }
  /** `turns`: for each bone how far it has turned about the way he looks (a wing), or its whole frame. */
  put(f: Frame, turns: (name: string) => number | Frame, seed: number, shut = 0): void {
    const size = this.bones.length * 12, i = this.n * size
    if (this.at.length < i + size) {
      const more = new Float32Array(Math.max(size * 8, this.at.length * 2)), own = new Float32Array((more.length / size) * 4)
      more.set(this.at)
      own.set(this.own)
      ;[this.at, this.own] = [more, own]
    }
    let k = i
    for (const { name, j } of this.bones) {
      const t = turns(name), g = typeof t === 'number' ? rolled({ ...f, o: atIn(f, j) }, t) : t
      for (const v of [g.o, g.x, g.y, g.z]) { this.at[k++] = v[0]; this.at[k++] = v[1]; this.at[k++] = v[2] }
    }
    this.own.set([seed, 0, 0, shut], this.n++ * 4)
  }
  done(): Herd { return Object.assign(this.herd, { at: this.at, own: this.own, n: this.n }) }
}
/** Turned about the way it looks. */
export const rolled = (f: Frame, by: number): Frame => {
  if (!by) return f
  const c = Math.cos(by), s = Math.sin(by)
  return { o: f.o, x: f.x, y: add(mul(f.y, c), f.z, s), z: add(mul(f.z, c), f.y, -s) }
}
export const looking = (o: V3, x: V3, up: V3 = [0, 1, 0]): Frame => { const a = unit(x), z = unit(cross(a, up)), y = cross(z, a); return { o, x: a, y, z } }
export const sizedBy = (f: Frame, k: number | V3): Frame => { const [a, b, c] = typeof k === 'number' ? [k, k, k] : k; return { o: f.o, x: mul(f.x, a), y: mul(f.y, b), z: mul(f.z, c) } }
/** Not there. */
export const HIDDEN: Frame = { o: [0, -1e4, 0], x: [1e-4, 0, 0], y: [0, 1e-4, 0], z: [0, 0, 1e-4] }
