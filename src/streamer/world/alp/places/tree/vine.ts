import { cross, tube, type Sink } from '../../../../deadwatch/ending/mesh'
import { hash, hills, mix, rise } from '../../../land/noise'
import type { RGB } from '../../../types'
import { ALP } from '../../stuff'
import { skin } from '../yard/form'
import { add, axis, sub, topAt, unit, vineAt, LOW, type V3 } from './plan'
import { paint } from './trunk'
import { rings, type Net } from './wood'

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

const OLD: RGB = [0.43, 0.34, 0.27]
/** Where feet have gone. */
export const BARE: RGB = [0.66, 0.57, 0.45]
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

/** Its own leaves, in handfuls as those of the tree, only smaller, on the side where nobody goes; and where its flowers are. */
export function leafy(land: Land): { sprays: number[]; flowers: V3[] } {
  const sprays: number[] = [], flowers: V3[] = [], line = vineLine(land)
  for (let i = 5; i < line.length - 2; i++) for (let k = 0; k < 2; k++) {
    const n = hash(i, k, 31)
    if (n > 0.62) continue
    const { at, r } = line[i]!, o = axis(at[1] - axis(0)[1]), out = unit([at[0] - o[0], 0, at[2] - o[2]]), low = 0.15 + 0.75 * hash(i, k, 32), go = unit(add(add(out, [0, -1, 0], low), [hash(i, k, 33) - 0.5, 0.4 * hash(i, k, 34), hash(i, k, 35) - 0.5], 1.2)), from = add(add(at, out, r * 0.85), [0, -1, 0], r * 0.55 * low)
    sprays.push(...from, 0.6, ...go, 0.42 + 0.2 * hash(i, k, 36), 0, 0.5, n)
    if (n < 0.17 && i > 12) flowers.push(add(from, go, 0.35))
  }
  return { sprays, flowers }
}
/** A head of its flowers: long thin horns that bow out, cream, yellow where they are a day old, rose where they are still shut; the upper lip stands up and curls back, the lower one hangs, and what they have in them reaches far out. */
export function flower(s: Sink): void {
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4, d: V3 = unit([Math.cos(a), 0.15 + 0.75 * hash(i, 1), Math.sin(a)]), shut = i > 6, long = (shut ? 0.42 : 0.6) + 0.16 * hash(i, 2), c: RGB = shut ? [0.66, 0.36, 0.34] : i % 3 ? [0.74, 0.66, 0.46] : [0.72, 0.54, 0.2]
    const line = [0, 0.3, 0.6, 0.85, 1].map((u): V3 => add([d[0] * long * u, d[1] * long * u, d[2] * long * u], [0, -1, 0], 0.16 * u * u)), end = line[4]!, way = unit(sub(end, line[3]!)), x = unit(cross(way, [0, 1, 0])), y = cross(x, way)
    tube(s, rings(line, shut ? [0.018, 0.022, 0.03, 0.045, 0.012] : [0.018, 0.02, 0.024, 0.034, 0.05]).map((r, k) => ({ ...r, c: k < 2 ? [c[0] * 0.9, c[1] * 0.78, c[2] * 0.72] as RGB : c })), { c, stuff: ALP.petal, segs: 7, caps: shut })
    if (shut) continue
    // Each lip a strip that curls: how broad, how long, which way.
    for (const [wide, far, sign] of [[0.085, 0.3, 1], [0.04, 0.32, -1]] as const) {
      const at = (u: number, v: number): V3 => { const q = v * 2.1, r = far / 2.1, w = (u - 0.5) * 2 * wide * Math.sqrt(Math.max(0.04, 1 - (v * 1.06 - 0.45) ** 2 * 1.9)); return add(add(add(end, y, sign * (0.03 + r * Math.sin(q))), way, r * (1 - Math.cos(q)) * (sign > 0 ? -0.9 : 0.25) + 0.05 * Math.sin(v * 3)), x, w) }
      skin(s, 4, 6, at, { c: (_u, v) => [c[0] * (1 - 0.08 * v), c[1] * (1 - 0.12 * v), c[2] * (1 - 0.2 * v)], stuff: ALP.petal })
    }
    for (let k = -2; k <= 2; k++) { const tip = add(add(add(end, way, 0.26 + 0.05 * hash(i, k + 9)), x, k * 0.05), y, 0.05 + 0.03 * Math.cos(k)); tube(s, rings([end, add(add(end, sub(tip, end), 0.6), y, 0.02), tip], [0.006, 0.006, 0.006]), { c: [0.74, 0.7, 0.5], stuff: ALP.stalk, segs: 3, caps: false }); tube(s, rings([add(tip, x, -0.02), tip, add(tip, x, 0.02)], [0.006, 0.014, 0.006]), { c: [0.74, 0.52, 0.12], stuff: ALP.stalk, segs: 4 }) }
  }
}
