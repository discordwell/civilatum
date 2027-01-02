import { atIn, ball, box, cross, hex, tube, turned, type Frame, type Sink } from '../../../../deadwatch/ending/mesh'
import { hash, hills, mix, rise } from '../../../land/noise'
import type { Figure } from '../../../cast/craft/figure'
import { say } from '../../../ride'
import { poise } from '../../../ride/body'
import { throwHim } from '../../../ride/fling'
import { lineOf, onLine, type Line } from '../../../ride/rails'
import type { Actor, Many, Prop, RGB, Site, State } from '../../../types'
import { bell } from '../../bells'
import { WOOD } from '../../flora/leaves'
import { BEE } from '../../folk/insects'
import { looking, Pen, sizedBy } from '../../folk/pen'
import { hung } from '../../hung'
import { ALP } from '../../stuff'
import { cord, flowing, skin, stone, timber } from '../yard/form'
import { add, clamp, HIVES, mul, sub, unit, type V3 } from './plan'
import { rings, type Net } from './wood'

// Four bee hives on two beams, their boards to the sun, painted yellow, blue, white and green so long ago that one has to guess. Before them the air is full of bees. Down one side of the highest honey has run, from under its lid to the grass: whoever rolls into
// that sticks, and goes up it, slowly, with threads. On its lid hangs a bell. The bees make room for him; they mind only if somebody squeaks.

const { x: X, z: Z, yaw: YAW } = HIVES
/** Out of their doors, and along their row. */
const OUT: V3 = [Math.cos(YAW), 0, -Math.sin(YAW)], ROW: V3 = [-OUT[2], 0, OUT[0]]
interface Hive { /** Where in the row, how high its boxes are, one on the other; how it is turned a little. */ at: number; boxes: readonly number[]; paint: RGB; turn: number }
const WIDE = 3.4, DEEP = 4.1
/** The first is the one next to the tree, and the highest. */
const ROW_OF: readonly Hive[] = [
  { at: 13.4, boxes: [4.1, 4.0, 2.7], paint: hex(0xc9a440), turn: 0.03 }, { at: 4.6, boxes: [4.0, 2.7], paint: hex(0x6f9bb0), turn: -0.05 },
  { at: -4.4, boxes: [4.1, 4.1], paint: hex(0xccc5b2), turn: 0.02 }, { at: -13.2, boxes: [4.0, 2.6, 1.4], paint: hex(0x83a06a), turn: 0.06 },
]
const GREY: RGB = hex(0x8c8374), CUT: RGB = hex(0xa98f66), TIN: RGB = hex(0x9a9c98)
const point = (row: number, out: number, y: number): V3 => [X + ROW[0] * row + OUT[0] * out, y, Z + ROW[2] * row + OUT[2] * out]
const highOf = (h: Hive): number => h.boxes.reduce((a, b) => a + b, 0)
/** The top of the beams. */
let level = 0
const levelOf = (site: Pick<Site, 'land'>): number => (level = Math.max(...[-17, 0, 17].map((r) => { const p = point(r, 0, 0); return site.land(p[0], p[2]) })) + 3.4)
const frameOf = (h: Hive, y: number): Frame => turned(point(h.at, 0, y), YAW + h.turn)

function hive(s: Sink, h: Hive, n: number): void {
  let y = level
  const faded = (a: RGB, u: number): RGB => { const k = clamp(0.06 + 0.8 * u); return [mix(a[0], GREY[0], k), mix(a[1], GREY[1], k), mix(a[2], GREY[2], k)] }
  h.boxes.forEach((high, i) => {
    const f = { ...frameOf(h, y), o: add(point(h.at, 0, y), ROW, 0.06 * (hash(n, i) - 0.5)) }, p = (a: number, b: number, c: number): V3 => atIn(f, [a, b, c]), boards = Math.round(high / 2)
    // Boards one over the other; the paint has gone where the rain runs down and the sun stands, and each has its own idea of it.
    for (const [side, from, to, n0] of [[0, p(DEEP, 0, -WIDE), p(DEEP, 0, WIDE), f.x], [1, p(-DEEP, 0, WIDE), p(-DEEP, 0, -WIDE), mul(f.x, -1)], [2, p(DEEP, 0, WIDE), p(-DEEP, 0, WIDE), f.z], [3, p(-DEEP, 0, -WIDE), p(DEEP, 0, -WIDE), mul(f.z, -1)]] as const) for (let b = 0; b < boards; b++) {
      const lo = (b / boards) * high - (b ? 0.02 : -0.04), hi = ((b + 1) / boards) * high + (b === boards - 1 ? -0.04 : 0.02), seed = n * 31 + i * 7 + b * 3 + side, wear = hash(seed, 5) * 0.16 + (side === 0 ? 0.1 : 0)
      skin(s, 22, 6, (u, v) => add(add(add(from, sub(to, from), u), [0, 1, 0], mix(lo, hi, v)), n0, 0.05 * Math.sin(v * Math.PI) + 0.05 * hills(u * 6 + seed, v, 3)), { c: (u, v, q) => mul(faded(h.paint, wear + 0.75 * rise(0.12, 0.42, hills(u * 9 + seed, v * 1.6 + q[1], 9) * 0.7 + hills(u * 23 + seed, v * 3 + q[1], 5) * 0.5) + 0.55 * rise(0.35, 0, v) * rise(0.2, 0.7, hash(Math.floor(u * 14), seed)) + 0.4 * rise(0.44, 0.5, Math.abs(u - 0.5))), 0.86 + 0.14 * hash(seed, 8)), stuff: ALP.board })
      // Dark where one box stands on the other.
      if (b === boards - 1) s.quad(add(from, [0, 1, 0], hi - 0.02), add(to, [0, 1, 0], hi - 0.02), add(to, [0, 1, 0], hi + 0.12), add(from, [0, 1, 0], hi + 0.12), n0, [0.07, 0.055, 0.04], ALP.board)
    }
    // A strip to lift it by, on its two sides.
    for (const k of [-1, 1]) timber(s, p(-1.3, high * 0.62, k * (WIDE + 0.16)), p(1.3, high * 0.62, k * (WIDE + 0.16)), { stuff: ALP.board, cut: ALP.cut, c: faded(h.paint, 0.7), end: CUT, high: 0.17, wide: 0.16, n: n * 5 + i, along: 3 })
    y += high
  })
  const f = frameOf(h, level), p = (a: number, b: number, c: number): V3 => atIn(f, [a, b, c]), top = highOf(h)
  // Its door, a slit; and the board before it, on which one lands.
  s.quad(p(DEEP + 0.07, 0.2, 2.4), p(DEEP + 0.07, 0.2, -2.4), p(DEEP + 0.07, 0.75, -2.4), p(DEEP + 0.07, 0.75, 2.4), f.x, [0.02, 0.016, 0.012], ALP.board)
  timber(s, p(DEEP - 0.2, 0.02, 0), p(DEEP + 2.3, -0.3, 0), { stuff: ALP.board, cut: ALP.cut, c: faded(h.paint, 0.85), end: CUT, high: 0.12, wide: 2.9, n: n + 40, along: 3 })
  // The lid: boards with a sheet of tin over them that has been bent down at its edges, and a stone or two against the wind.
  timber(s, p(-DEEP - 0.35, top + 0.2, 0), p(DEEP + 0.55, top + 0.2, 0), { stuff: ALP.board, cut: ALP.cut, c: GREY, end: CUT, high: 0.2, wide: WIDE + 0.35, n: n + 50, along: 4 })
  skin(s, 16, 8, (u, v) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2, e = Math.max(rise(0.92, 1, Math.abs(a)), rise(0.92, 1, Math.abs(b))); return p(-b * (DEEP + 0.62) + 0.1, top + 0.46 - 0.34 * e + 0.035 * hills(a * 4 + n, b * 4, 7), a * (WIDE + 0.5)) }, { c: (u, v) => mul(TIN, 0.8 + 0.3 * hash(Math.floor(u * 5), n) * 0.4 + 0.12 * hills(u * 5, v * 5, n)), stuff: ALP.tin, flip: false })
}

/** The bell stands before the stones; one of them is where nobody comes by. */
const LID = (): V3 => { const h = ROW_OF[0]!; return point(h.at, 0, level + highOf(h) + 0.47) }

// ---- honey

export const HONEY = 'tree.honey'
/** Down the side of the highest hive that looks to the tree: from under its lid over the wood and the end of the beam into the grass. Points and which way is up for whoever goes there. */
function drip(site: Pick<Site, 'land'>): { at: V3[]; up: V3[] } {
  const h = ROW_OF[0]!, wall = h.at + WIDE + 0.1, top = level + highOf(h), foot = point(wall + 5.4, 0.4, 0), g = site.land(foot[0], foot[2])
  const p = (row: number, y: number, out = 0.4): V3 => point(row, out, y), side = ROW, flat: V3 = [0, 1, 0], lean = unit(add(flat, side, 0.9))
  return {
    at: [p(wall + 6.4, site.land(...at2(p(wall + 6.4, 0)))), p(wall + 4, g + 0.05), p(wall + 1.5, g + 0.7), p(wall + 0.45, g + 2.4), p(wall + 0.35, level + 1), p(wall + 0.3, level + 4.4), p(wall + 0.3, top - 2.2), p(wall + 0.55, top - 0.2), p(wall + 0.35, top + 0.75), p(wall - 1.1, top + 0.66), p(wall - 2.4, top + 0.5)],
    up: [flat, flat, lean, side, side, side, side, lean, unit(add(flat, side, 0.35)), flat, flat],
  }
}
const at2 = (p: V3): [number, number] => [p[0], p[2]]
const AMBER: RGB = [0.8, 0.49, 0.13]
/** How wide it has run out in the grass, from the middle of what lies there. */
const POOL_R = 2.3
/** Beside the wall of the highest hive, as that is turned: `out` along its front, `off` from the wood. */
function beside(out: number, y: number, off: number): V3 {
  const h = ROW_OF[0]!, mid = point(h.at, 0, 0), p = point(h.at + WIDE + off, out, y), [ct, st] = [Math.cos(h.turn), Math.sin(h.turn)], dx = p[0] - mid[0], dz = p[2] - mid[2]
  return [mid[0] + dx * ct + dz * st, y, mid[2] - dx * st + dz * ct]
}
/** Where the thread comes down, and where the middle of what lies there is: a little down the slope from it. Nothing grows in it (index.ts). */
const LANDS = [0.45, 0.72] as const
export const honeyLies = (): { at: V3; r: number } => ({ at: beside(LANDS[0] + 0.35, 0, LANDS[1] + 0.5), r: POOL_R })
/**
 * It has come out along the edge of the lid, thin and clear; it draws together as it runs, and has stopped where it got cold: each run at another height, and at its end each is a drop. One has got to the edge of the box, and from there it falls: a thread as thick as a
 * finger of his, that lays itself in rings where it lands, and a flat round pool of it, with one soft edge (two art directors, twice: "an orange plastic pipe"). In the net of the tree's own painter, which knows honey (draw/alp/crown.ts). There the paint says how
 * many metres of it one looks through, whether wood (0) or earth (1) lies under it, and how far it is a thread, through which one sees what is behind it, and no skin over something.
 */
export function* honey(net: Net, land: Site['land']): Generator<void, void, void> {
  levelOf({ land })
  const high = highOf(ROW_OF[0]!), on = beside
  // To which side each run comes down, where it has stopped (0: the lower edge of the boards, 1: the lid), and half as wide as it is.
  const runs: readonly (readonly [side: number, to: number, half: number])[] = [[-2.35, 0.8, 0.14], [-1.55, 0.3, 0.2], [-0.62, 0.58, 0.15], [0.45, -0.3, 0.36], [1.6, 0.44, 0.23], [2.45, 0.7, 0.15], [3, 0.86, 0.1]]
  const sways = (n: number, q: number): number => { const [side] = runs[n]!; return side + 0.07 * Math.sin(q * 7 + side) }
  /** Half as wide as a run is at a height: broad where it leaves what hangs under the lid, a neck, and at its end a round drop, half as wide again as that and more. */
  const wide = (n: number, q: number): number => {
    const [side, to, half] = runs[n]!, down = (q - to) * high, run = half * (1 + 1.5 * rise(0.78, 0.93, q) + 0.07 * Math.sin(q * 17 + side * 4))
    if (to < 0) return run * mix(0.5, 1, rise(-0.02, 0.62, q))
    const drop = half * 1.12, neck = drop * 0.6
    return Math.max(down > 0 && down < 2 * drop ? Math.sqrt(down * (2 * drop - down)) : 0, mix(0, mix(neck, run, rise(drop * 2.4, drop * 2.4 + 1.5, down)), rise(drop * 1.25, drop * 1.9, down)))
  }
  /** How thick it is there, in its middle. */
  const fat = (n: number, q: number): number => {
    const [, to, half] = runs[n]!, down = (q - to) * high, drop = half * 1.12, body = 0.05 + 0.3 * half
    return to < 0 ? body : body * rise(0, drop * 1.2, down) + 0.55 * drop * Math.sqrt(Math.max(0, 1 - ((down - drop) / drop) ** 2))
  }
  const smooth = (a: number, b: number, k: number): number => { const m = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + m * m * k * 0.25 }
  /** What hangs under the lid: a sheet, with a lower edge in bows. */
  const sheet = (a: number, q: number): number => { const h = 0.9 * (q - 0.875 - 0.024 * Math.cos(a * 4.3) - 0.016 * Math.sin(a * 9)) * 2.2; return (h > 0 ? 0.13 * (1 - Math.exp(-h / 0.06)) : h) - 0.6 * rise(2.75, 3.3, Math.abs(a)) }
  const thick = (a: number, q: number): number => {
    let h = sheet(a, q)
    for (const n of runs.keys()) {
      const w = wide(n, q)
      if (w <= 0) continue
      const x = (a - sways(n, q)) / w
      // Round across, and at its rim it meets the wood at a slant.
      h = smooth(h, x * x < 1 ? fat(n, q) * Math.sqrt(1 - x * x) : -0.24 * (x * x - 1), 0.1 * rise(0.72, 0.86, q) + 1e-4)
    }
    return Math.max(h, -0.2)
  }
  /** Every row has its corners where the runs have their edges: `c` from 0 to 1 over the whole width goes through each of them in turn, and the room between two is one step. So no edge goes up in stairs, however small it is on the picture (two art directors, 2027-01-02). */
  const ACROSS = 10, GAP = 2, COLS = runs.length * (ACROSS + GAP) + GAP
  const across = (i: number, q: number): number => {
    const n = Math.floor(i / (ACROSS + GAP)), k = i - n * (ACROSS + GAP), edge = (m: number, side: -1 | 1): number => (m < 0 ? -3.35 : m >= runs.length ? 3.35 : sways(m, q) + side * Math.max(wide(m, q), 0.004))
    // (Where two have grown together under the lid they meet in the middle.)
    const meets = (m: number): number => (edge(m, 1) + edge(m + 1, -1)) / 2, left = (m: number): number => Math.max(edge(m, -1), meets(m - 1)), right = (m: number): number => Math.min(edge(m, 1), meets(m))
    if (n < runs.length && k >= GAP) { const u = (k - GAP) / ACROSS; return mix(left(n), right(n), 0.5 - 0.5 * Math.cos(Math.PI * u)) }
    return mix(n ? right(n - 1) : -3.35, n < runs.length ? left(n) : 3.35, k / GAP)
  }
  const levels = [...new Set([...Array.from({ length: 41 }, (_, j) => (j / 40) * 0.995), ...Array.from({ length: 10 }, (_, j) => 0.85 + j * 0.012), ...runs.flatMap(([, to, half]) => (to < 0 ? [] : Array.from({ length: 9 }, (_, j) => to + (half * 1.12 * (1 - Math.cos((j / 8) * Math.PI)) * 1.06) / high))).map((q) => Math.round(q * 2000) / 2000)])].sort((p, q) => p - q)
  const put = function* (cols: number, rows: number, f: (i: number, j: number) => { p: V3; h: number; n?: V3 }, out: V3, earth = 0): Generator<void, void, void> {
    const all: { p: V3; h: number; n?: V3 }[] = []
    for (let j = 0; j <= rows; j++) {
      if (j % 24 === 23) yield
      for (let i = 0; i <= cols; i++) all.push(f(i, j))
    }
    yield
    const g = (i: number, j: number): V3 => all[clamp(j, 0, rows) * (cols + 1) + clamp(i, 0, cols)]!.p, base = net.many
    all.forEach(({ p, h, n }, k) => {
      // What goes round closes: its first column and its last have the same neighbours, or a seam stands in the light.
      const i = k % (cols + 1), j = Math.floor(k / (cols + 1)), round = (n: number): number => (earth ? (n + cols) % cols : n), m = n ?? unit(cross(sub(g(round(i + 1), j), g(round(i - 1), j)), sub(g(i, j + 1), g(i, j - 1))))
      net.corner(p, earth && !j ? [0, 1, 0] : m[0] * out[0] + m[1] * out[1] + m[2] * out[2] < 0 ? mul(m, -1) : m, [clamp(h), earth, 0], 3)
    })
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, four = [a, a + 1, a + cols + 2, a + cols + 1] as const
      // What lies in the wood nobody sees.
      if (!earth && four.every((k) => all[k]!.h < 0.001)) continue
      net.order.put(base + four[0], base + four[1], base + four[2], base + four[0], base + four[2], base + four[3])
    }
  }
  const at = (a: number, q: number, h: number): V3 => on(a, level + 0.06 + q * high, 0.03 + h)
  yield* put(COLS, levels.length - 1, (i, j) => {
    const q = levels[j]!, a = across(i, q), h = thick(a, q), e = 0.012, f = e / high
    // Which way it looks is asked of what it is and not of its net: a hair in from its rim, for there it stands upright.
    const n = unit(cross(sub(at(a + e, q, Math.max(0, thick(a + e, q))), at(a - e, q, Math.max(0, thick(a - e, q)))), sub(at(a, q + f, Math.max(0, thick(a, q + f))), at(a, q - f, Math.max(0, thick(a, q - f))))))
    return { p: at(a, q, h), h, n }
  }, [ROW[0], 0.1, ROW[2]])
  type Bit = readonly [out: number, y: number, off: number, r: number]
  // Where it leaves the wood it goes over from a skin on that into a thread: all at once that was a step.
  const hangsFree = (y: number): number => (y > level + 1.2 ? 1 : rise(level + 0.35, level - 0.9, y))
  const runny = (bits: readonly Bit[], sides: number): void => net.tube(bits.map(([out, y, off, r]) => ({ at: on(out, y, off), r, age: 3 })), { sides, paint: (at, _n, i) => [clamp((bits[i]?.[3] ?? 0) * 2), 0, hangsFree(at[1])] })
  const pool = honeyLies(), lands = on(LANDS[0], 0, LANDS[1]), g = land(...at2(lands))
  // A round cap with a fat edge, and where the thread comes down it lies a little higher, in rings that have not run into one another yet.
  const lies = (x: number, z: number, v: number): number => { const d = Math.hypot(x - lands[0], z - lands[2]); return 0.115 * Math.sqrt(Math.max(0, 1 - v ** 7)) + 0.17 * Math.exp(-((d / 0.5) ** 2)) * (1 + 0.07 * Math.cos(d * 27)) }
  const top = g + lies(lands[0], lands[2], 0.2)
  // From the edge of the box: as thick as what comes down to it, and the longer it falls the thinner it is drawn, as a tap's water is. Near the ground it begins to swing, and lays itself down in rings.
  // (Its upper end is in the wood: one saw where it had been cut off.)
  const from = level + 0.6, falls = (u: number): number => 0.095 + 0.085 * Math.exp(-((u / 0.14) ** 1.5)) + 0.01 * Math.sin(u * 21), TURNS = 3.4, ROUND = 0.2
  const bits: Bit[] = Array.from({ length: 40 }, (_, i): Bit => { const u = (i / 39) ** 1.25, swings = ROUND * rise(0.82, 1, u); return [LANDS[0] + swings * Math.cos(-2.2 * (1 - u) * 8) * u, mix(from, top + 0.36, u), mix(0.02, LANDS[1], rise(0, 0.5, u) * 0.16 + 0.84 * u) - 0.36 * (1 - rise(0, 0.11, u)) + swings * Math.sin(-2.2 * (1 - u) * 8) * u, falls(u) * mix(1, 0.86, rise(0.6, 1, u))] })
  for (let i = 1; i <= 64; i++) { const u = i / 64, a = u * TURNS * Math.PI * 2, r = ROUND + 0.17 * u; bits.push([LANDS[0] + r * Math.cos(a), top + 0.36 - 0.44 * u, LANDS[1] + r * Math.sin(a), 0.082 + 0.022 * u]) }
  runny(bits, 12)
  // Two of the drops above have let go of a thread, and that has torn: it has drawn itself up, and a small drop hangs at its end. That of the first one still gets longer now and then, lets go, and falls into what lies below (`limp` under 0: WOOD_VERTEX in draw/alp/crown.ts).
  const TORN = [[0, 0.05], [0.07, 0.1], [0.2, 0.06], [0.42, 0.03], [0.7, 0.022], [0.84, 0.03], [0.92, 0.066], [0.975, 0.05], [1, 0.01]] as const, FALLS = [[0.86, 0.008], [0.875, 0.04], [0.91, 0.062], [0.945, 0.066], [0.98, 0.045], [1, 0.006]] as const
  for (const [n, long] of [[2, 1.3], [4, 1.6]] as const) {
    const [side, to, half] = runs[n]!, hangs = (bits: readonly (readonly [number, number])[], limp: (u: number) => number): void => net.tube(bits.map(([u, r]) => ({ at: on(side + 0.07 * Math.sin(to * 7 + side), level + 0.06 + (to + 0.03) * high - long * u, 0.16 + half * 0.5), r, age: 3, limp: limp(u) })), { sides: 10, paint: (at, _n, i) => [clamp(bits[i]![1] * 2), 0, hangsFree(at[1])] })
    hangs(TORN, (u) => (n === 2 ? -(u ** 1.5) : 0))
    if (n === 2) hangs(FALLS, () => -2)
  }
  yield
  yield* put(72, 22, (i, j) => {
    const a = (i / 72) * Math.PI * 2, v = Math.sin((j / 22) * Math.PI * 0.5), r = v * POOL_R * (0.94 + 0.17 * hills(Math.cos(a) * 1.3 + 3, Math.sin(a) * 1.3, 5) + 0.06 * hills(Math.cos(a) * 3.1, Math.sin(a) * 3.1 + 7, 9)), x = pool.at[0] + Math.cos(a) * r, z = pool.at[2] + Math.sin(a) * r, h = lies(x, z, v)
    // Its rim goes down into the earth, in bays and tongues, for it ran where the ground let it: as a circle it was a plate (a stranger, 2027-01-02).
    const over = h - 0.3 * v ** 14
    // (What one looks through: a hand in its middle, a finger near its rim, and there nothing.)
    return { p: [x, land(x, z) + over, z], h: Math.max(0, over) * mix(2.3, 0.45, v ** 1.6) }
  }, [0, 1, 0], 1)
}

interface StickyMe { /** How far up it he is, in metres, and how fast; -1: he is not in it. */ along: number; v: number; /** How far beside its line he still is. */ from: V3; /** The tick at which he was last on his way up it, and at which his wheel last stood in what lies below. */ out: number; wet: number; /** Where threads hang from it, the newest last. */ holds: V3[] }
/** Ticks after which the last thread has torn. */
const LETS_GO = 55
/** Its line, as the engine's rails have theirs; but none of those would hold somebody who goes up a wall as slowly as this. */
let line: Line | null = null
/** Slow, however hard he pushes; and what he has touched does not let go of him at once. */
const sticky: Actor<StickyMe> = {
  id: HONEY, at: point(18, 0, 45), wakes: 60, seen: 90,
  begin: () => ({ along: -1, v: 0, from: [0, 0, 0], out: -1000, wet: -1000, holds: [] }),
  step(me, s) {
    const r = s.ride
    if (!line || r.kind !== 'wheel') return
    if (me.along < 0) {
      if (me.holds.length && s.tick - Math.max(me.out, me.wet) > LETS_GO) me.holds = []
      // Whoever only rolls through what lies there pulls threads out of it, too.
      const pool = honeyLies(), [x, y, z] = r.at
      if (!s.held && !s.fall && r.air < 1 && Math.hypot(x - pool.at[0], z - pool.at[2]) < pool.r - 0.2 && y < level) {
        if (s.tick - me.wet > 100) say(s, 'honey', 1, r.at, 0.5, HONEY)
        me.wet = s.tick
        if (Math.abs(r.v) > 0.3 && s.tick % 8 === 0) me.holds = [...me.holds.slice(-6), [x + (hash(s.tick, 2) - 0.5) * 0.7, y + 0.05, z + (hash(s.tick, 3) - 0.5) * 0.7]]
      }
      const o = onLine(line, 0), d = sub(r.at, o.at), goes = (Math.cos(r.yaw) * o.go[0] - Math.sin(r.yaw) * o.go[2]) * r.v
      if (s.held || s.rail || s.fall || s.tick - me.out < 90 || Math.hypot(d[0], d[2]) > 2.4 || Math.abs(d[1]) > 1.6 || goes < 0.6) return
      Object.assign(me, { along: 0, v: goes, from: sub(r.at, o.at) })
      s.held = HONEY
      say(s, 'honey', 2, r.at, 1, HONEY)
    }
    if (s.held !== HONEY) { me.along = -1; return }
    const { drive, jump } = s.input
    // Space tears him out of it.
    if (jump && me.along > 1.5) {
      me.along = -1
      s.held = null
      r.up = [0, 1, 0]
      throwHim(s, add(mul(ROW, 5), [0, 4, 0]), true)
      say(s, 'honey', 2, r.at, 1, HONEY)
      return
    }
    // It gives a little at a time.
    me.v = mix(me.v, drive > 0 ? 3.3 * (0.75 + 0.45 * Math.sin(s.tick * 0.21)) : drive < 0 ? -2.4 : 0, 0.09)
    me.along += me.v / 60
    me.out = s.tick
    const p = onLine(line, me.along), side = cross(p.go, p.up)
    const over = me.along >= line.long, back = me.along < 0
    me.from = mul(me.from, 0.9)
    const yaw = Math.atan2(side[0], side[2]), off = Math.atan2(Math.sin(yaw - r.yaw), Math.cos(yaw - r.yaw))
    Object.assign(r, { at: add(p.at, me.from), up: over || back ? [0, 1, 0] : p.up, yaw: r.yaw + off * 0.25, v: over ? 3 : back ? -2.5 : 0, side: 0, vy: 0, air: 0, lean: r.lean * 0.92, leanV: 0, floor: 'mud', crouch: 0, wait: null, danger: 0, turn: r.turn + me.v / 60 })
    poise(r).fore = 0.5 * Math.sin(s.tick * 0.21)
    if (over || back) { me.along = -1; s.held = null; r.help = 40 }
    if (s.tick % 9) return
    me.holds = [...me.holds.slice(-6), add(add(p.at, OUT, (hash(s.tick, 1) - 0.5) * 1.6), p.up, -0.1)]
    if (s.tick % 27 === 0) say(s, 'honey', 1, p.at, 0.4, HONEY)
  },
  // Whoever points at it gets there.
  lure: (me) => (me.along < 0 && line ? onLine(line, 0).at : null),
  draw(me, sink, s) {
    const r = s.ride
    if (r.kind !== 'wheel' || !me.holds.length) return
    const late = clamp((s.tick - Math.max(me.out, me.wet)) / LETS_GO), up = r.up ?? [0, 1, 0]
    me.holds.forEach((h, i) => {
      const rim = add(add(r.at, up, 0.25 + 0.2 * (i % 3)), OUT, ((i % 4) - 1.5) * 0.22), foot = add(h, h[1] > level + 0.5 ? mul(ROW, -0.36) : [0, -0.2, 0]), d = sub(rim, foot), far = Math.hypot(...d), thin = (0.13 - 0.016 * Math.min(far, 5)) * (1 - late)
      if (far < 0.4 || thin < 0.012 || far > 9) return
      // It hangs through, and thins out in its middle.
      // (It comes slanting out of what it hangs from: broad there, and cut off flat before it, it had been the head of an axe.)
      const line = [0, 0.1, 0.22, 0.4, 0.6, 0.8, 0.92, 1].map((u): V3 => add(add(foot, d, u), [0, -1, 0], 0.16 * far * 4 * u * (1 - u)))
      tube(sink, rings(line, [0.95, 0.85, 0.7, 0.56, 0.5, 0.62, 0.95, 1.5].map((k) => k * thin)), { c: AMBER, stuff: ALP.resin, segs: 9 })
    })
  },
}

// ---- bees

/** From afar each is a grain of gold with the sun in it; near by she is the bee of the meadow (alp/folk/insects.ts), with her fur and her eyes. */
const GRAIN: Prop = { id: 'alp bee', seen: 170, draw: (s) => ball(s, turned([0, 0, 0], 0), [0.2, 0.11, 0.11], hex(0xf0c060), ALP.wool, 6) }
const MANY = 60, NEAR = 30
interface BeesMe { /** The tick at which somebody squeaked, and where he is now. */ cross: number; him: V3; tick: number; night: number; hums: number }
/** Where bee number `i` is, and which way she looks. */
function flies(i: number, t: number, out: Float64Array): number {
  const h = ROW_OF[i % 4]!, own = hash(i, 1), T = 5.5 + 6 * hash(i, 2), u = (t / T + own) % 1, goes = u < 0.46, v = goes ? u / 0.46 : 1 - (u - 0.46) / 0.54
  // Out quickly and up over the meadow; back low and in curls, and a moment in the air before the board.
  const k = goes ? v * v * (1.6 - 0.6 * v) : v ** 1.3, far = 12 + 34 * hash(i, 3), turn = (hash(i, 4) - 0.5) * 2.1, w = goes ? 0.5 : 1.5
  const door = DEEP + 0.6, a = turn * k, x = door + far * k * Math.cos(a), z = h.at + (hash(i, 5) - 0.5) * 3.6 + far * k * Math.sin(a) + w * Math.sin(t * (2.1 + own) + i) * Math.min(1, k * 6), high = 0.5 + (goes ? 15 : 9) * k * (0.35 + 0.9 * hash(i, 6)) + w * 0.6 * Math.sin(t * (3.1 + own) + i * 2)
  out[0] = X + OUT[0] * x + ROW[0] * z
  out[1] = level + high
  out[2] = Z + OUT[2] * x + ROW[2] * z
  return v < 0.03 ? 0 : 1
}
const places = new Float32Array(MANY * 12), pen = new Pen(BEE as unknown as Figure), a = new Float64Array(3), b = new Float64Array(3)
const bees: Actor<BeesMe> = {
  id: 'tree.bees', at: point(0, 12, 45), wakes: 190, seen: 0, hears: 30,
  begin: () => ({ cross: -10000, him: [0, 0, 0], tick: 0, night: 0, hums: 0 }),
  where: () => point(0, 6, level + 4),
  heard(me, s) { me.cross = s.tick; say(s, 'bees', 3, s.ride.at, 1, 'cross') },
  step(me, s) {
    me.him = s.fall ? s.fall.him.at : add(s.ride.at, [0, 1, 0], 2.4)
    me.tick = s.tick
    me.night = s.night ?? 0
    const near = Math.hypot(me.him[0] - X, me.him[2] - Z)
    if (near < 34 && s.tick - me.hums > 150) { me.hums = s.tick; say(s, 'hum', 1, point(0, 8, level + 3), clamp(1 - near / 40), 'bees') }
  },
  copies: (me): readonly Many[] => { swarm(me); return [{ prop: GRAIN, at: places, n: far }] },
  herds: () => (pen.n ? [pen.done()] : []),
  draw() {},
}
let far = 0
/** Puts all of them where they are now. */
function swarm(me: BeesMe): void {
  const n = Math.round(MANY * clamp(1 - me.night * 1.6)), t = me.tick / 60, angry = clamp((s6(me) - 0) / 40)
  far = pen.n = 0
  for (let i = 0; i < n; i++) {
    if (!flies(i, t, a)) continue
    flies(i, t + 0.06, b)
    // Room for him: they go round him as water goes round a stone.
    for (const p of [a, b]) {
      const dx = p[0]! - me.him[0], dy = p[1]! - me.him[1], dz = p[2]! - me.him[2], d = Math.hypot(dx, dy, dz) || 1
      if (angry && i % 3 === 0) {
        const q = t * (5 + 3 * hash(i, 7)) + i * 2 + (p === b ? 0.3 : 0), r = 2.2 + 1.3 * Math.sin(t * 3 + i), e = angry
        p[0] = mix(p[0]!, me.him[0] + Math.cos(q) * r, e); p[1] = mix(p[1]!, me.him[1] + 0.5 + Math.sin(q * 1.3 + i) * 1.4, e); p[2] = mix(p[2]!, me.him[2] + Math.sin(q) * r, e)
      } else if (d < 6) { const m = (6 - d) * 0.75 / d; p[0]! += dx * m; p[1]! += dy * m; p[2]! += dz * m }
    }
    const x = unit([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]! + 1e-6]), f = looking([a[0]!, a[1]!, a[2]!], x), big = 0.8 + 0.2 * hash(i, 8)
    if (Math.hypot(a[0]! - me.him[0], a[1]! - me.him[1], a[2]! - me.him[2]) > NEAR) { places.set([...f.o, ...f.x, ...f.y, ...f.z], far++ * 12); continue }
    // Her wings are a blur, up and down.
    const beat = 0.5 * Math.sin(t * 61 + i * 2)
    pen.put(sizedBy(f, big), (bone) => (bone === 'wingR' ? -beat : bone === 'wingL' ? beat : 0), hash(i, 9))
  }
}
/** Ticks for which they still mind: up quickly, and in the last second they think of something else. */
const s6 = (me: BeesMe): number => { const t = me.tick - me.cross; return t < 0 || t > 330 ? 0 : Math.min(t, 330 - t) }

export function* hives(site: Site): Generator<void, void, void> {
  levelOf(site)
  // The two beams, on blocks of what was left of a larch.
  site.draw((s) => {
    for (const k of [-1, 1]) timber(s, point(-18.4, k * 2.5, level - 0.85), point(18.6, k * 2.5 + 0.2, level - 0.85), { stuff: ALP.beam, cut: ALP.cut, c: GREY, end: CUT, high: 0.85, wide: 0.9, n: 60 + k, bow: 0.2, twist: 0.1, along: 12 })
    for (const r of [-15, 0.4, 15]) for (const k of [-1, 1]) { const p = point(r + k * 0.4, k * 2.6, 0), g = site.land(p[0], p[2]); timber(s, [p[0], g - 0.7, p[2]], [p[0] + 0.05, level - 1.7, p[2]], { stuff: ALP.beam, cut: ALP.cut, c: hex(0x857865), end: CUT, high: 1.25, wide: 1.2, n: 70 + r + k, square: 2, bow: 0.04, round: 12, along: 3 }) }
  }, { solid: true, floor: 'wood', seen: 420 })
  yield
  // Nobody gets under it, nor between two of them: he had sat there wedged for three seconds.
  site.draw((s) => {
    const g = Math.min(...[-17, 0, 17].map((r) => site.land(...at2(point(r, 3, 0))))) - 1, slab = (low: number, top: number, deep: number, half: number, row = 0): void => box(s, turned(point(row, 0, (low + top) / 2), YAW), [deep, (top - low) / 2, half], GREY)
    slab(g, level - 0.05, 3.35, 18.5)
    slab(level - 1, level + 6.5, DEEP - 0.2, 14)
  }, { solid: 'only', floor: 'wood' })
  for (const [n, h] of ROW_OF.entries()) { site.draw((s) => hive(s, h, n), { solid: true, floor: 'wood', seen: 420 }); yield }
  site.draw((s) => {
    for (const [n, h] of ROW_OF.entries()) for (let i = 0; i < (n === 0 ? 1 : 2); i++) { const f = frameOf(h, level + highOf(h) + 0.5); stone(s, atIn(f, [n === 0 ? -2.7 : 0.8 - i * 2.4, 0.42, (n === 0 ? -1.9 : (hash(n, i) - 0.5) * 2.4)]), [1.05 - 0.2 * i, 0.62, 0.85], hex(0x8f8b82), ALP.rock, n * 3 + i, 10) }
  }, { solid: true, floor: 'stone', seen: 300 })
  // A bent hazel, stuck between two boxes, and the bell on it.
  const lid = LID(), top = add(add(lid, [0, 1, 0], 6.1), OUT, -0.4)
  site.draw((s) => {
    cord(s, [add(add(lid, OUT, -3.9), ROW, -2.2), add(add(lid, OUT, -3.7), [0, 1, 0], 3.4), add(add(lid, OUT, -2.6), [0, 1, 0], 6.2), add(top, [0, 1, 0], 0.5), add(top, OUT, 0.35)], (u) => 0.2 - 0.09 * u, hex(0x7a6246), ALP.bark, 8)
    cord(s, [add(top, [0, 1, 0], 0.42), top], 0.07, hex(0xa88f63), ALP.rope, 6)
  }, { seen: 260 })
  bell(site, { id: 'hives', at: top, note: 5 })
  lamp(site)
  const { at, up } = drip(site)
  line = lineOf({ id: HONEY, kind: 'slide', points: at, ups: up, reach: 0 })
  site.actor(sticky)
  site.actor(bees)
  // Before what lies there and a little to one side of it, looking along the thread: in the middle of it he had stood before all of it.
  site.spot('honey', ...at2(point(ROW_OF[0]!.at + WIDE + 4.6, 2.3, 0)), Math.atan2(ROW[2], -ROW[0]) + 0.24)
  site.spot('hives', ...at2(point(30, 1, 0)), Math.atan2(ROW[2], -ROW[0]))
  site.lens({ id: HONEY, at: point(17, 0, level + 6), half: [9, 14, 9], blend: 0.9, eye: (s, shape) => (s.held === HONEY ? sticks(s, shape) : null) })
}
/**
 * Whoever looks after the bees has hung a lantern on the front corner of the highest hive, an arm's length before its door: from dusk on its light goes flat over the boards down which the honey runs, and into that. Without it he hung on a black box there at night, and the honey was roofing tar (two art directors, 2027-01-02).
 */
function lamp(site: Site): void {
  const y = level + 10.5, at = beside(DEEP + 1.5, y, 1.75), iron = [0.13, 0.12, 0.115] as const
  site.draw((s) => {
    cord(s, flowing([beside(DEEP - 0.3, y - 0.5, -0.5), beside(DEEP + 0.4, y + 0.35, 0.35), beside(DEEP + 1.2, y + 0.5, 1.35), beside(DEEP + 1.62, y + 0.2, 1.9), at], 4), 0.1, iron, ALP.iron, 6)
    cord(s, flowing([beside(DEEP - 0.3, y - 2.1, -0.4), beside(DEEP + 0.5, y - 0.9, 0.5), beside(DEEP + 1, y + 0.44, 1.1)], 4), 0.08, iron, ALP.iron, 6)
  }, { seen: 200 })
  hung(site, { id: 'tree.hives.lamp', at, pool: beside(DEEP + 1.5, site.land(at[0], at[2]), 1.75), r: 12 })
}
/** From the sunny side, with the honey running down beside him and his head before the meadow and not before the boards; and it leans over with him by sixteen degrees: upright he hung there head down, off a black box, and one took three looks to find his face (two art directors, 2027-01-02: one of five pictures never to let out of the house); and leaning twice as far "the world is on its side, I am lost" (somebody who had never seen it). */
const sticks = (s: State, shape: number) => { const p = s.ride.at, k = shape < 1 ? 1.24 : 1; return { at: add(add(add(p, ROW, 5.9 * k), OUT, 7.4 * k), [0, 1, 0], 1.2), aim: add(add(p, ROW, 1), [0, 1, 0], 0.8), up: add([0, 1, 0], ROW, 0.28), wide: 0.88, on: add(p, [0, 1, 0], 1) } }
