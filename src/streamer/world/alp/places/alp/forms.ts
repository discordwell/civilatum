import { add, atIn, cross, dice, dot, lerp, mix3, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import { rooted } from '../../foot'
import { ALP } from '../../stuff'

// The shapes out of which everything on the way is made: a stone that frost has split and rain has rounded, a rail that somebody has split with an axe, a log, a slab. None of them has a straight edge, and no two are alike: each takes a number of its own.
// All of them are nets with a height and a colour at every point, so that weather can lie on them where it would.

/** A net of `nu` by `nv` squares over a function: its normals are worked out from the net itself. `round`: it closes on itself along u. */
export function net(s: Sink, nu: number, nv: number, at: (u: number, v: number) => V3, look: { colour: RGB | ((u: number, v: number, p: V3, n: V3) => RGB); stuff: number; round?: boolean; turn?: boolean }): void {
  const w = nu + 1, points: V3[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) points.push(at(i / nu, j / nv))
  const get = (i: number, j: number): V3 => points[Math.min(nv, Math.max(0, j)) * w + (look.round ? ((i % nu) + nu) % nu : Math.min(nu, Math.max(0, i)))]!
  const flip = look.turn ? -1 : 1
  const normals = points.map((_, k): V3 => {
    const i = k % w, j = Math.floor(k / w), a = sub(get(i + 1, j), get(i - 1, j)), b = sub(get(i, j + 1), get(i, j - 1)), n = cross(b, a), l = Math.hypot(...n)
    // At a pole the ring has no length: there it looks the way the net runs out.
    if (l > 1e-7) return mul(n, flip / l)
    const mid = get(0, Math.round(nv / 2)), o = get(i, j)
    return unit(sub(o, mid))
  })
  const colours = points.map((p, k) => (typeof look.colour === 'function' ? look.colour((k % w) / nu, Math.floor(k / w) / nv, p, normals[k]!) : look.colour))
  s.room(nu * nv * 6)
  const put = (k: number): void => { const p = points[k]!, n = normals[k]!; s.corner(p[0], p[1], p[2], n[0], n[1], n[2], colours[k]!, look.stuff) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * w + i, [p, q, r, t] = [a, a + 1, a + 1 + w, a + w]
    for (const k of look.turn ? [p, r, q, p, t, r] : [p, q, r, p, r, t]) put(k)
  }
}

/** Noise in space, -1 to 1: hills in three planes, so that it runs round a thing without a seam. */
export const lumps = (p: V3, wide: number, seed: number): number => (hills(p[0] / wide + 3.1, p[1] / wide - 1.7, seed) + hills(p[1] / wide + 5.3, p[2] / wide + 0.9, seed + 1) + hills(p[2] / wide - 2.2, p[0] / wide + 7.7, seed + 2)) / 1.9

const GNEISS: readonly RGB[] = [[0.52, 0.51, 0.49], [0.58, 0.56, 0.52], [0.46, 0.46, 0.47], [0.55, 0.51, 0.46]]
/** A stone as it was when it broke: each of another grey. What grows on it, runs down it and dries on it the painter adds by where it stands (README, "What the colour says"), as with everything here. */
export const gneiss = (seed: number, base: RGB = GNEISS[Math.floor(dice(seed) * 4)]!) => (_u: number, _v: number, p: V3): RGB => mul(base, 0.95 + 0.1 * lumps(p, 0.9, seed)) as RGB

/** A stone about its frame's middle, half its size along each axis: rounded off, with the faces along which it has split. `root`: so much deeper it goes on in the ground (foot.ts). */
export function rock(s: Sink, f: Frame, r: V3, seed: number, { net: [nu, nv] = [20, 13] as readonly [number, number], stuff = ALP.rock as number, faces = 7, blunt = 0.12, root = 0, base = undefined as RGB | undefined } = {}): void {
  const cuts = Array.from({ length: faces }, (_, i) => { const a = 6.283 * dice(seed * 3.1 + i), y = dice(seed * 5.7 + i) * 1.7 - 0.7, k = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); return { n: unit([Math.cos(a) * k, y, Math.sin(a) * k]), d: 0.62 + 0.26 * dice(seed * 7.3 + i) } })
  net(s, nu, nv, (u, v) => {
    const a = -u * 6.28318, t = v * Math.PI, d: V3 = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]
    // As far out as the nearest face lets it be, and the edges between them worn.
    let far = 1
    for (const { n, d: at } of cuts) { const k = dot(d, n); if (k > 0.05) { const to = at / k; far = to < far ? far - (far - to) * (1 - blunt) : far - Math.max(0, blunt * 0.6 - (to - far)) * 0.4 } }
    far *= 1 + 0.05 * lumps(mul(d, 2), 1, seed) + 0.025 * lumps(mul(d, 5), 1, seed + 5)
    return atIn(f, rooted(d, [d[0] * far * r[0], d[1] * far * r[1], d[2] * far * r[2]], root))
  }, { round: true, stuff, colour: gneiss(seed, base) })
}

/** A crumb of dug earth, half so large along each axis as `r` says: torn and not worn, each of another shape, dry on its back and damp below. The large ones have a finer net, a pea has five sides, and so has each that is `plain`. */
export function crumb(s: Sink, f: Frame, r: V3, seed: number, [damp, dry]: readonly [RGB, RGB], plain = false): void {
  const large = plain ? 0 : Math.max(...r), [nu, nv] = large > 0.17 ? [10, 7] : large > 0.11 ? [7, 4] : [5, 3], own = 0.9 + 0.22 * dice(seed * 1.9)
  net(s, nu, nv, (u, v) => {
    const a = -u * 6.28318, t = v * Math.PI, d: V3 = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]
    // (Where its noise changes sign there is a break: only swollen it had been a potato.)
    const far = 1.12 + 0.3 * lumps(d, 1.1, seed) - 0.62 * Math.abs(lumps(d, 0.75, seed + 3)) + (large > 0.17 ? 0.16 * lumps(d, 0.3, seed + 7) : 0)
    return atIn(f, [d[0] * far * r[0], d[1] * far * r[1], d[2] * far * r[2]])
  }, { round: true, stuff: ALP.soil, colour: (_u, _v, _p, n) => mul(mix3(damp, dry, 0.5 + 0.5 * n[1]), own) as RGB })
}
/** How large the i-th of many is: most are peas, a few three times that, and no two alike. */
export const crumbly = (i: number): number => 0.035 + 0.12 * dice(i * 7 + 1) ** 2.6

/** Timber: silver where it has stood in the rain, honey where nobody has touched it or it was cut yesterday; and what lies in a crack or in the wet. */
const GREY: RGB = [0.56, 0.506, 0.443], HONEY: RGB = [0.7, 0.545, 0.345], DARK: RGB = [0.27, 0.23, 0.2]
const silvered = (seed: number): RGB => mul(mix3(GREY, HONEY, 0.12 * dice(seed + 5)), 0.88 + 0.2 * dice(seed)) as RGB

export interface Split { seed: number; /** How far it is from round to a wedge, 0 to 1. */ wedge?: number; segs?: number; rings?: number; stuff?: number; ends?: boolean; /** How crooked it has grown, for how thick it is. */ crooked?: number; /** How far from straight its two ends were cut, for how thick it is. */ slant?: number }
/** Timber along a line of points, `r` thick at each end: split with wedges and an axe, so it is flat on some sides, has long splinters and a twist, and its ends are where it broke or was cut. */
export function timber(s: Sink, from: V3, to: V3, r: readonly [number, number], { seed, wedge = 0.6, segs = 9, rings = 7, stuff = ALP.beam, ends = true, crooked = 0.35, slant = 0 }: Split, sag = 0): void {
  const way = sub(to, from), long = Math.hypot(...way), y = unit(way), x0 = unit(Math.abs(y[1]) > 0.85 ? cross(y, [0, 0, 1]) : cross(y, [0, 1, 0])), z0 = cross(x0, y)
  const flat = Array.from({ length: 5 }, (_, i) => ({ a: (i + 0.7 * dice(seed + i * 3)) * 1.2566, d: 1 - wedge * (0.18 + 0.4 * dice(seed * 1.7 + i)) }))
  const rim = (a: number, v: number): number => {
    let far = 1
    for (const { a: at, d } of flat) { const k = Math.cos(a - at); if (k > 0.2) far = Math.min(far, d / k) }
    return far * (1 + 0.05 * Math.sin(a * 3 + seed + v * 2.3) + 0.06 * hills(v * long * 0.16 + seed, a * 1.3, 3))
  }
  const mid = (v: number): V3 => {
    const q = add(add(mix3(from, to, v), x0, crooked * r[0] * hills(v * 2.3 + seed, 0.5, 5)), z0, crooked * r[0] * hills(v * 2.1 - seed, 1.5, 6))
    return [q[0], q[1] - sag * 4 * v * (1 - v), q[2]]
  }
  const twist = 0.5 * (dice(seed + 9) - 0.5), aslant = (v: number, a: number): number => (v > 0 && v < 1 ? 0 : slant * Math.cos(a - 6.28 * dice(seed + 11 + v)))
  net(s, segs, rings, (u, v) => {
    const a = u * 6.28318, k = lerp(r[0], r[1], v) * rim(a + twist * v, v)
    return add(add(add(mid(v), y, aslant(v, a) * k), x0, Math.cos(a) * k), z0, Math.sin(a) * k)
  }, { round: true, stuff, colour: silvered(seed) })
  if (!ends) return
  for (const end of [0, 1]) {
    const o = add(mid(end), y, (end ? 1 : -1) * 0.12 * r[0]), n = mul(y, end ? 1 : -1), k = lerp(r[0], r[1], end), ring = Array.from({ length: segs + 1 }, (_, i) => { const a = (i / segs) * 6.28318, q = k * rim(a + twist * end, end); return add(add(add(mid(end), y, aslant(end, a) * q), x0, Math.cos(a) * q), z0, Math.sin(a) * q) })
    s.room(segs * 3)
    const c: RGB = mix3(HONEY, GREY, 0.55)
    for (let i = 0; i < segs; i++) for (const p of end ? [o, ring[i + 1]!, ring[i]!] : [o, ring[i]!, ring[i + 1]!]) s.corner(p[0], p[1], p[2], n[0], n[1], n[2], p === o ? mul(c, 0.8) as RGB : c, ALP.cut)
  }
}

/** The same along any line: a branch, a root, a rope. `r` by how far along, `lump` how knotty. */
export function limb(s: Sink, points: readonly V3[], r: (v: number) => number, { seed, segs = 10, rings = points.length * 2, stuff = ALP.bark as number, lump = 0.12, colour, flat = 1 }: { seed: number; segs?: number; rings?: number; stuff?: number; lump?: number; colour: RGB | ((u: number, v: number, p: V3, n: V3) => RGB); /** How high it is for how wide. */ flat?: number }): void {
  const at = (v: number): V3 => {
    const t = Math.min(points.length - 1.0001, Math.max(0, v * (points.length - 1))), i = Math.floor(t), u = t - i, g = (k: number): V3 => points[Math.min(points.length - 1, Math.max(0, k))]!
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * u + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * u * u + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * u * u * u)) as unknown as V3
  }
  const frames: { o: V3; x: V3; z: V3 }[] = []
  let x: V3 | null = null
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, y = unit(sub(at(Math.min(1, v + 0.01)), at(Math.max(0, v - 0.01))))
    x = x ? unit(add(x, y, -dot(x, y))) : unit(Math.abs(y[1]) > 0.85 ? cross(y, [0, 0, 1]) : cross(y, [0, 1, 0]))
    frames.push({ o: at(v), x, z: cross(x, y) })
  }
  net(s, segs, rings, (u, v) => {
    const { o, x, z } = frames[Math.round(v * rings)]!, a = u * 6.28318, k = r(v) * (1 + lump * Math.sin(a * 3 + seed + v * 9) * 0.5 + lump * hills(v * points.length * 1.7 + seed, a * 0.95, 4))
    return add(add(o, x, Math.cos(a) * k), z, Math.sin(a) * k * flat)
  }, { round: true, stuff, colour })
}
export const barky = (seed: number) => (_u: number, _v: number, p: V3): RGB => mul(mix3([0.44, 0.35, 0.28], [0.5, 0.44, 0.38], dice(seed)), 0.94 + 0.12 * lumps(p, 1.1, seed)) as RGB
export { DARK, GREY, HONEY }
