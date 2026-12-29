import { add, along, atIn, hex, tube, type V3 } from '../../../deadwatch/ending/mesh'
import { line } from '../../../roll/props/kit'
import type { Site } from '../../types'
import { canopyFrame, poleFrames, POLES, WIRES } from './desert'
import { HIGH } from './ground'
import { KENNEL_AT } from './home'

// The lead that goes out of the empty kennel: over the sand, over the road, up the filling station and along the wires. One
// wonders what it is a lead for.

const red = hex(0xef273a)
const GROUND: readonly (readonly [number, number])[] = [[-227.4, -120.4], [-223, -124.6], [-219.6, -123.4], [-216, -127], [-213.4, -131.5], [-208.2, -132], [-206.6, -128.6],
  [-203.4, -128.8], [-203, -133], [-199.8, -137.4], [-194.6, -138.6], [-190.6, -142.2], [-186.2, -146.6], [-183.4, -149.4], [-181.4, -152.6]]

export function theLead(site: Site): void {
  const start = atIn(KENNEL_AT, [1.5, 0.3, 0])
  const up = atIn(canopyFrame, [9.13, 6.3, 0.4]), over = atIn(canopyFrame, [9, 7.08, 0.5]), roof = atIn(canopyFrame, [7.4, 7.09, 1.9]), loop = atIn(canopyFrame, [6.6, 7.09, 0.6]),
    out = atIn(canopyFrame, [8.8, 7.09, 0.9])
  const lying = GROUND.map(([x, z]): V3 => [x, (site.land(x, z) || HIGH) + 0.09, z])
  const hang = add(up, [-0.4, -3, 0.2])
  // It goes along beside each wire, and lets itself hang from it.
  const airs = WIRES.flatMap((w, i) => w.filter((_, k) => k % 2 === 0 || k === w.length - 1).map((p, k): V3 => add(p, [0.1, -0.16 - 0.34 * Math.abs(Math.sin(k * 1.3 + i)), 0.1])))
  const end = atIn(poleFrames[2]!, [0.2, 0, -0.3])
  const points = smooth([start, ...lying, hang, up, over, loop, roof, out, ...airs, [end[0], POLES[2]![1] + 0.12, end[2]]])
  site.draw((s) => {
    for (let i = 0; i < points.length - 1; i += 24) tube(s, along(points.slice(i, i + 25), () => 0.055), { c: red, segs: 5, caps: false })
    // The handle lies by the kennel's bowl.
    for (let i = 0; i < 9; i++) {
      const p = (k: number): V3 => atIn(KENNEL_AT, [1.5 + Math.cos((k / 9) * 6.283) * 0.34 - 0.3, 0.12, 0.2 + Math.sin((k / 9) * 6.283) * 0.24])
      line(s, KENNEL_AT, local(p(i)), local(p(i + 1)), 0.05, red, 5)
    }
  }, { seen: 260 })
}
const local = (p: V3): V3 => {
  const d: V3 = [p[0] - KENNEL_AT.o[0], p[1] - KENNEL_AT.o[1], p[2] - KENNEL_AT.o[2]]
  const dot = (a: V3): number => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]
  return [dot(KENNEL_AT.x), dot(KENNEL_AT.y), dot(KENNEL_AT.z)]
}
function smooth(p: readonly V3[]): V3[] {
  const out: V3[] = []
  const get = (i: number): V3 => p[Math.max(0, Math.min(p.length - 1, i))]!
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 4; k++) {
    const [a, b, c, d, t] = [get(i - 1), get(i), get(i + 1), get(i + 2), k / 4]
    out.push([0, 1, 2].map((j) => b[j]! + 0.5 * t * (c[j]! - a[j]! + t * (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]! + t * (3 * (b[j]! - c[j]!) + d[j]! - a[j]!)))) as unknown as V3)
  }
  out.push(p.at(-1)!)
  return out
}
