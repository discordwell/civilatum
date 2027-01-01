import { add, dice, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { timber } from './forms'
import { on } from './on'

// Fences as they are made up there without a nail: two stakes driven in side by side, split rails laid between them, one end on the other, and a ring of twisted willow to hold them. A stake is a tower for him, and the lowest rail a bridge.

const POST = 17, EVERY = 30
/** What a rail can be: thick at its two ends, how far it was split, and how many sides it has for that. */
const RAILS = [{ r: [0.95, 0.78], wedge: 0.25, segs: 11 }, { r: [1.14, 0.84], wedge: 1.25, segs: 9 }, { r: [0.98, 0.6], wedge: 0.8, segs: 7 }, { r: [1.1, 0.94], wedge: 1, segs: 8 }] as const
export interface Fence { /** Which rail has come down with one end, by its number. */ falls?: number; rails?: number }
/** Along the round from `from` for `long` metres, so far to the right of its middle. */
export function fence(site: Site, from: number, long: number, right: number, n: number, how: Fence = {}): Generator<void, void, void> {
  const many = Math.max(1, Math.round(long / EVERY))
  return between(site, Array.from({ length: many + 1 }, (_, i) => { const { at } = on(site, from + (i / many) * long, right + 0.8 * (dice(n + i) - 0.5)); return [at[0], at[2]] as const }), n, how)
}
/** From post to post. */
export function* between(site: Site, line: readonly (readonly [x: number, z: number])[], n: number, { falls = -1, rails = 3 }: Fence = {}): Generator<void, void, void> {
  const posts = line.map(([x, z], i) => { const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!]; return { at: [x, site.land(x, z), z] as V3, yaw: Math.atan2(a[1] - b[1], b[0] - a[0]) } }), many = posts.length - 1
  for (const [i, { at, yaw }] of posts.entries()) {
    const out: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], along: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
    site.draw((s) => {
      for (const side of [-1, 1]) {
        const k = n * 7 + i * 3 + side, foot = add(add(at, out, side * 1.55), [0, -2, 0]), lean = 1.4 * (dice(k) - 0.5), top = add(add(add(at, out, side * 1.35), along, lean), [0, POST * (0.92 + 0.16 * dice(k + 1)), 0])
        timber(s, foot, top, [0.95, 0.72], { seed: k, wedge: 0.75, segs: 9, rings: 8 })
      }
    }, { solid: true, floor: 'wood', seen: 260 })
  }
  yield
  for (let i = 0; i < many; i++) {
    const [a, b] = [posts[i]!, posts[i + 1]!]
    site.draw((s) => {
      for (let k = 0; k < rails; k++) {
        const m = n * 11 + i * 5 + k, high = 4.2 + k * 4.6 + 0.8 * (dice(m) - 0.5), u: V3 = [Math.cos(a.yaw), 0, -Math.sin(a.yaw)]
        const down = falls === i * rails + k
        // One is a young tree as it grew, one half of an older one, one a quarter; none as thick as the one over it, nor cut off as straight; and some reach far past the stake (an art director on the sawn ends, 2027-01-01).
        const { r, wedge, segs } = RAILS[(i * 2 + k + n) % RAILS.length]!, [p, q] = [1.6 + 2.2 * dice(m + 3), 1.6 + 2.2 * dice(m + 4)]
        timber(s, add(add(a.at, u, -p), [0, high + 0.55, 0]), down ? add(add(b.at, [Math.sin(b.yaw), 0, Math.cos(b.yaw)], -3.5), [0, 0.35, 0]) : add(add(b.at, u, q), [0, high - 0.35, 0]), i % 2 ? [r[1], r[0]] : r, { seed: m, wedge, segs, rings: 12, slant: 0.15 + 0.5 * dice(m + 6) }, 0.2 + 0.35 * dice(m + 7))
      }
    }, { solid: true, floor: 'wood', seen: 260 })
    yield
  }
}
