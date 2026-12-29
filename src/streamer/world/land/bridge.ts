import { box, hex, turned, type Sink } from '../../deadwatch/ending/mesh'
import type { Line } from './roads'

const planks = [0xe89a4c, 0xd98740, 0xf0ab5c, 0xe08f45].map(hex)
const beam = hex(0x8f4a34)

/** Where a road goes over water: planks across it, a beam under each edge, posts down into the water. */
export function deck(s: Sink, { at, over, half }: Line): void {
  for (let k = 1; k < at.length; k++) {
    // One step of planks lies on the bank at either end.
    if (!over[k] && !over[k - 1]) continue
    const [a, b] = [at[k - 1], at[k]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const [yaw, nose] = [Math.atan2(a[2] - b[2], b[0] - a[0]), Math.asin((b[1] - a[1]) / long)]
    for (let i = 0; i < 2; i++) {
      const u = (i + 0.5) / 2
      const f = turned([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.1, a[2] + (b[2] - a[2]) * u], yaw, 0, nose)
      box(s, f, [long / 4 - 0.025, 0.1, half + (k + i) % 3 * 0.06], planks[(k * 2 + i) % 4])
    }
    for (const side of [-1, 1]) {
      const f = turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.42, (a[2] + b[2]) / 2], yaw, 0, nose)
      const o = f.o.map((v, i) => v + f.z[i] * side * (half - 0.5)) as unknown as typeof f.o
      box(s, { ...f, o }, [long / 2, 0.22, 0.2], beam)
      if (k % 4 === 0) box(s, turned([o[0], o[1] - 2.4, o[2]], yaw), [0.24, 2.4, 0.24], beam)
    }
  }
}
