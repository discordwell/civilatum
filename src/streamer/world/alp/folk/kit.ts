import { add, cross, len, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { Shape, type Lump } from '../../cast/craft/clay'

/**
 * The skin of some lumps, asked before it is made: from a point outside along a direction, where does one come to it, and `off` metres before that. So a mouth, a whisker and a lid lie on a
 * face and neither in it nor before it, whatever is done to the face later.
 */
export function skinOf(lumps: readonly Lump[], soft: number): (from: V3, way: V3, off?: number) => V3 {
  const shape = new Shape(lumps, soft, () => 0)
  return (from, way, off = 0) => {
    const d = unit(way)
    let p = from
    for (let i = 0; i < 60; i++) {
      const far = shape.at(...p) - off
      if (far < 0.0008) break
      p = add(p, d, Math.min(0.2, far * 0.8))
      if (len(add(p, from, -1)) > 6) return from
    }
    return p
  }
}
/** Goes over from one number to another by itself, from picture to picture: how somebody holds himself. For the picture only: nothing of it is in `State`. */
export class Soft {
  private readonly own = new Map<string, number>()
  private last = -9
  private dt = 9
  static readonly all = new WeakMap<object, Soft>()
  static of(me: object, now: number): Soft {
    let one = Soft.all.get(me)
    if (!one) Soft.all.set(me, one = new Soft())
    if (now !== one.last) {
      // Whoever has not been drawn for a while simply begins anew.
      one.dt = now < one.last || now - one.last > 0.5 ? 9 : now - one.last
      one.last = now
    }
    return one
  }
  /** `k`: how many times a second it comes nearer to it by two thirds. */
  to(name: string, goal: number, k: number): number {
    const was = this.own.get(name) ?? goal, is = was + (goal - was) * (1 - Math.exp(-this.dt * k))
    this.own.set(name, is)
    return is
  }
  /** The same, but it swings past it and back: whatever hangs. `k` how stiff, `calm` how soon it is quiet. */
  swing(name: string, goal: number, k = 60, calm = 5): number {
    let x = this.own.get(name) ?? goal, v = this.own.get(`${name}'`) ?? 0
    if (this.dt > 1) [x, v] = [goal, 0]
    else for (let t = this.dt; t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); v += ((goal - x) * k - v * calm) * h; x += v * h }
    this.own.set(name, x)
    this.own.set(`${name}'`, v)
    return x
  }
}
/** Bones along a chain of points: each looks to the next one, with `up` as nearly up as it can be. */
export function chain(points: readonly V3[], up: V3 = [0, 1, 0]): Frame[] {
  return points.slice(0, -1).map((o, i) => framed(o, sub(points[i + 1]!, o), up))
}
/** A frame at `o` that looks along `x`. */
export function framed(o: V3, x: V3, up: V3 = [0, 1, 0]): Frame {
  const a = unit(x), z0 = cross(a, up), z = unit(len(z0) > 1e-3 ? z0 : cross(a, [0, 0.01, 1])), y = cross(z, a)
  return { o, x: a, y, z }
}
/** A circle, or an egg, as the outline of a `sheet`. */
export const round = (rx: number, ry: number, n = 22, dent = 0): readonly (readonly [number, number])[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * rx * (1 + dent * Math.sin(a)), Math.sin(a) * ry] as const })
