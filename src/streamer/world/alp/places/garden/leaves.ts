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
  /** Half its breadth along it, 0 to 1. */
  shape: (v: number) => number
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
function ribOf({ long, up, over, bow = 1 }: Leaf): (v: number) => readonly [out: number, high: number, slope: number] {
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
    const a = Math.abs(u), along = v * (1 - tip * a ** 2.2 * v), w = wide * shape(v), [r, y, slope] = rib(along)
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
 * A leaf like a fan: broad and round, and all of its edge lies on one line, so that this can stand in as many waves as it likes. `frill`: how high they are at the edge, in metres; `many`: how many there are along it; `broad`: how much broader it is than long;
 * `rows`: how far out each row of its net lies, 0 to 1.
 */
export interface Fan extends Omit<Leaf, 'shape' | 'tip' | 'net' | 'wide'> { broad?: number; across: number; rows: readonly number[]; /** How deep it is hollow along its rib, for each metre of its breadth. */ hollow?: number }
/** Where a point of such a leaf lies, without its waves: for what lies in it. */
export function inHollow(l: Pick<Fan, 'at' | 'turn' | 'long' | 'up' | 'over' | 'bow' | 'hollow'>, v: number): V3 {
  const [r, h] = ribOf({ ...l, shape: () => 1, wide: 1, net: [1, 1], kind: 'cabbage', c: () => [0, 0, 0], seed: 0 })(v)
  return [l.at[0] + Math.cos(l.turn) * r, l.at[1] + h - (l.hollow ?? 0) * v, l.at[2] + Math.sin(l.turn) * r]
}
export function fan(s: Sink, l: Fan): void {
  const { at, turn, long, broad = 1, across, rows, cup = 0, hollow = 0, frill = 0, many = 6, roll = 0, aside = 0, seed, kind, c, sway = 0 } = l, rib = ribOf({ ...l, shape: () => 1, wide: 1, net: [1, 1] }), [ct, st] = [Math.cos(turn), Math.sin(turn)]
  const [p1, p2, p3, p4] = [0, 1, 2, 3].map((k) => dice(seed + k * 0.29) * 6.28) as [number, number, number, number], [cr, sr] = [Math.cos(roll), Math.sin(roll)], OPEN = 1.44
  /** From its foot: how far to the side and how far along, on the leaf laid flat. */
  const flat = (u: number, v: number): readonly [number, number] => { const a = u * OPEN, r = long * v * Math.max(0, Math.cos(a)) ** 0.62 * (1 + 0.035 * Math.sin(u * 9 + p4)); return [r * Math.sin(a) * broad * 1.12, r * Math.cos(a)] }
  const n = rows.length - 1, row = (v: number): number => { const f = clamp(v) * n, i = Math.min(n - 1, Math.floor(f)); return mix(rows[i]!, rows[i + 1]!, f - i) }
  sheet(s, (u, w) => {
    const v = row(w), [x, y] = flat(u, v), [r, h, slope] = rib(y / long), a = u * Math.PI * many
    // Low waves far in, higher ones out at the edge, and on them small ones where the edge has grown the most.
    const k = v ** 2.6 * (1 - 0.35 * Math.abs(u) ** 4), wave = frill * k * (0.8 * Math.sin(a + p1 + 0.7 * Math.sin(u * 3 + p3)) + 0.5 * v ** 7 * Math.sin(a * 1.83 + p2)), lean = frill * k * 0.5 * Math.cos(a + p1 + 0.7 * Math.sin(u * 3 + p3))
    let side = x + lean, lift = cup * x * x / Math.max(0.6, long * 0.5) - hollow * Math.exp(-((x / (0.13 * long)) ** 2)) * v + wave
    ;[side, lift] = [side * cr - lift * sr, side * sr + lift * cr]
    const out = r - Math.sin(slope) * lift, z = side + aside * v * v
    return [at[0] + ct * out - st * z, at[1] + h + Math.cos(slope) * lift, at[2] + st * out + ct * z]
  }, {
    kind, net: [across, n], sway: sway ? (_, w) => sway * row(w) ** 2 : 0, c: (u, w) => c(u, row(w)),
    as: (u, w) => { const [x, y] = flat(u, row(w)); return [clamp(x / (long * broad * 0.66), -1, 1), y / long] },
  })
}

// ---- lettuce

export interface Salad { seed: number; red?: number; size?: number; open?: number }
/** A head of lettuce like a ruffled skirt, four and a half metres across. `near`: 0 all of it, 1 from across the path, 2 far away. */
export function lettuce(s: Sink, near: 0 | 1 | 2, { seed, red = 0, open = 1 }: Salad): void {
  const N = [21, 16, 8][near]!, rows = ([[0, 0.32, 0.58, 0.78, 0.91, 1], [0, 0.45, 0.8, 1], [0, 0.6, 1]] as const)[near]!, fine = [78, 28, 6][near]!
  const heart: RGB = [0.66, 0.75, 0.33], leafy: RGB = [0.35, 0.54, 0.13], pale: RGB = [0.78, 0.83, 0.56], wine: RGB = [0.34, 0.1, 0.09]
  for (let k = 0; k < N; k++) {
    // The outermost first: they lie, and the innermost close over the heart.
    const a = k / (N - 1), i = k + seed * 31, own = dice(i), turn = k * GOLDEN + seed, green = mix3(leafy, heart, a ** 1.3 * 0.9)
    fan(s, {
      kind: 'lettuce', at: [Math.cos(turn) * 0.2 * (1 - a), 0.1 + 0.3 * a, Math.sin(turn) * 0.2 * (1 - a)], turn,
      long: mix(2.7, 1.75, a) * (0.92 + 0.18 * own), broad: mix(0.98, 0.86, a) * (near ? 1.12 : 1), up: mix(14, 78, a ** 0.75) * open + 4, over: mix(4, 118, a ** 1.1) + 22 * (dice(i + 0.2) - 0.5), bow: 1.2,
      cup: mix(0.22, 0.75, a), hollow: 0.12, frill: mix(0.33, 0.2, a), many: near === 2 ? 2 : near ? 4.2 : mix(6.2, 4.6, a), roll: 0.24 * (dice(i + 0.9) - 0.5), aside: 0.3 * (dice(i + 0.4) - 0.5),
      across: Math.round(fine * mix(1, 0.7, a)), rows, seed: i, sway: 0.05,
      c: (u, v) => {
        const stem = 1 - rise(0.05, 0.5, v)
        let c = mix3(green, pale, stem * 0.8)
        c = mix3(c, wine, red * rise(0.45, 1, v) * (1 - 0.55 * a))
        // The thin edge is lighter; and down between the others no light comes.
        const deep = mix(0.36, 1, rise(0, 0.6, v)) * (1 + 0.14 * rise(0.86, 1, v))
        return [c[0] * deep, c[1] * deep, c[2] * deep]
      },
    })
  }
}

// ---- cabbage

/** Its leaves, the outermost first. */
const outer = (k: number, a: number, i: number, seed: number) => { const turn = k * GOLDEN + seed * 1.7; return { at: [Math.cos(turn) * 0.35, 0.45 + 0.5 * a, Math.sin(turn) * 0.35] as V3, turn, long: mix(5.3, 3.7, a) * (0.92 + 0.16 * dice(i)), up: mix(26, 62, a), over: mix(-8, 74, a) + 16 * (dice(i + 0.3) - 0.5), bow: 1.15, hollow: 0.2 } }
/** A cabbage: the head, closed, and round it the great leaves in which the drops lie. Nine metres across, and one could live in it. */
export function cabbage(s: Sink, near: 0 | 1 | 2, seed: number): void {
  const blue: RGB = [0.3, 0.45, 0.35], sea: RGB = [0.36, 0.5, 0.42], pale: RGB = [0.56, 0.68, 0.42], white: RGB = [0.68, 0.76, 0.62]
  const N = [11, 9, 6][near]!, rows = ([[0, 0.25, 0.5, 0.72, 0.88, 1], [0, 0.4, 0.75, 1], [0, 0.6, 1]] as const)[near]!, fine = [36, 16, 7][near]!, foot = 0.9
  const c = (green: RGB) => (_u: number, v: number): RGB => { const w = mix3(white, green, rise(0.04, 0.5, v)), deep = mix(0.45, 1, rise(0, 0.5, v)); return [w[0] * deep, w[1] * deep, w[2] * deep] }
  for (let k = 0; k < N; k++) {
    const a = k / (N - 1), i = k + seed * 53, l = outer(k, a, i, seed)
    // A drop as large as his head has run together in the hollow of two of them.
    if (near < 2 && k < 5 && k % 2) { const o = inHollow(l, 0.42), r = 0.42 + 0.16 * dice(i + 0.9); sheet(s, (u, v) => { const b = u * Math.PI, q = Math.PI * v; return [o[0] + Math.sin(q) * Math.cos(b) * r, o[1] + r * 0.62 + Math.cos(q) * r * 0.74, o[2] + Math.sin(q) * Math.sin(b) * r] }, { kind: 'drop', net: near ? [8, 5] : [18, 12], round: true, c: [0.5, 0.6, 0.5] }) }
    fan(s, {
      ...l, kind: 'cabbage', broad: 0.92, cup: mix(0.16, 0.5, a), frill: mix(0.34, 0.2, a), many: near === 2 ? 1.6 : 3.4, roll: 0.26 * (dice(i + 0.6) - 0.5), aside: 0.6 * (dice(i + 0.8) - 0.5), across: fine, rows, seed: i, sway: 0.05, c: c(mix3(blue, sea, dice(i + 0.1))),
    })
  }
  // The head: leaves laid round it, each over the edge of the one before.
  const R = 2.05, mid: V3 = [0, foot + R * 0.82, 0], M = [7, 5, 1][near]!
  for (let k = 0; k < M; k++) {
    const turn = k * GOLDEN + seed, i = k + seed * 77, r = R * (1 - 0.028 * (M - 1 - k)), lean = near === 2 ? 0 : 0.5 + 0.25 * dice(i), [ct, st] = [Math.cos(turn), Math.sin(turn)], [cl, sl] = [Math.cos(lean), Math.sin(lean)]
    const wrap = near === 2 ? 1 : 0.58 + 0.1 * dice(i + 0.2)
    sheet(s, (u, v) => {
      // From its foot over the top, and as broad as half the head; at its edge it stands off a finger's breadth.
      const q = Math.PI * (0.97 - 0.97 * v * (near === 2 ? 1 : 0.86)), w = u * Math.PI * wrap, e = Math.max(Math.abs(u) ** 6, v ** 9) * (near === 2 ? 0 : 1), rr = r * (1 + 0.075 * e + 0.018 * Math.sin(u * 9 + i) * e + 0.012 * Math.sin(v * 14 + u * 5))
      const [x, y, z] = [Math.sin(q) * Math.cos(w) * rr, Math.cos(q) * rr * 0.94, Math.sin(q) * Math.sin(w) * rr], [x2, y2] = [x * cl + y * sl, y * cl - x * sl]
      return [mid[0] + ct * x2 - st * z, mid[1] + y2, mid[2] + st * x2 + ct * z]
    }, { kind: 'cabbage', net: near ? [12, 9] : [22, 16], c: (_, v) => { const w = mix3(pale, sea, 0.35 * (1 - k / M) + 0.2 * rise(0.5, 1, v)), deep = mix(0.5, 1, rise(0, 0.45, v)); return [w[0] * deep, w[1] * deep, w[2] * deep] } })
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
