import { T } from './tuning'

export const TAU = 2 * Math.PI
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function ease(t: number) {
  const u = clamp(t)
  return u * u * (3 - 2 * u)
}

// Breaks in grade are also the seams in the model. Each pair is distance travelled and altitude.
export const profile = [
  [-6, 0], [5, 0], [16, 2.4], [22, 2.4], [32, 4.8], [37.8, 5.2],
  [39.9, 5.2], [45, 5.2], [56, 8.9], [65, 9.4], [76, 12.4], [87, 13], [94.35, 14.3],
  [97.25, 14.3], [106, 14.3], [115, 16.9], [122, 17.4], [134, 21.1], [141, 21.1],
  [150.9, 24.5], [154.45, 24.8], [160, 24.8], [170, 27.7], [180, 27.7],
]

export function floor(x: number) {
  for (let i = 1; i < profile.length; i++) {
    const [b, hi] = profile[i]
    const [a, lo] = profile[i - 1]
    if (x <= b) return mix(lo, hi, (x - a) / (b - a))
  }
  return profile[profile.length - 1][1]
}

export const gapAt = (x: number) => T.gaps.find(([a, b]) => x > a && x < b)
export const rail = (x: number) => x >= 97.25 && x < 115 ? (1 - ease((x - 103) / 12)) * 2.55 : 0
export const deck = (x: number, high: boolean) => floor(x) + (high ? rail(x) : 0)
export const slope = (x: number, high = false) => (deck(x + 0.4, high) - deck(x - 0.4, high)) / 0.8
export function width(x: number) {
  if (x < 22) return 3.35
  if (x < 45) return 2.45
  if (x < 56) return 1.48
  if (x < 76) return 2.18
  if (x < 122) return 2.45
  if (x < 141) return 1.52
  return x < 154 ? 1.95 : 2.9
}

// A few off-camber stretches. A stopped wheel doesn't slide down them.
export function bank(x: number) {
  let k = 0
  for (const [at, sign] of cambers) k += sign * Math.max(0, 1 - Math.abs(x - at) / 4)
  return k
}
const cambers = [[17, 0.6], [27, -1], [51, 1], [63, -0.8], [82, 1], [105, -1], [129, 1], [140, -0.8], [165, -1]]

// The fast lane bends in toward the axle of the Heap, leaving clearance for the low route.
export const inside = (x: number) => -1.43 * (1 - ease((x - 102) / 13))
