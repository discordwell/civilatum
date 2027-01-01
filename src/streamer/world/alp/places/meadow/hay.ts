import { add, clamp, cross, dice, lerp, mix3, mul, smooth, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { between, each, GREY, HONEY, once, place, pole, SILVER, skin } from '../hut/timber'
import type { Rack } from './plan'

// Hay: grass of last week, pale and still a little green. A thick coat of it over what it lies on, and on that so many single blades that nobody asks where the coat is.

export const PALE: RGB = [0.76, 0.71, 0.46], GREEN: RGB = [0.58, 0.64, 0.34], STRAW: RGB = [0.8, 0.73, 0.47], DUN: RGB = [0.52, 0.43, 0.26], UNDER: RGB = [0.25, 0.215, 0.115]
/** What one blade of it is like. */
export const blade = (n: number): RGB => {
  const k = dice(n), c = k < 0.42 ? mix3(PALE, STRAW, dice(n + 1)) : k < 0.8 ? mix3(PALE, GREEN, 0.4 + 0.6 * dice(n + 2)) : k < 0.92 ? DUN : STRAW
  return mul(c, 0.8 + 0.4 * dice(n + 5)) as RGB
}
/** A dry blade, of `stalk`, for the sun comes through it, and `straw` paints stalks of its own across it: from `o` along `way`, bending towards `to`, so long and wide, lit as what it lies on is (`n`). */
export function dry(s: Sink, o: V3, way: V3, to: V3, n: V3, long: number, wide: number, c: RGB, bits = 2): void {
  let [a, d] = [o, way]
  for (let i = 0; i < bits; i++) {
    const u = (i + 1) / bits, b = add(a, d, long / bits), side = unit(cross(d, n)), w0 = wide * (1 - (i / bits) ** 2 * 0.8), w1 = i === bits - 1 ? 0 : wide * (1 - u * u * 0.8), light = unit(add(n, d, -0.35))
    s.room(w1 ? 6 : 3)
    const p = [add(a, side, w0), add(a, side, -w0), add(b, side, -w1), add(b, side, w1)] as const
    for (const k of w1 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) s.corner(p[k]![0], p[k]![1], p[k]![2], light[0], light[1], light[2], c, ALP.stalk)
    a = b
    d = unit(add(d, to, 0.5 / bits))
  }
}
type Coat = (u: number, v: number) => V3
interface Laid { /** Pieces of the coat along u and v. */ nu: number; nv: number; /** How many blades lie on it, and how long they are. */ many: number; long: number; seed: number; /** The way they hang, at a point of it. */ hangs?: V3; wild?: number; wide?: number; /** Under its edge it is dark. */ deep?: (u: number, v: number) => number; under?: boolean; /** How near it is to where it ends on the ground, 0 to 1: there it is thin, short and brown. */ hem?: (u: number, v: number) => number; /** Trodden flat, 0 to 1, at a point of it: there nothing sticks up. */ flat?: (u: number, v: number) => number }
/** A coat of hay over a formula, u and v from 0 to 1. Its outer side is the one that looks up; with `under` the one that looks down. */
function coat(s: Sink, shape: Coat, { nu, nv, many, long, seed, hangs = [0, -1, 0], wild = 0.7, wide = 0.05, deep = () => 0, under, flat = () => 0, hem = () => 0 }: Laid): void {
  const [o, p, q] = [shape(0.5, 0.5), shape(0.52, 0.5), shape(0.5, 0.52)], up = cross(sub(q, o), sub(p, o))[1] > 0, at: Coat = up === !under ? shape : (u, v) => shape(u, 1 - v)
  const grid = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => at(i / nu, j / nv)))
  skin(s, grid, (i, j) => { const k = deep((i + 0.5) / nu, (j + 0.5) / nv), c = mix3(mix3(PALE, GREEN, clamp(0.5 + 0.7 * hills(i / 3.1 + seed, j / 2.3, 4))), DUN, 0.1 + 0.3 * dice(i * 31 + j * 7 + seed)); return mix3(mul(c, wide > 0.08 ? 1 : 0.88), UNDER, k) as RGB }, ALP.straw, false)
  for (let q = 0; q < many; q++) {
    const n = seed * 991 + q * 7.13, u = dice(n), v = dice(n + 0.37), ends = hem(u, v)
    if (ends > 0 && dice(n + 2.9) < ends * 0.2) continue
    const e = 0.004, p = at(u, v), pu = sub(at(Math.min(1, u + e), v), at(Math.max(0, u - e), v)), pv = sub(at(u, Math.min(1, v + e)), at(u, Math.max(0, v - e)))
    const nn = unit(cross(pv, pu)), a = dice(n + 0.71) * Math.PI * 2, along = unit(add(mul(unit(pu), Math.cos(a)), unit(pv), Math.sin(a)))
    const down = add(hangs, nn, -(hangs[0] * nn[0] + hangs[1] * nn[1] + hangs[2] * nn[2])), sticks = dice(n + 0.9) ** 3
    // Where it ends, and where it has been rolled flat, they lie every which way: all along the slope they had been the end of a broom.
    const lies = 1 - flat(u, v), strays = Math.max(ends, 0.7 * (1 - lies)), way = unit(add(add(mul(along, wild * (1 + 2.4 * strays)), down, 1.1 - 0.6 * strays), nn, (0.14 + 0.75 * sticks) * lies)), k = deep(u, v)
    dry(s, add(p, nn, -0.05), way, add(mul(hangs, 0.9), nn, 0.1), nn, long * (0.45 + 0.9 * dice(n + 1.3)) * (0.6 + 0.4 * lies) * (1 - 0.35 * ends), wide * (0.6 + 0.8 * dice(n + 1.7)) * (1 - 0.2 * ends), mix3(mix3(wide > 0.08 ? mix3(blade(n), PALE, 0.45) : blade(n), UNDER, k * 0.75), DUN, ends * 0.35) as RGB)
  }
}

/** What has come off it: single stalks on the ground before its edge, thick at its foot and then fewer and fewer, and short bits between them. `at`: a point of that edge, and the way out from it. */
function strewn(s: Sink, land: Site['land'], at: (m: number) => readonly [V3, V3], many: number, seed: number, fine: number, far = 2.4): void {
  for (let q = 0; q < many * fine; q++) {
    const m = q * 5.3 + seed * 13, [b, off] = at(m), d = far * dice(m + 2) ** 2.6 - 0.4, x = b[0] + off[0] * d, z = b[2] + off[2] * d, turn = dice(m + 3) * Math.PI * 2, bit = dice(m + 5) < 0.4, way: V3 = [Math.cos(turn), bit ? 0.12 * dice(m + 6) : 0.02, Math.sin(turn)]
    dry(s, [x, land(x, z) + 0.035, z], way, [0.3 * Math.sin(m), -0.08, 0.3 * Math.cos(m)], [0, 1, 0], bit ? 0.2 + 0.25 * dice(m + 4) : 0.5 + 1.1 * dice(m + 4), fine > 0.5 ? 0.021 : 0.06, mul(mix3(blade(m), PALE, 0.35), 0.95) as RGB)
  }
}

/** How a rack stands: its frame on the ground, and its ridge from one end to the other in the axes of the map. */
interface Stands { f: Frame; y: number; ridge: [V3, V3] }
export function stands(site: Pick<Site, 'land'>, { at: [x, z], yaw, long, high }: Rack): Stands {
  const y = site.land(x, z), f = turned([x, y, z], yaw)
  return { f, y, ridge: [place(f, [-long, high, 0]), place(f, [long, high, 0])] }
}
/** So much lower the hay ends over the ground than a mouse on his cheese is high; so thick it hangs. */
const EAVE = 5.6, THICK = 1.5

/** Somebody has leant poles against each other, laid others across them, and hung up what he has mown: a roof of hay, open at both ends and below. */
export function rack(site: Site, r: Rack, seed: number): void {
  const { f, y } = stands(site, r), { at: [x, z], yaw, long, wide, high } = r
  const ground = (a: number, c: number): number => { const [px, , pz] = place(f, [a, 0, c]); return site.land(px, pz) - y }
  // From one eave over the ridge to the other: v 0 to 1; how far out of the slope the hay hangs, more in its folds and over each pole.
  const n = Math.hypot(high, wide), out: V3 = [0, wide / n, high / n], low = (k: number, a: number): number => Math.max(EAVE + ground(a, k * wide * 0.7), 3) / high
  const ends = long + 0.9, full = 1 - (r.bare ?? 0)
  const roof = (more: number, ragged: number) => (u: number, v: number): V3 => {
    const k = v < 0.5 ? -1 : 1, a = (u * 2 * full - 1) * ends, t = Math.abs(v * 2 - 1), foot = low(k, a) + ragged * 0.05 * hills(a / 1.7, k * 3 + seed, 7), h = 1 - t * (1 - foot)
    const over = smooth(1 - t * 5), lumps = 0.55 * hills(a / 4.1 + seed, h * 5 + k * 4, 5) + 0.3 * hills(a / 1.3, h * 13 + k * 9, 6) + 0.35 * Math.sin(h * high * 1.25 + 1)
    const q = (THICK + lumps) * more * (1 - 0.35 * over) * (0.75 + 0.25 * smooth(t * 1.6)), belly = 0.9 * Math.sin(t * Math.PI) * more
    return [a + 0.25 * hills(h * 6, a + seed, 8), h * high + out[1] * (q + belly) * (1 - over) + over * (q + 0.35), k * ((1 - h) * wide + out[2] * (q + belly) * smooth(t * 6))]
  }
  const world = (g: Coat): Coat => (u, v) => place(f, g(u, v)), outer = world(roof(1, 1)), inner = world(roof(0.12, 1.6)), area = long * 2 * n * 2 * full
  const poles = (s: Sink): void => {
    let i = seed * 17
    const stick = (a: V3, b: V3, r0: number, r1: number, c: RGB = each(GREY, i, 0.2)): void => { const { f: g, half } = between(place(f, a), place(f, b)); pole(s, g, { half, r: [r0, r1], c, seed: i++, sides: 8, crook: 0.35, knots: 4 }) }
    const legs = [-long + 0.7, -long * 0.33, long * 0.33, long - 0.7]
    for (const a of legs) for (const k of [-1, 1]) {
      const lean = 0.7 * (dice(i) - 0.5), foot: V3 = [a + lean, ground(a, k * (wide + 0.3)) - 0.7, k * (wide + 0.3)]
      stick(foot, [a - lean * 0.3 + k * 0.4, r.ridden ? high + 0.35 : high + 1.5 + 0.8 * dice(i + 5), -k * (r.ridden ? 0.3 : 0.9)], 0.52, 0.32)
    }
    stick([-long - 1.6, high - 0.15, 0], [long + 1.6, high + 0.05, 0], 0.5, 0.38, each(SILVER, seed, 0.1))
    for (const h of [0.34, 0.56, 0.78]) for (const k of [-1, 1]) stick([-long - 1.1 - dice(i), h * high, k * ((1 - h) * wide - 0.35)], [long + 1.1 + dice(i + 1), h * high + 0.3 * (dice(i + 2) - 0.5), k * ((1 - h) * wide - 0.35)], 0.34, 0.26, each(HONEY, i, 0.2))
  }
  const hay = (s: Sink, fine: number): void => {
    // Its lower edge and what is under the ridge from inside are dark.
    coat(s, outer, { nu: Math.round(long * full * 1.5 * Math.min(1, fine * 1.6)), nv: fine > 0.5 ? 30 : 14, many: Math.round(area * 9 * fine), long: 2.6, seed, wild: 0.75, wide: fine > 0.5 ? 0.036 : 0.11 })
    coat(s, inner, { under: true, nu: 10, nv: 10, many: Math.round(area * 0.9 * fine), long: 2, seed: seed + 50, wide: 0.05, deep: () => 0.9 })
    // At its eaves it hangs down in locks, and out over both ends.
    for (let q = 0; q < area * 1.7 * fine; q++) {
      const m = q * 3.7 + seed * 77, end = dice(m) < 0.3, u = end ? (dice(m + 1) < 0.5 ? 0 : 1) : dice(m + 2), v = end ? 0.05 + 0.9 * dice(m + 3) : dice(m + 4) < 0.5 ? 0.004 : 0.996
      const p = mix3(outer(u, v), inner(u, v), dice(m + 5)), away = end ? mul(f.x, u ? 1 : -1) : mul(f.z, v < 0.5 ? -1 : 1), nn = unit(add(away, [0, 1, 0], 0.4))
      dry(s, p, unit(add([0.5 * (dice(m + 6) - 0.5), -0.5 - 0.6 * dice(m + 7), 0.5 * (dice(m + 8) - 0.5)], away, 0.7)), [0, -1, 0], nn, 1 + 1.6 * dice(m + 9), fine > 0.5 ? 0.036 : 0.11, blade(m))
    }
  }
  once(site, `rack.${r.id}`, [x, y, z], yaw, 0, (s) => { poles(s); hay(s, 1) }, {
    far: (s) => { poles(s); hay(s, 0.3) }, plain: 78, seen: 700, floor: 'cloth',
    solid: (s) => {
      const slab = (g: Coat, flip: boolean): void => skin(s, Array.from({ length: 7 }, (_, i) => Array.from({ length: 13 }, (_, j) => g((flip ? 6 - i : i) / 6, j / 12))), PALE, ALP.straw, false)
      slab(outer, false)
      slab(inner, true)
      const post = (a: V3, b: V3): void => { const { f: g, half } = between(place(f, a), place(f, b)); pole(s, g, { half, r: [0.45, 0.35], c: GREY, seed: 1, sides: 5, crook: 0, knots: 0, every: 40 }) }
      for (const a of [-long + 0.7, -long * 0.33, long * 0.33, long - 0.7]) for (const k of [-1, 1]) post([a, ground(a, k * wide) - 0.7, k * (wide + 0.3)], [a, high, 0])
    },
  })
}

/** Hay as it lies behind the scythe: a low bank along a line, so wide and high, thicker here and thinner there. */
export function row(site: Site, id: string, line: readonly (readonly [x: number, z: number])[], seed: number, wide = 1.7, high = 0.95): void {
  const far = [0]
  for (let i = 1; i < line.length; i++) far.push(far[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]))
  const long = far.at(-1)!, at = (d: number): readonly [V3, V3] => {
    let i = 1
    while (i < line.length - 1 && far[i]! < d) i++
    const [a, b] = [line[i - 1]!, line[i]!], u = (d - far[i - 1]!) / (far[i]! - far[i - 1]!), way = unit([b[0] - a[0], 0, b[1] - a[1]]), x = lerp(a[0], b[0], u) + 0.5 * hills(d / 7, seed, 2), z = lerp(a[1], b[1], u) + 0.5 * hills(d / 6, seed + 4, 2)
    return [[x, 0, z], way]
  }
  // In pieces, so that what is out of sight is not drawn.
  const parts = Math.max(1, Math.round(long / 16))
  for (let q = 0; q < parts; q++) {
    const from = (q / parts) * long, to = ((q + 1) / parts) * long, lies: Coat = (u, v) => {
      const d = lerp(from, to, u), [o, way] = at(d), k = v * 2 - 1, ends = smooth(d / 2.4) * smooth((long - d) / 2.4), w = wide * (0.72 + 0.34 * hills(d / 3.3, seed, 3)) * (0.4 + 0.6 * ends), h = high * (0.8 + 0.42 * hills(d / 2.1, seed + 9, 3)) * ends
      const p: V3 = [o[0] - way[2] * k * w, 0, o[2] + way[0] * k * w], up = h * (1 - k * k) ** 0.8 + 0.1 * hills(d * 1.7, k * 3 + seed, 6) * (1 - k * k)
      return [p[0], site.land(p[0], p[2]) + up - 0.05, p[2]]
    }
    const [mid] = at((from + to) / 2), size = (to - from) * wide * 2, hem = (_u: number, v: number): number => smooth((Math.abs(v * 2 - 1) - 0.74) * 4.5), foot = (m: number): readonly [V3, V3] => { const u = dice(m), k = dice(m + 1) < 0.5 ? 0 : 1, [a, b] = [lies(u, k ? 0.9 : 0.1), lies(u, k)]; return [b, unit([b[0] - a[0], 0, b[2] - a[2]])] }
    const hay = (fine: number) => (s: Sink): void => { strewn(s, site.land, foot, (to - from) * 22, seed * 17 + q, fine, 1.9); coat(s, lies, { nu: Math.round((to - from) / (fine > 0.5 ? 0.8 : 2)), nv: fine > 0.5 ? 7 : 4, many: Math.round(size * 30 * fine), long: 1.4, seed: seed * 13 + q, hangs: [0, -0.25, 0], wild: 1.1, wide: fine > 0.5 ? 0.03 : 0.1, hem }) }
    once(site, `row.${id}.${q}`, [mid[0], site.land(mid[0], mid[2]), mid[2]], 0, 0, hay(1), { far: hay(0.24), plain: 36, seen: 320 })
  }
}

/** A haycock: raked together, as high as he is with all his hats, round at its top. */
export function cock(site: Site, id: string, x: number, z: number, r: number, high: number, seed: number): void {
  const y = site.land(x, z), dome: Coat = (u, v) => {
    const a = -v * Math.PI * 2, k = Math.sin((1 - u) * Math.PI / 2) ** 0.8, w = r * k * (1 + 0.1 * hills(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6 + u, 4)), px = x + Math.cos(a) * w, pz = z + Math.sin(a) * w
    return [px, lerp(site.land(px, pz) - 0.1, y + high, Math.sin(u * Math.PI / 2) ** 1.15) + 0.16 * hills(px * 1.3, pz * 1.3, 8) * u, pz]
  }
  const foot = (m: number): readonly [V3, V3] => { const b = dome(0, dice(m)); return [b, unit([b[0] - x, 0, b[2] - z])] }
  const hay = (fine: number) => (s: Sink): void => { strewn(s, site.land, foot, r * 130, seed, fine, 2.6); coat(s, dome, { nu: fine > 0.5 ? 14 : 7, nv: fine > 0.5 ? 30 : 14, many: Math.round(r * r * 60 * fine), long: 2.2, seed, wild: 0.6, wide: fine > 0.5 ? 0.034 : 0.11, hem: (u) => 1 - smooth(u * 7) }) }
  once(site, `cock.${id}`, [x, y, z], 0, 0, hay(1), { far: hay(0.28), plain: 50, seen: 420, floor: 'cloth', solid: (s) => skin(s, Array.from({ length: 6 }, (_, i) => Array.from({ length: 13 }, (_, j) => dome(i / 5, j / 12))), PALE, ALP.straw, false) })
}

/** The hay that has slid down from the end of a rack, with a hollow along its middle that a hundred mice have worn, and rolled flat where it lies on the path: `line` is that hollow, from the top down. */
export function chute(site: Site, line: readonly V3[], seed: number): void {
  const ways = line.map((_, i) => unit([...sub(line[Math.min(i + 1, line.length - 1)]!, line[Math.max(i - 1, 0)]!)] as unknown as V3))
  // `tucked`: its outermost seam goes down into the ground, where by its own lumps it had stood off it. One rolls on it as it always was.
  const n = line.length - 1, lie = (tucked: boolean): Coat => (u, v) => {
    const i = Math.min(n - 1, Math.floor(u * n)), k = u * n - i, [p0, p1, p2, p3] = [line[Math.max(0, i - 1)]!, line[i]!, line[i + 1]!, line[Math.min(n, i + 2)]!]
    const o = [0, 1, 2].map((a) => p1[a]! + 0.5 * k * (p2[a]! - p0[a]! + k * (2 * p0[a]! - 5 * p1[a]! + 4 * p2[a]! - p3[a]! + k * (3 * (p1[a]! - p2[a]!) + p3[a]! - p0[a]!)))) as unknown as V3
    const way = unit(mix3(ways[i]!, ways[i + 1]!, k)), side = unit([-way[2], 0, way[0]]), x = v * 2 - 1, up = o[1] - site.land(o[0], o[2]), rim = 0.62 * smooth(up / 1.6)
    // It ends in tongues and bays: as a line it was the hem of a carpet.
    const half = (2.2 + 0.56 * Math.max(0, up)) * (1 + 0.3 * hills(u * 17, Math.sign(x) * 3 + seed, 9) + 0.16 * hills(u * 47, Math.sign(x) * 5 + seed, 10))
    // Up to its two rims beside the hollow, and from there down to the ground.
    // And its lower end runs out on the path, here farther and there less far, down into the dust: cut straight across it had hung there with a pale fringe.
    const runs = smooth((u - 0.8) * 5) * (1.9 * hills(v * 4 + seed, 2, 11) + 0.8 * hills(v * 13 + seed, 3, 12) - 0.3), flat = smooth((u - 0.86) * 8)
    const t = Math.abs(x), a = t < 0.5 ? t / 0.5 : 1, b = t < 0.5 ? 0 : (t - 0.5) / 0.5, far = a * 1.75 + b * half, px = o[0] + side[0] * Math.sign(x) * far + way[0] * runs, pz = o[2] + side[2] * Math.sign(x) * far + way[2] * runs, lies = site.land(px, pz) - 0.1
    const crest = o[1] + rim * smooth(a * a), high = b ? lerp(crest, lies, b ** 1.15) : crest
    const y = Math.max(lies, high + (b || a > 0.7 ? (0.55 * hills(px / 3.4, pz / 3.4 + seed, 6) + 0.34 * hills(px / 1.5, pz / 1.5 + seed, 7)) * Math.min(1, up) * Math.min(1, b * 4 + 0.2) * (tucked ? 1 - b ** 10 : 1) : 0))
    return [px, lerp(y, lies + 0.02, flat), pz]
  }
  const on = lie(true), floor = lie(false)
  const mid = line[Math.floor(line.length / 2)]!, hay = (fine: number) => (s: Sink): void => { coat(s, on, { nu: fine > 0.5 ? 40 : 18, nv: fine > 0.5 ? 34 : 14, many: Math.round(15000 * fine), long: 2.3, seed, wild: 0.8, wide: fine > 0.5 ? 0.036 : 0.11, deep: (_u, v) => 0.3 * (1 - smooth(Math.abs(v * 2 - 1) * 3)), flat: (u, v) => Math.max(1 - smooth((Math.abs(v * 2 - 1) - 0.3) * 4), smooth((u - 0.6) * 5)), hem: (u, v) => smooth((Math.max(Math.abs(v * 2 - 1), (u - 0.94) * 16) - 0.82) * 5.5) })
    strewn(s, site.land, (m) => { const end = dice(m + 7) < 0.4, u = 0.12 + 0.88 * dice(m), k = dice(m + 1) < 0.5 ? 0 : 1, e = 0.89 + 0.095 * dice(m + 8), [a, b] = end ? [on(e - 0.03, u), on(e, u)] : [on(u, k ? 0.96 : 0.04), on(u, k)]; return [b, unit([b[0] - a[0], 0, b[2] - a[2]])] }, 4200, seed, fine, 2.9)
  }
  once(site, 'chute', mid, 0, 0, hay(1), { far: hay(0.22), plain: 66, seen: 520, floor: 'cloth', solid: (s) => skin(s, Array.from({ length: 25 }, (_, i) => Array.from({ length: 13 }, (_, j) => floor(i / 24, j / 12))), PALE, ALP.straw, false) })
}
