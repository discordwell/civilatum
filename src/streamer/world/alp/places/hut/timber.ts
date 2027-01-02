import { add, clamp, cross, dice, FLOATS, mix3, mul, Sink, sub, turned, unit, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { rooted } from '../../foot'
import { cushion } from '../../moss'
import { ALP } from '../../stuff'

// What a hut is made of, shaped as an axe and a hundred winters leave it: nothing is a box. Everything of wood lies along the x of its own frame, for that way its grain runs.

export const SILVER: RGB = [0.63, 0.61, 0.575], GREY: RGB = [0.5, 0.48, 0.45], HONEY: RGB = [0.57, 0.42, 0.26], BURNT: RGB = [0.33, 0.215, 0.14], DRY: RGB = [0.46, 0.335, 0.205], CUT: RGB = [0.46, 0.395, 0.32], DARK: RGB = [0.1, 0.08, 0.065], FRESH: RGB = [0.68, 0.55, 0.39],
  ROCK: RGB = [0.49, 0.485, 0.47], WARM: RGB = [0.56, 0.51, 0.44], LIME: RGB = [0.77, 0.75, 0.7], MOSS: RGB = [0.36, 0.43, 0.15], BARK: RGB = [0.31, 0.22, 0.16]
export const paler = (c: RGB, k: number): RGB => [clamp(c[0] * k, 0.02, 0.85), clamp(c[1] * k, 0.02, 0.85), clamp(c[2] * k, 0.02, 0.85)]
/** The same colour, a little lighter or darker for each. */
export const each = (c: RGB, n: number, by = 0.14): RGB => paler(c, 1 + by * (dice(n) * 2 - 1))

type Tint = RGB | ((row: number, col: number) => RGB)
// Timber that never stands in the rain is given as yellow as honey (DRY, HONEY, BURNT): by that the painter knows it, and everything greyer he makes silver where the sun gets to it and green where it does not (draw/alp/look.ts).
/** Whether the looks of a closed skin, three numbers for each of its points, go outwards (1) or have to be turned round (-1). */
export function outwards(rows: readonly (readonly V3[])[], normal: ArrayLike<number>): 1 | -1 {
  const m = rows[0]!.length, mid = [0, 1, 2].map((a) => rows.reduce((sum, r) => sum + r.reduce((t, p) => t + p[a]!, 0), 0) / (rows.length * m))
  let full = 0
  for (const [i, r] of rows.entries()) for (let k = 0; k < m; k++) for (let a = 0; a < 3; a++) full += (r[k]![a]! - mid[a]!) * normal[(i * m + k) * 3 + a]!
  return full < 0 ? -1 : 1
}
/** A skin over rows of points. The rows go along x; round in a row it goes from y to z. Where two large faces meet at a small one, that one is their worn edge: the large ones stay flat and the light runs round between them. What is closed looks outwards, whichever way round its rows go:
 * both shingle roofs had been laid the other way, lit from below for two days, and from near they were one black mass (two art directors, 2027-01-02). */
export function skin(s: Sink, rows: readonly (readonly V3[])[], c: Tint, stuff: number, closed = true): void {
  const n = rows.length, m = rows[0]!.length, cols = closed ? m : m - 1, normal = new Float64Array(n * m * 3)
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < cols; k++) {
    const k1 = (k + 1) % m, [a, b, d, e] = [rows[i]![k]!, rows[i]![k1]!, rows[i + 1]![k1]!, rows[i + 1]![k]!]
    const [ux, uy, uz, vx, vy, vz] = [d[0] - a[0], d[1] - a[1], d[2] - a[2], e[0] - b[0], e[1] - b[1], e[2] - b[2]]
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    for (const at of [i * m + k, i * m + k1, (i + 1) * m + k1, (i + 1) * m + k]) {
      normal[at * 3] += x
      normal[at * 3 + 1] += y
      normal[at * 3 + 2] += z
    }
  }
  const out = closed ? outwards(rows, normal) : 1
  const put = (i: number, k: number, tint: RGB): void => {
    const at = (i * m + k) * 3, l = (Math.hypot(normal[at]!, normal[at + 1]!, normal[at + 2]!) || 1) * out, p = rows[i]![k]!
    s.corner(p[0], p[1], p[2], normal[at]! / l, normal[at + 1]! / l, normal[at + 2]! / l, tint, stuff)
  }
  s.room((n - 1) * cols * 6)
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < cols; k++) {
    const k1 = (k + 1) % m, tint = typeof c === 'function' ? c(i, k) : c
    put(i, k, tint)
    put(i, k1, tint)
    put(i + 1, k1, tint)
    put(i, k, tint)
    put(i + 1, k1, tint)
    put(i + 1, k, tint)
  }
}
/** The end of it: a fan round its middle, looking along `n`. Laid right behind its skin and beginning in the middle, it is known for an end (draw/alp/axes.ts), and has rings. */
export function cap(s: Sink, ring: readonly V3[], n: V3, c: RGB, stuff: number): void {
  const mid = mul(ring.reduce((sum, p) => add(sum, p), [0, 0, 0] as V3), 1 / ring.length)
  s.room(ring.length * 3)
  ring.forEach((p, i) => { for (const q of [mid, p, ring[(i + 1) % ring.length]!]) s.corner(q[0], q[1], q[2], n[0], n[1], n[2], c, stuff) })
}
export const place = (f: Frame, [x, y, z]: V3): V3 => [f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z, f.o[1] + f.x[1] * x + f.y[1] * y + f.z[1] * z, f.o[2] + f.x[2] * x + f.y[2] * y + f.z[2] * z]
const all = (f: Frame, rows: readonly (readonly V3[])[]): V3[][] => rows.map((r) => r.map((p) => place(f, p)))
/** Out of the world into a frame, and with it all that has been drawn there. */
function back(s: Sink, t: Sink, f: Frame): void {
  s.room(t.n / FLOATS)
  const { o, x, y, z } = f, p = t.data, d = s.data
  let j = s.n
  for (let i = 0; i < t.n; i += FLOATS) {
    const [a, b, c, u, v, w] = [p[i]! - o[0], p[i + 1]! - o[1], p[i + 2]! - o[2], p[i + 3]!, p[i + 4]!, p[i + 5]!]
    d[j++] = a * x[0] + b * x[1] + c * x[2]
    d[j++] = a * y[0] + b * y[1] + c * y[2]
    d[j++] = a * z[0] + b * z[1] + c * z[2]
    d[j++] = u * x[0] + v * x[1] + w * x[2]
    d[j++] = u * y[0] + v * y[1] + w * y[2]
    d[j++] = u * z[0] + v * z[1] + w * z[2]
    for (let k = 6; k < FLOATS; k++) d[j++] = p[i + k]!
  }
  s.n = j
}
export type How = Pick<Prop, 'floor' | 'plain' | 'seen' | 'thins'> & { solid?: true | ((s: Sink) => void); far?: (s: Sink) => void }
let nth = 0
/** Something that is there once, drawn in the axes of the map; its grain runs along the x of `turned(o, yaw, 0, roll)`. What is painted in the axes of the map knows no grain: so it is a prop with one copy. */
export function once(site: Site, name: string, o: V3, yaw: number, roll: number, draw: (s: Sink) => void, how: How = {}): void {
  const f = turned(o, yaw, 0, roll)
  const own = (g: (s: Sink) => void) => (s: Sink): void => { const t = new Sink(); t.bevel = s.bevel; g(t); back(s, t, f) }
  site.put({ id: `hut.${name}.${nth++}`, floor: how.floor, plain: how.plain, seen: how.seen, thins: how.thins, draw: own(draw), far: how.far && own(how.far), solid: how.solid === true ? own(draw) : how.solid && own(how.solid) },
    o[0], o[2], { y: o[1], abs: true, yaw, tilt: [0, roll] })
}
/** From a to b: a frame in the middle, x along it, and its `up` as near the one given as can be; and half of how long it is. */
export function between(a: V3, b: V3, up: V3 = [0, 1, 0]): { f: Frame; half: number; yaw: number; roll: number } {
  const d = sub(b, a), half = Math.hypot(...d) / 2, x = unit(d), z = unit(cross(x, up))
  return { f: { o: mix3(a, b, 0.5), x, y: cross(z, x), z }, half, yaw: Math.atan2(-d[2], d[0]), roll: Math.asin(clamp(x[1], -1, 1)) }
}

/** What is cut with an axe or a saw: half of its length, height and width; `e` how much its edges are worn, `rough` how uneven the axe has left it, `bow` how far it has bent. */
export interface Hewn { half: V3; c: RGB; seed: number; stuff?: number; e?: number; rough?: number; bow?: number; every?: number; end?: RGB; endStuff?: number; /** Its ends are not cut off square. */ ragged?: number; /** Hollowed or bent up across it. */ cup?: number }
export function hewn(s: Sink, f: Frame, { half: [l, h, w], c, seed, stuff = ALP.beam, e = 0.08, rough = 0.05, bow = 0, every = 3.4, end = mix3(c, CUT, 0.6), endStuff = ALP.cut, ragged = 0, cup = 0 }: Hewn): void {
  const n = Math.max(1, Math.round((l * 2) / every)), rows: V3[][] = []
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, x = u * l, q = (k: number): number => rough * hills(x / 2.1 + k * 17, seed * 3.1 + k, 5)
    // The axe has left an edge and the years have worn it, here more and there less: taken off everywhere alike, its end had eight corners (two art directors, 2027-01-02).
    // (What is only there to be bumped into is not rough, and not worn.)
    const wear = (k: number): readonly [number, number] => { const own = rough ? e * (0.45 + 1.1 * dice(seed * 1.7 + i * 3.1 + k * 5.3)) : e; return [Math.min(own, h * 0.45), Math.min(rough ? own * (0.7 + 0.6 * dice(seed + i * 2.3 + k)) : e, w * 0.45)] }
    const [[ya, za], [yb, zb], [yc, zc], [yd, zd]] = [wear(0), wear(1), wear(2), wear(3)] as const
    const [top, low, right, left] = [h + q(1), -h + q(2), w + q(3), -w + q(4)], y = bow * (1 - u * u) + rough * 0.6 * hills(x / 9, seed, 6), z = rough * hills(x / 11, seed + 3, 7)
    const at = (yy: number, zz: number, k: number): V3 => [x + (i === 0 || i === n ? ragged * (dice(seed * 7 + i + k) - 0.5) : 0), yy + y + cup * (zz / w) ** 2, zz + z]
    rows.push([at(top, right - za, 1), at(top - ya, right, 2), at(low + yb, right, 3), at(low, right - zb, 4), at(low, left + zc, 5), at(low + yc, left, 6), at(top - yd, left, 7), at(top, left + zd, 8)])
  }
  const world = all(f, rows)
  skin(s, world, c, stuff)
  cap(s, [...world[0]!].reverse(), mul(f.x, -1), end, endStuff)
  cap(s, world[n]!, f.x, end, endStuff)
}
/** A trunk that has only lost its bark: from thick to thin, a little crooked, with the stumps of its branches. */
export interface Round { half: number; r: readonly [number, number]; c: RGB; seed: number; stuff?: number; sides?: number; crook?: number; knots?: number; /** How far their stumps stand out, in thicknesses; less where somebody has gone over it with the axe. */ proud?: number; every?: number; end?: RGB }
export function pole(s: Sink, f: Frame, { half, r, c, seed, stuff = ALP.beam, sides = 9, crook = 0.3, knots = 5, proud = 0.42, every = 4, end = mix3(c, CUT, 0.7) }: Round): void {
  const n = Math.max(1, Math.round((half * 2) / every)), rows: V3[][] = []
  const middle = (x: number): readonly [number, number] => [crook * hills(x / 13, seed, 8), crook * hills(x / 13, seed + 9, 8)]
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = (u * 2 - 1) * half, [y, z] = middle(x), k = r[0] + (r[1] - r[0]) * u
    rows.push(Array.from({ length: sides }, (_, j): V3 => {
      const a = (j / sides) * Math.PI * 2, q = k * (1 + 0.07 * hills(x / 3 + j * 5, seed + j, 9))
      return [x, y + Math.cos(a) * q, z + Math.sin(a) * q]
    }))
  }
  const world = all(f, rows)
  skin(s, world, c, stuff)
  cap(s, [...world[0]!].reverse(), mul(f.x, -1), end, ALP.cut)
  cap(s, world[n]!, f.x, end, ALP.cut)
  for (let i = 0; i < knots; i++) {
    const u = (i + 0.2 + 0.6 * dice(seed + i * 3)) / knots, x = (u * 2 - 1) * half, a = dice(seed + i * 5) * 6.28, k = r[0] + (r[1] - r[0]) * u, [y, z] = middle(x), out: V3 = [0.35, Math.cos(a), Math.sin(a)]
    const o: V3 = [x, y + Math.cos(a) * k * 0.8, z + Math.sin(a) * k * 0.8], ring = (far: number, size: number): V3[] => Array.from({ length: 9 }, (_, j): V3 => {
      const b = (j / 9) * Math.PI * 2, side = unit(cross(out, [1, 0, 0])), up = unit(cross(side, out))
      return add(add(add(o, unit(out), far), side, Math.cos(b) * size), up, Math.sin(b) * size)
    })
    const stump = all(f, [ring(0, k * 0.34), ring(k * proud, k * (proud < 0.3 ? 0.27 : 0.2))])
    skin(s, stump, paler(c, 0.8), stuff)
    // (What is cut off flush has gone grey with the pole: left as light as a fresh cut it was a disc somebody had stuck on.)
    cap(s, stump[1]!, unit(sub(stump[1]![0]!, stump[0]![0]!)), proud < 0.3 ? paler(c, 0.84) : end, ALP.cut)
  }
}
/** A stone: a ball from which a few flat pieces have broken off. `r` half of each way, `flat` how many of them; `fine` how many corners go round it. `worn`: so soft the edges of those pieces have become, of its size; but one in four of them is what the last frost has split off, and sharp. */
export function stone(s: Sink, f: Frame, r: V3, c: Tint, seed: number, { stuff = ALP.rock as number, fine = 11, flat = 8, square = 0, root = 0, worn = 0, /** How deep its flat faces go at the most, 1 none at all; and how much of `worn` the sharpest of its edges get. */ deep = 0.62, keen = 0.28 } = {}): void {
  const cuts = Array.from({ length: flat }, (_, i) => ({ n: unit([dice(seed + i * 3) - 0.5, dice(seed + i * 3 + 1) - 0.5, dice(seed + i * 3 + 2) - 0.5]), d: deep + (0.88 - deep) * dice(seed * 3 + i) }))
  if (square) for (const a of [0, 1, 2]) for (const k of [1, -1]) cuts.push({ n: [0, 1, 2].map((b) => (a === b ? k : 0.07 * (dice(seed + a * 5 + b + k) - 0.5))) as unknown as V3, d: 1 - square + 0.1 * dice(seed + a + k) })
  const rows = Math.max(4, Math.round(fine * 0.62))
  const grid: V3[][] = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: fine }, (_, j): V3 => {
    const t = (i / rows) * Math.PI, a = (j / fine) * Math.PI * 2 + i * 0.2
    let p: V3 = [-Math.cos(t), Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a)]
    if (square) p = mul(p, 1.35)
    for (const [c_, { n, d }] of cuts.entries()) { const over = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - d, soft = worn * (c_ % 4 === 1 ? keen : 1), by = soft && Math.abs(over) < 6 * soft ? soft * Math.log(1 + Math.exp(over / soft)) : Math.max(0, over); if (by) p = add(p, n, -by) }
    p = mul(p, 1 + 0.05 * hills(p[0] * 2.3 + seed, p[1] * 2.3 + p[2] * 1.7, 11))
    // (`root`: so much deeper it goes on in the ground, foot.ts.)
    const o: V3 = [p[0] * r[0], p[1] * r[1], p[2] * r[2]]
    return root ? rooted(unit(p), o, root) : o
  }))
  skin(s, all(f, grid), c, stuff)
}
/** A stone as it lies in a wall, and only what one sees of it from outside (z of its frame): it rests on the one below along `low` and carries the next one along `high`, and is as long as it is to its two neighbours; each of the four is given by where on it one is. Its faces above
 * and below are flat, its corners are off, and in front a few pieces have broken from it. */
export interface Laid { low(x: number): number; high(x: number): number; left(y: number): number; right(y: number): number; /** So far it goes in, and how far it stands out. */ deep: number; out: number; c: RGB; seed: number; fine?: number; /** At a corner one sees it from the side as well, and there it has a back. */ whole?: boolean }
export function laid(s: Sink, f: Frame, { low, high, left, right, deep, out, c, seed, fine = 12, whole = false }: Laid): void {
  const round = whole ? Math.round(fine * 1.4) : fine
  const rows = Math.max(5, Math.round(fine * 0.62)), d = (i: number): number => dice(seed * 3.1 + i), cuts = Array.from({ length: 5 }, (_, i) => ({ n: unit([d(i) * 2 - 1, (d(i + 9) * 2 - 1) * 0.8, 0.5 + d(i + 18)]), d: 0.86 + 0.24 * d(i + 27) })), n = 4.2 + 2.6 * d(40)
  const grid = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: round }, (_, j): V3 => {
    const t = (i / rows) * Math.PI, a = whole ? (j / round) * Math.PI * 2 : -0.6 + (j / (round - 1)) * (Math.PI + 1.2)
    let p: V3 = [-Math.cos(t), Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a)]
    p = mul(p, (Math.abs(p[0]) ** n + Math.abs(p[1]) ** n + Math.abs(p[2]) ** n) ** (-1 / n))
    for (const q of cuts) { const over = p[0] * q.n[0] + p[1] * q.n[1] + p[2] * q.n[2] - q.d; if (over > -0.3) p = add(p, q.n, -0.06 * Math.log(1 + Math.exp(over / 0.06))) }
    p = mul(p, 1 + 0.035 * hills(p[0] * 2.3 + seed, p[1] * 2.3 + p[2] * 1.7, 11))
    const [u, v] = [clamp(p[0] * 1.04, -1, 1) * 0.5 + 0.5, clamp(p[1] * 1.1, -1, 1) * 0.5 + 0.5], y0 = low(0) + (high(0) - low(0)) * v, x = left(y0) + (right(y0) - left(y0)) * u
    return [x, low(x) + (high(x) - low(x)) * v, p[2] * deep + out]
  }))
  skin(s, all(f, grid), c, ALP.rock, whole)
}
/** Moss on something (../../moss.ts): `r` how wide, `high` how thick; `along`: so many times as long, along the x of its frame, for it comes out of a joint. */
export function moss(s: Sink, f: Frame, r: number, high: number, seed: number, c: RGB = MOSS, along = 1.3): void {
  cushion(s, f, { along: r * along * 0.95, across: r * (0.66 + 0.2 * dice(seed * 1.3)), high: high * (0.8 + 0.35 * dice(seed * 2.1)), seed, c, bend: r * 0.5 * (dice(seed * 3.7) - 0.5) })
}
/** A frame that lies on the slope of the roof: x down it, y out of it. */
export const flatOn = (o: V3, n: V3, turn = 0): Frame => {
  const x0 = unit(cross([0, 0, 1], n)), z0 = cross(x0, n), [c, d] = [Math.cos(turn), Math.sin(turn)]
  const x = add(mul(x0, -c), z0, d)
  return { o, x, y: n, z: cross(x, n) }
}
/** Twelve numbers of a frame, as the painter takes them for whoever moves in one piece (Actor.copies): its middle, and its three axes, `tall` times as long upwards. */
export const twelve = (o: V3, x: V3, y: V3, z: V3, tall = 1): number[] => [...o, ...x, y[0] * tall, y[1] * tall, y[2] * tall, ...z]
/** A drop of dew, a pellet of mud: so small that a few corners are a ball. */
export const bead = (s: Sink, o: V3, r: V3, c: RGB, stuff: number): void => skin(s, [[0.1, -1], [0.85, -0.5], [0.95, 0.3], [0.1, 1.05]].map(([k, y]) => Array.from({ length: 5 }, (_, j): V3 => { const a = -(j / 5) * Math.PI * 2; return [o[0] + Math.cos(a) * k! * r[0], o[1] + y! * r[1], o[2] + Math.sin(a) * k! * r[2]] })), c, stuff)
