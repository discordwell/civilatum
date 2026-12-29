import { box, hex, rod, turned } from '../../../deadwatch/ending/mesh'
import type { Site, V3 } from '../../types'

const RAMP: readonly V3[] = [[-25, 40, -19], [-25, 40.3, -13], [-27, 42, -6], [-28, 43.3, 1.5], [-27, 45, 9], [-23, 46.4, 15], [-17, 47.3, 18], [-11, 47.3, 18],
  [-5.9, 47.2, 17.5]]

const planks = [0xe89a4c, 0xd98740, 0xf0ab5c].map(hex)

/** From the terrace over the rim of the basket to the foot of the climb. */
export function* gate(site: Site): Generator<void, void, void> {
  const line = smooth(RAMP, 1)
  site.way({ id: 'gate', points: line })
  site.spot('gate', -28, 1.5, (-87 * Math.PI) / 180, 43.3)
  site.draw((s) => {
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [line[k - 1]!, line[k]!]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const [yaw, nose] = [Math.atan2(a[2] - b[2], b[0] - a[0]), Math.asin((b[1] - a[1]) / long)]
      const f = turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.12, (a[2] + b[2]) / 2], yaw, 0, nose)
      box(s, f, [long / 2 + 0.06, 0.12, 2], planks[k % 3]!)
      if (k % 6 === 0 && a[1] > 41.5) rod(s, [a[0], 39.5, a[2]], [a[0], a[1] - 0.2, a[2]], 0.3, hex(0x8f4a34), 0, 6)
    }
  }, { solid: true, floor: 'wood', seen: 500 })
  yield
}

/** A soft line through points, about `step` metres apart. */
export function smooth(p: readonly V3[], step: number): V3[] {
  const get = (i: number): V3 => p[Math.max(0, Math.min(p.length - 1, i))]!
  const out: V3[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t * t
        + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t * t * t)) as unknown as V3)
    }
  }
  out.push(p.at(-1)!)
  return out
}
