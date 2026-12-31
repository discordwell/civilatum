import { cross, mix3, tube, type Ring, type Sink } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { RGB } from '../../../types'
import { TWIG } from '../../flora/leaves'
import { ALP } from '../../stuff'
import { STIFF, type Grown } from './grow'
import { add, axis, clamp, dot, girth, sub, unit, type V3 } from './plan'

// The wood of the tree: its trunk, and the branches as thick as an arm and thicker, which stand still; and the net of the twigs, which move with their leaves (draw/alp/crown.ts).

const BARK: RGB = [0.36, 0.31, 0.27]

/** Rings along points, turned with them. */
export function rings(points: readonly V3[], r: readonly number[], first: V3 = [0, 0, 1]): Ring[] {
  let x = first
  return points.map((o, i) => {
    const t = unit(sub(points[Math.min(i + 1, points.length - 1)]!, points[Math.max(i - 1, 0)]!))
    x = unit(add(x, t, -dot(x, t)))
    return { o, x, z: cross(x, t), rx: r[i]!, rz: r[i]! }
  })
}

/** The branches that stand still. */
export function limbs(s: Sink, { nodes, chains }: Grown): void {
  for (const c of chains) {
    const n = c.findIndex((i, k) => k > 0 && nodes[i]!.r <= STIFF), stiff = n < 0 ? c : c.slice(0, n + 1)
    if (nodes[stiff.at(-1)!]!.r > STIFF ? stiff.length < 2 : n < 2) continue
    const r = stiff.map((i, k) => (k ? nodes[i]!.r : Math.min(nodes[i]!.r, nodes[stiff[1]!]!.r * 1.3))), at = stiff.map((i) => nodes[i]!.at)
    tube(s, rings(at, r), { c: BARK, stuff: ALP.bark, segs: r[1]! > 1 ? 14 : r[1]! > 0.5 ? 10 : 7, caps: false, wave: (a, i) => 0.09 * hills(a * 2 + at[i]![0], i * 0.7 + at[i]![2], 4) })
  }
}
export function trunk(s: Sink): void {
  const hs = Array.from({ length: 24 }, (_, i) => i - 2)
  tube(s, rings(hs.map(axis), hs.map(girth)), { c: BARK, stuff: ALP.bark, segs: 22, wave: (a, i) => 0.05 * Math.sin(a * 5 + i * 0.3) })
}

/** The net of the twigs: three corners round each of their nodes, four where they are thicker. */
export function twigs({ nodes, chains }: Grown): { corners: Float32Array; order: Uint32Array } {
  const corners: number[] = [], order: number[] = []
  for (const c of chains) {
    const from = c.findIndex((i, k) => (k + 1 < c.length ? nodes[c[k + 1]!]! : nodes[i]!).r <= STIFF)
    if (from < 0 || from > c.length - 2) continue
    const own = c.slice(from), sides = nodes[own[1]!]!.r > 0.12 ? 5 : 3
    let x: V3 = [0.3, 0.2, 1]
    own.forEach((i, k) => {
      const { at, limp, gives } = nodes[i]!, t = unit(sub(nodes[own[Math.min(k + 1, own.length - 1)]!]!.at, nodes[own[Math.max(k - 1, 0)]!]!.at))
      x = unit(add(x, t, -dot(x, t)))
      const z = cross(x, t), r = k ? nodes[i]!.r : Math.min(nodes[i]!.r, nodes[own[1]!]!.r * 1.2), base = corners.length / TWIG
      for (let q = 0; q < sides; q++) {
        const a = (q / sides) * Math.PI * 2, n = mix3([0, 0, 0], add([x[0] * Math.cos(a), x[1] * Math.cos(a), x[2] * Math.cos(a)], z, Math.sin(a)), 1)
        corners.push(at[0] + n[0] * r, at[1] + n[1] * r, at[2] + n[2] * r, ...n, limp, gives)
        if (!k) continue
        const p = (q + 1) % sides
        order.push(base - sides + q, base - sides + p, base + p, base - sides + q, base + p, base + q)
      }
    })
  }
  return { corners: Float32Array.from(corners), order: Uint32Array.from(order) }
}
export { clamp }
