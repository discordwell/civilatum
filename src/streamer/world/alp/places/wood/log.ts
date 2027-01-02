import { add, cross, dice, dot, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hash, hills, mix, rise } from '../../../land/noise'
import { ALP } from '../../stuff'
import { barked, LONG, mossy, ROUND } from './bark'
import { LOG, LOGBED, LOGWAY } from './plan'

// The fallen trunk that one rides through. It has lain there for forty winters: its heart is gone, its bark has come off in places, where a branch was there is a hole in its back through which the sun looks in, and feet have carried earth into it.
// Two skins, bark outside and the hollow inside, plain and wide; and over the edges where they end a third one, three times as fine, that is nothing but torn wood (`lip`, `knot`). So its outline has no straight piece longer than a hand, and costs less than when all of it was equally coarse.

const TAU = 2 * Math.PI, { dx, dz, l } = LOGWAY, X: V3 = [dx, (LOGBED[1] - LOGBED[0]) / l, dz], SIDE: V3 = [dz, 0, -dx]
/** Pieces round it: of its skins, and of its edges. */
const COLS = 80, FINE = 160
/** A point in its axes: metres along, and over the ground of its bed; to its side. */
const inAxes = (ahead: number, aside: number, up: number): V3 => add(add([LOG.from[0], LOGBED[0], LOG.from[1]], X, ahead), [SIDE[0] * aside, up, SIDE[2] * aside])
/** `a` counts from its right side up over its back. Its seam lies where nobody sees it, under the earth. */
const angle = (u: number): number => (u - 0.25) * TAU
/** Soft hills that go round and close: so many to a turn. */
const round = (a: number, many: number, seed: number, on = 0): number => hills((Math.cos(a) * many) / 6 + on, (Math.sin(a) * many) / 6, seed)

// ---- where it ends

/** How far the wood stands out at its ends (0: where he rides in from above, 1: below), over the length it has: longest above, for there the rain runs off it. The bark has broken off shorter, here by a hand and there by an arm. */
const wood = (a: number, k: number): number => 0.5 * Math.sin(a * 2 + k * 2) * 0.7 + 0.55 * round(a, 8, 93 + k) + 0.35 * round(a, 22, 95 + k) + 0.45 * Math.max(0, Math.sin(a))
const rind = (a: number, k: number): number => wood(a, k) - 0.16 - 0.95 * rise(0.02, 0.4, round(a, 11, 97 + k)) + 0.24 * round(a, 29, 99 + k) + 0.08 * round(a, 75, 101 + k) + 0.06 * round(a, 190, 103 + k)
const hollowed = (a: number, k: number): number => wood(a, k) - 0.5
/** So many metres along, where at an end something stands out by `e`. */
const along = (k: number, e: number): number => (k ? l + e : -e)
const outer = (a: number, ahead: number): number => LOG.out * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(ahead * 0.35 + a) + 0.03 * round(a, 19, 92, ahead * 0.21) + 0.014 * round(a, 62, 89, ahead * 0.5)) * (1 + 0.1 * rise(l * 0.75, l, l - ahead))
const inner = (a: number, ahead: number): number => LOG.in * (1 + 0.03 * Math.sin(a * 5 + ahead * 0.5) + 0.02 * Math.sin(ahead * 1.7 + a * 2) + 0.022 * round(a, 40, 90, ahead * 0.06))

// ---- its knot-hole

/** Where round it, and half as long and half as wide as it is, in metres; no circle. */
const KNOTS = { a: 1.42, long: 1.5, wide: 1.2, r: 4.6 } as const
const wobbles = (w: number): number => 1 + 0.1 * Math.sin(w * 3 + 1) + 0.06 * Math.sin(w * 7 + 2)
/** How far out of its middle a point of the trunk is, 1 at its edge; and which way. */
const out = (ahead: number, a: number): { far: number; w: number } => { const x = (ahead - LOG.hole) / KNOTS.long, y = (Math.atan2(Math.sin(a - KNOTS.a), Math.cos(a - KNOTS.a)) * KNOTS.r) / KNOTS.wide, w = Math.atan2(y, x); return { far: Math.hypot(x, y) / wobbles(w), w } }
const onKnot = (w: number, far: number): readonly [ahead: number, a: number] => { const k = wobbles(w) * far; return [LOG.hole + Math.cos(w) * k * KNOTS.long, KNOTS.a + (Math.sin(w) * k * KNOTS.wide) / KNOTS.r] }

// ---- its paint

/** How much light gets there, 0 to 1. */
const day = (ahead: number): number => clamp(0.1 + Math.exp(-Math.max(0, ahead) / 6) + 1.1 * Math.exp(-Math.max(0, l - ahead) / 7.5))
/** The painter knows by himself where round it and along it a point lies (`rotten` in draw/alp/grove/stuffs.ts). What it cannot know: how freshly it is torn there, and how far in from the bark it is, where the wood is still yellow. */
const torn = (fresh: number, deep: number, ahead: number): RGB => [fresh, deep, day(ahead)]
const bark = (a: number, ahead: number, p: V3, n: V3): RGB => barked((a / TAU + 0.25) * ROUND, clamp(ahead + 3, 0, LONG), mossy(p, n, 2.2 + 3 * (1 - Math.sin(a)), 1.1))

// ---- its skins

/** A net of `cols` by `rows` pieces that closes on itself, smooth in its light. `way`: where out of it is at its first corner. */
interface Sheet { cols: number; rows: number; at(i: number, j: number): V3; way: V3; kept?(i: number, j: number): boolean; paint(i: number, j: number, p: V3, n: V3): RGB; stuff(j: number): number }
function* sheet(s: Sink, { cols, rows, at, way, kept = () => true, paint, stuff }: Sheet): Generator<void> {
  const w = cols + 1, p: V3[] = [], n: V3[] = []
  for (let j = 0; j <= rows; j++) { for (let i = 0; i <= cols; i++) p.push(at(i % cols, j)); if (j % 6 === 5) yield }
  const on = (i: number, j: number): V3 => p[clamp(j, 0, rows) * w + ((i + cols) % cols)]!, facing = (i: number, j: number): V3 => unit(cross(sub(on(i + 1, j), on(i - 1, j)), sub(on(i, j + 1), on(i, j - 1)))), turn = Math.sign(dot(facing(Math.floor(cols / 2), 0), way)) || 1
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) n.push(mul(facing(i, j), turn))
  yield
  s.room(cols * rows * 6)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (!kept(i, j)) continue
    const what = stuff(j), q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const k = b! * w + a!; return { p: p[k]!, n: n[k]!, c: paint(a! % cols, b!, p[k]!, n[k]!) } })
    for (const k of [0, 1, 2, 0, 2, 3]) { const { p: [x, y, z], n: d, c } = q[k]!; s.corner(x, y, z, d[0], d[1], d[2], c, what) }
  }
}

/** Its rows, metres along: close together round the knot-hole, and where the earth lies in it every metre and a quarter, or the land looks through. */
const ROWS: readonly number[] = [...Array.from({ length: 17 }, (_, i) => (i / 16) * 19.6), ...Array.from({ length: 11 }, (_, i) => LOG.hole - 2 + i * 0.4), ...Array.from({ length: 8 }, (_, i) => 25.2 + ((i + 0.0) / 7) * (l - 25.2))]
/** Where a corner of a skin lies: its rows bend to the torn edge over the last three metres, and round the knot-hole they stand on its rim. */
function corners(edge: (a: number, k: number) => number): { at(i: number, j: number): readonly [ahead: number, a: number]; kept(i: number, j: number): boolean } {
  const plain = (i: number, j: number): readonly [number, number] => { const a = angle(i / COLS), v = ROWS[j]!; return [v - edge(a, 0) * Math.max(0, 1 - v / 3) + edge(a, 1) * Math.max(0, 1 - (l - v) / 3), a] }
  const kept = (i: number, j: number): boolean => { if (j < 0 || j >= ROWS.length - 1 || Math.abs(ROWS[j]! - LOG.hole) > 3) return true; const [p, q] = [plain(i, j), plain(i + 1, j + 1)]; return out((p[0] + q[0]) / 2, (p[1] + q[1]) / 2).far > 1 }
  return {
    kept,
    at(i, j) {
      const p = plain(i, j), four = [kept(i, j), kept(i - 1, j), kept(i, j - 1), kept(i - 1, j - 1)]
      if (four.every((k) => k) || !four.some((k) => k)) return p
      return onKnot(out(...p).w, 1)
    },
  }
}
const soft = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25 }

/** All of it. `land`: how high the ground is there, for what has been carried in lies on that and not on the wood, and rises into the walls without an edge. */
export function* log(s: Sink, land: (x: number, z: number) => number): Generator<void, void, void> {
  const radial = (a: number): V3 => [SIDE[0] * Math.cos(a), Math.sin(a), SIDE[2] * Math.cos(a)], point = (ahead: number, a: number, r: number): V3 => inAxes(ahead, Math.cos(a) * r, LOG.up + Math.sin(a) * r)
  const earth = (ahead: number, aside: number): number => {
    const [x, y, z] = inAxes(ahead, aside, 0), here = [-1.1, 0, 1.1].map((d) => land(x + dx * d, z + dz * d) - X[1] * d - y)
    // At both mouths it runs out under what lies outside.
    return Math.max((here[0]! + here[1]! + here[2]!) / 3 + 0.06, here[1]! + 0.035) - 0.13 * rise(2.4, 0.1, Math.min(ahead, l - ahead))
  }
  const hollow_ = (ahead: number, a: number): V3 => { const r = inner(a, ahead), aside = Math.cos(a) * r, up = LOG.up + Math.sin(a) * r; return inAxes(ahead, aside, Math.sin(a) < -0.3 ? soft(up, earth(ahead, aside), 0.6) : up) }

  const bark_ = corners(rind), wood_ = corners((a, k) => hollowed(a, k) + 0.1), last = ROWS.length - 1
  // (What lies under the ground nobody sees.)
  yield* sheet(s, { cols: COLS, rows: last, way: radial(angle(0.5)), at: (i, j) => { const [v, a] = bark_.at(i, j); return point(v, a, outer(a, v)) }, kept: (i, j) => bark_.kept(i, j) && Math.sin(angle((i + 0.5) / COLS)) > -0.86, paint: (i, j, p, n) => { const [v, a] = bark_.at(i, j); return bark(i ? a : angle(0), v, p, n) }, stuff: () => ALP.spruce })
  yield
  yield* sheet(s, { cols: COLS, rows: last, way: mul(radial(angle(0.5)), -1), at: (i, j) => hollow_(...wood_.at(i, j)), kept: wood_.kept, paint: (i, j) => torn(0, 1, wood_.at(i, j)[0]), stuff: () => ALP.rot })
  yield
  for (const k of [0, 1]) yield* lip(s, k, point, hollow_, radial)
  yield* knot(s, point, hollow_, radial)
}

type Point = (ahead: number, a: number, r: number) => V3
/** So many shells of years the torn wood has come apart in, from under the bark to the hollow: each has broken somewhere else, and between two of them one looks down along the grain. */
const SHELLS = 5
/** How far shell `n` stands out at an end: long fibres in groups, here a slab and there a gap, hairs between them; and the farther in the shorter, for there it has rotted longest. */
const stands = (a: number, n: number, k: number): number => {
  const long = 0.5 + 0.5 * round(a, 26, 111 + k * 9 + n), thin = 0.5 + 0.5 * round(a, 150, 113 + k * 9 + n), gone = rise(0.28, 0.5, round(a, 15, 171 + k * 9 + n))
  return wood(a, k) - 0.12 - 0.1 * n + 0.46 * long * long + 0.2 * thin ** 2 * long - 0.5 * gone
}
/** From so far back on the bark over its broken edge, then shell by shell in, up and down each, into the hollow. */
function* lip(s: Sink, k: number, point: Point, hollow_: (ahead: number, a: number) => V3, radial: (a: number) => V3): Generator<void> {
  const rows = 3 + SHELLS * 2, e = k ? 1 : -1, thick = (a: number): number => 0.13 + 0.05 * round(a, 25, 105)
  const spot = (i: number, j: number): { v: number; a: number; t: number; p: V3 } => {
    const a = angle(i / FINE), b = along(k, rind(a, k)), r = outer(a, b)
    if (j === 0) return { v: b - e * 0.3, a, t: 0, p: point(b - e * 0.3, a, r + 0.012) }
    // It has curled up where it broke.
    if (j === 1) return { v: b, a, t: 0, p: point(b, a, r + 0.05 + 0.05 * round(a, 30, 106)) }
    if (j === 2) return { v: b, a, t: 0, p: point(b - e * 0.04, a, r - thick(a)) }
    if (j === rows) { const v = along(k, hollowed(a, k)) - e * 0.25, p = hollow_(v, a); return { v, a, t: 1, p: add(p, sub(point(v, a, 1), point(v, a, 0)), -0.015) } }
    const n = (j - 3) >> 1, t = (n + ((j - 3) % 2 ? 0.94 : 0.03)) / SHELLS, v = along(k, stands(a, n, k) - ((j - 3) % 2 ? 0.05 : 0)), in_ = hollow_(v, a), out_ = point(v, a, outer(a, v) - thick(a) - 0.02)
    return { v, a, t, p: [mix(out_[0], in_[0], t), mix(out_[1], in_[1], t), mix(out_[2], in_[2], t)] }
  }
  const all = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: FINE }, (_, i) => spot(i, j)))
  yield
  yield* sheet(s, {
    cols: FINE, rows, way: radial(angle(0.5)), at: (i, j) => all[j]![i]!.p, stuff: (j) => (j < 2 ? ALP.spruce : ALP.rot),
    // (Of two that meet at a corner each has the paint of its own stuff: bark up to its broken edge, wood from there on.)
    paint: (i, j, p, n) => { const { v, a, t } = all[j]![i]!; return j < 2 ? bark(a, v, p, n) : torn(rise(1, 0.86, t), rise(0.05, 0.5, t), v) },
  })
  // And single splinters, each as long as it likes: three sides, and a point.
  s.room(90 * 9)
  for (let n = 0; n < 90; n++) {
    const d = (q: number): number => dice(n * 7.3 + k * 91 + q), a = angle(d(1)), t = 0.04 + 0.7 * d(2) ** 1.5, v = along(k, stands(a, Math.floor(t * SHELLS), k)) - e * 0.14, r = mix(outer(a, v) - 0.2, inner(a, v), t)
    if (LOG.up + Math.sin(a) * r < 0.35) continue
    const foot = point(v, a, r), long = 0.2 + 0.6 * d(3) ** 2.6, w = 0.06 + 0.07 * d(4), side = cross(radial(a), X), go = unit(add(add(mul(X, e), radial(a), 0.35 * (d(5) - 0.4)), side, 0.3 * (d(6) - 0.5))), tip = add(foot, go, long)
    const three = [0, 1, 2].map((q): V3 => { const b = q * 2.094 + d(7) * 6; return add(add(foot, radial(a), Math.cos(b) * w * 0.55), side, Math.sin(b) * w * 1.7) }), c = torn(1, rise(0.05, 0.5, t), v)
    for (let q = 0; q < 3; q++) { const [x, y] = [three[q]!, three[(q + 1) % 3]!], m = unit(cross(sub(y, x), sub(tip, x))), f = Math.sign(dot(m, sub(x, foot))) || 1; for (const o of [x, y, tip]) s.corner(o[0], o[1], o[2], m[0] * f, m[1] * f, m[2] * f, c, ALP.rot) }
  }
}
/** The bark has grown up round the branch that was there, and made a rim; the branch has rotted out of it. */
function* knot(s: Sink, point: Point, hollow_: (ahead: number, a: number) => V3, radial: (a: number) => V3): Generator<void> {
  const cols = 64, steps = [[1.45, 0.01], [1.2, 0.1], [1, 0.1], [0.92, -0.06], [0.95, -0.5], [1.12, 2]] as const
  yield* sheet(s, {
    cols, rows: steps.length - 1, way: radial(KNOTS.a), stuff: (j) => (j < 2 ? ALP.spruce : ALP.rot),
    at: (i, j) => { const w = (i / cols) * TAU, [far, lift] = steps[j]!, ragged = j > 1 && j < 5 ? 1 + 0.09 * hash(i, j, 88) : 1, [v, a] = onKnot(w, far * ragged); return j === 5 ? add(hollow_(v, a), radial(a), 0.02) : point(v, a, outer(a, v) + lift * (j && j < 3 ? 0.75 + 0.5 * hash(i >> 1, 5, 87) : 1)) },
    paint: (i, j, p, n) => { const [v, a] = onKnot((i / cols) * TAU, steps[j]![0]); return j < 2 ? bark(a, v, p, n) : torn(j < 5 ? 0.85 : 0, j < 3 ? 0 : 0.6, v) },
  })
}

/** What he rolls on in there: the same, plainer, and closed under the hole. */
export function hollow(s: Sink): void {
  const cols = 20, rows = 10, on = (i: number, j: number, r: number): V3 => { const a = (i / cols) * 2 * Math.PI; return inAxes((j / rows) * l, Math.cos(a) * r, LOG.up + Math.sin(a) * r) }
  for (const [r, k] of [[LOG.in, -1], [LOG.out, 1]] as const) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = ((i + 0.5) / cols) * 2 * Math.PI, n: V3 = [SIDE[0] * Math.cos(a) * k, Math.sin(a) * k, SIDE[2] * Math.cos(a) * k]
    s.quad(on(i, j, r), on(i + 1, j, r), on(i + 1, j + 1, r), on(i, j + 1, r), n, [0.4, 0.3, 0.2], ALP.beam)
  }
  // Its two ends, as rings.
  for (const j of [0, rows]) for (let i = 0; i < cols; i++) s.quad(on(i, j, LOG.in), on(i + 1, j, LOG.in), on(i + 1, j, LOG.out), on(i, j, LOG.out), mul(X, j ? 1 : -1), [0.4, 0.3, 0.2], ALP.beam)
}
export const LOGAXIS = { along: X, side: SIDE, yaw: Math.atan2(-dz, dx) } as const
