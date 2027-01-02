import { heightAt } from '../../../solid'
import type { Land, Leap, V3 } from '../../../types'
import { hills } from '../../../land/noise'
import { LONG, middle, POOL } from '../../stream'
import { CHANNEL, LEAK } from './works'

// Where the brook goes through the air: over the wall into its pool, and at the very end over the edge.

/** An edge from left to right as one looks up at it, so many points of it; a little ragged, for the stone it runs over is. */
const lip = (run: 0 | 1, wide: number, n: number, seed: number, more = 0): V3[] => {
  const m = middle(run, LONG[run] - 0.2), [x, z] = m.way
  return Array.from({ length: n }, (_, i) => {
    const u = (i / (n - 1)) * 2 - 1, out = u * wide
    return [m.x + z * out + x * (more + hills(i / 3, seed, 5) * 0.35), m.y + hills(i / 2.2, seed, 6) * 0.1 + 0.12 * u * u, m.z - x * out + z * (more + hills(i / 3, seed, 5) * 0.35)]
  })
}
/** The last edge is where the land ends: from the pool on, side by side, until there is nothing under the water any more. */
function brink(land: Land, wide: number, n: number, seed: number, more: number): V3[] {
  const m = middle(1, LONG[1] - 9), [x, z] = m.way
  return Array.from({ length: n }, (_, i) => {
    const out = ((i / (n - 1)) * 2 - 1) * wide, at = (d: number): [number, number] => [m.x + z * out + x * d, m.z - x * out + z * d]
    let d = 0
    while (d < 16 && !(heightAt(land, ...at(d)) < m.y - 3.4) && !Number.isNaN(heightAt(land, ...at(d)))) d += 0.25
    const [px, pz] = at(Math.max(0, d - 0.5 + more + hills(i / 2.5, seed, 5) * 0.3))
    return [px, m.y - 0.12 + hills(i / 2.2, seed, 6) * 0.1, pz]
  })
}
export function leaps(land: Land): Leap[] {
  const [wx, wz] = middle(0, LONG[0] - 0.3).way, [ex, ez] = middle(1, LONG[1] - 0.3).way
  const deep = POOL.lip - POOL.y, end = CHANNEL.at(-1)!, before = CHANNEL.at(-2)!, l = Math.hypot(end[0] - before[0], end[2] - before[2]), go = [(end[0] - before[0]) / l, (end[2] - before[2]) / l] as const
  const mouth = (wide: number, high: number): V3[] => [-1, -0.5, 0, 0.5, 1].map((e): V3 => [end[0] + go[0] * 0.3 - go[1] * e * wide, end[1] + high + 0.25 * e * e, end[2] + go[1] * 0.3 + go[0] * e * wide])
  const [p, q] = [CHANNEL[LEAK - 1]!, CHANNEL[LEAK]!], d = Math.hypot(q[0] - p[0], q[2] - p[2]), side = [-(q[2] - p[2]) / d, (q[0] - p[0]) / d] as const
  // Through the leaky joint it runs out to both sides, in threads: as one sheet, as broad as a post, it had been a post of glass (two art directors, 2027-01-02). `at`: so far along the channel, in metres, and so broad.
  const leak = (k: 1 | -1, at: number, wide: number): Leap => ({ edge: [-1, -0.3, 0.4, 1].map((e): V3 => [q[0] + side[0] * k * 1.9 + ((q[0] - p[0]) / d) * (at + e * wide), q[1] + 0.35, q[2] + side[1] * k * 1.9 + ((q[2] - p[2]) / d) * (at + e * wide)]), v: [side[0] * k * (1.4 - at) + 0.5, 0, side[1] * k * (1.4 - at) + 0.5], falls: 8.5, torn: 0.6, sways: 0.35, thick: 0.8 })
  return [
    // The fall: a body, a thinner cloth before it, and rags to both sides.
    { edge: lip(0, 4, 17, 1), v: [wx * 3.6, 0.3, wz * 3.6], falls: deep, torn: 0.18, sways: 0.35, thick: 1 },
    { edge: lip(0, 4.4, 17, 2, 0.1), v: [wx * 4.4, 0.5, wz * 4.4], falls: deep, torn: 0.62, sways: 0.7, thick: 0.75 },
    { edge: lip(0, 3.2, 13, 3, -0.1), v: [wx * 2.7, 0, wz * 2.7], falls: deep, torn: 0.5, sways: 0.25, thick: 0.8 },
    // Out of the channel against the boards of the wheel, two of it, one over the other.
    { edge: mouth(1.25, 0.72), v: [go[0] * 11, -2.4, go[1] * 11], falls: 2.6, torn: 0.12, sways: 0, thick: 1 },
    { edge: mouth(1.05, 0.15), v: [go[0] * 10, -2.8, go[1] * 10], falls: 2.2, torn: 0.2, sways: 0, thick: 1 },
    leak(1, -0.45, 0.2), leak(1, 0.3, 0.11), leak(-1, -0.3, 0.12), leak(-1, 0.4, 0.2),
    // The last one: it goes out into the wind, and nobody sees it come down.
    { edge: brink(land, 5.6, 21, 4, 0), v: [ex * 4, 0.2, ez * 4], falls: 34, torn: 0.3, sways: 0.8, thick: 1 },
    { edge: brink(land, 5.9, 21, 5, 0.1), v: [ex * 5, 0.6, ez * 5], falls: 38, torn: 0.66, sways: 1.2, thick: 0.7 },
  ]
}
