import { add, clamp, cross, dice, FLOATS, mix3, mul, Sink, sub, turned, unit, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'

// What a hut is made of, shaped as an axe and a hundred winters leave it: nothing is a box. Everything of wood lies along the x of its own frame, for that way its grain runs.

export const SILVER: RGB = [0.63, 0.61, 0.575], GREY: RGB = [0.5, 0.48, 0.45], HONEY: RGB = [0.53, 0.42, 0.3], BURNT: RGB = [0.29, 0.215, 0.165], CUT: RGB = [0.46, 0.395, 0.32], DARK: RGB = [0.1, 0.08, 0.065], FRESH: RGB = [0.68, 0.55, 0.39],
  ROCK: RGB = [0.49, 0.485, 0.47], WARM: RGB = [0.56, 0.51, 0.44], LIME: RGB = [0.77, 0.75, 0.7], MOSS: RGB = [0.36, 0.43, 0.15], BARK: RGB = [0.31, 0.22, 0.16]
export const paler = (c: RGB, k: number): RGB => [clamp(c[0] * k, 0.02, 0.85), clamp(c[1] * k, 0.02, 0.85), clamp(c[2] * k, 0.02, 0.85)]
/** The same colour, a little lighter or darker for each. */
export const each = (c: RGB, n: number, by = 0.14): RGB => paler(c, 1 + by * (dice(n) * 2 - 1))

type Tint = RGB | ((row: number, col: number) => RGB)
/** The light up here is warm, and a brown that is only a little too strong burns in it like a flame. Whatever is of wood has so much less colour than it is said to have. */
const QUIET = 0.15, WOODS: ReadonlySet<number> = new Set([ALP.beam, ALP.board, ALP.cut, ALP.shingle, ALP.bark, ALP.straw])
export const quiet = (c: RGB, stuff: number): RGB => { if (!WOODS.has(stuff)) return c; const l = c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15; return [c[0] + (l - c[0]) * QUIET, c[1] + (l - c[1]) * QUIET, c[2] + (l - c[2]) * QUIET] }
/** A skin over rows of points. The rows go along x; round in a row it goes from y to z. Where two large faces meet at a small one, that one is their worn edge: the large ones stay flat and the light runs round between them. */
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
  const put = (i: number, k: number, tint: RGB): void => {
    const at = (i * m + k) * 3, l = Math.hypot(normal[at]!, normal[at + 1]!, normal[at + 2]!) || 1, p = rows[i]![k]!
    s.corner(p[0], p[1], p[2], normal[at]! / l, normal[at + 1]! / l, normal[at + 2]! / l, tint, stuff)
  }
  s.room((n - 1) * cols * 6)
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < cols; k++) {
    const k1 = (k + 1) % m, tint = quiet(typeof c === 'function' ? c(i, k) : c, stuff)
    put(i, k, tint)
    put(i, k1, tint)
    put(i + 1, k1, tint)
    put(i, k, tint)
    put(i + 1, k1, tint)
    put(i + 1, k, tint)
  }
}
/** The end of it: a fan round its middle, looking along `n`. Laid right behind its skin and beginning in the middle, it is known for an end (draw/alp/axes.ts), and has rings. */
export function cap(s: Sink, ring: readonly V3[], n: V3, colour: RGB, stuff: number): void {
  const c = quiet(colour, stuff)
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
export type How = Pick<Prop, 'floor' | 'plain' | 'seen'> & { solid?: true | ((s: Sink) => void); far?: (s: Sink) => void }
let nth = 0
/** Something that is there once, drawn in the axes of the map; its grain runs along the x of `turned(o, yaw, 0, roll)`. What is painted in the axes of the map knows no grain: so it is a prop with one copy. */
export function once(site: Site, name: string, o: V3, yaw: number, roll: number, draw: (s: Sink) => void, how: How = {}): void {
  const f = turned(o, yaw, 0, roll)
  const own = (g: (s: Sink) => void) => (s: Sink): void => { const t = new Sink(); t.bevel = s.bevel; g(t); back(s, t, f) }
  site.put({ id: `hut.${name}.${nth++}`, floor: how.floor, plain: how.plain, seen: how.seen, draw: own(draw), far: how.far && own(how.far), solid: how.solid === true ? own(draw) : how.solid && own(how.solid) },
    o[0], o[2], { y: o[1], abs: true, yaw, tilt: [0, roll] })
}
/** From a to b: a frame in the middle, x along it, and its `up` as near the one given as can be; and half of how long it is. */
export function between(a: V3, b: V3, up: V3 = [0, 1, 0]): { f: Frame; half: number; yaw: number; roll: number } {
  const d = sub(b, a), half = Math.hypot(...d) / 2, x = unit(d), z = unit(cross(x, up))
  return { f: { o: mix3(a, b, 0.5), x, y: cross(z, x), z }, half, yaw: Math.atan2(-d[2], d[0]), roll: Math.asin(clamp(x[1], -1, 1)) }
}

/** What is cut with an axe or a saw: half of its length, height and width; `e` how much its edges are worn, `rough` how uneven the axe has left it, `bow` how far it has bent. */
export interface Hewn { half: V3; c: RGB; seed: number; stuff?: number; e?: number; rough?: number; bow?: number; every?: number; end?: RGB; endStuff?: number; /** Its ends are not cut off square. */ ragged?: number; /** Hollowed or bent up across it. */ cup?: number }
export function hewn(s: Sink, f: Frame, { half: [l, h, w], c, seed, stuff = ALP.beam, e = 0.16, rough = 0.05, bow = 0, every = 3.4, end = mix3(c, CUT, 0.6), endStuff = ALP.cut, ragged = 0, cup = 0 }: Hewn): void {
  const n = Math.max(1, Math.round((l * 2) / every)), rows: V3[][] = []
  const ey = Math.min(e, h * 0.45), ez = Math.min(e, w * 0.45)
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, x = u * l, q = (k: number): number => rough * hills(x / 2.1 + k * 17, seed * 3.1 + k, 5)
    const [top, low, right, left] = [h + q(1), -h + q(2), w + q(3), -w + q(4)], y = bow * (1 - u * u) + rough * 0.6 * hills(x / 9, seed, 6), z = rough * hills(x / 11, seed + 3, 7)
    const at = (yy: number, zz: number, k: number): V3 => [x + (i === 0 || i === n ? ragged * (dice(seed * 7 + i + k) - 0.5) : 0), yy + y + cup * (zz / w) ** 2, zz + z]
    rows.push([at(top, right - ez, 1), at(top - ey, right, 2), at(low + ey, right, 3), at(low, right - ez, 4), at(low, left + ez, 5), at(low + ey, left, 6), at(top - ey, left, 7), at(top, left + ez, 8)])
  }
  const world = all(f, rows)
  skin(s, world, c, stuff)
  cap(s, [...world[0]!].reverse(), mul(f.x, -1), end, endStuff)
  cap(s, world[n]!, f.x, end, endStuff)
}
/** A trunk that has only lost its bark: from thick to thin, a little crooked, with the stumps of its branches. */
export interface Round { half: number; r: readonly [number, number]; c: RGB; seed: number; stuff?: number; sides?: number; crook?: number; knots?: number; every?: number; end?: RGB }
export function pole(s: Sink, f: Frame, { half, r, c, seed, stuff = ALP.beam, sides = 9, crook = 0.3, knots = 5, every = 4, end = mix3(c, CUT, 0.7) }: Round): void {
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
    const o: V3 = [x, y + Math.cos(a) * k * 0.8, z + Math.sin(a) * k * 0.8], ring = (far: number, size: number): V3[] => Array.from({ length: 5 }, (_, j): V3 => {
      const b = (j / 5) * Math.PI * 2, side = unit(cross(out, [1, 0, 0])), up = unit(cross(side, out))
      return add(add(add(o, unit(out), far), side, Math.cos(b) * size), up, Math.sin(b) * size)
    })
    const stump = all(f, [ring(0, k * 0.34), ring(k * 0.42, k * 0.2)])
    skin(s, stump, paler(c, 0.8), stuff)
    cap(s, stump[1]!, unit(sub(stump[1]![0]!, stump[0]![0]!)), end, ALP.cut)
  }
}
/** A stone: a ball from which a few flat pieces have broken off. `r` half of each way, `flat` how many of them; `fine` how many corners go round it. */
export function stone(s: Sink, f: Frame, r: V3, c: Tint, seed: number, { stuff = ALP.rock as number, fine = 11, flat = 8, square = 0 } = {}): void {
  const cuts = Array.from({ length: flat }, (_, i) => ({ n: unit([dice(seed + i * 3) - 0.5, dice(seed + i * 3 + 1) - 0.5, dice(seed + i * 3 + 2) - 0.5]), d: 0.62 + 0.26 * dice(seed * 3 + i) }))
  if (square) for (const a of [0, 1, 2]) for (const k of [1, -1]) cuts.push({ n: [0, 1, 2].map((b) => (a === b ? k : 0.07 * (dice(seed + a * 5 + b + k) - 0.5))) as unknown as V3, d: 1 - square + 0.1 * dice(seed + a + k) })
  const rows = Math.max(4, Math.round(fine * 0.62))
  const grid: V3[][] = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: fine }, (_, j): V3 => {
    const t = (i / rows) * Math.PI, a = (j / fine) * Math.PI * 2 + i * 0.2
    let p: V3 = [-Math.cos(t), Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a)]
    if (square) p = mul(p, 1.35)
    for (const { n, d } of cuts) { const over = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - d; if (over > 0) p = add(p, n, -over) }
    p = mul(p, 1 + 0.05 * hills(p[0] * 2.3 + seed, p[1] * 2.3 + p[2] * 1.7, 11))
    return [p[0] * r[0], p[1] * r[1], p[2] * r[2]]
  }))
  skin(s, all(f, grid), c, stuff)
}
/** Moss, as it lies on something: a few cushions that have grown into one another, the largest in the middle. `r` how wide, `high` how thick. */
export function moss(s: Sink, f: Frame, r: number, high: number, seed: number, c: RGB = MOSS): void {
  const one = (o: V3, q: number, h: number, k: number, n: number): void => {
    const grid = (n > 6 ? [0.02, 0.42, 0.76, 1] : [0.02, 0.66, 1]).map((u, i, rings) => Array.from({ length: n }, (_, j): V3 => {
      const a = (j / n) * Math.PI * 2, w = q * u * (1 + 0.34 * hills(Math.cos(a) * 1.7 + k, Math.sin(a) * 1.7 + k * 0.3, 12))
      return [o[0] + Math.cos(a) * w, (rings.length > 3 ? [0.92, 0.82, 0.46, -0.12] : [0.9, 0.62, -0.12])[i]! * h * (1 + 0.24 * hills(j * 0.9 + k, i, 13)), o[2] + Math.sin(a) * w * 0.86]
    }))
    skin(s, all(f, grid), (i, j) => paler(c, [1.3, 1.08, 0.72][i]! * (0.9 + 0.2 * dice(k * 3 + j + i * 7))), ALP.moss)
  }
  one([0, 0, 0], r * 0.72, high * 0.85, seed, 8)
  for (let i = 0; i < 3; i++) { const a = i * 2.2 + dice(seed + i) * 1.2, d = r * (0.62 + 0.3 * dice(seed + i * 3)), q = r * (0.24 + 0.24 * dice(seed + i * 5)); one([Math.cos(a) * d, 0, Math.sin(a) * d * 0.86], q, high * (0.45 + 0.4 * dice(seed + i * 7)), seed + i * 11, 5) }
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
