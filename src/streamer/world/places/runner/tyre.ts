import { add, hex, unit } from '../../../deadwatch/ending/mesh'
import { write } from '../../signs'
import { STUFF, type Frame, type RGB, type Sink, type V3 } from '../../types'
import { HALF, on, point, POINTS, rimAt } from './line'
import { patch, skin } from './skin'

// The bends are old tyres of a tractor, cut open and laid into the hill: one rides round on their inside.

const INNER = hex(0x33333f), RIB = hex(0x262632), TREAD = hex(0x3d3d48), LUG = hex(0x4a4a56), PAINT = hex(0xe9e4d4)
/** The section of one, from its rim over the shoulder and down its outside: metres to the outside, and above or below the rim. */
const SECTION: readonly (readonly [out: number, down: number])[] = [[0.24, 0.1], [0.5, 0.02], [0.72, -0.24], [0.8, -0.7], [0.72, -1.5], [0.4, -2.4], [-0.3, -3.15], [-1.4, -3.55]]
/** And before that its inside, from where the rug ends: parts of the way up to the rim. */
const INSIDE = [0, 0.3, 0.58, 0.8, 1] as const

const rib = (s: number, side: number, much: number, more = 0): V3[] => {
  const { yaw } = on(s), top = HALF + rimAt(s), rim = point(s, top * side)
  const outside: V3 = [Math.sin(yaw) * side, 0, Math.cos(yaw) * side]
  return [...INSIDE.map((k) => point(s, (HALF - 0.12 + (top - HALF + 0.12) * k) * side, 0.02)), ...SECTION.map(([out, down]): V3 => add(add(rim, outside, out + more), [0, 1, 0], down * (down < 0 ? 0.25 + 0.75 * much : 1)))]
}

/** From where to where each stands, and on which side of him who rides down: 1 on his right. */
export const TYRES: readonly { from: number; to: number; side: number }[] = (() => {
  const out: { from: number; to: number; side: number }[] = []
  POINTS.forEach((p, i) => {
    if (Math.abs(p.wall) < 0.3) return
    const last = out.at(-1), s = i / 2
    if (last && last.to === s - 0.5) last.to = s
    else out.push({ from: s, to: s, side: Math.sign(p.wall) })
  })
  return out
})()

export function tyres(s: Sink): void {
  for (const { from, to, side } of TYRES) {
    const n = Math.ceil((to - from) / 0.9), at = (i: number): number => from + ((to - from) * i) / n
    const ribs = Array.from({ length: n + 1 }, (_, i) => rib(at(i), side, Math.abs(on(at(i)).wall)))
    skin(s, ribs, (i, k): readonly [RGB, number] => [k < INSIDE.length - 1 ? (k === 1 || (i % 2 && k === 2) ? RIB : INNER) : TREAD, STUFF.matt], side)
    // Its lugs, slanting back from the shoulder down, each as thick as his arm.
    const step = 1.5
    for (let d = from + 1; d < to - 2.2; d += step) for (const [k0, k1, back] of [[6, 11, 1]] as const) {
      const lug = (e: number, more: number): V3[] => {
        const line: V3[] = []
        for (let k = k0; k <= k1; k++) line.push(rib(d + e + (k - k0) * 0.3 * back, side, Math.abs(on(d).wall), more)[k]!)
        return line
      }
      const [a, b, c, f] = [lug(0, 0), lug(0.06, 0.26), lug(0.56, 0.26), lug(0.62, 0)]
      skin(s, [a, b, c, f], () => [LUG, STUFF.matt], side)
      for (const l of [[a, b, c, f]]) for (const k of [0, l[0]!.length - 1]) {
        const w: V3 = k ? [0, -1, 0] : [0, 1, 0]
        patch(s, l.map((q) => q[k]!), [w, w, w, w], LUG, STUFF.matt)
      }
    }
    // Both ends are sawn through: one sees how thick it is.
    for (const [d, i] of [[from, 0], [to, n]] as const) {
      const r = ribs[i]!, { yaw } = on(d), way = i ? 1 : -1, w: V3 = [Math.cos(yaw) * way, 0, -Math.sin(yaw) * way], m = INSIDE.length - 1
      for (let k = 0; k < m; k++) patch(s, [r[m - k]!, r[m - k - 1]!, r[Math.min(r.length - 1, m + k + 2)]!, r[Math.min(r.length - 1, m + k + 1)]!], [w, w, w, w], RIB, STUFF.matt)
    }
  }
}

/** What stands on every tyre: which way round it wants to go. */
export function words(s: Sink): void {
  const text = 'ROTATION >>>'
  for (const { from, to, side } of TYRES) for (let start = from + 9; start < to - 14 && rimAt(from) > 1; start += 21) for (const [i, letter] of [...text].entries()) {
    if (letter === ' ') continue
    // Read from the inside: along the way he rides where the wall is on his left, against it on his right, so there it begins further on.
    const d = side < 0 ? start + i * 0.95 : start + (text.length - i) * 0.95, u = side * (HALF + 0.78)
    const a = point(d, u - side * 0.2), b = point(d, u + side * 0.2), { yaw } = on(d), way = side < 0 ? 1 : -1
    const x: V3 = [Math.cos(yaw) * way, 0, -Math.sin(yaw) * way], y = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
    const f: Frame = { o: add(point(d, u), z, 0.06), x, y, z }
    write(s, f, side > 0 && letter === '>' ? '<' : letter, { high: 0.82, colour: PAINT, fat: 1.1, middle: true, seed: 5 + i })
  }
}
