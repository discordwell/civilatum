import { dice, mix3, turned, WORLD, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { each, GREY, hewn, pole, SILVER } from '../hut/timber'
import { AHEAD, dir, G, level, on } from './lay'

// The fence: pickets split by hand from larch, no two of one height, nailed to two rails; grey from the sun, green at their feet. The gate has stood open for so long that the grass has grown through it.

const WEATHERED: RGB = [0.5, 0.485, 0.45], NAIL: RGB = [0.2, 0.15, 0.12]
/** The frame of something that stands: its length, x, goes up, and its breadth, z, along the fence. */
const pickets: readonly Prop[] = Array.from({ length: 9 }, (_, i): Prop => {
  const seed = i + 3, long = 1 + 0.16 * (dice(seed) - 0.5), w = 0.62 + 0.22 * dice(seed + 1), c = each(mix3(WEATHERED, SILVER, dice(seed + 2)), seed, 0.2)
  const draw = (s: Sink, far: boolean): void => {
    hewn(s, turned([5.9 * long, 0, 0], 0), { half: [6 * long, 0.2, w], c, seed, stuff: ALP.board, e: 0.07, rough: far ? 0 : 0.09, every: far ? 12 : 2, ragged: 0.5, bow: 0.3 * (dice(seed + 4) - 0.5), cup: 0.12 * (dice(seed + 5) - 0.5) })
    if (!far) for (const x of [3.1, 9]) for (const z of [0.22, -0.2]) hewn(s, turned([x + 0.15 * dice(seed + z), 0.24, z], 0), { half: [0.1, 0.05, 0.1], c: NAIL, seed: seed + x, stuff: ALP.iron, e: 0.03, rough: 0, every: 1, endStuff: ALP.iron })
  }
  return { id: `garden.picket ${i}`, draw: (s) => draw(s, false), far: (s) => draw(s, true), plain: 46, seen: 420, floor: 'wood', solid: (s) => hewn(s, turned([5.6, 0, 0], 0), { half: [5.7, 0.2, w], c, seed, e: 0, rough: 0, every: 12 }) }
})
const posts: readonly Prop[] = [1, 2, 3].map((n): Prop => ({ id: `garden.post ${n}`, floor: 'wood', solid: true, plain: 60, seen: 420, draw: (s) => pole(s, turned([6.4, 0, 0], 0), { half: 6.6, r: [0.84, 0.7], c: each(GREY, n), seed: n * 5, crook: 0.2, knots: 4, sides: 10 }), far: (s) => pole(s, turned([6.4, 0, 0], 0), { half: 6.6, r: [0.84, 0.7], c: each(GREY, n), seed: n * 5, crook: 0, knots: 0, sides: 5, every: 13 }) }))
const rails: readonly Prop[] = [1, 2, 3].map((n): Prop => { const one = (every: number) => (s: Sink): void => hewn(s, turned([0, 0, 0], 0), { half: [8.7, 0.48, 0.24], c: each(SILVER, n + 3), seed: n * 7, e: 0.12, rough: 0.12, every, ragged: 0.3 }); return { id: `garden.rail ${n}`, floor: 'wood', solid: true, plain: 60, seen: 420, draw: one(2.4), far: one(18) } })
/** How high the ground lies outside and under the fence. */
const foot = (s: number, t: number): number => level(s, t)
/** One run of it, from a to b in the garden's frame; `k` how much of its height it has; `gap`: how much air there is between two of them; `gone`: some are missing. */
function run(site: Site, a: readonly [number, number], b: readonly [number, number], k: number, gap: number, gone: number, side: 1 | -1): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), [us, ut] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], along = dir(us, 0, ut), yaw = Math.atan2(along[0], along[2]) + (side < 0 ? Math.PI : 0)
  const at = (d: number, up: number, out = 0): V3 => { const [s, t] = [a[0] + us * d, a[1] + ut * d], [x, z] = on(s - ut * out, t + us * out); return [x, foot(s, t) + up, z] }
  let last = 0
  for (let d = 0.9, i = 0; d < long; d += 1.45 + gap * (0.6 + 0.8 * site.dice()), i++) {
    if (site.dice() < gone) continue
    // Never the one that stands beside it already.
    last = (last + 1 + Math.floor(site.dice() * (pickets.length - 1))) % pickets.length
    const p = pickets[last]!, [x, y, z] = at(d, -0.35, 0.32 * side)
    site.put(p, x, z, { y, abs: true, yaw, tilt: [0.035 * (site.dice() - 0.5), Math.PI / 2 + 0.05 * (site.dice() - 0.5)], size: k * (0.86 + 0.24 * site.dice()) })
  }
  const n = Math.max(1, Math.round(long / 16.5)), each_ = long / n
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = at(each_ * i, -1, -0.75 * side)
    site.put(posts[(i + (side > 0 ? 0 : 1)) % posts.length]!, x, z, { y, abs: true, yaw, tilt: [0, Math.PI / 2], size: k * (0.96 + 0.08 * site.dice()) })
    if (i < n) for (const [j, up] of [3.1 * k, 9 * k].entries()) {
      const [p, q] = [at(each_ * i, up + 0.3 * (site.dice() - 0.5), -0.2 * side), at(each_ * (i + 1), up + 0.3 * (site.dice() - 0.5), -0.2 * side)], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
      const turns = site.dice() < 0.5 ? Math.PI : 0
      site.put(rails[(i * 2 + j) % rails.length]!, (p[0] + q[0]) / 2, (p[2] + q[2]) / 2, { y: (p[1] + q[1]) / 2, abs: true, yaw: Math.atan2(p[2] - q[2], q[0] - p[0]) + turns, tilt: [0, Math.asin((q[1] - p[1]) / l) * (turns ? -1 : 1)], size: Math.max(0.9, l / 16.4) })
    }
  }
}
/** The gate: `GATE` half as wide as its opening. It hangs on the left post and stands open, out over the grass. */
export const GATE = 8.2
function gate(site: Site): void {
  const [x, z] = on(-G.s - 0.4, -GATE), WIDE = 14.6, open = AHEAD + Math.PI / 2 + 0.42, L = (x0: number, y0: number, z0 = 0): V3 => [x0, y0 - 0.022 * x0, z0]
  site.put({
    id: 'garden.gate', floor: 'wood', solid: true, seen: 420, draw: (s) => {
      for (const up of [2.7, 8]) hewn(s, { ...WORLD, o: L(WIDE / 2 + 0.4, up) }, { half: [WIDE / 2, 0.55, 0.26], c: each(SILVER, up), seed: up, e: 0.12, rough: 0.1 })
      const [a, b] = [L(0.9, 2.9, 0.1), L(WIDE - 0.6, 7.8, 0.1)]
      hewn(s, turned(mix3(a, b, 0.5), 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])), { half: [Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0.5, 0.2], c: each(GREY, 9), seed: 9, e: 0.12, rough: 0.1 })
      // Two straps of iron round the post.
      for (const h of [2.7, 8]) hewn(s, { ...WORLD, o: L(1.6, h, 0.34) }, { half: [2.3, 0.22, 0.06], c: [0.23, 0.16, 0.12], seed: h, stuff: ALP.iron, e: 0.04, rough: 0.02, endStuff: ALP.iron })
    },
  }, x, z, { y: foot(-G.s, -GATE), abs: true, yaw: open })
  // Its pickets are those of the fence, each by itself: their grain runs up them.
  for (let i = 0; i < 7; i++) {
    const d = 1.3 + i * 2.15, [ux, uz] = [Math.cos(open), -Math.sin(open)]
    site.put(pickets[(i * 4 + 1) % pickets.length]!, x + ux * d - uz * -0.48, z + uz * d + ux * -0.48, { y: foot(-G.s, -GATE) + 0.75 - 0.022 * d, abs: true, yaw: Math.atan2(ux, uz), tilt: [0, Math.PI / 2 + 0.02 * (site.dice() - 0.5)], size: 0.8 + 0.12 * site.dice() })
  }
}
export function* fence(site: Site): Generator<void, void, void> {
  const { s, t } = G, o = 0.8
  run(site, [-s - o, -t - o], [-s - o, -GATE], 0.8, 0.62, 0.02, 1)
  run(site, [-s - o, GATE], [-s - o, t + o], 0.8, 0.62, 0.02, 1)
  yield
  run(site, [-s - o, t + o], [s + o, t + o], 0.96, 0.8, 0.03, 1)
  yield
  run(site, [-s - o, -t - o], [s + o, -t - o], 1.02, 0.7, 0.03, -1)
  yield
  // Towards the sun it is lower, and wider apart: whoever built it wanted the light.
  run(site, [s + o, -t - o], [s + o, -6.4], 0.62, 1.5, 0.08, -1)
  run(site, [s + o, 6.4], [s + o, t + o], 0.62, 1.5, 0.08, -1)
  yield
  gate(site)
}
