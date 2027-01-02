import { clamp, dice, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { sheet, type Kind } from '../../grown'

// What every plant of the garden is put together from: a leaf that comes out of an axis, goes up, over and down as it likes, is hollow or bent back, and stands in waves at its edge. Metres; an axis is y.

const D = Math.PI / 180
export interface Leaf {
  kind: Kind
  /** From where it grows, and which way, in radians round the axis. */
  at: V3
  turn: number
  /** How long it is, and half how broad. */
  long: number
  wide: number
  /** Degrees over the horizon in which it sets out, and in which it ends; `bow`: how late it bends, 1 evenly. */
  up: number
  over: number
  bow?: number
  /** Half its breadth along it, 0 to 1; on its one side (-1) and on the other (1), if they differ. */
  shape: (v: number, side: 1 | -1) => number
  /** How round its end is: by so much its edges stay behind its middle. */
  tip?: number
  /** Its edges stand so much higher than its rib (less than 0: they hang), for each metre of its breadth. */
  cup?: number
  /** Waves of its edge: how high in metres, how many. */
  frill?: number
  many?: number
  /** It is turned about its own length, in radians, and swings to one side, in metres. */
  roll?: number
  aside?: number
  c: (u: number, v: number) => RGB
  net: readonly [number, number]
  sway?: number
  seed: number
}
/** The line of its rib: where it is after v, and how steeply it goes there. */
function ribOf({ long, up, over, bow = 1 }: Pick<Leaf, 'long' | 'up' | 'over' | 'bow'>): (v: number) => readonly [out: number, high: number, slope: number] {
  const N = 16, rows: [number, number, number][] = [[0, 0, up * D]]
  for (let i = 1; i <= N; i++) {
    const a = mix(up, over, ((i - 0.5) / N) ** bow) * D, [x, y] = rows[i - 1]!
    rows.push([x + (Math.cos(a) * long) / N, y + (Math.sin(a) * long) / N, mix(up, over, (i / N) ** bow) * D])
  }
  return (v) => {
    const f = clamp(v) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, [a, b] = [rows[i]!, rows[i + 1]!]
    // Beyond its end it goes straight on.
    const more = v > 1 ? (v - 1) * long : 0
    return [mix(a[0], b[0], u) + Math.cos(b[2]) * more, mix(a[1], b[1], u) + Math.sin(b[2]) * more, mix(a[2], b[2], u)]
  }
}
export function leaf(s: Sink, l: Leaf): void {
  const { at, turn, wide, shape, tip = 0.2, cup = 0, frill = 0, many = 9, roll = 0, aside = 0, seed, net, kind, c, sway = 0 } = l, rib = ribOf(l), [ct, st] = [Math.cos(turn), Math.sin(turn)]
  const [p1, p2, p3] = [dice(seed) * 6.28, dice(seed + 0.37) * 6.28, dice(seed + 0.71) * 6.28], [cr, sr] = [Math.cos(roll), Math.sin(roll)]
  sheet(s, (u, v) => {
    const a = Math.abs(u), along = v * (1 - tip * a ** 2.2 * v), w = wide * shape(v, u < 0 ? -1 : 1), [r, y, slope] = rib(along)
    // Its edge is longer than its middle: that is what stands in waves, along the sides as well as at the end.
    const edge = Math.max(a ** 2.2 * rise(0.12, 0.7, v), v ** 7 * 0.9), q = many * (u * (0.35 + 0.65 * v)) + many * 0.55 * v * (u < 0 ? 1.13 : 1)
    const wave = frill * edge * (Math.sin(q + p1) * 0.72 + Math.sin(q * 2.17 + p2) * 0.36 * edge), curl = frill * edge * 0.55 * Math.cos(q * 1.03 + p3)
    let across = u * w + curl, lift = cup * w * u * u + wave
    ;[across, lift] = [across * cr - lift * sr, across * sr + lift * cr]
    const out = r - Math.sin(slope) * lift, high = y + Math.cos(slope) * lift, side = across + aside * v * v
    return [at[0] + ct * out - st * side, at[1] + high, at[2] + st * out + ct * side]
  }, { kind, net, c, sway: sway ? (u, v) => sway * v * v * (0.7 + 0.3 * Math.abs(u)) : 0 })
}
export const GOLDEN = 2.399963

/**
 * A leaf of a salad or a cabbage: hollow as a hand, its rim one round line with the last hand's breadth of it rolled back, its rib thick and pale at its foot. `wide` is half its breadth; `cup` how hollow it is, for each metre of that; `rolls` how far its rim goes back and `frill` how high the waves are in which it stands, in metres;
 * `many` of them on each side; `across` and `rows` its net: how many points its rim has, and how far out each row lies, 0 to 1. (As a fan cut off on a line, with waves as sharp as a fold, they had been crumpled green paper: two art directors, 2027-01-01.)
 */
interface Cupped { kind: Kind; at: V3; turn: number; long: number; wide: number; up: number; over: number; bow?: number; cup: number; rolls: number; frill: number; many: number; seed: number; c: RGB; /** What it is at its rim, if that is another colour. */ edge?: RGB; rib: RGB; across: number; rows: readonly number[]; sway?: number }
/** Where a point of such a leaf lies on it, laid flat: across, -1 to 1, and along, 0 to 1. `u` goes round it from its foot over its tip, `k` from its middle out to its rim. */
const laid = (u: number, k: number, seed: number): readonly [across: number, along: number] => {
  const a = u * Math.PI * 0.94, r = k * (1 + 0.05 * Math.sin(a * 2 + dice(seed) * 6.28) + 0.03 * Math.sin(a * 5 + dice(seed + 0.37) * 6.28)), y = 0.47 + 0.53 * Math.cos(a) * r
  return [Math.sin(a) * r * (0.62 + 0.38 * rise(-0.1, 0.5, y)), y]
}
function cupped(s: Sink, l: Cupped): void {
  const { kind, at, turn, long, wide, up, over, bow = 1.25, cup, rolls, frill, many, seed, c, edge = c, rib, across, rows, sway = 0 } = l, line = ribOf({ long, up, over, bow }), [ct, st] = [Math.cos(turn), Math.sin(turn)], [p1, p2] = [dice(seed + 0.71) * 6.28, dice(seed + 0.13) * 6.28], n = rows.length - 1
  const row = (w: number): number => { const f = clamp(w) * n, i = Math.min(n - 1, Math.floor(f)); return mix(rows[i]!, rows[i + 1]!, f - i) }
  sheet(s, (u, w) => {
    const k = row(w), [x, v] = laid(u, k, seed), [r, h, slope] = line(v), a = u * Math.PI * many, side = x * wide, out = k ** 5 * rise(0.1, 0.45, v), back = rise(0.84, 1, k) ** 1.4 * rise(0.08, 0.4, v)
    const lift = (cup * side * side) / wide + frill * out * (0.62 * Math.sin(a + p1 + 0.6 * Math.sin(u * 3 + p2)) + 0.38 * Math.sin(a * 1.73 + p2)) - rolls * back - 0.035 * wide * Math.exp(-((x / 0.1) ** 2)) * (1 - 0.7 * v), q = side * (1 - 0.05 * back), o = r - Math.sin(slope) * lift
    return [at[0] + ct * o - st * q, at[1] + h + Math.cos(slope) * lift, at[2] + st * o + ct * q]
  }, {
    kind, net: [across, n], sway: sway ? (u, w) => sway * laid(u, row(w), seed)[1] ** 2 : 0, as: (u, w) => { const [x, v] = laid(u, row(w), seed); return [clamp(x, -1, 1), clamp(v)] },
    c: (u, w) => {
      // Pale along its rib and all of its foot, and lighter again at its thin rim; down between the others no light comes.
      const k = row(w), [x, v] = laid(u, k, seed), ribs = Math.exp(-((x / (0.13 - 0.09 * v)) ** 2)), deep = mix(0.42, 1, rise(0, 0.5, v)), old = mix3(c, edge, rise(0.3, 0.95, k)), leafy: RGB = [old[0] * (1 + 0.16 * k ** 3), old[1] * (1 + 0.13 * k ** 3), old[2] * (1 + 0.06 * k ** 3)], g = mix3(leafy, rib, clamp(0.85 * ribs * (1 - 0.5 * v) + 0.6 * (1 - rise(0, 0.24, v))))
      return [g[0] * deep, g[1] * deep, g[2] * deep]
    },
  })
}
/** The net of such a leaf, near by, from across the path and from far away: of its rows the last ones lie close together, for there it rolls. */
const ROWS = [[0, 0.34, 0.62, 0.82, 0.93, 1], [0, 0.5, 0.84, 1], [0, 1]] as const, ROUND = [64, 24, 9] as const
/** Three rings of them: the oldest lie open on the earth, the next stand round like a bowl, the last close over the heart. */
interface Ring extends Pick<Cupped, 'up' | 'over' | 'long' | 'wide' | 'cup' | 'rolls' | 'frill' | 'c' | 'edge'> { many: number; high: number; from: number }
function rings(s: Sink, near: 0 | 1 | 2, seed: number, all: readonly Ring[], how: Pick<Cupped, 'kind' | 'rib' | 'many'>): void {
  for (const [j, { many, high, from, ...g }] of all.entries()) for (let i = 0; i < many; i++) {
    const own = seed * 53 + j * 9 + i, d = (k: number): number => dice(own + k * 0.17), turn = ((i + 0.34 * (d(1) - 0.5)) / many) * Math.PI * 2 + j * 0.66 + seed * 1.7, k = 0.93 + 0.14 * d(7)
    cupped(s, { ...how, ...g, turn, at: [Math.cos(turn) * from, high, Math.sin(turn) * from], up: g.up + 9 * (d(2) - 0.5), over: g.over + 18 * (d(3) - 0.5), long: g.long * (0.92 + 0.16 * d(4)), rolls: g.rolls * (0.5 + d(5)), seed: own, c: [g.c[0] * k, g.c[1] * k, g.c[2] * k], across: Math.round(ROUND[near] * (1 - 0.12 * j)), rows: ROWS[near], sway: 0.05 })
  }
}

// ---- lettuce

export interface Salad { seed: number; red?: number; open?: number }
/** A head of lettuce, soft and round, four and a half metres across. `near`: 0 all of it, 1 from across the path, 2 far away. */
export function lettuce(s: Sink, near: 0 | 1 | 2, { seed, red = 0, open = 1 }: Salad): void {
  // (Its heart is pale and not yellow: with the sun behind it each had been a lamp.)
  const wine = (c: RGB, k: number): RGB => mix3(c, [0.36, 0.085, 0.085], red * k), ring = (c: RGB, k: number) => ({ c: wine(c, k * 0.45), edge: wine(c, k) })
  rings(s, near, seed, [
    { many: 6, up: 10 * open + 4, over: -12, long: 2.5, wide: 1.45, cup: 0.14, rolls: 0.12, frill: 0.25, high: 0.1, from: 0.2, ...ring([0.32, 0.5, 0.14], 1) },
    { many: 6, up: 36 * open + 4, over: 22, long: 2.25, wide: 1.4, cup: 0.3, rolls: 0.14, frill: 0.24, high: 0.16, from: 0.18, ...ring([0.37, 0.55, 0.17], 0.95) },
    { many: 5, up: 62 * open + 6, over: 84, long: 2, wide: 1.25, cup: 0.45, rolls: 0.1, frill: 0.17, high: 0.24, from: 0.16, ...ring([0.43, 0.59, 0.23], 0.8) },
    ...(near === 2 ? [] : [{ many: 4, up: 76, over: 150, long: 1.75, wide: 1, cup: 0.6, rolls: 0.06, frill: 0.11, high: 0.34, from: 0.1, ...ring([0.5, 0.63, 0.31], 0.5) }]),
  ], { kind: 'lettuce', rib: [0.77, 0.82, 0.58], many: near === 2 ? 1.5 : 4.3 })
}

// ---- cabbage

/** Its ribs, as thick as his arm: #C9D6A0 on the screen. */
const RIB: RGB = [0.72, 0.79, 0.55]
/** A cabbage: the head, closed, and round it the great leaves in which the drops lie. Nine metres across, and one could live in it. */
export function cabbage(s: Sink, near: 0 | 1 | 2, seed: number): void {
  const blue: RGB = [0.27, 0.42, 0.34], sea: RGB = [0.34, 0.49, 0.38], young: RGB = [0.5, 0.63, 0.38], outer = { up: 16, over: -16, long: 5, wide: 2.5, high: 0.35, from: 0.5 }
  rings(s, near, seed, [
    { ...outer, many: 5, cup: 0.16, rolls: 0.34, frill: 0.17, c: blue }, { many: 5, up: 40, over: 34, long: 4.3, wide: 2.3, cup: 0.3, rolls: 0.34, frill: 0.14, high: 0.5, from: 0.5, c: sea },
    { many: 4, up: 62, over: 92, long: 3.9, wide: 2.15, cup: 0.42, rolls: 0.3, frill: 0.1, high: 0.55, from: 0.62, c: mix3(sea, young, 0.45) },
  ], { kind: 'cabbage', rib: RIB, many: near === 2 ? 1.5 : 2.4 })
  // A drop as large as his head has run together in the hollow of two of them.
  if (near < 2) for (const i of [1, 3]) {
    const turn = ((i + 0.34 * (dice(seed * 53 + i + 0.17) - 0.5)) / 5) * Math.PI * 2 + seed * 1.7, [r0, h] = ribOf({ ...outer, bow: 1.25 })(0.45), o: V3 = [Math.cos(turn) * (outer.from + r0), outer.high + h - 0.08, Math.sin(turn) * (outer.from + r0)], r = 0.27 + 0.12 * dice(seed + i)
    sheet(s, (u, v) => { const b = u * Math.PI, q = Math.PI * v; return [o[0] + Math.sin(q) * Math.cos(b) * r, o[1] + r * 0.2 + Math.cos(q) * r * 0.5, o[2] + Math.sin(q) * Math.sin(b) * r * 0.9] }, { kind: 'drop', net: near ? [10, 6] : [22, 14], round: true, c: [0.36, 0.5, 0.4] })
  }
  // The head: leaves laid round it, each over the edge of the one before, its rim a soft step.
  const R = 1.75, M = [6, 4, 1][near]!
  for (let k = 0; k < M; k++) {
    const turn = k * GOLDEN + seed, r = R * (1 - 0.03 * (M - 1 - k)), lean = near === 2 ? 0 : 0.42 + 0.25 * dice(seed * 77 + k), [ct, st] = [Math.cos(turn), Math.sin(turn)], [cl, sl] = [Math.cos(lean), Math.sin(lean)]
    sheet(s, (u, v) => {
      const a = u * Math.PI, rr = r * (1 + (near === 2 ? 0 : 0.07 * rise(0.78, 1, v) ** 2)), t = near === 2 ? Math.PI * v : v * 1.42 * (1 + 0.05 * Math.sin(a * 2 + k) + 0.03 * Math.sin(a * 5 + k * 2)), [x, y, z] = [Math.sin(t) * Math.cos(a) * rr, Math.cos(t) * rr, Math.sin(t) * Math.sin(a) * rr], [x2, y2] = [x * cl + y * sl, y * cl - x * sl]
      return [ct * x2 - st * z, 2.25 + y2 * 0.94, st * x2 + ct * z]
    }, {
      // (Its veins run out from a foot that lies round the back of the ball.)
      kind: 'cabbage', net: [[36, 9], [14, 5], [9, 4]][near] as [number, number], round: true, as: (u, v) => [Math.sin(u * Math.PI) * v * 0.8, 0.52 - 0.46 * Math.cos(u * Math.PI) * v],
      c: (_, v) => { const g = mix3(young, [0.62, 0.72, 0.45], 0.4 * (1 - k / M)), e = 0.86 + 0.14 * rise(0.7, 1, v); return [g[0] * e, g[1] * e, g[2] * e] },
    })
  }
}

// ---- stalks

/** A stalk through some points: round, thinner towards its end; `r` at u from 0 to 1. */
export function stalk(s: Sink, points: readonly V3[], r: (u: number) => number, c: RGB | ((u: number) => RGB), { round = 7, kind = 'stalk', sway = 0, bits = 1, blunt = false }: { round?: number; kind?: Kind; sway?: number | ((u: number) => number); bits?: number; /** Its ends are closed, and round. */ blunt?: boolean } = {}): void {
  const n = (points.length - 1) * bits, P = (i: number): V3 => points[Math.min(points.length - 1, Math.max(0, i))]!
  const at = (u: number): V3 => { const f = u * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), q = f - i, [a, b, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return [0, 1, 2].map((k) => b[k]! + 0.5 * q * (d[k]! - a[k]! + q * (2 * a[k]! - 5 * b[k]! + 4 * d[k]! - e[k]! + q * (3 * (b[k]! - d[k]!) + e[k]! - a[k]!)))) as unknown as V3 }
  // Its two sides, handed on from ring to ring so that it does not twist.
  const rings: { o: V3; x: V3; z: V3 }[] = []
  let x: V3 = [1, 0, 0]
  for (let i = 0; i <= n; i++) {
    const [a, b] = [at(Math.max(0, i - 0.5) / n), at(Math.min(n, i + 0.5) / n)], g = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...g) || 1, t: V3 = [g[0]! / l, g[1]! / l, g[2]! / l]
    if (!i && Math.abs(t[0]) > 0.8) x = [0, 0, 1]
    const d = x[0] * t[0] + x[1] * t[1] + x[2] * t[2], y = [x[0] - t[0] * d, x[1] - t[1] * d, x[2] - t[2] * d], m = Math.hypot(...y) || 1
    x = [y[0]! / m, y[1]! / m, y[2]! / m]
    rings.push({ o: at(i / n), x, z: [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]] })
  }
  // Two rows more at each end that draw together, if it is closed.
  const more = blunt ? 2 : 0, rows = n + more * 2, along = (v: number): readonly [v: number, k: number, out: number] => { const j = Math.round(v * rows), e = j < more ? more - j : j > rows - more ? j - rows + more : 0; return [clamp((j - more) / n), e === 2 ? 0 : e ? 0.72 : 1, e ? (j < more ? -1 : 1) * (e === 2 ? 0.8 : 0.55) : 0] }
  sheet(s, (u, w0) => {
    const [v, thin, out] = along(w0), ring = rings[Math.round(v * n)]!, { x: a, z: b } = ring, w = u * Math.PI, k = r(v) * thin, g = out * r(v), t: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], o: V3 = [ring.o[0] + t[0] * g, ring.o[1] + t[1] * g, ring.o[2] + t[2] * g], [p, q] = [Math.cos(w) * k, -Math.sin(w) * k]
    return [o[0] + a[0] * p + b[0] * q, o[1] + a[1] * p + b[1] * q, o[2] + a[2] * p + b[2] * q]
  }, { kind, net: [round, rows], round: true, c: typeof c === 'function' ? (_, v) => c(along(v)[0]) : c, sway: typeof sway === 'function' ? (_, v) => sway(along(v)[0]) : sway })
}

// ---- pumpkin

/** A pumpkin's leaf like a parasol, five metres across, on its hollow stalk so many metres high; its foot is the origin. It leans over to +x. */
export function parasol(s: Sink, near: 0 | 1 | 2, seed: number, high: number): void {
  const green: RGB = [0.27, 0.43, 0.15], light: RGB = [0.4, 0.55, 0.22], lean = 0.9 + 1.4 * dice(seed), top: V3 = [lean, high, 0.4 * (dice(seed + 1) - 0.5)]
  stalk(s, [[0, -0.3, 0], [0.12, high * 0.35, 0.1], [lean * 0.5, high * 0.75, 0], top], (u) => mix(0.24, 0.17, u), (u) => mix3([0.42, 0.52, 0.24], [0.5, 0.6, 0.3], u), { round: [9, 6, 3][near]!, bits: [3, 2, 1][near]!, sway: (u) => 0.22 * u * u })
  // Round, with five blunt lobes and small teeth; the stalk comes up from below in its middle, in a dent, and from there it goes a little up and then hangs.
  const R = 2.55 * (0.88 + 0.24 * dice(seed + 2)), m = [54, 24, 10][near]!, n = [7, 4, 2][near]!, [p1, p2] = [dice(seed + 3) * 6, dice(seed + 4) * 6], tip = 0.16 + 0.2 * dice(seed + 5)
  /** Which way from the stalk, and how far out it goes there. The two sides behind the stalk meet. */
  const edge = (a: number): number => R * (1 + 0.13 * Math.cos(a * 2.5) ** 2 * Math.cos(a * 0.5) + 0.12 * Math.cos(a) - 0.34 * Math.exp(-(((Math.PI - Math.abs(a)) / 0.24) ** 2)) + (near ? 0 : 0.028 * Math.sin(a * 34)))
  sheet(s, (u, v) => {
    const a = u * Math.PI, e = edge(a), k = v ** 0.85, r = e * k, x = Math.cos(a) * r + 0.25, z = Math.sin(a) * r
    const y = 0.62 * (1 - (1 - k) ** 2) - 0.85 * k ** 3 + 0.17 * k * k * Math.sin(a * 5 + p1) + 0.12 * k ** 3 * Math.sin(a * 9 + p2)
    return [top[0] + x, top[1] + y - tip * x * 0.8 - 0.02 * x * x, top[2] + z]
  }, {
    kind: 'pumpkin', net: [m, n], sway: (_, v) => 0.22 + 0.2 * v, c: (u, v) => { const w = mix3(green, light, 0.45 * dice(seed + 7) + 0.3 * rise(0.6, 1, v)), k = 0.92 + 0.1 * Math.sin(u * 7 + p1); return [w[0] * k, w[1] * k, w[2] * k] },
    // The painter wants to know where on the leaf that is, laid flat: its stalk stands at (0, .31).
    as: (u, v) => { const a = u * Math.PI, k = v ** 0.85; return [Math.sin(a) * k * 0.98, 0.31 + (Math.cos(a) * k) * 0.49] },
  })
}
/** Its fruit: twelve ribs, sunk in at both ends, on the ground with its own weight. `c` its colour; `r` half its breadth. */
export function gourd(s: Sink, near: 0 | 1 | 2, seed: number, r: number, c: RGB): void {
  const high = r * 0.78, ribs = 12
  sheet(s, (u, v) => {
    const q = Math.PI * v, a = u * Math.PI, w = Math.abs(Math.sin((a * ribs) / 2 + 0.2 * Math.sin(a + seed))), k = 0.86 + 0.14 * w ** 0.7, out = Math.sin(q) ** 0.72 * r * mix(1, k, Math.sin(q) ** 0.5) * (1 + 0.03 * Math.sin(a * 2 + seed))
    return [Math.cos(a) * out, high + Math.cos(q) * high * (1 - 0.2 * Math.exp(-((Math.sin(q) / 0.33) ** 2))) * (0.96 + 0.04 * w), Math.sin(a) * out]
  }, { kind: 'gourd', net: [[84, 48, 24][near]!, [26, 14, 8][near]!], round: true, c: (u, v) => { const w = Math.abs(Math.sin((u * Math.PI * ribs) / 2 + 0.2 * Math.sin(u * Math.PI + seed))), k = mix(0.66, 1.04, w ** 0.6) * mix(1, 0.62, rise(0.55, 0.95, v)); return [c[0] * k, c[1] * k * mix(0.9, 1, w), c[2] * k] } })
  // Its stalk: five corners, dry, and bent.
  const y = high * 1.76
  stalk(s, [[0, y - 0.1, 0], [0.05, y + 0.45, 0.03], [0.3, y + 0.95, 0.1], [0.85, y + 1.2, 0.2]], (u) => mix(0.46, 0.24, Math.min(1, u * 2)) + 0.08 * rise(0.8, 1, u), [0.44, 0.44, 0.24], { round: near ? 5 : 10, bits: near ? 1 : 3 })
}
/** Its flower: a trumpet of five petals, open to the morning, two and a half metres. Its foot is the origin, it looks up. */
export function trumpet(s: Sink, near: 0 | 1 | 2, seed: number, open = 1): void {
  const m = [40, 20, 10][near]!, n = [9, 5, 3][near]!, long = 2.5
  sheet(s, (u, v) => {
    const a = u * Math.PI, tooth = Math.abs(Math.cos(a * 2.5 + 0.4)), end = 0.78 + 0.22 * tooth ** 0.6, k = v * end, r = 0.18 + 0.3 * k + open * 1.6 * k ** 3.4 + 0.05 * Math.sin(a * 5) * k, y = long * (k - 0.32 * open * k ** 5) + 0.12 * Math.sin(a * 10 + seed) * v ** 5
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, { kind: 'trumpet', net: [m, n], round: true, sway: (_, v) => 0.12 * v, c: (_, v) => mix3([0.62, 0.55, 0.1], [0.82, 0.5, 0.03], rise(0.1, 0.6, v)) })
  if (near < 2) stalk(s, [[0, 0.1, 0], [0, 0.9, 0], [0.02, 1.35, 0.02]], (u) => mix(0.1, 0.2, u), [0.78, 0.5, 0.06], { round: 7, kind: 'petal' })
}
