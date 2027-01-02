import { add, along, mul, sub, tube, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hash, hills, mix, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { CELL, drawn, HALF, type Ground } from '../../drawn'
import { brook } from '../../stream'
import { ALP } from '../../stuff'
import { lump, lumps, pieces, skin } from '../rocks/skin'

// The cliff in which the pasture ends, all the way round from the wall in the north-east over the south to the wall in the north-west. The land itself falls a hundred metres over four of its points there, and painted from above that was one row of
// points pulled down (two art directors, 2027-01-02). So before it stands what would be there: a hand of soil with roots hanging out of it, and below that gneiss in beds, each broken off along its own joints, in and out, with a ledge wherever
// the one below it has held better. Nobody stands on it: whoever goes over the edge falls past it.

/** From which degree to which (from the east over the south), and how far from one column of corners to the next near by. */
const FROM = -48.5, TO = 207, STEP = 1.15
/** Columns to a stretch: each is a prop of its own, with a plainer one for farther away. */
const LONG = 32
/** Down to here one may look: the clouds begin higher up. */
const FOOT = -26
/** So deep the fine part goes, below that the beds are thick and there are fewer columns. */
const FINE = 30

/** How far down a row of `stands` is, and which row that is: a quarter of a metre each where the land goes over the edge, then a metre. */
const deepAt = (k: number): number => (k < 16 ? k / 4 : k - 12), rowOf = (deep: number): number => (deep < 4 ? deep * 4 : deep + 12)
/** One point of the rim: where the land goes over the edge, which way out of it is, how high the turf is there and round about, how far out the land stands so far down (`deepAt`), and how much water comes over it. */
interface Column { x: number; z: number; out: readonly [number, number]; top: number; even: number; stands: Float32Array; wet: number; s: number }

/** The foot of it, where the land goes down into the clouds: a line with a point every STEP metres, and outside on its left. It is read off the land itself, and so goes round whatever somebody has cut out of the edge (places/edge has a gap in it). */
const LEVEL = -20
function foot(node: (i: number, j: number) => number): { x: number; z: number; s: number }[] {
  const over = (i: number, j: number): boolean => node(i, j) > LEVEL, key = (i: number, j: number, down: boolean): number => (j * 1000 + i) * 2 + (down ? 1 : 0)
  const on = (i: number, j: number, di: number, dj: number): [number, number] => { const a = node(i, j), b = node(i + di, j + dj), u = (LEVEL - a) / (Math.max(b, -60) === b ? b - a : -60 - a || 1); return [(i + di * clamp(u)) * CELL - HALF, (j + dj * clamp(u)) * CELL - HALF] }
  // Each square through which it goes has two sides it crosses: in at the one, out at the other, the land always on the same hand.
  const next = new Map<number, { to: number; at: [number, number] }>(), wide = HALF / CELL
  for (let j = 1; j < wide * 2 - 1; j++) for (let i = 1; i < wide * 2 - 1; i++) {
    const a = over(i, j), b = over(i + 1, j), c = over(i + 1, j + 1), d = over(i, j + 1)
    if (a === b && b === c && c === d) continue
    const way = (Math.atan2((j + 0.5) * CELL - HALF, (i + 0.5) * CELL - HALF) * 180) / Math.PI, turn = way < -90 ? way + 360 : way
    if (turn < FROM || turn > TO || Math.hypot(i - wide, j - wide) < 90) continue
    const sides = [[a, b, key(i, j, false), () => on(i, j, 1, 0)], [b, c, key(i + 1, j, true), () => on(i + 1, j, 0, 1)], [c, d, key(i, j + 1, false), () => on(i, j + 1, 1, 0)], [d, a, key(i, j, true), () => on(i, j, 0, 1)]] as const
    for (const [p, q, from, at] of sides) if (p && !q) { const end = sides.find(([m, n]) => !m && n)!; next.set(from, { to: end[2], at: at() }) }
  }
  // The longest of them: a hole in the land has one too.
  const ends = new Set([...next.values()].map((n) => n.to))
  let line: [number, number][] = []
  for (const first of next.keys()) {
    if (ends.has(first)) continue
    const all: [number, number][] = []
    for (let n = next.get(first); n && all.length < 4000; n = next.get(n.to)) all.push(n.at)
    if (all.length > line.length) line = all
  }
  const out = [{ x: line[0]![0], z: line[0]![1], s: 0 }]
  let left = STEP, s = 0
  for (let i = 1; i < line.length; i++) {
    let a = line[i - 1]!, l = Math.hypot(line[i]![0] - a[0], line[i]![1] - a[1])
    const b = line[i]!
    while (l >= left) { const u = left / l; a = [mix(a[0], b[0], u), mix(a[1], b[1], u)]; s += STEP; out.push({ x: a[0], z: a[1], s }); l -= left; left = STEP }
    left -= l
  }
  return out
}

function* columns(site: Site): Generator<void, Column[]> {
  const { node, land } = drawn(site.land), raw = foot(node), all: Column[] = []
  const evened = <T>(l: readonly T[], r: number, of: (v: T) => number): number[] => l.map((_, i) => { let sum = 0; for (let j = -r; j <= r; j++) sum += of(l[clamp(i + j, 0, l.length - 1)]!); return sum / (2 * r + 1) })
  // (The land has a point every two metres, and its edge goes round them in steps: a rock has none.)
  const xs = evened(raw, 4, (p) => p.x), zs = evened(raw, 4, (p) => p.z), line = raw.map(({ s }, i) => ({ x: xs[i]!, z: zs[i]!, s })), at = (i: number) => line[clamp(i, 0, line.length - 1)]!
  yield
  const outs = line.map((_, i) => { const a = at(i - 6), b = at(i + 6), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.z - a.z) / l, (a.x - b.x) / l] as const })
  // From its foot up to where it is no longer steep: there is the rim, and a little way in from it the soil begins under the turf.
  const own = line.map(({ x, z }, i) => {
    const out = outs[i]!, y = (d: number): number => land(x - out[0] * d, z - out[1] * d)
    let up = 0
    while (up < 18 && (y(up) < LEVEL + 12 || y(up + 1) - y(up) > 0.5)) up += 0.2
    return up
  }), even = evened(own, 3, (v) => v)
  yield
  for (const [i, { x: x0, z: z0, s }] of line.entries()) {
    const out = outs[i]!, /* (Never farther out than where it is level at this very place, or the soil sagged into a notch there.) */ up = Math.max(even[i]!, own[i]!) + 0.6, x = x0 - out[0] * up, z = z0 - out[1] * up, top = land(x, z), stands = new Float32Array(Math.ceil(rowOf(Math.max(2, top - FOOT))) + 2)
    for (let d = 0, k = 0, y = top; k < stands.length; ) {
      if (!(y > top - deepAt(k)) || d > 20) { stands[k++] = d; continue }
      d += 0.15
      y = land(x + out[0] * d, z + out[1] * d)
    }
    const w = brook(x, z)
    all.push({ x, z, out, top, even: top, stands, wet: 1 - rise(w.wide + 0.5, w.wide + 4, w.d), s })
    if (i % 200 === 199) yield
  }
  // Each asks its neighbours: the land's own corners stand out between two columns.
  const near = (i: number, k: number, r: number): number => { let m = 0; for (let j = -r; j <= r; j++) { const c = all[clamp(i + j, 0, all.length - 1)]!; m = Math.max(m, c.stands[Math.min(k, c.stands.length - 1)]!) } return m }
  const most = all.map(({ stands }, i) => stands.map((_, k) => near(i, k, k < 16 ? 2 : 1))), smooth = most.map((l, i) => l.map((v, k) => { let sum = 0; for (let j = -2; j <= 2; j++) { const b = most[clamp(i + j, 0, most.length - 1)]!; sum += Math.max(v, b[Math.min(k, b.length - 1)]!) } return sum / 5 }))
  for (const [i, c] of all.entries()) {
    c.stands = smooth[i]!
    let sum = 0
    for (let j = -14; j <= 14; j++) sum += all[clamp(i + j, 0, all.length - 1)]!.top
    c.even = sum / 29
  }
  return all
}

/** The beds: how far below the turf each begins. Thin ones above, where frost gets in, thick ones below. */
const BEDS: readonly number[] = (() => { const b = [0.55]; for (let j = 0; b[j]! < 190; j++) b.push(b[j]! + (0.75 + 0.3 * b[j]! ** 0.62) * (0.62 + 0.76 * hash(j, 3, 71))); return b })()
const LAST = BEDS.findIndex((d) => d > FINE)
/** How far a bed stands out, `s` metres along the rim: it has broken into blocks, and each of them has come forward or gone back. `own`: other dice, for something else that each block has. */
function juts(j: number, s: number, own = 0): number {
  const u = blocks(j, s), i = Math.floor(u), soft = rise(0.86, 1, u - i)
  return mix(hash(i, j, 74 + own), hash(i + 1, j, 74 + own), soft)
}
/** In blocks of that bed, counted from the beginning of the rim. */
const blocks = (j: number, s: number): number => s / (2.1 + 3.4 * hash(j, 5, 72) + 0.16 * BEDS[j]!) + 7.3 * hash(j, 6, 73)
/** How much of a joint there is between one block and the next, 1 in the middle of it: deep, and dark. */
const gapes = (j: number, s: number): number => { const u = blocks(j, s), i = Math.floor(u); return Math.exp(-(((u - i - 0.93) * (2.1 + 3.4 * hash(j, 5, 72)) / 0.42) ** 2)) * rise(0.25, 0.7, hash(i, j, 99)) }
const standsAt = ({ stands }: Column, deep: number): number => { const k = clamp(rowOf(deep), 0, stands.length - 1.001), i = Math.floor(k); return mix(stands[i]!, stands[i + 1]!, k - i) }
/** Every fourth bed has held for longer than those over it: a bench, here a step wide and there only a hand. So far all of them down to this one have come forward. */
function benches(j: number, s: number): number {
  let sum = 0
  for (let k = 1; k <= Math.min(6, (j + 1) >> 2); k++) { const u = s / (7 + 3 * hash(k, 1, 86)) + 5.1 * k, i = Math.floor(u); sum += 0.2 + 0.95 * mix(hash(i, k, 87), hash(i + 1, k, 87), rise(0.6, 1, u - i)) ** 2 }
  return sum
}
function point(c: Column, j: number, u: number, inset: number): V3 {
  const d0 = BEDS[j]!, d1 = BEDS[j + 1]!, deep = mix(d0, d1, u), free = rise(0.5, 7, deep) * (1 - 0.8 * c.wet)
  // (No block lies quite as high as the next one, and its edge is chipped: ruled through they were sheets of paper, one over the other. A stranger, 2027-01-02.)
  const y = mix(c.top, c.even, rise(2, 12, deep)) - deep + free * Math.min(0.55, 0.3 * (d1 - d0)) * (juts(j, c.s, 40) - 0.5) + 0.16 * free * hills(c.s / 1.3, j * 2.7, 89) + 0.5 * free * (lump(c.s / 9, j * 0.13, 0.5, 75) - 0.5) * Math.min(2, 0.3 * (d1 - d0) + 0.6)
  // Ribs and gullies run through all the beds, ledges through one; and not every joint has opened.
  const rib = 1 - Math.abs(2 * lump(c.s / 17, y / 50, 0.5, 76) - 1), ribs = 3.4 * (rib * rib - 0.25) * free, held = hash(j, 11, 85) < 0.3 ? 1.7 : 1, block = (0.16 + 1.15 * held * free * Math.min(1, 0.55 + 0.06 * (d1 - d0))) * juts(j, c.s), open = 0.2 + 1.3 * juts(j, c.s, 20)
  const r = standsAt(c, c.top - y) + Math.max(0.22, 0.3 + Math.max(0, ribs) + block + free * benches(j, c.s) - inset * (0.25 + 0.75 * free) * open - 0.75 * free * gapes(j, c.s)), p: V3 = [c.x + c.out[0] * r, y, c.z + c.out[1] * r], n = 0.3 * (0.35 + 0.65 * free) * lumps(p, 2.3, 77)
  return [p[0] + c.out[0] * n, p[1] + 0.35 * n, p[2] + c.out[1] * n]
}

const ROCK: RGB = [0.47, 0.45, 0.47], LOAM: RGB = [0.4, 0.3, 0.2], ROOT: RGB = [0.36, 0.25, 0.17]
/** Each bed has come from another sea floor: here a breath warmer, there violet. What looks up is paler. */
const tint = (beds: readonly number[], rows: number) => (p: V3, n: V3, _i: number, row: number): RGB => {
  const j = beds[Math.min(beds.length - 1, Math.floor(row / rows))]!, h = hash(j, 9, 78), k = (0.82 + 0.26 * hash(j, 8, 79)) * (0.94 + 0.12 * n[1] + 0.1 * lumps(p, 5, 80))
  // (On a bench as wide as he is something has taken hold.)
  const green = rise(0.55, 0.85, n[1]) * rise(0.35, 0.6, lump(p[0] / 4, p[1] / 9, p[2] / 4, 88)) * 0.85
  return [mix(ROCK[0] * k * (1 + 0.05 * (h - 0.4)), 0.3, green), mix(ROCK[1] * k, 0.38, green), mix(ROCK[2] * k * (1.04 - 0.1 * h), 0.15, green)]
}
/** A skin over some beds and some columns. Near by each bed has an edge that frost has rounded, a face, and a foot that stands back a little. */
const NEAR = [[0.02, 0.24], [0.13, 0], [0.96, 0.05]] as const, MIDDLE = [[0.06, 0.05], [0.97, 0.05]] as const, AFAR = [[0.3, 0]] as const
function beds(s: Sink, o: V3, all: readonly Column[], rows: readonly (readonly [u: number, inset: number])[], j0: number, j1: number): void {
  const points: V3[] = [], which = Array.from({ length: j1 - j0 }, (_, k) => j0 + k)
  for (const j of which) for (const [u, inset] of rows) for (const c of all) points.push(sub(point(c, j, u, inset), o))
  skin(s, points, all.length, tint(which, rows.length), ALP.rock)
}
/** The soil over it: it begins under the turf, comes out below its edge and stands back behind it. */
function soil(s: Sink, o: V3, all: readonly Column[]): void {
  const points: V3[] = []
  for (const [deep, off] of [[0.1, -0.75], [0.16, 0.12], [0.34, 0.24], [0.66, 0.32], [0.9, 0.42]] as const) for (const c of all) {
    const thick = 0.5 + 1.1 * lump(c.s / 2.7, 0.5, 0.5, 81) + 0.25 * hills(c.s / 1.1, 0.5, 90), k = deep * thick + 0.05, r = off < 0 ? off : standsAt(c, k) + off * (0.5 + 0.9 * thick) + 0.16 * hills(c.s / 1.7, deep * 3, 82) * deep
    points.push([c.x + c.out[0] * r - o[0], c.top - k - o[1], c.z + c.out[1] * r - o[2]])
  }
  skin(s, points, all.length, (p) => mul(LOAM, 0.8 + 0.35 * lump(p[0] * 0.9, p[1] * 2, p[2] * 0.9, 83)) as unknown as RGB, ALP.soil)
}
/** What hangs out of the soil: the ends of the roots of a hundred years of grass, by twos and threes, some as long as he is. */
function roots(s: Sink, o: V3, all: readonly Column[]): void {
  for (const c of all) for (let k = 0; k < 2; k++) {
    const h = (n: number): number => hash(Math.round(c.s / STEP) * 3 + k, n, 84)
    if (h(1) > 0.6 * (1 - c.wet)) continue
    const long = 0.5 + 1.5 * h(2) ** 2, side: V3 = [-c.out[1], 0, c.out[0]], out: V3 = [c.out[0], 0, c.out[1]], sway = 0.7 * (h(3) - 0.5), from = add(add([c.x - o[0], c.top - 0.22 - 0.35 * h(4) - o[1], c.z - o[2]], out, standsAt(c, 0.5)), side, STEP * (h(5) - 0.5))
    const line = [0, 0.2, 0.5, 1].map((u) => add(add(add(from, out, 0.36 * Math.sin(Math.min(1, u * 2.2) * 1.57) * (0.6 + 0.6 * h(6))), [0, 1, 0], -long * u * u - 0.1 * u), side, sway * u + 0.1 * Math.sin(u * 7 + 9 * h(7))))
    tube(s, along(line, (u) => 0.055 * (0.6 + 0.8 * h(8)) * (1 - 0.8 * u), unit(side)), { c: mul(ROOT, 0.8 + 0.5 * h(9)) as unknown as RGB, stuff: ALP.stalk, segs: 4 })
  }
}

/** Every so many columns, and the last one, where the next stretch begins. */
const every = (all: readonly Column[], n: number): readonly Column[] => all.filter((_, i) => i % n === 0 || i === all.length - 1)

export function* cliff(site: Site): Generator<void> {
  const rim = yield* columns(site)
  for (const [k, [from, to]] of pieces(rim.length - 1, LONG).entries()) {
    const all = rim.slice(from, to + 1), mid = all[all.length >> 1]!, foot = BEDS.findIndex((d) => mid.top - d < FOOT), fine = Math.min(LAST, foot)
    for (const [id, y, seen, draws] of [
      ['upper', mid.top - FINE / 2, 1400, { plain: 44, draw: (s, o) => { soil(s, o, all); beds(s, o, all, NEAR, 0, fine) }, between: { upto: 150, draw: (s, o) => { soil(s, o, every(all, 2)); beds(s, o, every(all, 2), MIDDLE, 0, fine) } }, far: (s, o) => beds(s, o, every(all, 4), AFAR, 0, fine) }],
      // (One bed higher than where the other ends, so that there is no gap between a fine edge and a plain one.)
      ['lower', mid.top - FINE - 20, 1400, { plain: 110, draw: (s, o) => beds(s, o, every(all, 4), MIDDLE, fine - 1, foot), far: (s, o) => beds(s, o, every(all, 8), AFAR, fine - 1, foot) }],
      ['roots', mid.top, 70, { draw: (s, o) => roots(s, o, all) }],
    ] as readonly (readonly [string, number, number, Draws])[]) {
      if (id === 'lower' && foot <= fine) continue
      const o: V3 = [mid.x, y, mid.z], { draw, between, far, plain } = draws
      site.put({ id: `cliff.${id}${k}`, floor: 'stone', seen, ...(plain && { plain }), draw: (s) => draw(s, o), ...(between && { between: { upto: between.upto, draw: (s: Sink) => between.draw(s, o) } }), ...(far && { far: (s: Sink) => far(s, o) }) }, mid.x, mid.z, { y, abs: true })
    }
    yield
  }
}
interface Draws { draw(s: Sink, o: V3): void; between?: { upto: number; draw(s: Sink, o: V3): void }; far?(s: Sink, o: V3): void; plain?: number }
