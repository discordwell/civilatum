import { hills, mix, rise } from '../../land/noise'
import type { Place, Road } from '../../types'

/** The height of the bare mountain: 48 m, and the wastebasket's 27 on its top. Three shoulders, each a third of the way round on. */
function cone(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const a = Math.atan2(z, x)
  const rough = hills(x / 13, z / 13, 41) * 2.2 + hills(x / 5, z / 5, 42) * 0.7
  const up = 1 - rise(15, 80, r + rough + 5 * Math.cos(3 * a + 0.5))
  return 7 + 41 * up ** 1.15 + rough * (1 - rise(0, 18, Math.abs(r - 45))) * 0.8
}

/** Three ways up, each half way round: they begin at the road round the foot. */
const way = (i: number): Road => ({
  id: `up-${i + 1}`, wide: 6, steep: 13.5, paint: { floor: 'card', tint: [0.93, 0.72, 0.42] },
  points: Array.from({ length: 13 }, (_, k) => {
    const u = k / 12
    const a = ((i * 120 + 34 + u * 205) * Math.PI) / 180
    const r = mix(93, 13, u ** 0.92)
    // It leaves the road at the foot at that road's height, and finds its own on the first metres.
    return k < 2 ? [Math.cos(a) * r, Math.sin(a) * r] as const : [Math.cos(a) * r, mix(6, 48, u), Math.sin(a) * r] as const
  }),
})

/** The trash: the mountain in the middle. */
export const heap: Place = {
  id: 'heap', file: 'Trash', x: 0, z: 0, rx: 88, rz: 88,
  land: (x, z, y) => mix(cone(x, z), y, rise(78, 90, Math.hypot(x, z))),
  paint: (x, z, y, steep) => (Math.hypot(x, z) > 82 ? null : steep > 0.62 || y > 44 ? { floor: 'paper', tint: [0.8, 0.8, 0.93] } : { floor: 'paper', tint: [0.93, 0.92, 0.95] }),
  roads: [way(0), way(1), way(2)],
  build() {},
}
