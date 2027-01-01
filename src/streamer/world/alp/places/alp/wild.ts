import { add, ball, cross, dice, lerp, mix3, mul, turned, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import type { Figure } from '../../../cast/craft/figure'
import type { Prop, Site } from '../../../types'
import { BEE } from '../../folk/insects'
import { looking, Pen, sizedBy } from '../../folk/pen'
import { ALP } from '../../stuff'
import { crumb, crumbly, GREY, limb, lumps, net, rock } from './forms'
import { SHOE } from './made'
import { on } from './on'

// What grows, digs, lies and has been lost beside the way. Each at its true size: a mushroom is a sunshade for him, a mole hill a hill, a stag's antler a gate.

const TAU = Math.PI * 2
/** A thin strip along a line, `wide` at each point, folded a little along its middle: a blade, a floret, a splinter of straw. */
export function strip(s: Sink, points: readonly V3[], wide: (v: number) => number, colour: (v: number) => RGB, stuff: number, side: V3): void {
  s.room((points.length - 1) * 6)
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!], [u, v] = [(i - 1) / (points.length - 1), i / (points.length - 1)], way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const x = unit(add(side, way, -(side[0] * way[0] + side[1] * way[1] + side[2] * way[2]))), n = unit(cross(way, x)), up: V3 = n[1] < 0 ? mul(n, -1) : n
    const [p, q, r, t] = [add(a, x, -wide(u)), add(a, x, wide(u)), add(b, x, wide(v)), add(b, x, -wide(v))], [c, d] = [colour(u), colour(v)]
    for (const [k, l] of [[p, c], [q, c], [r, d], [p, c], [r, d], [t, d]] as const) s.corner(k[0], k[1], k[2], up[0], up[1], up[2], l, stuff)
  }
}

// ---- a mole has been here

const HEAP: RGB = [0.43, 0.32, 0.225], CRUMB: RGB = [0.62, 0.49, 0.36]
const CRUMBS = 340
/** How high a mole hill is, so far from its middle: 1 there. */
const heaped = (d: number, seed: number, a: number): number => Math.max(0, 1 - (d * (1 + 0.1 * Math.sin(a * 3 + seed))) ** 2) ** 0.75
function hill(s: Sink, r: number, high: number, seed: number, how: 'near' | 'between' | 'far'): void {
  const fine = how === 'near', bare = how === 'far'
  net(s, fine ? 56 : bare ? 9 : 18, fine ? 24 : bare ? 3 : 7, (u, v) => {
    const a = -u * TAU, d = v * 1.02, k = r * d * (1 + 0.08 * hills(a * 1.6, seed, 51))
    const p: V3 = [Math.cos(a) * k, high * heaped(d, seed, a), Math.sin(a) * k], rough = bare ? 0 : 0.15 * lumps(p, 0.55, seed) + (fine ? 0.19 * (0.35 - Math.abs(lumps(p, 0.34, seed + 3))) : 0)
    return [p[0], p[1] + rough * (1 - rise(0.85, 1, d)) - 0.14, p[2]]
  }, { round: true, stuff: ALP.soil, colour: (_u, v, p) => mul(mix3(HEAP, CRUMB, 0.5 + 0.5 * lumps(p, 0.3, seed)), 1.1 - 0.25 * v) as RGB })
  // Freshly dug it is nothing but crumbs, the large ones rolled down to its foot.
  // (Worn round and nearly of one size, as they had been, they were potatoes.)
  if (!bare) for (let i = 0; i < CRUMBS; i++) {
    // (From some way off one sees the large ones only.)
    if (!fine && crumbly(seed + i) < 0.09) continue
    const u = Math.sqrt((i + 0.5) / CRUMBS), a = i * 2.39996 + 0.9 * dice(seed + i), d = r * 1.16 * u, k = crumbly(seed + i) * (0.75 + 0.65 * u), p: V3 = [Math.cos(a) * d, 0, Math.sin(a) * d]
    crumb(s, turned([p[0], high * heaped(Math.min(1, d / r), seed, a) + 0.1 * lumps(p, 0.6, seed) - 0.12 + k * 0.5, p[2]], a * 3, dice(i) * 3), [k * (1 + 0.3 * dice(i + 5)), k * (0.75 + 0.25 * dice(i + 9)), k], seed * 31 + i, [HEAP, CRUMB], !fine)
  }
}
export const HILLS: readonly Prop[] = [[2.3, 1.55], [1.8, 1.15], [2.8, 1.35]].map(([r, h], i) => ({
  id: `alp.molehill.${i}`, floor: 'dirt', plain: 17, draw: (s) => hill(s, r!, h!, 5 + i * 9, 'near'), between: { upto: 60, draw: (s) => hill(s, r!, h!, 5 + i * 9, 'between') }, far: (s) => hill(s, r!, h!, 5 + i * 9, 'far'), solid: (s) => hill(s, r!, h!, 5 + i * 9, 'far'),
}))

// ---- mushrooms

const CAP: RGB = [0.72, 0.58, 0.42], TAN: RGB = [0.52, 0.36, 0.23], PALE: RGB = [0.76, 0.7, 0.58]
/** One of a ring: `high` metres, its cap open `wide`, bent a little. Under it are the gills, and the light comes through. */
function mushroom(s: Sink, o: V3, high: number, wide: number, lean: number, seed: number, fine: boolean): void {
  const top: V3 = [o[0] + Math.cos(seed) * lean, o[1] + high, o[2] + Math.sin(seed) * lean], segs = fine ? 22 : 9
  limb(s, [o, [lerp(o[0], top[0], 0.35), o[1] + high * 0.5, lerp(o[2], top[2], 0.35)], top], (v) => wide * (0.17 - 0.05 * v + 0.05 * (1 - v) ** 4), { seed, segs: fine ? 9 : 5, rings: fine ? 7 : 2, stuff: ALP.skin, lump: 0.05, colour: (_u, v) => mix3(PALE, TAN, 0.5 * (1 - v)) })
  const cap = (u: number, v: number): V3 => {
    const a = -u * TAU, k = wide * v * (1 + 0.05 * Math.sin(a * 2 + seed) + 0.03 * Math.sin(a * 5 - seed)), bell = 0.5 * wide * Math.cos(v * 1.45) + 0.1 * wide * Math.exp(-((v / 0.22) ** 2)), wave = 0.05 * wide * v ** 3 * Math.sin(a * 3 + seed)
    return [top[0] + Math.cos(a) * k, top[1] + bell - 0.02 * wide + wave, top[2] + Math.sin(a) * k]
  }
  net(s, segs, fine ? 9 : 3, cap, { round: true, stuff: ALP.skin, colour: (u, v) => mix3(mix3(TAN, CAP, rise(0.05, 0.5, v)), PALE, 0.35 * rise(0.75, 1, v) + 0.08 * Math.sin(u * 90)) })
  // From the rim back up to the stalk: gills.
  net(s, fine ? 44 : 9, fine ? 3 : 1, (u, v) => { const p = cap(u, 1 - v * 0.86); return [p[0], lerp(cap(u, 1)[1], top[1] + wide * 0.2, rise(0, 1, v)) - (fine ? 0.045 * wide * (Math.round(u * 44) % 2) * Math.sin(Math.PI * Math.min(1, v + 0.1)) : 0), p[2]] },
    { round: true, stuff: ALP.skin, colour: (u) => mul(PALE, Math.round(u * 44) % 2 ? 0.98 : 0.66) as RGB })
}
export const MUSHROOMS: readonly Prop[] = [[1.5, 0.95, 0.12], [1.15, 0.62, 0.2], [1.8, 1.15, 0.24], [0.8, 0.4, 0.05]].map(([h, w, l], i) => ({
  id: `alp.mushroom.${i}`, draw: (s) => mushroom(s, [0, -0.1, 0], h!, w!, l!, i * 2.3 + 1, true), far: (s) => mushroom(s, [0, -0.1, 0], h!, w!, l!, i * 2.3 + 1, false),
}))
/** They stand in a ring, for what they grow out of has begun in its middle and goes outwards year by year. */
export function ringOf(site: Site, x: number, z: number, r: number, n: number): void {
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * TAU + 0.2 * dice(n + i), k = r * (0.94 + 0.12 * dice(n + i * 3))
    site.put(MUSHROOMS[Math.floor(dice(n + i * 5) * 4)]!, x + Math.cos(a) * k, z + Math.sin(a) * k, { yaw: dice(n + i * 7) * TAU, size: 0.8 + 0.5 * dice(n + i * 11) })
    if (i % 3 === 0) site.put(MUSHROOMS[3]!, x + Math.cos(a + 0.09) * (k + 0.7), z + Math.sin(a + 0.09) * (k + 0.7), { yaw: i, size: 0.9 })
  }
}

// ---- thistles

const SPINY: RGB = [0.33, 0.43, 0.27], RIB: RGB = [0.58, 0.63, 0.45], BLOOM: RGB = [0.56, 0.2, 0.5], DEEP: RGB = [0.36, 0.1, 0.36], DOWN: RGB = [0.78, 0.76, 0.7]
/** A leaf of it: cut into lobes, each with a spine, and no two lobes in one plane. */
function spiny(s: Sink, from: V3, turn: number, long: number, wide: number, lift: number, fine: boolean, seed: number): void {
  const c = Math.cos(turn), n = Math.sin(turn), mid = (v: number): V3 => [from[0] + c * long * v, from[1] + long * (lift * v - 0.62 * v * v), from[2] + n * long * v]
  const lobes = 5, body = (v: number): number => wide * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) ** 0.8 * (0.3 + 0.7 * Math.abs(Math.sin(v * Math.PI * lobes + 0.4)))
  net(s, 4, fine ? 26 : 6, (u, v) => { const k = u * 2 - 1, w = body(v), m = mid(v), up = 0.32 * w * Math.abs(k) + 0.16 * wide * Math.sin(v * Math.PI * lobes * 2 + seed) * Math.abs(k); return [m[0] - n * w * k, m[1] + up, m[2] + c * w * k] },
    { stuff: ALP.leaf, turn: true, colour: (u) => mix3(RIB, SPINY, Math.min(1, Math.abs(u - 0.5) * 5)) })
  if (fine) for (let i = 0; i < lobes; i++) for (const k of [-1, 1]) {
    const v = (i + 0.37) / lobes, w = body(v), m = mid(v), o: V3 = [m[0] - n * w * k, m[1] + 0.32 * w + 0.16 * wide * Math.sin(v * Math.PI * lobes * 2 + seed), m[2] + c * w * k]
    strip(s, [o, add(o, unit([c * 0.6 - n * k, 0.35, n * 0.6 + c * k]), 0.24)], (t) => 0.022 * (1 - t), () => [0.72, 0.68, 0.46], ALP.straw, [0, 1, 0])
  }
}
/** A head: a green ball of scales with a spine to each, and the brush on it, violet; or, when it has ripened, the down. */
function head(s: Sink, o: V3, up: V3, r: number, fine: boolean, seed: number, ripe: boolean): void {
  const x = unit(cross(up, [0.3, 0.1, 1])), z = cross(x, up), dir = (a: number, h: number): V3 => { const k = Math.sqrt(Math.max(0, 1 - h * h)); return add(add(mul(up, h), x, Math.cos(a) * k), z, Math.sin(a) * k) }
  ball(s, { o, x, y: up, z }, [r * 0.92, r, r * 0.92], [0.34, 0.42, 0.28], ALP.stalk, fine ? 12 : 7)
  if (fine) for (let i = 0; i < 46; i++) { const h = 1 - ((i + 0.5) / 46) * 1.75, d = dir(i * 2.39996, h), p = add(o, d, r * 0.9); strip(s, [p, add(add(p, d, r * 0.3), up, r * 0.1), add(add(p, d, r * 0.52), up, 0.02 - r * 0.06)], (t) => r * 0.085 * (1 - t), (t) => mix3([0.36, 0.45, 0.28], [0.68, 0.56, 0.4], t), ALP.leaf, cross(d, up)) }
  const many = fine ? 74 : 14
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996, k = Math.sqrt((i + 0.5) / many), d = ripe ? dir(a, 1 - 1.25 * (i / many)) : unit(add(add(mul(up, 1.15), x, Math.cos(a) * k * 0.9), z, Math.sin(a) * k * 0.9)), p = add(o, ripe ? d : up, r * 0.7), long = r * (ripe ? 1.05 : 1.5) * (0.85 + 0.3 * dice(seed + i))
    strip(s, [p, add(p, d, long * 0.6), add(add(p, d, long), up, ripe ? 0 : -r * 0.12 * k)], (t) => r * (fine ? (ripe ? 0.02 : 0.05) : 0.16) * (1 - 0.5 * t), (t) => (ripe ? mix3(DOWN, [0.9, 0.88, 0.84], t) : mix3(DEEP, mix3(BLOOM, [0.76, 0.46, 0.7], k * 0.5), t)), ripe ? ALP.feather : ALP.petal, cross(d, up))
  }
}
interface Thistle { high: number; seed: number; heads: readonly { at: V3; r: number; ripe?: boolean }[] }
const PLANTS: readonly Thistle[] = [
  { high: 8.2, seed: 3, heads: [{ at: [0.4, 8.2, 0.2], r: 0.58 }, { at: [1.9, 6.7, 0.7], r: 0.5 }, { at: [-1.5, 6.1, -0.9], r: 0.46, ripe: true }, { at: [-0.4, 5.4, 1.8], r: 0.4 }] },
  { high: 6.4, seed: 8, heads: [{ at: [-0.3, 6.4, 0.3], r: 0.55, ripe: true }, { at: [1.3, 5.2, -0.8], r: 0.46 }, { at: [-1.4, 4.6, 0.6], r: 0.42 }] },
  { high: 9.6, seed: 14, heads: [{ at: [0.6, 9.6, -0.4], r: 0.6 }, { at: [-1.4, 8.1, 0.5], r: 0.52, ripe: true }, { at: [1.8, 7.4, 1.1], r: 0.5 }, { at: [0.2, 6.6, -1.9], r: 0.42 }] },
]
function thistle(s: Sink, { high, seed, heads }: Thistle, fine: boolean): void {
  const tip = heads[0]!.at, mid = (v: number): V3 => [tip[0] * v * v + 0.18 * Math.sin(v * 5 + seed), tip[1] * v - 0.3 * (1 - v), tip[2] * v * v + 0.18 * Math.cos(v * 4 + seed)]
  limb(s, [0, 0.25, 0.5, 0.75, 1].map(mid), (v) => 0.24 - 0.13 * v, { seed, segs: fine ? 8 : 4, rings: fine ? 12 : 3, stuff: ALP.stalk, lump: 0.1, colour: (_u, v) => mix3([0.42, 0.45, 0.28], [0.36, 0.45, 0.3], v) })
  for (const { at } of heads.slice(1)) { const o = mid((at[1] / high) * 0.72); limb(s, [o, add(mix3(o, at, 0.55), [0, -0.35, 0]), at], (v) => 0.13 - 0.04 * v, { seed: seed + at[0], segs: fine ? 7 : 3, rings: fine ? 6 : 2, stuff: ALP.stalk, lump: 0.08, colour: [0.38, 0.46, 0.3] }) }
  const many = fine ? 15 : 6
  for (let i = 0; i < many; i++) { const v = 0.02 + 0.8 * (i / many), a = i * 2.39996 + seed; spiny(s, mid(v), a, lerp(3.3, 0.9, v) * (0.85 + 0.3 * dice(seed + i)), lerp(0.7, 0.24, v), 0.72 + 0.5 * v, fine, seed + i) }
  for (const [i, { at, r, ripe = false }] of heads.entries()) head(s, at, unit([at[0] * 0.12, 1, at[2] * 0.12]), r, fine, seed + i * 5, ripe)
}
export const THISTLES: readonly Prop[] = PLANTS.map((p, i) => ({ id: `alp.thistle.${i}`, draw: (s) => thistle(s, p, true), far: (s) => thistle(s, p, false), plain: 48 }))
/** Sets one down, and says where one could sit on it: on top of each head, the highest first. */
export function thistleAt(site: Site, x: number, z: number, nth: number, yaw: number, size = 1): V3[] {
  const f = site.put(THISTLES[nth]!, x, z, { yaw, size })
  return PLANTS[nth]!.heads.map(({ at, r }) => add(add(add(f.o, f.x, at[0] * size), f.y, (at[1] + r * 1.15) * size), f.z, at[2] * size))
}

// ---- where it closes over him

const FRESH: RGB = [0.36, 0.52, 0.15], RIPE: RGB = [0.6, 0.57, 0.26]
/** A tuft that has grown too tall for itself and bows over the path, along +z: blades, and between them stems with an ear that hangs. */
function bower(s: Sink, seed: number, many: number, steps: number, fine: boolean): void {
  for (let i = 0; i < many; i++) {
    const k = seed + i * 3.7, a = (dice(k) - 0.5) * 1.1, long = 12.5 + 5.5 * dice(k + 1), c = Math.sin(a), n = Math.cos(a), o: V3 = [1.6 * (dice(k + 2) - 0.5), -0.2, 0.9 * (dice(k + 3) - 0.5)], ear = i % 5 === 0, tint = mix3(FRESH, RIPE, ear ? 0.8 : 0.55 * dice(k + 4))
    const at = (v: number): V3 => { const out = long * (0.07 * v + 0.63 * v ** 2.2), up = long * (0.8 * v - 0.36 * v ** 2.7); return [o[0] + c * out, o[1] + up, o[2] + n * out] }
    const wide = ear ? 0.045 : 0.13 + 0.09 * dice(k + 5)
    // Its joints lie closer together towards the tip, where it bends most.
    strip(s, Array.from({ length: steps + 1 }, (_, j) => at((j / steps) ** 0.8)), (v) => wide * (ear ? 1 : Math.min(1, 0.35 + v * 3) * (1 - v ** 3.75)), (v) => mul(mix3(tint, RIPE, 0.35 * v), 0.72 + 0.4 * v) as RGB, ear ? ALP.stalk : ALP.leaf, [n, 0.25 * (dice(k + 6) - 0.5), -c])
    if (ear && fine) for (let j = 0; j < 26; j++) { const v = 0.84 + 0.16 * (j / 26), q = at(v), w = j * 2.4; strip(s, [q, add(q, [Math.cos(w) * 0.2, -0.2, Math.sin(w) * 0.2]), add(q, [Math.cos(w) * 0.26, -0.46, Math.sin(w) * 0.26])], (t) => 0.055 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.75)), () => mix3(RIPE, [0.5, 0.34, 0.3], 0.5 * dice(j + k)), ALP.straw, [-Math.sin(w), 0, Math.cos(w)]) }
  }
}
const BOWERS: readonly Prop[] = [5, 41, 83].map((n, i) => ({ id: `alp.bower.${i}`, draw: (s) => bower(s, n, 13, 16, true), between: { upto: 110, draw: (s) => bower(s, n, 13, 11, false) }, far: (s) => bower(s, n, 7, 6, false), plain: 38, seen: 130 }))
/** From both sides, so that they cross over his head. */
function bowers(site: Site, from: number, to: number): void {
  for (let s = from, i = 0; s < to; s += 1.15, i++) {
    const side = i % 2 ? 1 : -1, h = on(site, s, side * (3.5 + 0.8 * dice(i)))
    site.put(BOWERS[i % 3]!, h.at[0], h.at[2], { yaw: h.yaw + (side > 0 ? Math.PI : 0) + 0.5 * (dice(i + 3) - 0.5), size: (0.86 + 0.26 * dice(i + 7)) * (Math.min(s - from, to - s) < 6 ? 0.8 : 1) })
  }
}

// ---- what somebody has lost, or let fall

/** A buzzard's feather, four metres long, brown with darker bars, its shaft ivory. It has come down with its quill first and stands a little in the turf. */
function feather(s: Sink, fine: boolean): void {
  const shaft = (v: number): V3 => [4.4 * v, 0.55 * Math.sin(v * 2.2) - 0.1 * v, 0.25 * v * v]
  limb(s, [0, 0.2, 0.4, 0.6, 0.8, 1].map(shaft), (v) => 0.075 * (1 - 0.85 * v) + 0.006, { seed: 2, segs: 6, rings: fine ? 16 : 4, stuff: ALP.horn, lump: 0, colour: (_u, v) => mix3([0.74, 0.66, 0.5], [0.4, 0.3, 0.2], v) })
  for (const side of [-1, 1]) net(s, fine ? 7 : 2, fine ? 62 : 8, (u, v) => {
    const t = 0.16 + 0.84 * v, o = shaft(t), w = (side > 0 ? 0.62 : 0.4) * Math.sin(Math.PI * Math.min(1, 0.12 + 0.9 * v) ** 1.4) ** 0.6 * (1 - 0.5 * rise(0.9, 1, v))
    // Its barbs point to the tip, and here and there they have come apart.
    const torn = fine ? 0.16 * Math.max(0, hills(v * 13, side + 4, 61) - 0.35) : 0, k = u * w
    return [o[0] + k * (0.75 + torn * 3), o[1] + 0.34 * k * (1 - 0.6 * k) - 0.05 * u, o[2] + side * k * (1 - torn)]
  }, { stuff: ALP.feather, turn: side > 0, colour: (u, v) => { const bar = 0.5 + 0.5 * Math.sin((v + u * 0.05) * 40); return mix3(mix3([0.62, 0.5, 0.36], [0.33, 0.23, 0.15], rise(0.45, 0.7, bar)), [0.72, 0.65, 0.54], v < 0.2 ? 0.8 * (1 - v / 0.2) : 0.25 * u * (1 - bar)) } })
}
export const FEATHER: Prop = { id: 'alp.feather', draw: (s) => feather(s, true), far: (s) => feather(s, false) }

/** A stag's antler, cast in March: twelve metres of beam with six tines, brown and furrowed, its points polished to ivory on the trees. It stands on its rose and on two of its points, and one rides through under it. */
const BEAM: readonly V3[] = [[-5.6, 0.45, 0.6], [-4.9, 1.9, 0.2], [-3.2, 4.2, -0.4], [-0.6, 6, -0.6], [2.2, 6.5, -0.2], [4.6, 5.6, 0.5], [6.4, 3.6, 1.1]]
const TINES: readonly (readonly [from: number, bow: V3, tip: V3])[] = [
  [0.07, [-6.4, 2.4, -1.6], [-7.6, 4.6, -2.2]], [0.17, [-3.4, 2.6, -2.4], [-2.2, 1.7, -4.3]], [0.42, [-1.6, 7.4, -2.2], [-2.2, 9.1, -3.4]], [0.7, [2.9, 7.9, -1.4], [3.2, 9.9, -1.9]], [0.84, [5.6, 6.6, -0.9], [7.4, 7.2, -2.1]], [0.92, [6.4, 5, 2.4], [7.4, 4.9, 4.1]],
]
const bony = (tip: boolean) => (u: number, v: number, p: V3): RGB => {
  const furrow = 0.5 + 0.5 * Math.sin(u * 44 + 3 * hills(v * 6, u * 4, 71)), c = mix3([0.3, 0.22, 0.15], [0.56, 0.45, 0.32], furrow * 0.8 + 0.2 * lumps(p, 0.8, 7))
  return mix3(c, [0.76, 0.7, 0.58], tip ? rise(0.55, 0.92, v) : 0)
}
function antler(s: Sink, fine: boolean): void {
  limb(s, BEAM, (v) => 0.52 * (1 - 0.62 * v) + 0.32 * Math.exp(-((v / 0.03) ** 2)), { seed: 4, segs: fine ? 14 : 7, rings: fine ? 46 : 12, stuff: ALP.horn, lump: 0.14, colour: bony(false) })
  for (const [i, [from, bow, tip]] of TINES.entries()) {
    const t = from * (BEAM.length - 1), k = Math.floor(t), o = mix3(BEAM[k]!, BEAM[Math.min(BEAM.length - 1, k + 1)]!, t - k)
    limb(s, [o, bow, tip], (v) => 0.36 * (1 - v) ** 0.8 + 0.02, { seed: 9 + i, segs: fine ? 11 : 6, rings: fine ? 16 : 5, stuff: ALP.horn, lump: 0.1, colour: bony(true) })
  }
  limb(s, [BEAM[6]!, [7.4, 1.8, 1], [7.7, -0.2, 0.6]], (v) => 0.2 * (1 - v) + 0.03, { seed: 20, segs: 10, rings: 10, stuff: ALP.horn, lump: 0.1, colour: bony(true) })
}
export const ANTLER: Prop = { id: 'alp.antler', floor: 'stone', draw: (s) => antler(s, true), far: (s) => antler(s, false), solid: (s) => antler(s, false), plain: 90 }

/** What a cow has left, last summer's: a disc as wide as a room, grey, cracked, light as cardboard; and one that is not a day old. Each fell as batter does: one thick round fold on the last, a little beside it, and over all of it a skin
 * has dried. Nearly black, with a knob in its middle and a straight edge, it had been a felt hat that somebody has lost (two art directors, 2027-01-01). */
function pat(s: Sink, fresh: boolean, fine: boolean): void {
  const r = fresh ? 1.9 : 2.2, seed = fresh ? 4 : 9, rings = fresh ? 3.6 : 2.8, high = fresh ? 0.5 : 0.34
  /** Where in its folds a point lies, 0 in the crease between two of them; `v` from its middle to its edge. */
  const fold = (a: number, v: number): number => Math.abs(Math.sin(Math.PI * (v * rings + 0.16 * Math.sin(a + seed) + 0.07 * Math.sin(a * 3 + seed * 2)))) ** 0.7
  net(s, fine ? 48 : 12, fine ? 30 : 6, (u, v) => {
    const a = -u * TAU, k = r * v * (1 + 0.06 * Math.sin(a * 2 + seed) + 0.045 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 9 + seed)), p: V3 = [Math.cos(a) * k, 0, Math.sin(a) * k]
    // It slopes from the middle out, and goes down into the grass as round as a drop.
    const h = high * (1 - 0.3 * v * v) * Math.sqrt(Math.max(0, 1 - v ** 5)) + (fresh ? 0.13 : 0.08) * (fold(a, v) - 0.6) * (1 - v ** 6), crack = !fine ? 0 : (fresh ? 0.035 : 0.1) * rise(0.06, 0, Math.abs(hills(p[0] * 0.9 + 3, p[2] * 0.9, 81)))
    return [p[0], h - 0.1 + (fine ? 0.02 * lumps(p, 0.4, seed) : 0) - crack, p[2]]
  }, { round: true, stuff: fresh ? ALP.crust : ALP.soil, colour: (u, v, p) => {
    const in_ = fold(-u * TAU, v), skin = 0.5 + 0.5 * lumps(p, 0.6, 3)
    // Pale where the skin is dry, on top of each fold; wet and dark in the creases.
    return fresh ? mix3([0.22, 0.165, 0.09], mix3([0.39, 0.315, 0.19], [0.48, 0.405, 0.275], skin), rise(0.1, 0.75, in_)) : mix3([0.34, 0.27, 0.18], mix3([0.5, 0.42, 0.31], [0.6, 0.53, 0.42], skin), rise(0.05, 0.7, in_))
  } })
  if (fine && !fresh) for (let i = 0; i < 30; i++) { const a = dice(i * 3) * TAU, d = r * 0.9 * Math.sqrt(dice(i * 5)), o: V3 = [Math.cos(a) * d, 0.36, Math.sin(a) * d], w = dice(i * 7) * TAU; strip(s, [o, add(o, [Math.cos(w) * 0.4, 0.05, Math.sin(w) * 0.4])], () => 0.025, () => [0.66, 0.6, 0.44], ALP.straw, [0, 1, 0]) }
}
export const OLD_PAT: Prop = { id: 'alp.pat.old', floor: 'card', draw: (s) => pat(s, false, true), far: (s) => pat(s, false, false), solid: (s) => pat(s, false, false) }
export const NEW_PAT: Prop = { id: 'alp.pat.new', floor: 'mud', draw: (s) => pat(s, true, true), far: (s) => pat(s, true, false), solid: (s) => pat(s, true, false) }
/** Flies have found the fresh one: they sit on it, walk a step, change places; and when he comes by they go up, hang about it, and are back. They are the bee's sisters (folk/insects.ts), small and as grey as iron. */
function flies(site: Site, o: V3): void {
  const MANY = 5, black: RGB = [0.13, 0.14, 0.16], pen = new Pen(BEE as unknown as Figure, { gold: black, brown: [0.05, 0.05, 0.06], tips: [0.2, 0.2, 0.21], load: black, iris: [0.3, 0.07, 0.04], glass: [0.34, 0.36, 0.37] })
  const seat = (k: number, n: number): V3 => { const a = TAU * dice(k * 7.1 + n * 3.3), d = 1.35 * Math.sqrt(dice(k * 3.7 + n * 5.9)); return [o[0] + Math.cos(a) * d, o[1] + 0.47 - 0.1 * d, o[2] + Math.sin(a) * d] }
  site.actor<{ up: number; tick: number }>({
    id: 'alp.flies', at: o, wakes: 50, seen: 42, begin: () => ({ up: 0, tick: 0 }),
    step(me, s) { me.tick = s.tick; me.up = Math.min(1, Math.max(0, me.up + (Math.hypot(s.ride.at[0] - o[0], s.ride.at[2] - o[2]) < 5.5 ? 0.07 : -0.007))) },
    draw() {},
    herds(me) {
      pen.n = 0
      const now = me.tick / 60
      for (let k = 0; k < MANY; k++) {
        const long = 2.4 + 3 * dice(k + 20), t = now / long + dice(k), n = Math.floor(t), from = seat(k, n), to = seat(k, n + 1), hop = rise(0.86, 1, t - n), air = Math.min(1, Math.max(0, me.up * 2.2 - 0.2 * k))
        const sits = (): V3 => add(mix3(from, to, hop), [0, 1, 0], 2.6 * hop * (1 - hop)), a = now * (2.6 + dice(k + 5)) + k * 1.7, round: V3 = [o[0] + Math.cos(a) * (0.9 + 0.6 * Math.sin(now * 1.3 + k)), o[1] + 1 + 0.35 * Math.sin(now * 3.1 + k * 2), o[2] + Math.sin(a * 1.2) * (0.9 + 0.6 * Math.cos(now * 1.1 + k))]
        const at = mix3(sits(), round, air), goes = air > 0.05 || (hop > 0 && hop < 1), turn = dice(k * 5 + n) * TAU + 0.3 * Math.sin(now * 2 + k), way: V3 = air > 0.05 ? [-Math.sin(a), 0.1, Math.cos(a)] : hop > 0 ? [to[0] - from[0] + 0.01, 0.2, to[2] - from[2]] : [Math.cos(turn), 0, Math.sin(turn)]
        const beat = goes ? 0.3 + 0.9 * Math.sin(now * 171 + k) : -0.18
        pen.put(sizedBy(looking(at, way), 0.16), (b) => (b === 'wingR' ? -beat : b === 'wingL' ? beat : 0), k)
      }
      return [pen.done()]
    },
  })
}

/** Hay that has slid off a cart: a loose armful, blades every way, still green in the middle. */
function armful(s: Sink, r: number, high: number, many: number, seed: number): void {
  for (let i = 0; i < many; i++) {
    const a = dice(seed + i * 1.7) * TAU, d = r * Math.sqrt(dice(seed + i * 2.3)), y = high * (1 - (d / r) ** 2) * dice(seed + i * 3.1), w = dice(seed + i * 4.7) * TAU, long = 1 + 1.7 * dice(seed + i * 5.9), rises = 0.9 * (dice(seed + i * 6.1) - 0.35)
    const o: V3 = [Math.cos(a) * d - Math.cos(w) * long * 0.5, y + 0.04, Math.sin(a) * d - Math.sin(w) * long * 0.5], c = mix3([0.7, 0.62, 0.38], [0.5, 0.55, 0.28], dice(seed + i * 7.3))
    const at = (v: number): V3 => [o[0] + Math.cos(w + 0.5 * v) * long * v, Math.max(0.03, o[1] + rises * Math.sin(v * 2.6)), o[2] + Math.sin(w + 0.5 * v) * long * v]
    strip(s, many > 60 ? [0, 0.33, 0.66, 1].map(at) : [at(0), at(1)], (v) => 0.034 * (1.1 - v), (v) => mul(c, 0.85 + 0.2 * v) as RGB, ALP.straw, [-Math.sin(w), 0.4, Math.cos(w)])
  }
}
export const HAY: readonly Prop[] = [[2.2, 1.2, 420], [1.3, 0.5, 170], [2.6, 0.14, 90]].map(([r, h, n], i) => ({ id: `alp.hay.${i}`, draw: (s) => armful(s, r!, h!, n!, 3 + i * 40), far: (s) => armful(s, r!, h!, 40, 3 + i * 40) }))

/** A twig, a cone's scale, a leaf of last year: what lies about under trees and is only seen from near. */
function twig(s: Sink, seed: number): void {
  const go = (o: V3, a: number, long: number, r: number, deep: number): void => {
    const pts = [0, 0.5, 1].map((v): V3 => [o[0] + Math.cos(a + 0.3 * v) * long * v, 0.12 + 0.25 * deep * v, o[2] + Math.sin(a + 0.3 * v) * long * v])
    limb(s, pts, (v) => r * (1 - 0.6 * v), { seed: seed + deep, segs: 5, rings: 4, stuff: ALP.bark, lump: 0.2, colour: mix3([0.34, 0.26, 0.2], GREY, 0.4) })
    if (deep < 2) for (let i = 0; i < 3 - deep; i++) go(pts[1]!, a + (dice(seed + i + deep * 3) - 0.5) * 2, long * 0.55, r * 0.5, deep + 1)
  }
  go([0, 0, 0], 0, 3.4, 0.13, 0)
}
export const TWIGS: readonly Prop[] = [3, 17].map((n, i) => ({ id: `alp.twig.${i}`, draw: (s) => twig(s, n) }))

/** All of it, each thing where somebody or something has left it. What sits on the thistles, and where whoever is on his way across the path goes, it gives back. */
export function wild(site: Site): { seats: V3[] } {
  const put = (prop: Prop, s: number, right: number, how: { yaw?: number; size?: number; up?: number; tilt?: readonly [number, number] } = {}): V3 => {
    const h = on(site, s, right)
    site.put(prop, h.at[0], h.at[2], { yaw: h.yaw + (how.yaw ?? 0), size: how.size, y: how.up, tilt: how.tilt })
    return h.at
  }
  // Where the wood ends a stag has gone through, and left half of what he wore: one rides out under it.
  put(ANTLER, 1024, 0.4, { yaw: 1.5 })
  const [x, , z] = on(site, 996, -15).at
  ringOf(site, x, z, 5.4, 7)
  put(FEATHER, 962, -6.8, { yaw: 0.7, tilt: [0.1, 0.42], up: -0.1 })
  put(TWIGS[0]!, 958, 3.4, { yaw: 1.1 })
  put(TWIGS[1]!, 1006, -3.7, { yaw: -0.7 })
  put(TWIGS[0]!, 1016, 5.6, { yaw: 2.6, size: 0.8 })
  bowers(site, 614, 660)
  // It had come this far when the cord gave.
  put(HAY[2]!, 902, 1.8, { yaw: 0.4 })
  put(HAY[1]!, 909, -2.6, { yaw: 1.9 })
  put(HAY[0]!, 916, 4.6, { yaw: 0.2 })
  put(OLD_PAT, 712, 3.6, { yaw: 0.8 })
  put(OLD_PAT, 1512, -6.4, { yaw: 2.8, size: 0.9 })
  flies(site, put(NEW_PAT, 862, -3.6, { yaw: 0.3 }))
  // Somebody has found it in the path and leant it on the stone beside it, its open end up, as one hangs it over a door: lying half in the earth it had been an arch with thorns, and nobody knew what it was.
  put(SHOE, 349.7, -5.85, { yaw: -Math.PI / 2 + 0.3, tilt: [0, -1.05], up: 0.78 })
  // A mole goes about under the turf, and its hills follow it.
  for (const [i, [s, right, k]] of ([[1462, -9.5, 1], [1468.5, -7.2, 0.86], [1474.5, -10.4, 1.1], [1479.5, -6.4, 0.8], [1485, -3.9, 0.72]] as const).entries()) put(HILLS[i % 3]!, s, right, { yaw: i * 2, size: k })
  // Thistles past the end of the fence, between the path and the sun, and nobody has eaten them.
  const seats = ([[1499, 9.6, 0, 0.4], [1505, 13, 2, 1.7], [1509.5, 8.8, 1, 2.9], [1516, 12, 0, 4.4], [1522, 9.4, 2, 5.2]] as const).flatMap(([s, right, nth, yaw]) => { const h = on(site, s, right).at; return thistleAt(site, h[0], h[2], nth, yaw, 0.92) })
  return { seats }
}
