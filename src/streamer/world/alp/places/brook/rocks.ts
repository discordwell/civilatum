import { add, cross, dice, dot, mix3, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hash, mix, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { along, LONG, middle, POOL, WALL, walled } from '../../stream'
import { ALP } from '../../stuff'
import { STONES } from './stones'
import { leans, rooted } from '../../foot'
import { offBoards, offChannel } from './works'

// The rock of the brook: boulders that ice and water have worn, pebbles, and the wall the fall comes over, with a ledge behind the water. All of it is granite, grey, cut by planes and rounded where they meet, with lichen on it where it is dry and moss where it is not.

/** Soft lumps in space, -1 to 1. */
export function lumps(x: number, y: number, z: number, seed = 0): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), r = w * w * (3 - 2 * w), n = seed * 131 + k * 7919, m = n + 7919
  const lo = mix(mix(hash(i, j, n), hash(i + 1, j, n), s), mix(hash(i, j + 1, n), hash(i + 1, j + 1, n), s), t)
  return mix(lo, mix(mix(hash(i, j, m), hash(i + 1, j, m), s), mix(hash(i, j + 1, m), hash(i + 1, j + 1, m), s), t), r) * 2 - 1
}
const rough = (p: V3, k: number, seed: number): number => lumps(p[0] * k, p[1] * k, p[2] * k, seed) * 0.6 + lumps(p[0] * k * 2.1, p[1] * k * 2.1, p[2] * k * 2.1, seed + 1) * 0.3 + lumps(p[0] * k * 4.3, p[1] * k * 4.3, p[2] * k * 4.3, seed + 2) * 0.15

const GREY: RGB = [0.46, 0.45, 0.43], PALE: RGB = [0.6, 0.585, 0.55], DARK: RGB = [0.27, 0.265, 0.26], RUST: RGB = [0.44, 0.38, 0.31]
const LICHEN: readonly RGB[] = [[0.62, 0.63, 0.5], [0.6, 0.5, 0.2], [0.5, 0.55, 0.42]], MOSS: readonly RGB[] = [[0.2, 0.31, 0.08], [0.3, 0.4, 0.11], [0.14, 0.24, 0.07]]
/** What colour it has at a point: layers in it, stains, and lichen in rings. */
export function granite(p: V3, n: V3, seed: number, dry = 1): RGB {
  const a = rough(p, 0.55, seed + 3), b = lumps(p[0] * 0.4 + a * 0.4, p[1] * 2.1, p[2] * 0.4, seed + 5)
  let c = mix3(GREY, a > 0 ? PALE : DARK, Math.min(0.85, Math.abs(a) * 1.3 + Math.max(0, b) * 0.25))
  c = mix3(c, RUST, clamp(lumps(p[0] * 0.33, p[1] * 0.5, p[2] * 0.33, seed + 7) * 1.6 - 0.75) * 0.6)
  const l = lumps(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3, seed + 9)
  if (dry && l > 0.42 && n[1] > -0.3) c = mix3(c, LICHEN[Math.floor(hash(Math.round(p[0]), Math.round(p[2]), seed) * 3)]!, clamp((l - 0.42) * 5) * 0.62)
  return c
}

// ---- boulders

type Tri = readonly [V3, V3, V3]
const balls = new Map<number, Tri[]>()
/** A ball of triangles all nearly alike, each cut in four so many times. */
function ballOf(cuts: number): Tri[] {
  let all = balls.get(cuts)
  if (all) return all
  if (!cuts) {
    const t = (1 + Math.sqrt(5)) / 2, v = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(unit)
    all = ([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const).map(([a, b, c]) => [v[a]!, v[b]!, v[c]!])
  } else all = ballOf(cuts - 1).flatMap(([a, b, c]) => {
    const [p, q, r] = [unit(add(a, b)), unit(add(b, c)), unit(add(c, a))]
    return [[a, p, r], [b, q, p], [c, r, q], [p, q, r]] as Tri[]
  })
  balls.set(cuts, all)
  return all
}
/** A corner of a skin that is rock here and moss there: how much moss there is, `m`. */
interface Mossy { p: V3; n: V3; c: RGB; m: number }
/** A triangle of it, cut in two where moss ends. A triangle can only be of one stuff, and given whole to one or the other the edge of every cushion was a saw (behind the fall one sits right before it). */
export function parted(three: readonly [Mossy, Mossy, Mossy], limit: number, put: (t: readonly [Mossy, Mossy, Mossy], green: boolean) => void): void {
  const green = three.map(({ m }) => m > limit), many = green.filter(Boolean).length
  if (many % 3 === 0) return put(three, many === 3)
  // The one that is on its own side of it, and the other two as they follow it round.
  const i = green.indexOf(many === 1), a = three[i]!, b = three[(i + 1) % 3]!, c = three[(i + 2) % 3]!
  const cut = (o: Mossy): Mossy => { const u = (limit - a.m) / (o.m - a.m); return { p: mix3(a.p, o.p, u), n: unit(mix3(a.n, o.n, u)), c: mix3(a.c, o.c, u), m: limit } }, [ab, ac] = [cut(b), cut(c)]
  put([a, ab, ac], many === 1)
  put([ab, b, c], many !== 1)
  put([ab, c, ac], many !== 1)
}
export interface Hewn { seed: number; /** How high it is for its width, and how even its top. */ high: number; flat?: number; /** How round the water has made it: 0 as it broke, 1 a pebble. */ worn: number; moss: number; /** Its colour: 0 as granite is, else so much lighter or darker. */ tone?: number }
/** How far out a stone goes in a direction: a ball that many planes have cut, and where two of them meet it is rounded. */
function reach({ seed, flat = 0, worn }: Hewn): (d: V3) => number {
  const r = (i: number): number => dice(seed * 17.3 + i), planes = Array.from({ length: 13 }, (_, i): readonly [V3, number] => {
    const y = 1 - (2 * (i + 0.5)) / 13, a = i * 2.39996 + r(i) * 1.1, w = Math.sqrt(1 - y * y)
    return [unit([Math.cos(a) * w + r(i + 20) * 0.5 - 0.25, y + r(i + 40) * 0.5 - 0.25, Math.sin(a) * w + r(i + 60) * 0.5 - 0.25]), mix(0.68, 1.04, r(i + 80))]
  })
  if (flat) planes.push([unit([r(1) * 0.12 - 0.06, 1, r(2) * 0.12 - 0.06]), flat])
  const tight = mix(16, 5, worn)
  return (d) => {
    let sum = 0
    for (const [n, far] of planes) { const k = dot(n, d) / far; if (k > 0) sum += k ** tight }
    const out = Math.min(1.25, sum ** (-1 / tight)), p = mul(d, out)
    return out * (1 + rough(p, 1.5, seed) * mix(0.09, 0.05, worn) - 0.05 * clamp(1 - Math.abs(lumps(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, seed + 11)) * 9) * (1 - worn))
  }
}
/** `root`: so much deeper it goes on in the bed of the brook (foot.ts). */
export function stone(s: Sink, how: Hewn, cuts: number, root = 2.3): void {
  const out = reach(how), { high, seed, moss, tone = 1 } = how, done = new Map<string, Mossy>()
  const place = (d: V3): V3 => { const k = out(d); return rooted(d, [d[0] * k, d[1] * k * high, d[2] * k], root) }
  const corner = (d: V3) => {
    const key = d.map((v) => Math.round(v * 5000)).join()
    let c = done.get(key)
    if (c) return c
    const a = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(a, d), e = 0.05, p = place(d)
    let n = unit(cross(sub(place(unit(add(d, b, e))), p), sub(place(unit(add(d, a, e))), p)))
    if (dot(n, d) < 0) n = mul(n, -1)
    const m = moss * (rise(0.25, 0.85, n[1]) * 1.25 + rough(p, 1.2, seed + 13) * 0.9) - 0.42
    let k = granite([p[0] * 1.7, p[1] * 1.7, p[2] * 1.7], n, seed)
    // Dark at its foot and in its cracks.
    const deep = mix(0.62, 1, rise(-0.7, 0.3, p[1] / high)) * mix(0.78, 1.06, clamp(0.5 + rough(p, 2.4, seed) * 1.4)) * tone
    k = m > 0 ? mix3(mul(k, deep), mul(MOSS[Math.floor(clamp(1.5 + rough(p, 3, seed + 15) * 3, 0, 2.99))]!, mix(0.75, 1.15, dice(p[0] * 91 + p[2] * 53))), clamp(m * 7)) : mul(k, deep)
    done.set(key, (c = { p, n, c: k, m }))
    return c
  }
  for (const t of ballOf(cuts)) {
    s.room(9)
    parted(t.map(corner) as unknown as [Mossy, Mossy, Mossy], 0.04, (all, green) => { for (const { p, n, c: k } of all) s.corner(p[0], p[1], p[2], n[0], n[1], n[2], k, green ? ALP.moss : ALP.rock) })
  }
}
const boulder = (id: string, how: Hewn): Prop => ({ id, floor: 'stone', solid: (s) => stone(s, { ...how, moss: 0 }, 2, 0), draw: (s) => stone(s, how, 4), far: (s) => stone(s, how, 2), plain: 38 })
/** Six that lie as they broke, more or less worn; the seventh is one of those somebody has laid across. */
export const BOULDERS: readonly Prop[] = [
  boulder('boulder.0', { seed: 3, high: 0.78, worn: 0.35, moss: 0.75 }), boulder('boulder.1', { seed: 11, high: 0.62, worn: 0.6, moss: 0.35 }), boulder('boulder.2', { seed: 23, high: 0.95, worn: 0.2, moss: 0.95 }),
  boulder('boulder.3', { seed: 31, high: 0.7, worn: 0.75, moss: 0.1, tone: 1.12 }), boulder('boulder.4', { seed: 47, high: 0.82, worn: 0.3, moss: 0.6, tone: 0.86 }), boulder('boulder.5', { seed: 59, high: 0.58, worn: 0.55, moss: 0.45 }),
  boulder('boulder.6', { seed: 71, high: 0.62, flat: 0.72, worn: 0.4, moss: 0.12 }),
]
/** How high each is over its middle, for one that is one metre wide to every side. */
const tops = BOULDERS.map((_, i) => { const h = [{ seed: 3, high: 0.78, worn: 0.35 }, { seed: 11, high: 0.62, worn: 0.6 }, { seed: 23, high: 0.95, worn: 0.2 }, { seed: 31, high: 0.7, worn: 0.75 }, { seed: 47, high: 0.82, worn: 0.3 }, { seed: 59, high: 0.58, worn: 0.55 }, { seed: 71, high: 0.62, flat: 0.72, worn: 0.4 }][i]!; return reach({ moss: 0, ...h })([0, 1, 0]) * h.high })

/** A handful of pebbles, no two alike, as they lie on the ground of a brook. */
const pebbles = (seed: number): Prop => {
  const r = (i: number): number => dice(seed * 7.7 + i), each = Array.from({ length: 13 }, (_, i) => {
    const a = r(i) * 6.28, d = Math.sqrt(r(i + 20)) * 1.9, big = 0.12 + 0.42 * r(i + 40) ** 2.2
    return { at: [Math.cos(a) * d, big * 0.22, Math.sin(a) * d] as V3, big, yaw: r(i + 60) * 6.28, flat: 0.45 + 0.35 * r(i + 80), c: mul(mix3(r(i + 100) < 0.2 ? PALE : GREY, r(i + 120) < 0.3 ? RUST : DARK, r(i + 140) * 0.55), 0.8 + 0.4 * r(i + 160)) as RGB }
  })
  // The larger ones are round, or one sees corners from where he rides by: 16 and more round the outline (../alp/lying.ts).
  const draw = (large: readonly [segs: number, rows: number], small: readonly [segs: number, rows: number] | null) => (s: Sink): void => {
    for (const { at, big, yaw, flat, c } of each) {
      const net = big > 0.28 ? large : small
      if (!net) continue
      const [segs, rows] = net
      const p = (i: number, j: number): [V3, V3] => {
        const a = (i / segs) * 2 * Math.PI, t = (j / rows) * Math.PI, d: V3 = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)], k = big * (1 + 0.16 * Math.sin(a * 2 + yaw * 3) + 0.08 * Math.sin(a * 3 + yaw))
        const [x, y, z] = [d[0] * k, d[1] * big * flat, d[2] * k * 0.8], [co, si] = [Math.cos(yaw), Math.sin(yaw)], n = unit([d[0], d[1] / flat, d[2]])
        return [[at[0] + x * co + z * si, at[1] + y, at[2] - x * si + z * co], [n[0] * co + n[2] * si, n[1], -n[0] * si + n[2] * co]]
      }
      s.room(segs * rows * 6)
      for (let j = 0; j < rows; j++) for (let i = 0; i < segs; i++) for (const [q, m] of [p(i, j), p(i + 1, j + 1), p(i, j + 1), p(i, j), p(i + 1, j), p(i + 1, j + 1)]) s.corner(q[0], q[1], q[2], m[0], m[1], m[2], c, ALP.rock)
    }
  }
  return { id: `pebbles.${seed}`, draw: draw([16, 7], [9, 5]), far: draw([12, 4], null), plain: 16, seen: 70 }
}
export const PEBBLES = [1, 2, 3, 4].map(pebbles)

// ---- the wall

/** The ledge behind the water: how high it is there, how wide, and from which angle round the pool to which it goes; at both ends it comes down to where one can get on it. */
export const LEDGE = { y: 79.4, low: 75.95, from: 176, up: 218, down: 322, to: 364, wide: 2.6 } as const
export const ledge = (a: number): number => mix(LEDGE.low, LEDGE.y, Math.min(clamp((a - LEDGE.from) / (LEDGE.up - LEDGE.from)), clamp((LEDGE.to - a) / (LEDGE.to - LEDGE.down))))
/** As the rock has it: not level anywhere. */
function uneven(a: number): number {
  // Asked for the same angle a hundred times over: once for each point of a column.
  if (a !== asked) [asked, lies] = [a, ledge(a) + 0.26 * lumps(a * 0.12, 1, 1, 32) + 0.1 * lumps(a * 0.45, 2, 1, 33)]
  return lies
}
let asked = NaN, lies = 0
/** Its middle there. */
export const onLedge = (a: number): V3 => { const r = POOL.r + 2.1 + 1.1 * Math.exp(-(((a - 270) / 26) ** 2)), t = (a * Math.PI) / 180; return [POOL.x + Math.cos(t) * r, ledge(a) + 0.08, POOL.z + Math.sin(t) * r] }
/** Which block of broken rock a point of a face belongs to: a number of its own; how high in it the point is, for each leans its own way; and how far it is to the crack beside it. `soft`: over so much of a block one goes over into the next, for a net tears where it has to jump. */
function broken(x: number, y: number, seed: number, soft: number): { own: number; lean: number; edge: number } {
  // The nearest block, and the one after it: how far off it is, which one, and how far its middle is from here.
  const i = Math.floor(x), j = Math.floor(y)
  let d1 = 9, p1 = 0, q1 = 0, x1 = 0, y1 = 0, d2 = 9, p2 = 0, q2 = 0, x2 = 0, y2 = 0
  for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) {
    const dx = x - (p + 0.12 + 0.76 * hash(p, q, seed)), dy = y - (q + 0.12 + 0.76 * hash(p, q, seed + 1)), d = Math.max(Math.abs(dx) + 0.25 * Math.abs(dy), Math.abs(dy) + 0.2 * Math.abs(dx))
    if (d >= d2) continue
    if (d < d1) {
      d2 = d1; p2 = p1; q2 = q1; x2 = x1; y2 = y1
      d1 = d; p1 = p; q1 = q; x1 = dx; y1 = dy
    } else {
      d2 = d; p2 = p; q2 = q; x2 = dx; y2 = dy
    }
  }
  const leans = (p: number, q: number, dx: number, dy: number): number => dy * (hash(p, q, seed + 3) - 0.35) + dx * (hash(p, q, seed + 4) - 0.5)
  const edge = d2 - d1, u = 0.5 + 0.5 * rise(0, soft, edge)
  return { own: mix(hash(p2, q2, seed + 2), hash(p1, q1, seed + 2), u), lean: mix(leans(p2, q2, x2, y2), leans(p1, q1, x1, y1), u), edge }
}
/** The wall at an angle round the pool (degrees, from the east by the south) and a height: how far from the pool's middle its face is. */
export function face(a: number, y: number, top: number): number {
  const t = (a * Math.PI) / 180, on = t * POOL.r, u = clamp((y - POOL.y) / Math.max(top - POOL.y, 1))
  // It has broken into blocks, no two of them alike, along cracks that go down to the left and to the right; each large one into smaller ones, and what stood loose has fallen.
  const bent = lumps(on * 0.1, y * 0.1, 3, 21), wide = broken(on / (6.4 + 1.6 * bent) + y * 0.05, y / 5.2 - on * 0.05 + bent * 0.6, 23, 0.2), small = broken(on / 2.6 + 7 + y * 0.12, y / 2 + on * 0.1, 24, 0.34), much = rise(0.35, 0.55, wide.own)
  const cut = 1.7 * wide.own + 2.3 * wide.lean + mix(0.35, 1, much) * (0.6 * small.own + 0.9 * small.lean)
  let r = POOL.r + 1.6 + u * 1.7 - cut + 0.42 * (1 - rise(0, 0.12, wide.edge)) + 0.16 * much * (1 - rise(0, 0.2, small.edge)) + rough([on * 0.5, y * 0.5, 1], 1.1, 25) * 0.24
  // Behind the fall it is hollow, and in the hollow runs the ledge; before that the rock comes forward under it.
  const c = Math.exp(-(((a - 270) / 26) ** 2)), low = uneven(a), way = rise(LEDGE.from - 7, LEDGE.from + 5, a) * (1 - rise(LEDGE.to - 5, LEDGE.to + 7, a))
  if (y > low) r = Math.max(r + (c * 4.4 + way * LEDGE.wide * (1 - c * 0.6)) * (1 - rise(low + 6.2, low + 10.4, y)), POOL.r + mix(-3, 3.5 + c * 2.6 - 0.35 * cut, way * (1 - rise(low + 4.6, low + 7.6, y))))
  // It is no step that somebody has cast: blocks of it stand out into the pool, others have gone.
  else r = mix(r, Math.min(r, POOL.r + 0.7 - 1.1 * wide.own - 0.45 * small.own * much - 0.6 * wide.lean + 0.35 * (1 - rise(0, 0.1, wide.edge)) + 0.22 * lumps(on * 0.8, y * 0.8, 2, 31)), way)
  return r - c * rise(0.86, 1, u) * 1.4
}
/** Degrees from either end of the wall within which it is worn smooth, and from which on it is broken rock. */
const ENDS = [20, 34] as const
export function* wall(s: Sink, land: (x: number, z: number) => number): Generator<void, void, void> {
  const [from, to] = [POOL.from + 2, POOL.to - 2], n = 210, m = 78, under = 17, at = (a: number, r: number): [number, number] => [POOL.x + Math.cos((a * Math.PI) / 180) * r, POOL.z + Math.sin((a * Math.PI) / 180) * r]
  const rows: V3[][] = []
  for (let i = 0; i <= n; i++) {
    // Where it stands its top is as high as the turf behind it; where it runs out, as the slope it runs out in.
    const a = mix(from, to, i / n), w = walled(...at(a, POOL.r + 3)), back = POOL.r + mix(3.4, WALL.to + 0.6, w), high = land(...at(a, back)), top = Math.max(POOL.y + 1, high - 0.15 * w + 0.25 + lumps(a * 0.22, 0, 5, 26) * 0.4), col: V3[] = []
    for (let j = 0; j <= m; j++) {
      // One row on either side of the ledge's edge, so that one stands level on it.
      const low = Math.min(uneven(a), top - 1), y = j <= under ? mix(POOL.y - 3, low - 0.04, j / under) : mix(low + 0.04, top, (j - under - 1) / (m - under - 1)), r = face(a, y, top), [x, z] = at(a, r)
      col.push([x, y, z])
    }
    // Over its edge into the turf.
    const edge = face(a, top, top)
    for (const [u, down] of [[0.3, 0.06], [0.7, 0.02], [1, -0.35], [1.25, -1.4]] as const) { const [x, z] = at(a, mix(edge, back, u)); col.push([x, (u < 1 ? mix(top, high, u) : land(x, z)) + down, z]) }
    rows.push(col)
    if (i % 12 === 0) yield
  }
  // At its two ends, where it is low, its rows lie close together and its columns as far apart as ever: each crease that ran aslant there was a saw of spikes, right beside whoever goes in behind the water (two art directors and a stranger, 2027-01-02). There its columns lean on one another.
  for (let pass = 0; pass < 10; pass++) {
    const was = rows.map((col) => col.slice())
    for (let i = 1; i < n; i++) {
      const a = mix(from, to, i / n), much = 1 - rise(ENDS[0], ENDS[1], Math.min(a - from, to - a))
      if (much > 0) for (let j = 0; j < rows[i]!.length; j++) { const [p, q] = [was[i - 1]![j]!, was[i + 1]![j]!]; rows[i]![j] = mix3(was[i]![j]!, mul(add(p, q), 0.5), 0.5 * much) }
    }
  }
  yield
  const M = m + 4, normal = (i: number, j: number): V3 => {
    const [a, b] = [rows[Math.min(n, i + 1)]![j]!, rows[Math.max(0, i - 1)]![j]!], [c, d] = [rows[i]![Math.min(M, j + 1)]!, rows[i]![Math.max(0, j - 1)]!]
    return unit(cross(sub(a, b), sub(c, d)))
  }
  const corner = (i: number, j: number): Mossy => {
    const p = rows[i]![j]!, q = normal(i, j), near = Math.exp(-((Math.hypot(p[0] - POOL.x, p[2] - (POOL.z - POOL.r)) / 9) ** 2))
    const inwards = Math.hypot(p[0] - POOL.x, p[2] - POOL.z), out = [rows[i]![Math.max(0, j - 2)]!, rows[i]![Math.min(M, j + 2)]!, rows[Math.max(0, i - 2)]![j]!, rows[Math.min(n, i + 2)]![j]!].reduce((sum, o) => sum + inwards - Math.hypot(o[0] - POOL.x, o[2] - POOL.z), 0) / 4
    // Under the ledge it is always wet: nearly black, and green along its upper edge.
    const a = mix(from, to, i / n), foot = rise(LEDGE.from - 4, LEDGE.from + 8, a) * (1 - rise(LEDGE.to - 8, LEDGE.to + 4, a)) * (1 - rise(-0.3, 0.1, p[1] - uneven(a)))
    // What lies back in a crack is dark, an edge that stands out is pale.
    const k = clamp(1.02 - out * 0.62, 0.34, 1.2), moss = rise(0.4, 0.85, q[1]) * 1.2 + rough(p, 0.3, 27) * 0.7 + near * 0.18 - 0.8 + 0.3 * rise(POOL.lip - 5, POOL.lip + 2, p[1]) + foot * (0.42 * rise(-1.6, -0.2, p[1] - uneven(a)) + 0.16)
    const c = mul(granite([p[0] * 0.55, p[1] * 0.55, p[2] * 0.55], q, 29, near > 0.4 ? 0 : 1), k * mix(1, 0.8, near) * mix(1, 0.5, foot))
    return { p, n: q, m: moss, c: moss > 0 ? mix3(c, mul(MOSS[Math.floor(clamp(1.5 + rough(p, 1.1, 28) * 3, 0, 2.99))]!, 0.8 + 0.35 * dice(p[0] * 9 + p[1] * 7)), clamp(moss * 5)) : c }
  }
  const all: ReturnType<typeof corner>[][] = []
  for (const [i, col] of rows.entries()) {
    all.push(col.map((_, j) => corner(i, j)))
    if (i % 12 === 0) yield
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) {
    if (!j && i % 24 === 0) yield
    const quad = [all[i]![j]!, all[i + 1]![j]!, all[i + 1]![j + 1]!, all[i]![j + 1]!] as const
    s.room(36)
    for (const t of [[0, 2, 1], [0, 3, 2]] as const) {
      const three = t.map((q) => quad[q]!) as unknown as [Mossy, Mossy, Mossy], [a, b, c] = three.map((q) => q.p) as [V3, V3, V3], g = cross(sub(b, a), sub(c, a)), own = unit(mul(g, dot(g, three[0].n) < 0 ? -1 : 1))
      // Broken rock has edges; only under moss it is round.
      parted(three, 0.083, (all, green) => { for (const { p, n: k, c: colour } of all) { const m = green ? k : unit(add(mul(k, 0.5), own, 0.5)); s.corner(p[0], p[1], p[2], m[0], m[1], m[2], colour, green ? ALP.moss : ALP.rock) } })
    }
  }
}

export function* rocks(site: Site): Generator<void> {
  site.draw((s) => wall(s, site.land), { solid: true, floor: 'stone', seen: 420 })
  yield
  for (const { x, z, top, r, yaw, kind, flat } of STONES) {
    const size = r * 1.06, tilt: [number, number] = flat ? [0, 0] : [dice(x) * 0.3 - 0.15, dice(z) * 0.3 - 0.15]
    site.put(BOULDERS[kind]!, x, z, { abs: true, y: top - tops[kind]! * size, size, yaw, tilt })
  }
  yield
  // Pebbles: thick where the water is shallow and slow, along both edges, and a few in the deep.
  for (let i = 0; i < 1500; i++) {
    const run = site.dice() < 0.1 ? 0 : 1, m = middle(run, site.dice() * LONG[run]), out = (site.dice() * 2 - 1) * (m.wide + 1.6), [x, z] = [m.x + m.way[1] * out, m.z - m.way[0] * out], b = along(run, x, z), edge = b.d / b.wide
    if (STONES.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.2) || offChannel(x, z) < 3.4 || site.dice() > (edge > 0.62 ? 0.6 : 0.2) || (run && Math.hypot(x - POOL.x, z - POOL.z) < POOL.r * 0.7)) continue
    const which = PEBBLES[Math.floor(site.dice() * 4)]!, how = { yaw: site.dice() * 6.28, size: 0.7 + site.dice() * 0.9, y: -0.03 }, boards = offBoards(x, z)
    // None that would come up through a bridge.
    if (boards.d > 2.1 * how.size || site.land(x, z) < boards.y - 1.2) site.put(which, x, z, { ...how, tilt: leans(site.land, x, z, how.yaw, 1.6) })
    if (i % 200 === 0) yield
  }
}
