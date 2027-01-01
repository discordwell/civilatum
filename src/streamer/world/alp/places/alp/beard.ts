import { dice, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { sheet } from '../../grown'

// Beard moss, the grey-green lichen that hangs from dry branches: a bundle of threads from one spot, no two as long, each thinner towards its end, and a few of them fork. As strips of moss it had been camouflage cloth (an art director, 2027-01-01).

const GREY_GREEN: RGB = [0.63, 0.67, 0.55], INNER: RGB = [0.4, 0.45, 0.33]
/** One that hangs from `at`, so many metres long, of so many threads. */
export function beard(s: Sink, at: V3, long: number, threads: number, seed: number): void {
  for (let i = 0; i < threads; i++) {
    const own = seed * 17 + i, a = dice(own) * 6.28, c = Math.cos(a), z = Math.sin(a), far = long * (0.4 + 0.6 * dice(own + 1) ** 1.5), out = 0.05 + 0.13 * dice(own + 2), bend = dice(own + 3) * 6.28, wide = 0.011 + 0.009 * dice(own + 4), face = a + 1.57 * (i % 2), [fc, fz] = [Math.cos(face), Math.sin(face)]
    // Close together where it holds on, it spreads a little, and each goes its own small ways down.
    const line = (v: number): V3 => [at[0] + c * out * Math.sin(v * 1.9) + 0.05 * far * Math.sin(v * 5 + bend), at[1] - far * v, at[2] + z * out * Math.sin(v * 1.9) + 0.05 * far * Math.cos(v * 4.3 + bend)]
    const thread = (from: number, to: V3 | null): void => sheet(s, (u, v) => {
      const p = line(from + (1 - from) * v), w = u * wide * (1 - 0.8 * (from + (1 - from) * v)), k = to ? v ** 1.3 : 0
      return [p[0] + fc * w + (to ? to[0] * k : 0), p[1] + (to ? to[1] * k : 0), p[2] + fz * w + (to ? to[2] * k : 0)]
    }, { kind: 'stalk', net: [1, to ? 2 : 4], c: (_, v) => mix3(INNER, GREY_GREEN, Math.min(1, 0.25 + 0.9 * (from + (1 - from) * v) + 0.3 * dice(own + 5))), sway: (_, v) => 0.25 * (from + (1 - from) * v) * Math.min(1, far) })
    thread(0, null)
    if (i % 3 === 0) thread(0.45, [0.16 * Math.cos(bend), 0.12 * far, 0.16 * Math.sin(bend)])
  }
}
