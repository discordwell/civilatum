import { add, ball, box, clamp, dice, hex, mix3, mul, sub, tube, turned, unit, type RGB, type Ring, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { hills } from '../land/noise'
import type { Site } from '../types'
import { ALP } from './stuff'

// Stand-ins: the great things of the alp at their true size, as rough as they can be, so that whoever builds something else has them in his picture and knows how large everything is. Each goes as soon as its place has the real one: take its line out of
// STAND, and nothing else needs to change.

const GREY = hex(0x8f8a82), TIMBER = hex(0x8d7a64), ROOF = hex(0x77736c), BARK = hex(0x6b5442), NEEDLES = hex(0x1f4a2c), LEAVES = hex(0x5d8a34), HIDE = hex(0x7a3b22), CREAM = hex(0xe9dfcb), WHITE = hex(0xdfe3ea), SNOW = hex(0xf1f4fa)
const at = (o: V3, yaw = 0) => turned(o, yaw)
const ring = (o: V3, r: number): Ring => ({ o, x: [1, 0, 0], z: [0, 0, 1], rx: r, rz: r })
const solid = { solid: true } as const

function hut(site: Site): void {
  site.draw((s) => {
    // Its wall to the south, and what is behind that, is yard's.
    for (const k of [1, -1]) s.quad([42 * k, 19, 48 * k], [42 * k, 19, -48 * k], [42 * k, 47, -48 * k], [42 * k, 47, 48 * k], [k, 0, 0], GREY, ALP.wall)
    s.quad([42, 19, -48], [-42, 19, -48], [-42, 47, -48], [42, 47, -48], [0, 0, -1], GREY, ALP.wall)
    box(s, at([0, 57, 0]), [41, 11, 47], TIMBER, ALP.beam)
    box(s, at([0, 45.6, 54]), [41, 0.5, 6], TIMBER, ALP.board)
    s.room(12)
    for (const z of [47, -47]) for (const p of [[-41, 68, z], [41, 68, z], [0, 86.5, z]] as V3[]) s.corner(...p, 0, 0, Math.sign(z), TIMBER, ALP.beam)
    // Two planes of shingles, from the ridge over the walls.
    for (const k of [1, -1]) {
      const n = unit([k * 0.42, 1, 0]), top = (x: number, z: number, y = 0): V3 => [x * k, 88 - x * 0.42 + y, z]
      s.quad(top(0, -58), top(52, -58), top(52, 58), top(0, 58), n, ROOF, ALP.shingle)
      s.quad(top(0, -58, -1.2), top(52, -58, -1.2), top(52, 58, -1.2), top(0, 58, -1.2), mul(n, -1), ROOF, ALP.shingle)
      s.quad(top(52, -58), top(52, -58, -1.2), top(52, 58, -1.2), top(52, 58), [k, 0, 0], ROOF, ALP.board)
      for (const z of [-58, 58]) s.quad(top(0, z), top(0, z, -1.2), top(52, z, -1.2), top(52, z), [0, 0, Math.sign(z)], ROOF, ALP.board)
    }
    box(s, at([10, 90, -8]), [4, 8, 4], GREY, ALP.wall)
    // The plank from the slope to the ridge.
    box(s, turned([0, 86, -84], 0, 0, 0), [2.2, 0.4, 28], TIMBER, ALP.board)
  }, { ...solid, floor: 'wood', seen: 900 })
}
/** A trunk with roots, and where one still sees it a crown: `r` at the foot, how high. */
function spruce(site: Site, x: number, z: number, r: number, high: number): void {
  const y = site.land(x, z), n = Math.floor(x * 7 + z * 3)
  site.draw((s) => {
    tube(s, ([[-3, 1.9], [1, 1.35], [6, 1], [40, 0.86], [high * 0.6, 0.6], [high, 0.05]] as const).map(([h, k]) => ring([x, y + h, z], r * k)), { c: BARK, stuff: ALP.bark, segs: 18, wave: (a, i) => (i < 2 ? 0.22 * Math.sin(a * 5 + n) : 0.03 * Math.sin(a * 9 + n)) })
  }, { ...solid, floor: 'wood', seen: 900 })
  site.draw((s) => {
    for (let i = 0; i < 9; i++) {
      const u = i / 8, h = high * (0.34 + 0.64 * u), w = r * (5.4 - 4.7 * u)
      tube(s, [ring([x, y + h - w * 0.5, z], w), ring([x, y + h + w * 0.55, z], w * 0.12)], { c: mix3(NEEDLES, LEAVES, 0.12 * dice(n + i)), stuff: ALP.moss, segs: 14, wave: (a, k) => (k ? 0 : 0.2 * Math.sin(a * 7 + i)) })
    }
  }, { seen: 900 })
}
function appleTree(site: Site): void {
  const [x, z] = [-190, -26], y = site.land(x, z)
  site.draw((s) => {
    tube(s, ([[-2, 0, 5.4], [3, 0.4, 3.6], [14, 2, 2.9], [26, 5, 2.6], [40, 9, 1.4]] as const).map(([h, o, r]) => ring([x + o, y + h, z + o * 0.5], r)), { c: BARK, stuff: ALP.bark, segs: 16, wave: (a, i) => (i ? 0.08 : 0.3) * Math.sin(a * 5) })
    for (const [a, l] of [[0.4, 34], [2.3, 30], [3.9, 36], [5.4, 28]] as const) {
      const o: V3 = [x + 4, y + 22, z + 2], end: V3 = [x + 4 + Math.cos(a) * l, y + 34, z + 2 + Math.sin(a) * l]
      const go = sub(end, o), side = unit([go[2], 0, -go[0]])
      tube(s, [0, 0.5, 1].map((u) => ({ o: add(add(o, go, u), [0, 1, 0], u * 4), x: side, z: [0, 1, 0] as V3, rx: 1.7 - u * 1.2, rz: 1.7 - u * 1.2 })), { c: BARK, stuff: ALP.bark, segs: 10 })
    }
  }, { ...solid, floor: 'wood', seen: 700 })
  site.draw((s) => {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 8 + 30 * Math.sqrt(dice(i + 3)), k = 9 + 6 * dice(i)
      ball(s, at([x + 4 + Math.cos(a) * r, y + 46 + 22 * dice(i + 9) * (1 - r / 60), z + 2 + Math.sin(a) * r]), [k, k * 0.75, k], mix3(LEAVES, NEEDLES, 0.4 * dice(i + 5)), ALP.moss, 12)
    }
  }, { seen: 700 })
}
function greg(site: Site): void {
  const [x, z] = [-14, -206], y = site.land(x, z), f = turned([x, y, z], -0.35)
  const p = (a: number, b: number, c: number): V3 => add(add(add(f.o, f.x, a), f.y, b), f.z, c)
  site.draw((s) => {
    ball(s, { ...f, o: p(0, 7.5, 0) }, [15, 10.5, 9], HIDE, ALP.hide, 24)
    ball(s, { ...f, o: p(13, 12, 0) }, [7, 6, 5.4], HIDE, ALP.hide, 18)
    ball(s, { ...f, o: p(20, 13.5, 0) }, [5.4, 4.2, 4], HIDE, ALP.hide, 18)
    ball(s, { ...f, o: p(24.4, 12, 0) }, [3, 2.6, 3], CREAM, ALP.hide, 14)
    for (const k of [1, -1]) tube(s, [p(19, 17, 3 * k), p(19, 19, 7 * k), p(20.4, 22, 8 * k)].map((o, i) => ({ o, x: f.x, z: f.y, rx: 0.9 - i * 0.38, rz: 0.9 - i * 0.38 })), { c: CREAM, stuff: ALP.horn, segs: 8 })
  }, { ...solid, floor: 'cloth', seen: 600 })
}
function mill(site: Site): void {
  site.draw((s) => {
    box(s, at([226, 57, -56]), [11, 11, 13], TIMBER, ALP.board)
    s.room(12)
    for (const k of [1, -1]) s.quad([226 - 14 * k, 66, -71], [226, 79, -71], [226, 79, -41], [226 - 14 * k, 66, -41], unit([-k, 1, 0]), ROOF, ALP.shingle)
    // The wheel, against the light.
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; box(s, { o: [213, 52 + Math.sin(a) * 9.6, -56 + Math.cos(a) * 9.6], x: [1, 0, 0], y: [0, Math.sin(a), Math.cos(a)], z: [0, Math.cos(a), -Math.sin(a)] }, [1.6, 1.4, 0.2], TIMBER, ALP.board) }
  }, { ...solid, floor: 'wood', seen: 600 })
}
/** The needle in the clouds with its chapel. */
function needle(site: Site): void {
  const [x, z] = [352, -196]
  site.draw((s) => {
    tube(s, ([[-60, 26], [-8, 19], [20, 14], [44, 10], [58, 8.5], [60, 7]] as const).map(([y, r]) => ring([x, y, z], r)), { c: GREY, stuff: ALP.rock, segs: 22, wave: (a, i) => 0.13 * Math.sin(a * 3 + i * 1.3) + 0.08 * Math.sin(a * 7 - i) })
    box(s, at([x, 64.5, z]), [3.4, 4.5, 4], CREAM, ALP.wall)
    s.room(12)
    for (const k of [1, -1]) s.quad([x - 4.4 * k, 68.4, z - 5], [x, 73, z - 5], [x, 73, z + 5], [x - 4.4 * k, 68.4, z + 5], unit([-k, 1, 0]), ROOF, ALP.shingle)
  }, { ...solid, floor: 'stone', seen: 1200 })
}
/** Peaks, far out: only where they stand and how high, until `air` has the real ones. */
const PEAKS: readonly (readonly [deg: number, far: number, high: number, wide: number])[] = [
  [8, 1500, 330, 560], [24, 1900, 470, 700], [41, 1700, 300, 620], [63, 2200, 420, 820], [88, 2000, 280, 760], [112, 1800, 360, 640], [133, 2100, 520, 760], [156, 1700, 310, 620], [177, 1900, 430, 700], [201, 1500, 300, 560],
  [236, 900, 420, 620], [262, 1000, 640, 760], [288, 900, 460, 620], [325, 1500, 380, 600],
]
function peak(s: Sink, [deg, far, high, wide]: (typeof PEAKS)[number]): void {
  const a = (deg * Math.PI) / 180, o: V3 = [Math.cos(a) * far, 0, Math.sin(a) * far], out: V3 = [-Math.sin(a), 0, Math.cos(a)], N = 22, M = 12
  const p = (i: number, j: number): V3 => {
    const u = i / N - 0.5, v = j / M, k = Math.max(0, 1 - Math.abs(u) * 2), jag = hills(i * 0.9 + deg, j * 0.7, 3) * 0.12 + hills(i * 2.1, j * 1.7 + deg, 5) * 0.05
    const y = -40 + high * v * clamp(k ** 0.85 + jag, 0, 1.1)
    return add(add(o, out, u * wide), [Math.cos(a), 0, Math.sin(a)], (1 - v) * -wide * 0.32 + hills(i, j + deg, 7) * 22).map((c, n) => (n === 1 ? y : c)) as unknown as V3
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const [b, c, d, e] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], q = sub(c, b), r = sub(e, b)
    const n = unit([r[1] * q[2] - r[2] * q[1], r[2] * q[0] - r[0] * q[2], r[0] * q[1] - r[1] * q[0]]), m = n[1] < 0 ? mul(n, -1) : n
    const colour: RGB = b[1] > high * 0.24 && m[1] > 0.34 ? SNOW : mix3(hex(0x5d6474), WHITE, 0.2 * dice(i * 13 + j))
    s.quad(b, c, d, e, m, colour, ALP.rock)
  }
}

const STAND: Readonly<Record<string, (site: Site) => void>> = {
  hut, tree: appleTree, meadow: greg, brook: mill, rocks: needle,
  wood(site) { for (const [x, z, r, h] of [[-176, -214, 5.2, 230], [-208, -190, 4.6, 210], [-222, -232, 6, 260], [-190, -252, 5, 240], [-250, -206, 5.4, 250], [-262, -262, 6.2, 280], [-154, -262, 4.4, 220], [-128, -300, 5, 240], [-226, -290, 5.6, 260], [-300, -238, 5.8, 270], [-60, -336, 5.4, 250], [10, -344, 5, 240], [-180, -330, 6, 280]] as const) spruce(site, x, z, r, h) },
}
/** What stands for a place that is not built yet. */
export const standIn = (id: string) => (site: Site): void => STAND[id]?.(site)
/** And the peaks, for the map as a whole. */
export function peaks(site: Site): void { site.draw((s) => PEAKS.forEach((p) => peak(s, p)), { seen: 4000 }) }
