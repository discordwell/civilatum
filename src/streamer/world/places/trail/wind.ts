import type { V3 } from '../../../deadwatch/ending/mesh'

/** The wind at x: every nine seconds a gust comes from the west, 12 m/s fast, and one sees it come: in the grass, in the washing, in the fan, in what rolls about. */
export function gustAt(t: number, seed: number, x: number): V3 {
  const late = (((t + (seed % 9) - (x + 334) / 12) % 9) + 9) % 9
  return late < 0.8 ? [7 * Math.sin((late / 0.8) * Math.PI), 0, 0] : [0, 0, 0]
}
