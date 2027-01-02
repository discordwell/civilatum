import { add, dice, mix3, mul, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blots, hills, rise } from '../../../land/noise'
import { STUFF, type Site } from '../../../types'
import { ALP } from '../../stuff'
import { BALCONY, LANES, laneOn, laneUp, PILE, ROOF, roofAt, WALL } from './plan'
import { BURNT, CUT, DARK, DRY, each, GREY, hewn, HONEY, LIME, MOSS, once, paler, place, ROCK, SILVER, skin, stone, WARM } from './timber'

// The walls: below stones without mortar, whitewashed once, a long time ago; above them larch, hewn and locked at the corners, silver where the weather comes from, burnt brown by the sun to the south, honey under the eaves.

/** A stone in a wall: only its face is made, bulging a little, with worn edges. In a frame whose z looks out of the wall. */
function face(s: Sink, f: Frame, w: number, h: number, c: RGB, seed: number, stuff: number = ALP.rock): void {
  const N = 10, round = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 + 0.3 * dice(seed + i), [x, y] = [Math.cos(a), Math.sin(a)], k = 1 / Math.max(Math.abs(x), Math.abs(y))
    return [x * (0.22 + 0.78 * Math.min(k, 1.36)) * (0.94 + 0.1 * dice(seed * 3 + i)), y * (0.22 + 0.78 * Math.min(k, 1.36)) * (0.94 + 0.1 * dice(seed * 5 + i))] as const
  })
  const ring = (k: number, z: number): V3[] => round.map(([x, y]) => place(f, [Math.max(-1, Math.min(1, x)) * w * k, Math.max(-1, Math.min(1, y)) * h * k, z]))
  const out = 0.1 + 0.32 * dice(seed + 11), rows = [ring(1, -0.7), ring(0.99, out * 0.2), ring(0.84, out)]
  skin(s, rows, (i) => (i ? c : paler(c, 0.6)), stuff)
  // Its middle, not quite level.
  const mid = place(f, [0.2 * w * (dice(seed + 2) - 0.5), 0.2 * h * (dice(seed + 3) - 0.5), out + 0.1])
  const last = rows[2]!
  s.room(N * 3)
  last.forEach((p, i) => { const q = last[(i + 1) % N]!, n = unit(add(f.z, add(mul(add(p, q), 0.5), mid, -1), 0.09)); for (const v of [mid, p, q]) s.corner(v[0], v[1], v[2], n[0], n[1], n[2], c, stuff) })
}
/** The same as one sees it from a hand's breadth away, where a way goes along under it: round at its edges, with the blows of the hammer in its face. With ten corners each of them had been a hexagon of cement there. */
function nearFace(s: Sink, f: Frame, w: number, h: number, c: RGB, seed: number, stuff: number, N: number): void {
  const out = 0.16 + 0.26 * dice(seed + 11), corner = 0.3 + 0.35 * dice(seed + 2), rows = [[-0.7, 1], [0.08 * out, 0.985], [0.6 * out, 0.93], [0.93 * out, 0.8], [1.07 * out, 0.42], [1.1 * out, 0.003]] as const
  skin(s, rows.map(([z, k], j) => Array.from({ length: N }, (_, i): V3 => {
    const a = (i / N) * Math.PI * 2, [x, y] = [Math.cos(a), Math.sin(a)], p = 2.6 + 5 * corner, r = (Math.abs(x) ** p + Math.abs(y) ** p) ** (-1 / p) * (1 + 0.035 * hills(x * 1.7 + seed, y * 1.7, 41) + 0.02 * hills(x * 4.1, y * 4.1 + seed, 42)), [u, v] = [Math.max(-1.01, Math.min(1.01, x * r)) * k, Math.max(-1.01, Math.min(1.01, y * r)) * k]
    return place(f, [u * w, v * h, z + (j > 0 ? 0.07 * hills(u * w * 0.9 + seed * 1.3, v * h * 0.9, 43) + 0.03 * hills(u * w * 2.6, v * h * 2.6 + seed, 44) : 0)])
  })), (i) => (i > 0 ? c : paler(c, 0.55)), stuff)
}
interface Wall { o: V3; /** The way it runs, as one stands before it: to the right. */ yaw: number; long: number; low(u: number): number; high: number; holes?: readonly (readonly [u0: number, u1: number, y0: number, y1: number])[]; lime: number; /** Behind the wood it never gets wet: no moss, only old lime. */ dry?: true }
/** Along the ways in the wood (pile.ts), as far up as one sees from there. */
const besideLane = ([, y, z]: V3): boolean => z > PILE.north - 1 && z < LANES.from + 2 && y > (z < LANES.turn ? LANES.nest : laneUp(z)) - 1.6 && y < (z < LANES.turn ? LANES.nest : laneOn(z)) + 5.6
/** Course upon course, the large ones below and at the corners. */
function* stones(site: Site, { o, yaw, long, low, high, holes = [], lime, dry }: Wall): Generator<void, void, void> {
  const all: { f: Frame; w: number; h: number; c: RGB; seed: number }[] = [], g = turned(o, yaw)
  for (let y = 21, row = 0; y < high - 0.3; row++) {
    const tall = Math.min(high - y, 1.7 + 1.3 * dice(row * 7 + o[0]) * (1 - (y - 21) / 90))
    for (let u = -long, i = 0; u < long - 0.2; i++) {
      const seed = row * 211 + i + Math.round(o[0] + o[2]) * 13, w = Math.min(long - u, tall * (1.05 + 1.5 * dice(seed)))
      const mid = u + w / 2, v = y + tall / 2
      if (v + tall > low(mid) && !holes.some(([a, b, c, d]) => mid > a && mid < b && v > c && v < d)) {
        const white = Math.max(0, Math.min(0.85, (blots(mid / 13, v / 9 + o[0], 61) + lime) * 0.9)) * rise(low(mid) + 0.5, low(mid) + 5, v), base = mix3(mix3(ROCK, WARM, dice(seed + 4)), LIME, white)
        all.push({ f: turned(place(g, [mid, v - o[1], 0]), yaw + 0.03 * (dice(seed + 6) - 0.5), 0, 0.05 * (dice(seed + 7) - 0.5)), w: w / 2 - 0.025, h: tall / 2 - 0.025, c: each(mix3(base, MOSS, 0.5 * (1 - rise(low(mid), low(mid) + 3.5, v))), seed, 0.13), seed })
      }
      u += w
    }
    y += tall
  }
  yield
  for (let from = 0; from < all.length; from += 60) {
    const some = all.slice(from, from + 60)
    site.draw((s) => some.forEach(({ f, w, h, c, seed }) => (dry && besideLane(f.o) ? nearFace(s, f, w, h, c, seed, ALP.lime, f.o[1] > laneUp(f.o[2]) + 6 ? 14 : 20) : face(s, f, w, h, c, seed, dry ? ALP.clay : ALP.rock))), { seen: 420 })
    yield
  }
}
/** A wall one bumps into, and what is dark between its stones. */
const plain = (s: Sink, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, n: V3, c: RGB, stuff: number): void => s.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, c, stuff)

const COURSE = 3.3
/** The windows of the southern gable, over the balcony, and its door; from x to x, y to y. */
export const WINDOWS: readonly (readonly [x0: number, x1: number, y0: number, y1: number])[] = [[-33.7, -24.1, 59.4, 70.4], [24.1, 33.7, 59.4, 70.4]]
const DOOR = [-5, 7, BALCONY.y, 73.5] as const, LOFT = [-3.4, 3.4, 77, 82] as const, EAST = [14, 22, 54, 63] as const
/** How the wood looks that high up on that side: burnt to the south, silver to the west and north; under the eaves the rain never comes. */
const colour = (side: 's' | 'n' | 'e' | 'w', y: number, u: number, seed: number): RGB => {
  const under = rise(side === 's' ? 72 : 60, side === 's' ? 84 : 68, y), old = side === 's' ? mix3(BURNT, [0.47, 0.32, 0.19], 0.5 + 0.5 * blots(u / 15, y / 5, 63)) : side === 'n' ? mix3(GREY, [0.38, 0.4, 0.33], 0.3) : side === 'e' ? mix3(SILVER, HONEY, 0.5) : DRY
  return each(mix3(old, side === 'n' ? mix3(HONEY, GREY, 0.5) : HONEY, under * 0.75), seed, 0.13)
}
function* timber(site: Site): Generator<void, void, void> {
  const { x, z, back } = WALL
  // Along the slope: beams from gable to gable, whose ends stand out at the corners.
  for (const k of [1, -1]) {
    const o: V3 = [k * (x - 1.3), 58, 0]
    once(site, `side${k}`, o, -Math.PI / 2, 0, (s) => {
      for (let i = 0; i < 7; i++) {
        const y = WALL.stone + COURSE * (i + 0.5), hole = k > 0 && y > EAST[2] && y < EAST[3], out = 2.6 + 0.8 * dice(i + k)
        for (const [a, b] of hole ? [[-z - out, EAST[0]], [EAST[1], z + out]] as const : [[-z - out, z + out]] as const) hewn(s, { o: [o[0], y, (a + b) / 2], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] },
          { half: [(b - a) / 2, COURSE / 2 - 0.03, 1.5 + 0.12 * dice(i * 3)], c: colour(k > 0 ? 'e' : 'w', y, i, i * 3 + k), seed: i * 7 + k + 20, e: 0.3, rough: 0.09, end: CUT })
      }
    }, { seen: 900 })
  }
  yield
  for (const k of [1, -1]) {
    const o: V3 = [0, 66, k * (z - 1.3)], side = k > 0 ? 's' : 'n', holes = k > 0 ? [...WINDOWS, DOOR, LOFT] : [LOFT]
    once(site, `gable${k}`, o, 0, 0, (s) => {
      for (let i = 0; i < 13; i++) {
        const y = WALL.stone + COURSE * (i + 1), free = (ROOF.ridge - 3.6 - y - COURSE / 2) / ROOF.fall, end = Math.min(free, x + 2.6 + 0.8 * dice(i * 5 + k))
        if (end < 1.5 || (k < 0 && y < back)) continue
        // From one hole to the next.
        const cuts = holes.filter(([, , a, b]) => y > a - 0.6 && y < b + 0.6).sort((p, q) => p[0] - q[0]), ends = [-end, ...cuts.flatMap(([a, b]) => [a, b]), end]
        for (let j = 0; j < ends.length; j += 2) {
          const [a, b] = [ends[j]!, ends[j + 1]!]
          if (b - a > 0.6) hewn(s, turned([(a + b) / 2, y, o[2]], 0), { half: [(b - a) / 2, COURSE / 2 - 0.03, 1.5 + 0.12 * dice(i * 3 + 1)], c: colour(side, y, (a + b) / 2, i * 3 + j + k * 40), seed: i * 11 + j + k + 40, e: 0.3, rough: 0.09, end: CUT })
        }
      }
    }, { seen: 900 })
    yield
    // Five beams along the house carry the roof; each lies on others that come out of the wall, one a little farther than the next below it.
    once(site, `purlins${k}`, [0, 75, k * 50], -Math.PI / 2, 0, (s) => {
      for (const p of [0, 21, -21, 40.6, -40.6]) {
        const top = roofAt(p) - 3.3
        for (let i = 0; i < 3; i++) {
          const from = 44, to = [56.6, 53.4, 50.8][i]! + 0.5 * dice(p + i)
          hewn(s, { o: [p, top - 1.5 - i * 2.7, k * (from + to) / 2], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] }, { half: [(to - from) / 2, 1.33, 1.25], c: colour(side, top - i * 3 + 6, p, p + i * 7 + k), seed: p + i + k, e: 0.26, every: 4, end: CUT })
        }
      }
    }, { seen: 700 })
  }
}
const across = (x0: number, x1: number): { mid: number; half: number } => ({ mid: (x0 + x1) / 2, half: (x1 - x0) / 2 })
/** The posts, the sill, the cross with its panes, and two shutters that stand open. `open`: one wing of it is, and one looks in. */
function sash(site: Site, [x0, x1, y0, y1]: readonly [number, number, number, number], { open = false, shutters = true, seed = 0 } = {}): void {
  const { mid, half } = across(x0, x1), z = WALL.z + 0.25, tall = (y1 - y0) / 2, my = (y0 + y1) / 2, wood: RGB = [0.56, 0.42, 0.27]
  once(site, 'posts', [mid, my, z], 0, Math.PI / 2, (s) => {
    const up = (x: number, w: number, h: number, zz: number, d: number, c: RGB, n: number): void => hewn(s, turned([x, my, zz], 0, 0, Math.PI / 2), { half: [h, w, d], c: each(c, n), seed: n, e: 0.07, rough: 0.02, stuff: ALP.board })
    for (const k of [-1, 1]) { up(mid + k * (half + 0.35), 0.55, tall + 0.7, z, 0.34, HONEY, seed + k); if (!open) up(mid + k * (half - 0.4), 0.26, tall - 0.3, z - 0.5, 0.2, wood, seed + k + 5) }
    if (!open) up(mid - 0.15, 0.26, tall - 0.3, z - 0.5, 0.2, wood, seed + 7)
    if (!open) up(mid + 0.3, 0.26, tall - 0.3, z - 0.5, 0.2, wood, seed + 8)
    // Pushed open, its wings stand in the room to both sides.
    if (open) for (const k of [-1, 1]) for (const d of [0.7, 4.5]) up(mid + k * (half - 0.25), 0.2, tall - 0.3, z - d, 0.24, wood, seed + k + d)
    // Three boards to a shutter.
    if (shutters) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) up(mid + k * (half + 1.7 + i * 1.62), 0.79, tall + 0.2 + 0.05 * i, z + 0.32, 0.16, each([0.38, 0.27, 0.165], i + seed + k), seed + i + k * 3 + 20)
  }, { seen: 420 })
  once(site, 'bars', [mid, my, z], 0, 0, (s) => {
    const over = (a: number, b: number, y: number, h: number, zz: number, d: number, c: RGB, n: number): void => hewn(s, turned([(a + b) / 2, y, zz], 0), { half: [(b - a) / 2, h, d], c: each(c, n), seed: n, e: 0.07, rough: 0.02, stuff: ALP.board })
    over(x0 - 1.6, x1 + 1.6, y0 - 0.45, 0.32, z + 0.55, 1.2, HONEY, seed + 1)
    over(x0 - 1.2, x1 + 1.2, y1 + 0.55, 0.55, z, 0.36, HONEY, seed + 2)
    for (const [a, b] of open ? [] : [[x0, mid], [mid, x1]] as const) for (const v of [-0.94, 0.12, 0.94]) over(a + 0.3, b - 0.1, my + v * tall, v === 0.12 ? 0.14 : 0.26, z - 0.5, 0.18, wood, seed + v)
    if (shutters) for (const k of [-1, 1]) for (const v of [-0.62, 0.62]) { const c = mid + k * (half + 3.3); over(c - 2.3, c + 2.3, my + v * tall, 0.42, z + 0.55, 0.12, GREY, seed + v + k) }
  }, { seen: 420 })
  site.draw((s) => {
    // The sky is in the panes, and behind them it is dark.
    for (const [a, b] of open ? [] : [[x0, mid], [mid, x1]] as const) s.quad([a + 0.3, y0 + 0.3, z - 0.5], [b - 0.2, y0 + 0.3, z - 0.5], [b - 0.2, y1 - 0.3, z - 0.5], [a + 0.3, y1 - 0.3, z - 0.5], [0, 0, 1], [0.13, 0.16, 0.2], STUFF.window)
    if (open) for (const k of [-1, 1]) { const x = mid + k * (half - 0.25); for (const [v0, v1] of [[y0 + 0.4, my - 0.1], [my + 0.3, y1 - 0.4]] as const) s.quad([x, v0, z - 0.7], [x, v0, z - 4.5], [x, v1, z - 4.5], [x, v1, z - 0.7], [-k, 0, 0], [0.3, 0.33, 0.35], STUFF.window) }
    if (!open) plain(s, x0 - 0.4, z - 1.4, x1 + 0.4, z - 1.4, y0 - 0.4, y1 + 0.4, [0, 0, 1], [0.05, 0.045, 0.04], ALP.board)
    // A curtain of linen to each side.
    for (const k of [-1, 1]) for (let i = 0; i < (open ? 0 : 4); i++) { const u = mid + k * (half - 0.3 - i * 0.42), d = 0.16 * (i % 2 ? 1 : -1), w = 0.42; s.quad([u, y0 + 0.4, z - 0.95 + d], [u - k * w, y0 + 0.4, z - 0.95 - d], [u - k * w, y1 - 0.4, z - 0.95 - d], [u, y1 - 0.4, z - 0.95 + d], unit([k * d * 2, 0, 1]), each([0.74, 0.7, 0.62], i + k, 0.06), ALP.wool) }
  }, { seen: 420 })
}
/** The lamp is lit: early in the morning it is still dark in there. Its light lies on the table, on the cloth over the cheese, and at night on the boards of the balcony. */
function lit(site: Site): void {
  site.actor<{ t: number }>({
    id: 'hut.lamp', at: LAMP, wakes: 130, seen: 40, begin: () => ({ t: 0 }), step() {}, draw() {},
    lights: (_me, s) => {
      const [x, y, z] = s.ride.at, near = Math.hypot(x - LAMP[0], z - LAMP[2]) < 46 && y > 40 && y < 72, dark = s.night ?? 0
      if (!near) return []
      const flicker = 1 + 0.05 * Math.sin(s.tick * 0.31) + 0.04 * Math.sin(s.tick * 0.83)
      return [{ at: [LAMP[0] + 2.2, 57.5, 40.6], r: 8.5, high: 15, hue: [2.3 * flicker, 1.35 * flicker, 0.55 * flicker], air: 0 }, ...(dark > 0.2 ? [{ at: [-28.8, BALCONY.y, 53.2] as V3, r: 7.5, high: 22, hue: [1.5 * dark * flicker, 0.85 * dark * flicker, 0.32 * dark * flicker] as V3, air: 0 }] : [])]
    },
  })
}
/** And from far off, at night: the back of that room in the light of its lamp, and nobody in it. */
function seenIn(site: Site): void {
  const [x0, x1, y0, y1] = WINDOWS[0]!, z = 27.5, N = 5
  site.actor<Record<string, never>>({
    id: 'hut.seen', at: [(x0 + x1) / 2, 64, 52], wakes: 10, seen: 420, begin: () => ({}), step() {},
    // And what falls out of both windows on the flowers and the boards of the balcony.
    lamps: (_me, s) => { const k = Math.max(0, Math.min(1, ((s.night ?? 0) - 0.2) / 0.25)); return k ? WINDOWS.map(([a, b, c]) => ({ at: [(a + b) / 2, c + 3.6, WALL.z - 4.4] as V3, much: 4.5 * k, door: [(a + b) / 2, (b - a) / 2, WALL.z - 0.2] as const })) : [] },
    draw(_me, sink, s) {
      const k = Math.max(0, Math.min(1, ((s.night ?? 0) - 0.2) / 0.25))
      if (!k) return
      const at = (i: number, j: number): V3 => [x0 - 3 + ((x1 - x0 + 6) * i) / N, y0 - 1 + ((y1 - y0 + 3) * j) / N, z]
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = at(i, j), b = at(i + 1, j + 1), far = Math.hypot((a[0] + b[0]) / 2 - LAMP[0], (a[1] + b[1]) / 2 - LAMP[1], 9), e = (k * 70) / (far * far); sink.quad(a, [b[0], a[1], z], b, [a[0], b[1], z], [0, 0, 1], [1.5 * e, 0.78 * e, 0.26 * e], ALP.glow) }
    },
  })
}
/** What one sees through the open wing: a room of boards, a table, on it a lamp and a cheese under a cloth. */
export const LAMP: V3 = [-31.8, 64.2, 41.8]
function room(site: Site): void {
  const [x0, x1] = [WINDOWS[0]![0] - 4.6, WINDOWS[0]![1] + 5], [z0, z1] = [27, WALL.z - 2.6], [y0, y1] = [50, 75], table = 59.2
  site.draw((s) => {
    for (let i = 0; i < 8; i++) { const [a, b] = [y0 + i * 3.2, y0 + i * 3.2 + 3.12], c = each(HONEY, i + 4, 0.18); plain(s, x0, z0, x1, z0, a, b, [0, 0, 1], c, ALP.board); plain(s, x0, z1, x0, z0, a, b, [1, 0, 0], paler(c, 0.9), ALP.board); plain(s, x1, z0, x1, z1, a, b, [-1, 0, 0], paler(c, 0.9), ALP.board) }
    for (let i = 0; i < 6; i++) { const a = z0 + i * 3.2; s.quad([x0, y1, a], [x1, y1, a], [x1, y1, a + 3.1], [x0, y1, a + 3.1], [0, -1, 0], each(HONEY, i + 40, 0.15), ALP.board) }
    // A shelf with plates, a cross of twigs in the corner.
    hewn(s, turned([(x0 + x1) / 2 + 2, 66.5, z0 + 1.3], 0), { half: [6, 0.2, 1.2], c: GREY, seed: 3, stuff: ALP.board })
    for (let i = 0; i < 4; i++) { const f = turned([x0 + 6.6 + i * 2.7, 68.35, z0 + 0.75], 0, -0.16), ring = (r: number, d: number): V3[] => Array.from({ length: 14 }, (_, j): V3 => { const a = (j / 14) * Math.PI * 2; return place(f, [Math.cos(a) * r, Math.sin(a) * r, d]) }); skin(s, [ring(1.6, 0), ring(1.55, 0.2), ring(1, 0.06), ring(0.02, 0.05)], each([0.72, 0.68, 0.6], i, 0.08), ALP.shell) }
  }, { seen: 200 })
  once(site, 'table', [-29.6, table, 40], 0, 0, (s) => {
    for (let i = 0; i < 4; i++) hewn(s, turned([-29.6 + 0.1 * i, table - 0.3, 35.8 + i * 2.7], 0), { half: [7.4, 0.3, 1.32], c: each([0.6, 0.46, 0.3], i, 0.1), seed: i + 5, stuff: ALP.board, e: 0.06 })
  }, { seen: 200 })
  site.draw((s) => {
    // The cheese, and the cloth over it: it hangs down at its sides and lies in folds.
    const c: V3 = [-26.9, table, 41.4], N = 30, rows: V3[][] = ([[0.04, 2.15], [0.55, 2.16], [0.93, 2.08], [1.03, 1.7], [1.12, 0.7], [1.3, 0.1], [1.62, 0.06]] as const).map(([r, y], i) => Array.from({ length: N }, (_, j): V3 => { const a = (j / N) * Math.PI * 2, wave = i < 3 ? 0 : (i - 2) * 0.055 * Math.sin(a * 9 + i * 0.3) + 0.05 * (i - 2) * Math.sin(a * 4 + 1); return [c[0] + Math.cos(a) * 2.6 * (r + wave), c[1] + y + 0.03 * Math.sin(a * 7), c[2] + Math.sin(a) * 2.6 * (r + wave)] }))
    skin(s, rows.reverse(), [0.74, 0.71, 0.63], ALP.wool)
    // The lamp: a foot of brass, a glass, a flame.
    const l = LAMP, turnedOf = (all: readonly (readonly [number, number])[], col: RGB, stuff: number): void => skin(s, all.map(([y, r]) => Array.from({ length: 14 }, (_, j): V3 => { const a = -(j / 14) * Math.PI * 2; return [l[0] + Math.cos(a) * r, table + y, l[2] + Math.sin(a) * r] })), col, stuff)
    turnedOf([[0, 1.3], [0.25, 1.35], [0.4, 0.5], [1.1, 0.3], [1.5, 1.05], [2.4, 1.2], [2.9, 0.6], [3.2, 0.55]], [0.62, 0.46, 0.17], ALP.brass)
    turnedOf([[3.5, 0.06], [3.9, 0.3], [4.5, 0.27], [5.3, 0.03]], [1, 0.72, 0.28], ALP.glow)
  }, { seen: 200 })
}
function door(site: Site): void {
  const [x0, x1, y0, y1] = DOOR, { mid, half } = across(x0, x1), z = WALL.z - 0.3, my = (y0 + y1) / 2, tall = (y1 - y0) / 2
  once(site, 'door', [mid, my, z], 0, Math.PI / 2, (s) => {
    for (let i = 0; i < 4; i++) hewn(s, turned([x0 + 1.5 + i * 3, my - 0.2, z], 0, 0, Math.PI / 2), { half: [tall - 0.3, 1.46, 0.22], c: each([0.43, 0.31, 0.2], i + 3, 0.14), seed: i + 3, e: 0.07, stuff: ALP.board })
    for (const k of [-1, 1]) hewn(s, turned([mid + k * (half + 0.6), my, z + 0.6], 0, 0, Math.PI / 2), { half: [tall + 0.8, 0.75, 0.5], c: each(HONEY, k + 9), seed: k + 9, e: 0.12 })
  }, { seen: 420, floor: 'wood' })
  once(site, 'lintel', [mid, y1, z], 0, 0, (s) => {
    hewn(s, turned([mid, y1 + 0.8, z + 0.6], 0), { half: [half + 1.7, 0.9, 0.55], c: each(HONEY, 5), seed: 5, e: 0.14 })
    for (const y of [y0 + 5, y1 - 6]) hewn(s, turned([mid, y, z + 0.34], 0), { half: [half - 0.6, 0.7, 0.18], c: BURNT, seed: y, e: 0.06, stuff: ALP.board })
    hewn(s, turned([mid, y0 + 0.35, z + 0.9], 0), { half: [half + 0.4, 0.45, 1], c: GREY, seed: 6, e: 0.2 })
  }, { seen: 420 })
  site.draw((s) => {
    // The latch: a ring of iron, bright where the hand goes.
    const o: V3 = [x1 - 2.4, y0 + 14.5, z + 0.42]
    for (let i = 0; i < 12; i++) { const [a, b] = [i, i + 1].map((v) => (v / 12) * Math.PI * 2), at = (t: number, r: number): V3 => [o[0] + Math.cos(t) * r, o[1] - 0.8 + Math.sin(t) * r, o[2]]; s.quad(at(a!, 0.62), at(a!, 0.85), at(b!, 0.85), at(b!, 0.62), [0, 0, 1], i > 6 && i < 11 ? [0.5, 0.48, 0.45] : [0.2, 0.19, 0.18], ALP.iron) }
    stone(s, turned(o, 0), [0.5, 0.5, 0.12], [0.2, 0.19, 0.18], 4, { stuff: ALP.iron, fine: 8, flat: 2 })
  }, { seen: 160 })
}
export function* walls(site: Site): Generator<void, void, void> {
  const { x, z, stone: top, back } = WALL
  // Where the ground meets it: a little under the grass.
  const ground = (px: (u: number) => number, pz: (u: number) => number) => (u: number): number => site.land(px(u), pz(u)) - 0.4
  yield* stones(site, { o: [x, 30, 0], yaw: Math.PI / 2, long: z, low: ground(() => x + 2.5, (u) => -u), high: top, lime: 0.05 })
  yield* stones(site, { o: [-x, 30, 0], yaw: -Math.PI / 2, long: z, low: ground(() => -x - 2.5, (u) => u), high: top, lime: 0.3, dry: true })
  yield* stones(site, { o: [0, 30, -z], yaw: Math.PI, long: x, low: ground((u) => -u, () => -z - 2.5), high: back, holes: [[-29, -17, 40, 73]], lime: -0.05 })
  site.draw((s) => {
    const dark: RGB = [0.13, 0.115, 0.1]
    plain(s, x - 0.45, z, x - 0.45, -z, 18, top + 0.4, [1, 0, 0], dark, ALP.rock)
    plain(s, -x + 0.45, -z, -x + 0.45, z, 18, top + 0.4, [-1, 0, 0], dark, ALP.rock)
    plain(s, x, -z + 0.45, -x, -z + 0.45, 40, back + 0.4, [0, 0, -1], dark, ALP.rock)
    // On top of the stones, where the timber begins.
    for (const k of [1, -1]) s.quad([k * x, top, -z], [k * (x - 3.2), top, -z], [k * (x - 3.2), top, z], [k * x, top, z], [0, 1, 0], ROCK, ALP.rock)
  }, { seen: 900 })
  yield* timber(site)
  yield
  site.draw((s) => {
    plain(s, x + 0.2, z, x + 0.2, -z, 18, 69, [1, 0, 0], GREY, ALP.beam)
    plain(s, -x - 0.2, -z, -x - 0.2, z, 18, 69, [-1, 0, 0], GREY, ALP.beam)
    for (const k of [1, -1]) for (const [y0, y1] of [[k > 0 ? top : 30, 68], [68, 86]] as const) { const w0 = y0 > 60 ? x : x + 0.2, w1 = y1 > 80 ? 2 : x; s.quad([-w0, y0, k * (z + 0.3)], [w0, y0, k * (z + 0.3)], [w1, y1, k * (z + 0.3)], [-w1, y1, k * (z + 0.3)], [0, 0, k], GREY, ALP.beam) }
  }, { solid: 'only', floor: 'wood' })
  for (const [i, w] of WINDOWS.entries()) sash(site, w, { open: i === 0, seed: i * 50 })
  yield
  room(site)
  lit(site)
  seenIn(site)
  door(site)
  yield
  // The one to the east, and the hole of the hay loft with its boards.
  site.draw((s) => {
    const [a, b, c, d] = EAST, e = x - 0.4
    s.quad([e - 1, c, b], [e - 1, c, a], [e - 1, d, a], [e - 1, d, b], [1, 0, 0], [0.13, 0.16, 0.2], STUFF.window)
    for (const [y0, y1, z0, z1] of [[c - 0.6, c + 0.2, a - 1, b + 1], [d - 0.2, d + 0.7, a - 1, b + 1], [c, d, a - 0.6, a + 0.3], [c, d, b - 0.3, b + 0.6], [c, d, (a + b) / 2 - 0.25, (a + b) / 2 + 0.25], [(c + d) / 2 + 0.6, (c + d) / 2 + 0.95, a, b]] as const) hewn(s, turned([e + (z1 - z0 > 9 ? 0.7 : 0), (y0 + y1) / 2, (z0 + z1) / 2], Math.PI / 2), { half: [(z1 - z0) / 2, (y1 - y0) / 2, z1 - z0 > 9 ? 0.7 : 0.25], c: HONEY, seed: y0 + z0, e: 0.06, stuff: ALP.board })
    for (const k of [1, -1]) {
      const [l0, l1, m0, m1] = LOFT, q = k * (z - 0.6)
      plain(s, k * l0, q - k * 0.8, k * l1, q - k * 0.8, m0, m1, [0, 0, k], DARK, ALP.board)
      for (let i = 0; i < 4; i++) hewn(s, turned([0, m0 + 0.7 + i * 1.2, q + k * 0.2], 0, k * 0.5), { half: [l1, 0.1, 0.55], c: each(GREY, i + 8), seed: i, e: 0.03, stuff: ALP.board })
    }
  }, { seen: 420 })
  back_(site)
}
/** Behind the house: the small door into the slope, in the shade, with a step worn hollow. */
function back_(site: Site): void {
  const [x0, x1] = [17, 29], y0 = site.land(23, -WALL.z - 3) + 0.2, y1 = y0 + 19, z = -WALL.z - 0.1, mid = (x0 + x1) / 2
  once(site, 'backdoor', [mid, y0 + 9, z], Math.PI, Math.PI / 2, (s) => {
    for (let i = 0; i < 4; i++) hewn(s, turned([x0 + 1.5 + i * 3, (y0 + y1) / 2, z], Math.PI, 0, Math.PI / 2), { half: [(y1 - y0) / 2, 1.46, 0.25], c: each([0.36, 0.32, 0.26], i, 0.14), seed: i + 60, e: 0.07, stuff: ALP.board })
    for (const x of [x0 - 0.8, x1 + 0.8]) hewn(s, turned([x, (y0 + y1) / 2, z - 0.4], Math.PI, 0, Math.PI / 2), { half: [(y1 - y0) / 2 + 0.6, 0.8, 0.7], c: GREY, seed: x, e: 0.16 })
  }, { seen: 260 })
  site.draw((s) => {
    hewn(s, turned([mid, y1 + 1, z - 0.4], Math.PI), { half: [8, 1.1, 0.8], c: GREY, seed: 61, e: 0.2 })
    stone(s, turned([mid, y0 - 0.5, z - 2.4], 0.03), [6.4, 0.9, 2.6], ROCK, 62, { stuff: ALP.flag, square: 0.1, fine: 14 })
  }, { solid: true, floor: 'stone', seen: 260 })
}
