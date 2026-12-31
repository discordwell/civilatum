import { cross, tube, type Sink } from '../../../../deadwatch/ending/mesh'
import { hash, hills, mix, rise } from '../../../land/noise'
import type { RGB } from '../../../types'
import { ALP } from '../../stuff'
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
/** A head of its flowers: long horns, cream, yellow where they are a day old, rose where they are still shut; and what they have in them hangs out. */
export function flower(s: Sink): void {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, up = 0.25 + 0.6 * hash(i, 1), d: V3 = unit([Math.cos(a), up, Math.sin(a)]), shut = i > 6, long = shut ? 0.5 : 0.75 + 0.2 * hash(i, 2), c: RGB = shut ? [0.78, 0.52, 0.5] : i % 3 ? [0.8, 0.76, 0.6] : [0.78, 0.64, 0.3]
    const line = [0, 0.4, 0.75, 1].map((u): V3 => add([d[0] * long * u, d[1] * long * u, d[2] * long * u], [0, -1, 0], 0.12 * u * u))
    tube(s, rings(line, shut ? [0.03, 0.04, 0.07, 0.03] : [0.03, 0.04, 0.05, 0.1]), { c, stuff: ALP.petal, segs: 6, caps: shut })
    if (shut) continue
    // Four of its lips stand up together, the fifth hangs.
    const end = line[3]!, x = unit(cross(d, [0, 1, 0])), y = cross(x, d)
    for (const [w, h, back] of [[0.2, 0.3, 0.05], [0.07, -0.34, -0.12]] as const) s.quad(add(end, x, -w * 0.5), add(end, x, w * 0.5), add(add(add(end, y, h), d, -back), x, w), add(add(add(end, y, h), d, -back), x, -w), d, c, ALP.petal)
    for (let k = -1; k <= 1; k++) tube(s, rings([end, add(add(add(end, d, 0.28), x, k * 0.08), y, 0.05)], [0.01, 0.014]), { c: [0.82, 0.68, 0.26], stuff: ALP.stalk, segs: 3 })
  }
}
