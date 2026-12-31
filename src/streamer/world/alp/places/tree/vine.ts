import { cross, type Sink } from '../../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../../land/noise'
import type { RGB } from '../../../types'
import { add, axis, clamp, dot, sub, topAt, unit, vineAt, LOW, type V3 } from './plan'
import { paint } from './trunk'
import type { Net } from './wood'

// The honeysuckle round the trunk: how it creeps up to it through the grass, winds up, and ends on the low limb. Its back is worn bare by whoever has gone up there before him: marten, dormouse, cat.

type Land = (x: number, z: number) => number
/** So many metres it lies in the grass before it goes up. */
const CREEPS = 12
/** Its middle and how thick it is, from where it comes out of the ground to its end, a point every so many metres. */
export function vineLine(land: Land): { at: V3; r: number }[] {
  const { at: a, r } = vineAt(0), b = vineAt(0.012).at, go = unit([a[0] - b[0], 0, a[2] - b[2]]), out: { at: V3; r: number }[] = []
  for (let d = CREEPS; d > 0.3; d -= 1.1) {
    // It comes in from the side of the path, and its end lies deep in the ground.
    const x = a[0] + go[0] * d - go[2] * d * d * 0.02, z = a[2] + go[2] * d + go[0] * d * d * 0.02, u = d / CREEPS
    out.push({ at: [x, mix(a[1], land(x, z) - r * (0.45 + 0.75 * u * u), rise(0, 0.55, u)), z], r: r * (1.12 - 0.1 * u) })
  }
  const n = 74
  for (let i = 0; i <= n; i++) out.push(vineAt(i / n))
  // And over onto the limb, where it ends in it.
  const end = topAt(LOW, 6.4), from = out.at(-1)!
  for (const u of [0.35, 0.7, 1]) out.push({ at: add(add(from.at, sub(end, from.at), u), [0, 1, 0], -0.55 * u), r: from.r * (1 - 0.3 * u) })
  return out
}
/** What he rolls on: the line of its back. */
export const backOf = (land: Land): V3[] => vineLine(land).map(({ at, r }) => [at[0], at[1] + r, at[2]])

const OLD: RGB = [0.43, 0.34, 0.27], BARE: RGB = [0.66, 0.57, 0.45]
export function vine(net: Net, land: Land): void {
  const line = vineLine(land), of = (k: number) => (at: V3, n: V3, i: number): RGB => {
    const p = paint(at[0], at[1], at[2], n, 1, land(at[0], at[2])), u = 0.45 + 0.3 * hills(i * 0.6, k, 6)
    return [p[0] * (1 - u) + OLD[0] * k * u, p[1] * (1 - u) + OLD[1] * k * u, p[2] * (1 - u) + OLD[2] * k * u]
  }
  // Three strands that have grown together; its bark hangs down in strips.
  net.tube(line.map((p) => ({ ...p, age: 0.6 })), { sides: 16, wave: (a, i) => 0.1 * Math.sin(a * 3 + i * 0.42) + 0.05 * Math.sin(a * 7 - i * 0.9) - 0.06, paint: of(1) }, [0, 1, 0])
  // A thin one goes round the thick one, the other way, and never over its back, where one goes.
  const thin = line.flatMap(({ at, r }, i): { at: V3; r: number; age: number }[] => {
    if (i < 6 || i > line.length - 6) return []
    const a = i * 0.36, o = axis(at[1] - axis(0)[1]), x = unit(sub(at, [o[0], at[1], o[2]]))
    return [{ at: add(add(at, x, r * (0.55 + 0.5 * Math.cos(a))), [0, 1, 0], -r * (0.35 + 0.5 * Math.abs(Math.sin(a)))), r: 0.2 + 0.05 * Math.sin(i), age: 0.4 }]
  })
  net.tube(thin, { sides: 7, paint: of(0.85) }, [0, 1, 0])
}

/** A way along the top of something round, `wide` metres to each side, a little hollow in its middle; `along` its points and how far to each side of it one can still stand there. For what is drawn (worn bare) and for what he stands on. */
export function worn(s: Sink, points: readonly V3[], half: (i: number) => number, lift: number, c: RGB, stuff: number): void {
  const rows = points.map((p, i): V3[] => {
    const t = sub(points[Math.min(i + 1, points.length - 1)]!, points[Math.max(i - 1, 0)]!), side = unit(cross(t, [0, 1, 0])), w = half(i)
    return [-1, -0.45, 0.45, 1].map((k) => add(add(p, side, k * w), [0, 1, 0], lift - (Math.abs(k) === 1 ? w * 0.16 : 0)))
  })
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < 3; k++) {
    const [a, b, d, e] = [rows[i - 1]![k]!, rows[i]![k]!, rows[i]![k + 1]!, rows[i - 1]![k + 1]!], n = unit(cross(sub(e, a), sub(b, a)))
    s.quad(a, b, d, e, n[1] < 0 ? [-n[0], -n[1], -n[2]] : n, c, stuff)
  }
}
export { BARE, clamp, dot }
