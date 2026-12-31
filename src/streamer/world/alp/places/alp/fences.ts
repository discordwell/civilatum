import { add, dice, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { timber } from './forms'
import { on } from './on'

// Fences as they are made up there without a nail: two stakes driven in side by side, split rails laid between them, one end on the other, and a ring of twisted willow to hold them. A stake is a tower for him, and the lowest rail a bridge.

const POST = 17, EVERY = 30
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
        timber(s, foot, top, [0.95, 0.72], { seed: k, wedge: 0.75, segs: 9, rings: 8, damp: 5 })
      }
    }, { solid: true, floor: 'wood', seen: 260 })
  }
  yield
  for (let i = 0; i < many; i++) {
    const [a, b] = [posts[i]!, posts[i + 1]!]
    site.draw((s) => {
      for (let k = 0; k < rails; k++) {
        const m = n * 11 + i * 5 + k, high = 4.2 + k * 4.6 + 0.8 * (dice(m) - 0.5), over = 2.4, u: V3 = [Math.cos(a.yaw), 0, -Math.sin(a.yaw)]
        const down = falls === i * rails + k
        timber(s, add(add(a.at, u, -over), [0, high + 0.55, 0]), down ? add(add(b.at, [Math.sin(b.yaw), 0, Math.cos(b.yaw)], -3.5), [0, 0.35, 0]) : add(add(b.at, u, over), [0, high - 0.35, 0]), [1.05, 0.72], { seed: m, wedge: 0.85, segs: 9, rings: 12 }, 0.35)
      }
    }, { solid: true, floor: 'wood', seen: 260 })
    yield
  }
}
