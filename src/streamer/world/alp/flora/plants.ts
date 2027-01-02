import { blend, CORNER, dice, HANGS, mix, outward, Plant, step } from './leafage'
import type { Flower } from './sown'

// The plants of the alp, each true to its kind, in metres of this world (one is six centimetres): the twelve flowers, the grasses that have come into ear, and what creeps in the turf. Three times each: from a hand's breadth, from across the path, and from far away, where
// it is a stalk and a spot of colour. How they stand, bend and look to the sun is said below in KINDS, and done by the painter (draw/alp/bloom.ts).

type RGB = readonly [r: number, g: number, b: number]
type P3 = readonly [x: number, y: number, z: number]
/** 0 close by, 1 from across the path, 2 far away. */
export type Near = 0 | 1 | 2
const TAU = Math.PI * 2
const LEAF: RGB = [0.36, 0.51, 0.19], DEEP: RGB = [0.27, 0.42, 0.16], PALE: RGB = [0.46, 0.58, 0.26], STALK: RGB = [0.4, 0.54, 0.22]

/** Rows of a net, closer together towards the end of a petal: there it is round. */
const endwards = (v: number, much = 1.7): number => 1 - (1 - v) ** much
/** How something goes from its foot on that its own weight bends: it rises by `from` (radians), and at its tip it has come down by `drop`, most of that towards the tip. Metres out and up for so much of its length. */
const arched = (long: number, from: number, drop: number) => (v: number): readonly [out: number, up: number] => {
  const k = v ** 1.25, a = from - drop * k * 0.444, l = long * v * (1 - 0.044 * (drop * k) ** 2)
  return [Math.cos(a) * l, Math.sin(a) * l]
}

/** A stalk of so many metres round it, from the ground to the head, and `tip` of that at its end. */
function stalk(p: Plant, near: Near, r: number, colour: RGB = STALK, top: RGB = colour, to = 1, tip = 0.75, bends = 1): void {
  // From across the path it is a band that turns to whoever looks (draw/alp/bloom.ts): it faces no way of its own.
  if (near) return p.sheet((u, v) => [u * r * mix(1, tip, v), 0, 0], { part: 'stalk', net: [1, near === 1 ? 3 : bends], colour: (_, v) => blend(colour, top, v), at: (v) => v * to, thin: 0.35, faces: () => [0, 0, 0] })
  p.sheet((u, v) => [Math.cos(u * Math.PI) * r * mix(1, tip, v), 0, Math.sin(u * Math.PI) * r * mix(1, tip, v)], { part: 'stalk', net: [4, 6], colour: (_, v) => blend(colour, top, v), at: (v) => v * to, thin: 0.35, faces: (u) => [Math.cos(u * Math.PI), 0, Math.sin(u * Math.PI)] })
}
/** A thin branch from the stalk at `at` to a point beside it. */
function branch(p: Plant, near: Near, at: number, to: P3, r: number, colour: RGB = STALK, sag = 0): void {
  const l = Math.hypot(to[0], to[2]) || 1
  if (near) return p.sheet((u, v) => [to[0] * v - (to[2] / l) * u * r, to[1] * v, to[2] * v + (to[0] / l) * u * r], { part: 'stalk', net: [1, 1], colour, at, thin: 0.35, hangs: (v) => to[1] * v })
  p.sheet((u, v) => [to[0] * v + Math.cos(u * Math.PI) * r, to[1] * v - Math.sin(v * Math.PI) * sag, to[2] * v + Math.sin(u * Math.PI) * r], { part: 'stalk', net: [3, 4], colour, at, thin: 0.35, hangs: (v) => to[1] * v })
}
/** A leaf like a lance or a spoon, along the ground or up the stalk: it rises, bends over all along, and its tip hangs; its two halves are rounded up from the rib. */
function leaf(p: Plant, near: Near, at: number, turn: number, long: number, wide: number, { rise = 0.5, hang = 0.3, fold = 0.35, spoon = 0, colour = LEAF, from = [0, 0, 0] as P3, teeth = 0 } = {}): void {
  const body = (v: number): number => wide * (spoon ? mix(0.18, 1, step(0.3, 0.66, v)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.64) / 0.36) ** 2)) : Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08) ** 0.75)) * (teeth ? 1 - teeth * (0.5 + 0.5 * Math.cos(v * 38)) * step(0.05, 0.3, v) : 1)
  // (Its rows lie closer together where it comes to its end: a spoon had been cut off straight there, and the widest leaf of a daisy with scissors.)
  const f = outward({ turn, from, fold, along: arched(long, Math.atan(rise * 1.25) + 0.12, hang * 2.3 + 0.25), wide: body, waves: near ? [0, 0] : [0.12, 9] }), broad = near === 0 && wide > 0.08 && !teeth, rows = (v: number): number => (spoon ? endwards(v, 1.9) : teeth ? v : endwards(v, 1.2))
  p.sheet(broad ? (u, w) => { const v = rows(w), q = f(u, v); return [q[0], q[1] + body(v) * 0.17 * Math.sin(Math.PI * Math.abs(u)), q[2]] } : (u, w) => f(u, rows(w)), {
    // (A narrow one is a single strip from across the path, and has its joints instead: of three it had had knees.)
    part: 'leaf', net: near && wide < 0.06 ? [1, near === 1 ? 5 : 2] : [broad ? 4 : 2, near === 0 ? (teeth ? 19 : wide < 0.06 ? 8 : 9) : near === 1 ? 4 : 1], colour: (_, v) => blend(blend(colour, DEEP, 0.4), colour, v), at, thin: 0.75 })
}
/** The dome in the middle of a head. */
function dome(p: Plant, near: Near, r: number, high: number, colour: (v: number) => RGB, y = 0, part: 'heart' | 'seed' = 'heart'): void {
  p.sheet((u, v) => { const a = (v * Math.PI) / 2; return [Math.cos(u * Math.PI) * r * Math.cos(a), y + high * Math.sin(a), -Math.sin(u * Math.PI) * r * Math.cos(a)] }, { part, net: [[14, 7, 6][near]!, [5, 2, 1][near]!], colour: (_, v) => colour(v), thin: 0.1 })
}
/** Petals in a ring: `many` of them, from `inner` to `outer`, `lift` how they rise, `droop` how they come down again. */
function ring(p: Plant, near: Near, many: number, inner: number, outer: number, wide: number, { lift = 0.1, droop = 0, y = 0, turn = 0, notch = 0, blunt = 0.6, tip = 0.45, fold = 0.25, colour, seed = 1, uneven = 0.12, across = 2, along = [3, 2, 1] as readonly number[], thin = 0.85, from }: {
  lift?: number; droop?: number; y?: number; turn?: number; notch?: number; blunt?: number; /** How broad it still is at its end, of its breadth. */ tip?: number; fold?: number; colour: (u: number, v: number) => RGB; seed?: number; uneven?: number; across?: number; along?: readonly number[]; thin?: number; from?: P3
}): void {
  const roll = dice(seed)
  for (let i = 0; i < many; i++) {
    const [a, b, c] = [roll() - 0.5, roll() - 0.5, roll() - 0.5], long = (outer - inner) * (1 + a * uneven * 2)
    const f = outward({
      turn: turn + ((i + b * uneven * 2.4) / many) * TAU, from: from ?? [0, y, 0], fold: fold * (1 + c), twist: near ? 0 : c * 0.7,
      along: (v) => [inner + long * v * Math.cos(lift * 0.6), long * (lift * v - droop * v * v) + c * uneven * long * v * 0.6],
      wide: (v) => wide * Math.sin(Math.PI * Math.min(1, mix(0.12, 0.5, Math.min(1, v / blunt)))) * Math.sqrt(Math.max(0, 1 - (1 - tip * tip) * Math.max(0, (v - blunt) / (1 - blunt)) ** 2)),
    })
    p.sheet(notch ? (u, v) => { const q = f(u, v), k = 1 - notch * step(0.7, 1, v) * (1 - Math.abs(u)); return [q[0] * k, q[1], q[2] * k] } : f, { part: 'petal', net: [near === 2 ? 1 : across, along[near]!], colour, thin })
  }
}
/**
 * The petals of a daisy, in two rows, the lower one in the shade of the other. No two are alike: each has a length, a rise, a fold along its middle and a turn of its own, a narrow foot and a round end, and one in nine has let itself hang. From across the path it is the same ones in the same places, four triangles each.
 */
function rays(p: Plant, near: 0 | 1, many: number, inner: number, long: number, wide: number, seed: number, flat = 0): void {
  const roll = dice(seed)
  for (let i = 0; i < many; i++) {
    const low = i % 2, [a, b, c, d, e, g, h] = Array.from({ length: 7 }, () => roll() - 0.5) as [number, number, number, number, number, number, number], tired = h > 0.39
    const curve = arched(long * (1 + 0.3 * b) * (low ? 1.04 : 0.95), (tired ? -0.02 : mix(0.16, 0.4, c + 0.5) * (1 - flat)) + (low ? 0 : 0.1), tired ? 0.75 + d * 0.4 : 0.34 + d * 0.5), at = (v: number): number => (near ? (v < 0.5 ? v * 1.4 : 0.4 + v * 0.6) : endwards(v))
    const tone = (low ? 0.94 : 1) * (1 + 0.07 * e), blush = g > 0.18 ? 0.4 : 0.08
    p.sheet(outward({ turn: ((i + a * 0.9) / many) * TAU, from: [0, low ? -0.006 : 0.006, 0], fold: near ? 0 : 0.34 + 0.34 * e, twist: near ? 0 : g * 0.8, along: (v) => { const [out, up] = curve(at(v)); return [inner + out, up] },
      wide: (v) => { const w = at(v); return wide * (0.42 + 0.58 * step(0, 0.6, w)) * (near ? (v > 0.99 ? 0.44 : 1) : Math.sqrt(Math.max(0, 1 - Math.max(0, (w - 0.74) / 0.266) ** 2))) } }),
    { part: 'ray', net: near ? [1, 2] : [2, 6], colour: (_, v) => { const c = blend(IVORY, [0.86, 0.66, 0.7], step(0.72, 1, v) * blush); return [c[0] * tone, c[1] * tone, c[2] * tone] }, thin: 0.85, as: (u, v) => [u, v + 2 * i] })
  }
}
/** The same from far away: a dozen, each a wedge with a cap, two triangles: nothing at its foot, broad at its end and round there, so that the whole of it is round, with narrow gaps in its rim. Broadest at two thirds and then a point, they had been a star with seven corners; all in one, a pancake (2027-01-01). */
function wedges(p: Plant, inner: number, outer: number, seed: number): void {
  const many = 12, roll = dice(seed)
  for (let i = 0; i < many; i++) {
    const a = ((i + 0.3 * (roll() - 0.5)) / many) * TAU, [c, s] = [Math.cos(a), Math.sin(a)], r = outer * (0.94 + 0.12 * roll()), wide = ((Math.PI * outer) / many) * 0.89, up = outer * (0.1 + 0.16 * roll())
    // (Its foot, its two shoulders, the middle of its end.)
    p.sheet((u, v) => { const [out, side] = u < 0 ? (v ? [0.84, -1] : [0, 0]) : v ? [1, 0] : [0.84, 1], x = inner + (r - inner) * out; return [c * x - s * side * wide, up * out, s * x + c * side * wide] }, { part: 'ray', net: [1, 1], colour: () => IVORY, thin: 0.85, faces: () => [-0.2 * c, 1, -0.2 * s], as: (u, v) => [u, v + 6 * i] })
  }
}
/** How far out the rim of a petal is, `u` across it (-1 to 1): one round line from its foot on one side to its foot on the other. */
const rounded = (u: number): number => Math.max(0, 1 - Math.abs(u) ** 2.9) ** 0.42
/** The columns of its net: closer together towards its two sides, where the rim comes down. */
const sideways = (i: number): number => Math.sin((i * Math.PI) / 2)
/**
 * A petal of a buttercup: as broad as it is long, narrow at its foot and round as a coin from there, and hollow as a hand. Five of them stand so far apart that one sees between them, each of its own length, width and steepness: as five equal pieces of one bowl they had been a yellow chip on a wire (two art directors, 2027-01-02). `opens` is how far
 * round the bowl it goes to its rim (radians; the more the more of it stands upright), `half` how far round the stalk to each side, and `nth` which of its flower it is: by that the painter gives it a tilt of its own in every plant.
 */
function fan(p: Plant, turn: number, size: number, net: readonly [number, number], { half, opens, seed, nth, colour, thin = 0.9, from = [0, 0, 0], at = 2 }: {
  half: number; opens: number; seed: number; nth: number; colour: (u: number, v: number) => RGB; thin?: number; from?: P3; at?: number
}): void {
  const roll = dice(seed), [a, b, c, d] = [roll() * TAU, roll() * TAU, roll() - 0.5, roll() - 0.5], long = size * (1 + 0.2 * c), steep = opens * (1 + 0.3 * d), notch = 0.05 + 0.08 * roll(), aside = 0.16 * (roll() - 0.5)
  p.sheet((i, v) => {
    const u = sideways(i), w = endwards(v, 1.45), rim = rounded(u) * (1 - notch * Math.exp(-(((u - aside) / 0.24) ** 2)) + 0.03 * Math.sin(u * 6 + a)), s = 0.05 + 0.95 * w * rim, t = steep * s
    // (Out along its bowl and up it, and the last of its rim a little out again; its two sides curl in, each by its own.)
    const way = turn + aside * s + u * half * (0.42 + 0.58 * step(0, 0.6, w)), back = step(0.72, 1, s), out = long * ((Math.sin(t) / steep) * 1.12 + 0.05 * back), up = long * (((1 - Math.cos(t)) / steep) * 1.12 - 0.035 * back + 0.07 * u * u * s * (1 + Math.sin(b)) + 0.03 * s * s * Math.sin(u * 4.1 + b))
    return [from[0] + Math.cos(way) * out, from[1] + up, from[2] + Math.sin(way) * out]
  }, { part: 'gloss', net, colour, thin, at, hangs: from[1], as: (u, v) => [u, v + 2 * nth] })
}
/**
 * A petal of silk, for a poppy: all of its rim is one round line, out from its foot on one side and back to it on the other, in soft waves, for it has lain crumpled in its bud. `half` is how far round it goes to each side (radians), `cup` how steep its bowl is, `turns` how far its rim goes out again. With corners between rim and sides it had been a red handkerchief, from below above all (two art directors, 2027-01-01).
 */
function silk(p: Plant, turn: number, size: number, net: readonly [number, number], { half, cup, turns, ruffled, seed, colour }: { half: number; cup: number; turns: number; ruffled: number; seed: number; colour: (u: number, v: number) => RGB }): void {
  const roll = dice(seed), [a, b, c, d] = [roll() * TAU, roll() * TAU, roll() - 0.5, roll() * TAU]
  p.sheet((i, v) => {
    const u = sideways(i), calm = 1 - u ** 4, w = endwards(v, 1.45), rim = rounded(u) * (1 + ruffled * calm * (0.8 * Math.sin(u * 3.9 + b) + 0.45 * Math.sin(u * 8.3 + a) + 0.16 * Math.sin(u * 16 + d))), s = 0.05 + 0.95 * w * rim
    const wave = ruffled * 1.1 * s ** 3 * (0.3 + 0.7 * calm) * (Math.sin(u * 5.3 + a + s) + 0.55 * Math.sin(u * 10.7 + b) + 0.34 * Math.sin(u * 17 + d)), way = turn + u * half * (0.42 + 0.58 * step(0, 0.6, w)) + 0.05 * Math.sin(s * 5 + a), out = size * (s * (1 - 0.16 * cup * s * s) + 0.35 * wave)
    return [Math.cos(way) * out, size * (cup * (1 + 0.25 * c) * s ** 1.7 - turns * s ** 6 + wave) - 0.03, Math.sin(way) * out]
  }, { part: 'silk', net, colour, thin: 0.95 })
}
/** The green cup under a head. */
function cup(p: Plant, near: Near, r: number, deep: number, colour: RGB = LEAF, open = 1): void {
  if (near === 2) return
  p.sheet((u, v) => { const k = Math.sin((v * Math.PI) / 2) ** open; return [Math.cos(u * Math.PI) * r * k, -deep * (1 - v), Math.sin(u * Math.PI) * r * k] }, { part: 'leaf', net: [near ? 6 : 12, near ? 1 : 2], colour: (_, v) => blend(colour, DEEP, 0.5 - 0.5 * v), thin: 0.3 })
  // Its small leaves lie along the petals.
  if (near === 0) for (let i = 0; i < 13; i++) { const a = i * 0.4833; spike(p, [Math.cos(a) * r * 0.8, -0.012, Math.sin(a) * r * 0.8], [Math.cos(a) * 0.93, 0.36, Math.sin(a) * 0.93], r * 0.75, r * 0.17, () => blend(colour, PALE, 0.35), { part: 'leaf', thin: 0.35 }) }
}
/** Points on a ball or a dome that are nowhere crowded. */
const spread = (n: number, from = 0, to = 1): P3[] => Array.from({ length: n }, (_, i) => {
  const y = mix(1 - 2 * from, 1 - 2 * to, (i + 0.5) / n), r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996
  return [Math.cos(a) * r, y, Math.sin(a) * r]
})
/** A small thing that points outwards along `d`: a floret, a seed. */
function spike(p: Plant, from: P3, d: P3, long: number, wide: number, colour: (u: number, v: number) => RGB, how: { part?: 'petal' | 'leaf' | 'hair' | 'seed'; at?: number; along?: number; thin?: number; blunt?: boolean; round?: boolean; hangs?: number } = {}): void {
  const s: P3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [-d[2], 0, d[0]], l = Math.hypot(...s) || 1
  p.sheet((u, v) => {
    const w = wide * (how.round ? [0.45, 0.85, 1, 0.4][Math.round(v * 3)]! : how.blunt ? mix(0.5, 1, v) : Math.sin(Math.PI * mix(0.2, 1, v))) * u
    return [from[0] + d[0] * long * v + (s[0] / l) * w, from[1] + d[1] * long * v + (s[1] / l) * w, from[2] + d[2] * long * v + (s[2] / l) * w]
  }, { part: how.part ?? 'petal', net: [1, how.along ?? 2], colour, at: how.at ?? 2, thin: how.thin ?? 0.7, hangs: how.hangs })
}

/** A grain: it has a belly, a little nearer to its thread than to its tip. Cut out of one triangle each, an ear of them was confetti (two art directors, 2027-01-01). */
function grain(p: Plant, plain: boolean, from: P3, d: P3, long: number, wide: number, colour: (u: number, v: number) => RGB, at: number, hangs = 0): void {
  const l = Math.hypot(d[0], d[2]) || 1, s = [-d[2] / l, d[0] / l] as const, rows = plain ? [0, 0.42, 1] : [0, 0.24, 0.62, 1], belly = plain ? [0, 1, 0] : [0, 0.94, 0.9, 0]
  p.sheet((u, v) => { const n = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(n)), k = mix(rows[i]!, rows[i + 1]!, n - i) * long, w = mix(belly[i]!, belly[i + 1]!, n - i) * wide * u; return [from[0] + d[0] * k + s[0] * w, from[1] + d[1] * k, from[2] + d[2] * k + s[1] * w] }, {
    // (It is round: to its sides it looks sideways.)
    part: 'hair', net: [1, rows.length - 1], colour, at, thin: 0.5, hangs, faces: (u) => [s[0] * u * 0.85 + d[0] * 0.5, 0.5, s[1] * u * 0.85 + d[2] * 0.5] })
}
/** A thread from the stalk at `at`, that goes out and up, and bends over under what hangs at its end: where it is after v. */
const thread = (a: number, out: number, up: number, drop: number) => (v: number): P3 => [Math.cos(a) * out * v, up * v - drop * v * v, Math.sin(a) * out * v]
function spun(p: Plant, near: Near, at: number, way: (v: number) => P3, r: number, colour: RGB, pieces: number): void {
  const e = way(1), l = Math.hypot(e[0], e[2]) || 1
  p.sheet((u, v) => { const q = way(v); return [q[0] - (e[2] / l) * u * r, q[1], q[2] + (e[0] / l) * u * r] }, { part: 'hair', net: [1, pieces], colour, at, thin: 0.35, hangs: (v) => Math.max(0.001, way(v)[1]) })
}
const WHITE: RGB = [0.84, 0.84, 0.81], IVORY: RGB = [0.87, 0.84, 0.76], YOLK: RGB = [0.86, 0.6, 0.06], BUTTER: RGB = [0.93, 0.8, 0.17], THREAD: RGB = [0.56, 0.54, 0.35], HUSK: RGB = [0.76, 0.69, 0.52], UNRIPE: RGB = [0.62, 0.62, 0.42]

/** How broad a leaf of clover is, `v` of its way out, of its length: from a wedge it swells to two round shoulders. */
const heart = (v: number): number => 0.62 * Math.sin(Math.PI * Math.min(0.5, 0.05 + v * 0.7)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.62) / 0.39) ** 2))
/**
 * Clover leaves: three hearts with a pale arrow on them, on a stalk. Each is a shallow cup with its rim bent down at the end, and one of the three hangs twenty degrees lower than the others: folded along a straight rib and cut out of a handful of triangles they had been punched out of card (two art directors, 2027-01-02). The arrow is
 * the shader's. All three nets have the notch, and the same hearts.
 */
function trefoil(p: Plant, near: Near, at: number, from: P3, r: number, turn: number, tilt = 0.12): void {
  const low = Math.floor(Math.abs(turn) * 2.7) % 3
  for (let i = 0; i < 3; i++) {
    const own = tilt + [-0.3, 0.3, 0.14][(i + low) % 3]!, a = turn + (i / 3) * TAU + 0.16 * Math.sin(turn * 7 + i * 2.1), long = r * (1 + 0.1 * Math.sin(turn * 5 + i * 1.7)), [c, s] = [Math.cos(a), Math.sin(a)]
    p.sheet((u, k) => {
      const e = near === 2 ? [0, 0.6, 1][Math.round(k * 2)]! : endwards(k, 1.4), v = e * (1 - 0.2 * (1 - Math.abs(u)) ** 1.6 * step(0.5, 1, e)), w = long * (near === 2 ? [0.07, 0.62, 0.4][Math.round(k * 2)]! : heart(e)) * u
      const out = long * v * (1 - 0.1 * v), up = long * (own * v + 0.3 * v - 0.5 * v * v + 0.3 * heart(e) * (1 - Math.cos(u * 1.9)))
      return [from[0] + c * out - s * w, from[1] + up, from[2] + s * out + c * w]
    }, {
      part: 'leaf', net: ([[6, 7], [4, 4], [2, 2]] as const)[near], colour: (u, v) => blend(blend([0.33, 0.48, 0.16], [0.42, 0.56, 0.2], v), [0.52, 0.64, 0.4], near === 2 ? 0.12 : Math.max(0.5 * Math.max(0, 1 - Math.abs(v - 0.62 + Math.abs(u) * 0.22) * 6), 0.3 * Math.max(0, 1 - 3 * Math.abs(u)))), at, /* (It glows as the turf round it does: darker than that it had been dark scraps over the grass against the sun.) */ thin: 1 })
  }
}

/** How a bell hangs, and how far it is open: metres from its shoulder to the ends of its lips; so many radians its mouth is raised from straight down; how wide its throat is and how long its lips are, each of its length; so many radians they roll back. */
interface Bell { long: number; looks: number; wide: number; lip: number; curl: number; seed: number }
/**
 * A bell at the end of a branch, grown out to the side `a`: a round shoulder, a waist, a round throat, and five thin lips that roll back from there. Cut out of one net with a toothed hem it had been a lampshade, and a field of them one lampshade a hundred times (two art directors, 2027-01-01).
 */
function bell(p: Plant, near: Near, at: number, to: P3, a: number, { long, looks, wide, lip, curl, seed }: Bell, soon = false): void {
  const roll = dice(seed), own = Array.from({ length: 5 }, () => [0.82 + 0.36 * roll(), (roll() - 0.5) * 0.3, 0.9 + 0.2 * roll()] as const), [cl, sl] = [Math.cos(looks), Math.sin(looks)], [ca, sa] = [Math.cos(a), Math.sin(a)], body = 1 - lip
  /** Out of its own measure, across its axis and down along that: it is tipped out to the side it has grown to. */
  const set = (x: number, z: number, down: number): P3 => { const out = x * cl + down * sl; return [to[0] + ca * out - sa * z, to[1] + x * sl - down * cl, to[2] + sa * out + ca * z] }
  /** How far its wall stands from its axis, so much of the way down to its throat, and with the five folds that run down it into its lips. */
  const wall = (t: number, b: number): number => long * wide * (0.62 * Math.sin((Math.min(1, t * 2.3) * Math.PI) / 2) ** 0.62 + 0.1 * t - 0.07 * Math.sin(Math.PI * step(0.35, 1, t)) + 0.28 * t ** 3.2) * (1 + 0.045 * Math.cos(b * 5) * step(0.1, 0.6, t))
  const tint = (v: number): RGB => blend([0.48, 0.44, 0.62], [0.425, 0.37, 0.6], step(0, 0.45, v)), LIP: RGB = [0.6, 0.52, 0.77], how = { part: 'bell', at, thin: 0.85, hangs: to[1] } as const
  // (From afar its lips are the scallops of its mouth, and lighter: so it still has a mouth there. Near by its wall ends a little behind where they begin, or the sky looks through between the two as a white thread.)
  const rows = [[0, 0.06, 0.2, 0.46, 0.78, 1.05], [0, 0.1, 0.45, 1.05], [0, 0.22, 0.8, 1]][near]!
  p.sheet((u, v) => {
    const n = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(n)), t = mix(rows[i]!, rows[i + 1]!, n - i), b = u * Math.PI, out = near === 2 ? step(0.8, 1, t) : 0, mid = 0.5 + 0.5 * Math.cos(b * 5), r = wall(t, b) * (1 + out * (0.1 + 0.16 * curl * 0.5 * mid))
    return set(Math.cos(b) * r, Math.sin(b) * r, long * (body * t ** 1.08 + out * lip * (0.15 + 0.5 * mid)))
  }, { ...how, net: [[20, 10, soon ? 5 : 10][near]!, rows.length - 1], colour: (_, v) => (near === 2 && v === 1 ? LIP : tint(v * body)), as: (u, v) => [u, near === 2 ? v : v * body] })
  // Each lip begins where the wall ends, thins out to a soft point, and rolls back from there in an arc, a little to one side; its edges less than its middle, so it is hollow. No two are as long.
  if (near < 2) for (let k = 0; k < 5; k++) {
    const [much, aside, far] = own[k]!, b0 = (k / 5) * TAU, l = long * lip * 1.3 * far, c = curl * much, SETS = 0.32, along = (v: number): number => (near ? v : 1 - (1 - v) ** 1.35), half = Math.PI / 5
    p.sheet((u, v) => {
      const e = along(v), w = Math.sqrt(Math.max(0, 1 - e ** 2.3)) * (1 - 0.16 * e), b = b0 + u * half * w + aside * 0.2 * e * e, turns = c * e * (1 - 0.12 * u * u), r = wall(1, b0 + u * half) + 0.9 * (l / c) * (Math.cos(SETS) - Math.cos(SETS + turns))
      return set(Math.cos(b) * r, Math.sin(b) * r, long * body + (l / c) * (Math.sin(SETS + turns) - Math.sin(SETS)))
    }, { ...how, net: near ? [2, 4] : [4, 6], colour: (u, v) => blend(tint(1), LIP, Math.max(step(0.45, 1, Math.abs(u)) * step(0, 0.4, v), step(0.55, 1, along(v)))), as: (u, v) => [(b0 + u * half) / Math.PI, body + (1 - body) * v] })
  }
}
/** A gentian's trumpet: how large it is, and of that how long its tube, which ends after so much of its length. The painter shuts it again by these (draw/alp/bloom.ts). */
export const TRUMPET = { size: 0.6, long: 0.84, mouth: 0.56 } as const
/** `soon`: for a weaker machine, whose second net is drawn from nearer by, and has to be as plain as it was. */
const HEADS: Record<Flower, (p: Plant, near: Near, soon?: boolean) => void> = {
  daisy(p, near, soon) {
    stalk(p, near, 0.015, [0.42, 0.5, 0.24], [0.5, 0.48, 0.3])
    cup(p, near, 0.082, 0.055)
    if (near === 2) wedges(p, 0.06, 0.3, 3)
    else if (near && soon) ring(p, near, [18, 11, 8][near]!, 0.07, 0.3, [0.04, 0.062, 0.115][near]!, { lift: 0.28, droop: 0.26, colour: (_, v) => blend(IVORY, [0.86, 0.7, 0.75], step(0.8, 1, v) * 0.35), seed: 3, blunt: 0.72 })
    else rays(p, near, 34, 0.07, 0.235, 0.033, 3)
    dome(p, near, 0.105, 0.075, (v) => blend(YOLK, [0.8, 0.66, 0.1], v))
    // (From across the path the turf hides most of them.)
    if (near < 2) for (let i = 0; i < (near ? 2 : 5); i++) leaf(p, near, 0, i * (near ? 2.6 : 1.26) + 0.4, 0.62, 0.13, { spoon: 1, rise: 0.4, hang: 0.34 })
  },
  // Its stalk, its bald middle and its leaves. Its parachutes are things of their own (draw/alp/fluff.ts): near by, and as a haze round a dark heart from afar. `soon`: for a weaker machine, and for its shadow, it is a pale ball with a ragged rim there.
  clock(p, near, soon) {
    stalk(p, near, 0.034, [0.52, 0.5, 0.32], [0.56, 0.52, 0.36])
    // (Near by one sees its seeds one by one; from across the path on they are a dark heart.)
    const heart = near === 1 || (near === 2 && !soon)
    dome(p, near, heart ? 0.1 : 0.075, heart ? 0.09 : 0.07, () => (heart ? [0.36, 0.3, 0.2] : [0.78, 0.74, 0.6]))
    if (near === 2 && soon) {
      p.sheet((u, v) => { const t = (v - 0.5) * Math.PI; return [Math.cos(u * Math.PI) * 0.25 * Math.cos(t), 0.03 + 0.25 * Math.sin(t), -Math.sin(u * Math.PI) * 0.25 * Math.cos(t)] }, { part: 'petal', net: [7, 4], colour: () => [0.58, 0.56, 0.51], thin: 0.5 })
      for (const [x, y, z] of spread(22)) spike(p, [x * 0.2, 0.03 + y * 0.2, z * 0.2], [x, y, z], 0.13 + 0.05 * ((x * 7.3 + 9) % 1), 0.06, (_, v) => blend([0.56, 0.54, 0.5], [0.74, 0.74, 0.72], v), { part: 'petal', along: 1, thin: 0.8, blunt: true })
    }
    cup(p, near, 0.075, 0.07, [0.5, 0.5, 0.32])
    if (near < 2) {
      for (let i = 0; i < 8; i++) spike(p, [Math.cos(i * 0.785) * 0.06, -0.03, Math.sin(i * 0.785) * 0.06], [Math.cos(i * 0.785) * 0.45, -0.89, Math.sin(i * 0.785) * 0.45], 0.2, 0.022, () => [0.46, 0.5, 0.26], { part: 'hair', thin: 0.4 })
      for (let i = 0; i < 4; i++) leaf(p, near, 0, i * 1.6 + 0.9, 1.3 + (i % 3) * 0.28, 0.21, { rise: 0.5, hang: 0.5, teeth: near ? 0 : 0.6, colour: [0.34, 0.51, 0.18] })
    }
  },
  buttercup(p, near, soon) {
    stalk(p, near, 0.02, STALK, STALK, 1, 0.75, soon ? 1 : BOWS)
    const GOLD: RGB = [0.9, 0.67, 0.16], LEMON: RGB = [0.98, 0.85, 0.32]
    /** `opens`: how far round its bowl a petal goes, `half` how far round the stalk: the steeper and broader the less it is open. */
    const flower = (at: P3, r: number, seed: number, t: number, opens: number, half: number): void => {
      // Five petals, no two alike, and as if somebody had varnished them.
      for (let i = 0; i < 5; i++) fan(p, ((i + 0.14 * Math.sin(i * 2.4 + seed)) / 5) * TAU + seed, r, [t > 1 ? [16, 5] : [12, 4], soon ? [4, 2] : t > 1 ? [8, 3] : [6, 2], soon || t < 2 ? [4, 1] : [4, 2]][near] as [number, number], { half, opens: opens * (i % 2 ? 1.1 : 1), seed: seed * 7 + i, nth: i, colour: (_, v) => blend(GOLD, LEMON, Math.min(1, v * 1.2)), thin: 0.75, from: at, at: t })
      if (near < 2) {
        for (const [x, y, z] of spread(near ? 5 : 18, 0, 0.42)) spike(p, [at[0] + x * 0.02, at[1] + 0.02, at[2] + z * 0.02], [x * 0.75, 0.35 + y * 0.6, z * 0.75], r * 0.42, 0.012, (_, v) => blend([0.66, 0.66, 0.16], [0.88, 0.68, 0.1], v), { part: 'hair', thin: 0.5, blunt: true, along: 1, at: t, hangs: at[1] })
        const q = new Plant()
        dome(q, near === 0 ? 1 : 2, r * 0.16, r * 0.2, () => [0.55, 0.62, 0.16])
        for (let i = 0; i < q.data.length; i += CORNER) { q.data[i]! += at[0]; q.data[i + 1]! += at[1]; q.data[i + 2]! += at[2]; q.data[i + 3] = t; q.data[i + 7]! += at[1] / (HANGS * 2) }
        p.data.push(...q.data)
        // And under it five green ones that held it, and hang now.
        if (!near) for (let i = 0; i < 5; i++) spike(p, [at[0], at[1] - 0.012, at[2]], [Math.cos(i * 1.257 + seed + 0.6) * 0.93, -0.22 - 0.3 * (i % 2), Math.sin(i * 1.257 + seed + 0.6) * 0.93], r * 0.5, r * 0.11, (_, v) => blend([0.42, 0.5, 0.2], [0.6, 0.6, 0.24], v), { part: 'leaf', thin: 0.5, at: t, hangs: at[1] })
      }
    }
    flower([0, 0, 0], 0.3, 5, 2, 1.15, 0.88)
    // Beside it one that has half opened, and a bud, no larger than a pea and still in its green ones. Also from afar: of one head on each stalk a field of them was chips on wires.
    if (near < 2 || !soon) for (const [t, a, h, bud] of [[0.52, 0.8, 1.2, false], [0.66, 3.4, 0.62, true]] as const) {
      const to: P3 = [Math.cos(a) * 0.55, h, Math.sin(a) * 0.55]
      branch(p, near, t, to, near === 2 ? 0.02 : 0.015, STALK, bud ? 0.05 : -0.06)
      if (bud && near === 2) spike(p, to, [0, 1, 0], 0.25, 0.115, (_, v) => blend([0.47, 0.54, 0.22], [0.86, 0.74, 0.2], v), { at: t, hangs: h, thin: 0.35 })
      else if (bud) {
        const r = 0.115
        p.sheet((u, v) => { const b = u * Math.PI, k = Math.sin(Math.PI * mix(0.06, 0.97, v)) ** 0.8 * (1 + 0.07 * Math.cos(b * 5 + v * 3)); return [to[0] + Math.cos(b) * r * k, to[1] + r * 2.1 * v, to[2] + Math.sin(b) * r * k] }, { part: 'petal', net: near ? [6, 4] : [15, 7], colour: (u, v) => blend([0.47, 0.54, 0.22], [0.9, 0.76, 0.2], step(0.42, 0.72, v + 0.1 * Math.cos(u * Math.PI * 5))), at: t, thin: 0.35, hangs: to[1] })
      } else flower(to, 0.235, 6 + a, t, 1.75, 0.9)
      // Where it branches off sits a leaf cut into three narrow ones.
      if (near < 2) for (let i = 0; i < 3; i++) leaf(p, near, t, a + 1.9 + (i - 1) * 0.62, 0.66 - Math.abs(i - 1) * 0.16, 0.05, { rise: 0.62, hang: 0.5 })
    }
    if (near < 2) for (let k = 0; k < 3; k++) for (let i = 0; i < (near ? 1 : 5); i++) leaf(p, 1, 0.1 + 0.05 * k, k * 1.7 + (i - 2) * (near ? 0 : 0.34), 1.15 - Math.abs(i - 2) * (near ? 0 : 0.13), near ? 0.3 : 0.085, { rise: 0.75, hang: 0.45 })
  },
  bellflower(p, near, soon) {
    // (Its stalk is paler than the turf: as dark as that, and seen from above, it had been bells without stems.)
    stalk(p, near, [0.019, 0.028, 0.038][near]!, [0.45, 0.55, 0.27], [0.5, 0.56, 0.36], 1, 0.75, BOWS)
    // Four of them, no two alike: one hangs and looks a little outwards, one looks at whoever comes, a young one is narrow and its lips still close over its mouth, and one has been open for long. Also from afar, each in its place: when two of them came only as he came, they popped out of the clouds.
    for (const [at, to, a, it] of [
      [1, [0.12, 0.05, 0], 0, { long: 0.46, looks: 0.42, wide: 0.44, lip: 0.34, curl: 1.9, seed: 3 }], [0.87, [-0.17, 0.12, 0.15], 2.4, { long: 0.41, looks: 1.1, wide: 0.52, lip: 0.38, curl: 1.5, seed: 8 }],
      [0.76, [0.02, 0.12, -0.25], 4.7, { long: 0.42, looks: 0.2, wide: 0.31, lip: 0.36, curl: -1.25, seed: 15 }], [0.64, [0.25, 0.12, 0.12], 0.5, { long: 0.38, looks: 0.75, wide: 0.47, lip: 0.4, curl: 2.5, seed: 21 }],
    ] as const) {
      branch(p, near, at, to, [0.019, 0.026, 0.032][near]!, [0.46, 0.53, 0.31], -0.05)
      // (The dark within is the painter's: draw/alp/bloom.ts.)
      bell(p, near, at, to, a, it, soon)
      if (near === 0) {
        // Its tongue, with three curls at the end, and the green star on its shoulder.
        const { long, looks } = it, down: P3 = [Math.cos(a) * Math.sin(looks), -Math.cos(looks), Math.sin(a) * Math.sin(looks)], tip: P3 = [to[0] + down[0] * long * 0.72, to[1] + down[1] * long * 0.72, to[2] + down[2] * long * 0.72]
        for (const b of [0, 1.571]) p.sheet((u, v) => [to[0] + down[0] * long * 0.72 * v + Math.cos(b) * u * 0.011, to[1] + down[1] * long * 0.72 * v, to[2] + down[2] * long * 0.72 * v + Math.sin(b) * u * 0.011], { part: 'hair', net: [1, 1], colour: () => [0.78, 0.76, 0.6], at, hangs: to[1] })
        for (let i = 0; i < 3; i++) spike(p, tip, [Math.cos(i * 2.094) * 0.8, -0.55, Math.sin(i * 2.094) * 0.8], long * 0.13, 0.014, () => [0.84, 0.82, 0.66], { part: 'hair', at, blunt: true, hangs: to[1] })
        for (let i = 0; i < 5; i++) spike(p, [to[0], to[1] + 0.012, to[2]], [Math.cos(i * 1.257) * 0.86, -0.26, Math.sin(i * 1.257) * 0.86], long * 0.46, 0.018, () => [0.34, 0.45, 0.2], { part: 'leaf', at, thin: 0.4, along: 3, hangs: to[1] })
      }
    }
    if (near < 2) {
      // And three that are still shut, and stand, each smaller than the one below it: five folds wrapped round one another.
      for (const [t, a, k] of [[0.97, 3.6, 0.72], [0.82, 1.3, 0.9], [0.7, 2.9, 1.12]] as const) {
        const to: P3 = [Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17]
        branch(p, 1, t, to, 0.01, [0.42, 0.48, 0.3])
        p.sheet((u, v) => { const b = u * Math.PI, r = 0.058 * k * Math.sin(Math.PI * mix(0.1, 0.97, v) ** 0.8) * (1 + (near ? 0 : 0.13) * Math.cos(b * 5 + v * 4)); return [to[0] + Math.cos(a) * 0.08 * v + Math.cos(b) * r, to[1] + 0.27 * k * v, to[2] + Math.sin(a) * 0.08 * v + Math.sin(b) * r] }, { part: 'petal', net: near ? [5, 3] : [10, 5], colour: (_, v) => blend([0.36, 0.44, 0.27], [0.34, 0.28, 0.5], step(0.05, 0.5, v)), at: t, thin: 0.3, hangs: to[1] })
      }
      for (let i = 0; i < 6; i++) leaf(p, near, 0.08 + i * 0.09, i * 2.4, 0.62 - i * 0.05, 0.045, { rise: 0.7, hang: 0.4 })
    }
  },
  poppy(p, near) {
    // As thick as it is on a real one, a fifteenth of the flower, and lighter and redder than the grass it stands in: thin and green it was not to be seen there, and two red heads hung in the air (an art director, 2027-01-02).
    stalk(p, near, [0.036, 0.046, 0.055][near]!, near ? [0.28, 0.36, 0.17] : [0.5, 0.54, 0.3], near ? undefined : [0.56, 0.5, 0.3])
    // Nearly black at its heart, then the red of an ox's blood, and vermilion only out at the rim.
    const red = (u: number, v: number): RGB => blend(blend([0.15, 0.035, 0.06], [0.56, 0.115, 0.09], step(0.1, 0.26, v + 0.03 * Math.sin(u * 9))), [0.76, 0.26, 0.15], step(0.25, 1, v) * (1 - Math.abs(u) * 0.35))
    // Two broad petals outside and two within that stand steeper, each a third of the way round and more, so that they overlap round its heart.
    for (let k = 0; k < 4; k++) { const inner = k > 1; silk(p, k * Math.PI + (inner ? 1.72 : 0.1), 0.66 * (inner ? 0.95 : 1.05), [[44, 6], [18, 4], [8, 2]][near] as [number, number], { half: inner ? 1.2 : 1.4, cup: inner ? 0.78 : 0.5, turns: inner ? 0.06 : 0.15, ruffled: [0.08, 0.06, 0][near]!, seed: 91 + k, colour: red }) }
    if (near < 2) {
      // What they sit on: the end of the stalk grown broad. (Without it one saw the flat foot of the urn from below.)
      p.sheet((u, v) => { const r = mix(0.02, 0.07, v ** 2.2); return [Math.cos(u * Math.PI) * r, -0.1 + 0.085 * v, Math.sin(u * Math.PI) * r] }, { part: 'stalk', net: [near ? 6 : 12, near ? 2 : 5], colour: (_, v) => blend([0.4, 0.49, 0.25], [0.3, 0.36, 0.2], v), at: 2, thin: 0.2, hangs: 0.001 })
      // The urn in its middle, and its lid with the rays on it.
      p.sheet((u, v) => { const r = 0.085 * Math.sin(Math.PI * mix(0.16, 0.62, v)) * (v > 0.95 ? 1.12 : 1); return [Math.cos(u * Math.PI) * r, 0.17 * v - 0.02, -Math.sin(u * Math.PI) * r] }, { part: 'stalk', net: [near ? 6 : 10, near ? 2 : 4], colour: (_, v) => blend([0.36, 0.44, 0.22], [0.46, 0.52, 0.3], v), at: 2, thin: 0.15, hangs: 0.001 })
      p.sheet((u, v) => [Math.cos(u * Math.PI) * 0.088 * (1 - v), 0.152 + 0.022 * v, -Math.sin(u * Math.PI) * 0.088 * (1 - v)], { part: 'stalk', net: [near ? 6 : 16, 1], colour: (u) => (Math.round((u + 1) * 8) % 2 ? [0.2, 0.15, 0.16] : [0.5, 0.52, 0.34]), at: 2, thin: 0.1, hangs: 0.001 })
      const n = near ? 9 : 30
      for (let i = 0; i < n; i++) { const a = i * 2.39996, k = 0.62 + 0.38 * ((i * 0.618) % 1), d: P3 = [Math.cos(a) * 0.76, 0.56, Math.sin(a) * 0.76]; spike(p, [Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05], d, 0.2 * k, 0.007, () => [0.17, 0.08, 0.13], { part: 'hair', blunt: true, along: 1, thin: 0.1 }); if (!near) spike(p, [Math.cos(a) * 0.05 + d[0] * 0.18 * k, 0.02 + d[1] * 0.18 * k, Math.sin(a) * 0.05 + d[2] * 0.18 * k], d, 0.05, 0.02, () => [0.12, 0.09, 0.14], { part: 'hair', round: true, along: 3, thin: 0.1 }) }
      // A bud that still hangs its head, and hairs that catch the light.
      const neck = arched(1.5, 1.45, near ? 3.4 : 3.6), last = neck(1)
      p.sheet((u, v) => { const [out, up] = neck(v), r = 0.02 * (near ? u : 1), c = near ? [0, 1] : [Math.cos(u * Math.PI), Math.sin(u * Math.PI)]; return [out * 0.93 - 0.37 * r * c[1]! + c[0]! * r, up, out * 0.37 + 0.93 * r * c[1]!] }, { part: 'leaf', net: near ? [1, 4] : [3, 9], colour: [0.42, 0.5, 0.26], at: 0.45, thin: 0.3, hangs: (v) => Math.max(0, neck(v)[1]) })
      p.sheet((u, v) => { const r = 0.12 * Math.sin(Math.PI * mix(0.06, 0.96, v)); return [last[0] * 0.93 + Math.cos(u * Math.PI) * r, last[1] + 0.03 - 0.34 * v, last[0] * 0.37 + Math.sin(u * Math.PI) * r] }, { part: 'leaf', net: [near ? 5 : 10, near ? 3 : 6], colour: [0.32, 0.44, 0.22], at: 0.45, thin: 0.2, hangs: Math.max(0, last[1]) })
      if (near === 0) for (let i = 0; i < 40; i++) { const a = i * 2.39996; spike(p, [0, 0, 0], [Math.cos(a) * 0.98, 0.15, Math.sin(a) * 0.98], 0.1, 0.004, () => [0.66, 0.62, 0.42], { part: 'hair', at: 0.15 + 0.84 * (i / 40), along: 1 }) }
      for (let i = 0; i < 5; i++) for (const side of near ? [0] : [-1, 0, 1]) leaf(p, near, 0.06 + i * 0.09, i * 2.3 + side * 0.5, (1.35 - i * 0.12) * (side ? 0.62 : 1), near ? 0.17 : 0.09, { rise: 0.75, hang: 0.55, colour: [0.32, 0.46, 0.2] })
    }
  },
  // A trumpet on a stalk one sees over the turf, with two pairs of small leaves on it: a green sleeve holds its lowest fifth, from there it widens all the way to its mouth, and there five lobes bend back, no two alike, two of them over their neighbours. On its own short stalk down in the grass it hung in the air, a cone with straight flutes (two art directors, 2027-01-02).
  // How old each is, whether it is still shut, nods away or is over, is the painter's (`AGES`, draw/alp/bloom.ts), by the dice of its plant and in all three nets.
  gentian(p, near) {
    // (Its joints lie closer together towards its head, where one that nods has bent over: of three even pieces it had had a knee.)
    const thick = [0.021, 0.021, 0.03][near]!, joint = (v: number): number => 1 - (1 - v) ** 1.6, round = (u: number): P3 => [Math.cos(u * Math.PI), 0, Math.sin(u * Math.PI)]
    p.sheet((u, v) => { const [x, , z] = near ? [u, 0, 0] : round(u); return [x * thick * (1 + 0.1 * v), 0, z * thick] }, { part: 'stalk', net: near ? [1, near === 1 ? 7 : 4] : [6, 9], colour: (_, v) => blend([0.3, 0.42, 0.17], [0.38, 0.42, 0.24], v), at: joint, thin: 0.35, faces: near ? () => [0, 0, 0] : round })
    if (near < 2) for (const [at, a] of [[0.36, 0.5], [0.68, 2.1]] as const) for (const k of [0, 1]) leaf(p, near, at + k * 0.012, a + k * Math.PI, 0.34, 0.085, { rise: 0.8, hang: 0.55, fold: 0.3, spoon: 0.4, colour: [0.28, 0.42, 0.15] })
    for (let i = 0; i < [5, 3, 2][near]!; i++) leaf(p, near, 0.02, i * 2.4 + 0.4, 0.44 + 0.08 * (i % 2), 0.11, { rise: 0.24, hang: 0.1, fold: 0.3, spoon: 0.4, colour: [0.25, 0.39, 0.14] })
    const { size, long, mouth } = TRUMPET
    /** Of each lobe: how long it is, how far it bends back, how far it is turned to one side, and how far it lies over its neighbours. */
    const own = [[1.04, 1, 0.1, 0], [0.8, 1.5, -0.2, 0.05], [1.2, 0.6, 0.06, -0.01], [0.92, 1.3, 0.22, 0.055], [1.1, 0.85, -0.08, 0.01]] as const
    /** How far its wall stands from its middle, so much of the way up to its mouth. */
    const wall = (t: number): number => 0.078 + 0.108 * step(0.02, 0.62, t) ** 0.9 + 0.022 * step(0.8, 1, t)
    const f = (u: number, v: number): P3 => {
      // `s`: 0 in the middle of a lobe, 1 between two of them, and below 0 on its one side.
      const w = u * 2.5 + 5, n = Math.round(w), q = (w - n) * 2, s = Math.abs(q), [much, curls, aside, over] = own[n % 5]!, tube = Math.min(1, v / mouth), open = Math.max(0, (v - mouth) / (1 - mouth))
      const pleat = 1 - 0.13 * s ** 2.4 * step(0.25, 0.8, tube) * (1 - open)
      // Out of the mouth each lobe goes up and out and a little back in one arc, as broad as a thumb nail and with a short point; between two of them stands a small tooth.
      const reach = 0.43 * much * (Math.max(0, 1 - s ** 2) ** 0.6 + 0.12 * Math.max(0, 1 - s * 4)) + 0.07 * Math.max(0, 1 - ((1 - s) / 0.3) ** 2), bend = 0.95 + 0.42 * curls + 0.3 * s, t = open * bend, r = wall(tube) * pleat + (reach * (Math.cos(0.55) - Math.cos(0.55 + t))) / bend, y = long * tube - 0.1 + (reach * (Math.sin(0.55 + t) - Math.sin(0.55))) / bend + (0.05 * s * s + over * (1 - s ** 4)) * open
      const a = (n / 2.5) * Math.PI + (q / 5) * Math.PI * (1 + 0.24 * open * (1 - s ** 3)) + aside * open * (1 - s * s)
      return [Math.cos(a) * r * size, y * size, Math.sin(a) * r * size]
    }
    // From afar one sees its lit lobes: with the dark of its tube in it a slope of them was a flock of birds.
    // (The throat, its specks, the stripes outside and the light on its edge are the painter's: draw/alp/bloom.ts.)
    p.sheet(f, { part: 'trumpet', net: [[60, 30, 20][near]!, [13, 5, 3][near]!], colour: (_, v) => near === 2 ? (v < 0.2 ? [0.3, 0.42, 0.2] : blend([0.15, 0.21, 0.49], [0.27, 0.4, 0.77], v)) : blend([0.135, 0.185, 0.45], [0.2, 0.31, 0.68], step(0.3, 0.72, v)), thin: 0.42 })
    // The calyx: a green sleeve round its lowest fifth, shut at the bottom right where the stalk comes in (a head that leans had shown an open pipe beside it), and five teeth on it that stand off a little.
    const rows = [-0.085, -0.058, 0.06, 0.2]
    if (near < 2) p.sheet((u, v) => {
      const b = u * Math.PI, tooth = Math.max(0, Math.cos(b * 2.5) ** 2 * 1.4 - 0.4), n = v * (rows.length - 1), k = Math.min(rows.length - 2, Math.floor(n)), last = k === rows.length - 2 ? n - k : 0, y = mix(rows[k]!, rows[k + 1]!, (n - k) * (last ? tooth : 1))
      const r = mix(0.016, wall(Math.max(0, (y / size + 0.1) / long)) * size + 0.014 + 0.026 * last * tooth, step(rows[0]!, rows[1]!, y))
      return [Math.cos(b) * r, y, Math.sin(b) * r]
    }, { part: 'leaf', net: [near ? 10 : 30, 3], colour: (_, v) => blend([0.33, 0.45, 0.2], [0.29, 0.34, 0.2], v), thin: 0.25 })
  },
  // White felt, and in the middle of the star a few small yellow heads.
  edelweiss(p, near) {
    const felt: RGB = [0.8, 0.82, 0.76]
    stalk(p, near, 0.028, [0.52, 0.58, 0.46], [0.62, 0.66, 0.56])
    for (let i = 0; i < (near === 2 ? 2 : 6); i++) leaf(p, near, 0.03 + 0.12 * i, i * 2.4, 0.42 - 0.03 * i, 0.055, { rise: 0.5, hang: 0.2, fold: 0.3, colour: [0.52, 0.6, 0.44] })
    ring(p, near, 6, 0.07, 0.52, 0.12, { lift: 0.06, droop: 0.1, blunt: 0.4, tip: 0.35, fold: 0.16, colour: (_: number, v: number) => blend([0.72, 0.76, 0.62], felt, step(0, 0.4, v)) })
    ring(p, near, 6, 0.06, 0.36, 0.1, { lift: 0.1, droop: 0.05, y: 0.03, turn: 0.52, blunt: 0.4, tip: 0.35, fold: 0.16, colour: () => felt })
    if (near < 2) for (let i = 0; i < 6; i++) {
      const [x, z] = i ? [Math.cos(i * 1.257) * 0.105, Math.sin(i * 1.257) * 0.105] : [0, 0], q = i ? 0.05 : 0.07
      p.sheet((u, v) => { const t = u * Math.PI, a = v * 1.5; return [x + Math.cos(t) * Math.cos(a) * q, 0.06 + Math.sin(a) * q * 1.2, z + Math.sin(t) * Math.cos(a) * q] }, { part: 'heart', net: near ? [4, 1] : [8, 3], colour: (_, v) => blend([0.66, 0.66, 0.5], [0.76, 0.64, 0.2], v), thin: 0.1 })
    }
  },
}

/** Grasses in ear, and what grows in the turf. */
export const OTHERS = ['panicle', 'timothy', 'quaking', 'straw', 'sorrel', 'oxeye', 'trefoil', 'forgetmenot', 'wisp', 'tuft'] as const
export type Other = (typeof OTHERS)[number]
/** An ear sits along the upper end of its stalk, and that is bent: from afar, too, the stalk needs as many pieces as that takes. As one straight line from root to tip it ran past its own head, and the head of a timothy lay across it as a cut blade that hovers (an art director, 2027-01-01). */
const BOWS = 3
const EARS: Record<Other, (p: Plant, near: Near, soon?: boolean) => void> = {
  // Meadow grass: whorls of threads, and at the ends of them one to three grains that bend them down.
  panicle(p, near, soon) {
    stalk(p, near, 0.02, [0.46, 0.54, 0.24], [0.6, 0.57, 0.36], 1, 0.18, BOWS)
    const roll = dice(41), levels = soon && near ? 6 - near * 2 : [8, 5, 3][near]!, many = [4, soon ? 2 : 3, soon ? 1 : 2][near]!
    for (let k = 0; k < levels; k++) {
      const t = 0.72 + 0.27 * (k / levels), out = 0.66 * (1 - k / (levels + 1))
      for (let i = 0; i < many; i++) {
        const a = k * 2.1 + ((i + 0.5 * roll()) / many) * TAU, far = out * (0.75 + 0.5 * roll()), way = thread(a, far, far * (0.95 + 0.4 * roll()), far * 0.85), ripe = roll()
        spun(p, near, t, way, [0.005, 0.006, 0.012][near]!, THREAD, [5, 2, 1][near]!)
        for (let j = 0; j < (near === 2 ? 1 + (i + k) % 2 : 1 + Math.floor(3 * roll())); j++) {
          const v = 1 - 0.27 * j, q = way(v), b = a + (j % 2 ? 1 : -1) * (0.5 + roll())
          grain(p, near === 2, q, [Math.cos(b) * 0.36, -0.9, Math.sin(b) * 0.36], [0.14, 0.145, 0.2][near]! * (0.85 + 0.3 * roll()), [0.02, 0.021, 0.028][near]!, (_, w) => blend(blend(UNRIPE, HUSK, ripe), [0.66, 0.55, 0.4], 0.5 * w), t, Math.max(0.001, q[1]))
        }
      }
    }
    if (near < 2) leaf(p, near, 0.35, 1, 1.9, 0.05, { rise: 0.9, hang: 0.7 }), leaf(p, near, 0.55, 3.9, 1.5, 0.045, { rise: 0.9, hang: 0.7 })
  },
  // A bottle brush, with a haze of bristles.
  timothy(p, near) {
    stalk(p, near, 0.026, [0.42, 0.54, 0.24], [0.48, 0.54, 0.28], 1, 0.75, BOWS)
    p.sheet((u, v) => { const r = (near === 2 ? 0.08 : 0.042) * Math.sin(Math.PI * mix(0.08, 0.985, v)) ** 0.5; return [Math.cos(u * Math.PI) * r, 0.95 * v, Math.sin(u * Math.PI) * r] }, { part: near ? 'hair' : 'seed', net: [near ? 4 : 7, near ? 2 : 7], colour: (_, v) => blend([0.5, 0.54, 0.3], [0.6, 0.55, 0.38], v), thin: 0.25, at: 0.86 })
    // (Bristles all over it, no two as long: with a few on a smooth core it was a ribbed rod, a stranger, 2027-01-02.)
    const many = near ? 46 : 90
    if (near < 2) for (let i = 0; i < many; i++) { const v = i / many, a = i * 2.39996; spike(p, [Math.cos(a) * 0.034, 0.02 + 0.94 * v, Math.sin(a) * 0.034], [Math.cos(a) * 0.8, 0.62, Math.sin(a) * 0.8], (near ? 0.115 : 0.085) * (0.75 + 0.5 * ((i * 0.618) % 1)), near ? 0.013 : 0.007, () => [0.66, 0.6, 0.42], { part: 'hair', at: 0.86, along: 1 }) }
    if (near < 2) leaf(p, near, 0.4, 2, 2, 0.055, { rise: 0.95, hang: 0.7 }), leaf(p, near, 0.62, 5, 1.4, 0.05, { rise: 0.9, hang: 0.7 })
  },
  // Quaking grass: small hearts on threads, that never hang still.
  quaking(p, near, soon) {
    stalk(p, near, 0.017, [0.46, 0.52, 0.24], [0.5, 0.42, 0.28], 1, 0.2, BOWS)
    const roll = dice(77), hearts = [16, 10, soon ? 4 : 8][near]!
    for (let k = 0; k < hearts; k++) {
      const t = 0.7 + 0.29 * (k / hearts), a = k * 2.39996, out = 0.62 * (1.05 - (t - 0.7) * 2.6), to: P3 = [Math.cos(a) * out, out * 0.55, Math.sin(a) * out]
      if (near < 2) branch(p, 1, t, to, 0.006, [0.5, 0.42, 0.28], -0.06)
      if (near === 2) { spun(p, near, t, thread(a, out, out * 0.75, out * 0.2), 0.01, THREAD, 1); grain(p, true, to, [Math.cos(a) * 0.3, -0.93, Math.sin(a) * 0.3], 0.19, 0.048, () => blend(UNRIPE, HUSK, roll()), t, to[1]); continue }
      const w = near ? 0.062 : 0.06, b = roll() * 3, long = near ? 0.18 : 0.17
      const colour = (u: number, v: number): RGB => blend(blend([0.5, 0.52, 0.27], [0.55, 0.42, 0.3], v), [0.68, 0.64, 0.4], near ? 0.35 * Math.abs(u) : 0.25 + 0.25 * Math.cos(v * 25))
      const swells = (v: number): number => Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.84)) ** 0.8
      // From close by each is a small cone of scales, and no paper coin.
      if (near === 0 || (near === 1 && !soon)) p.sheet((u, v) => { const h = w * (near ? 0.8 : 1) * swells(v) * (1 + (near ? 0 : 0.1) * Math.cos(v * 25)), a = u * Math.PI, [x, z] = [Math.cos(a) * h, Math.sin(a) * h * 0.55]; return [to[0] + Math.cos(b) * x - Math.sin(b) * z, to[1] - long * v, to[2] + Math.sin(b) * x + Math.cos(b) * z] }, { part: 'seed', net: near ? [3, 3] : [6, 5], colour, at: t, thin: 0.6, hangs: to[1] })
      else p.sheet((u, v) => { const h = swells(v); return [to[0] + Math.cos(b) * u * w * h, to[1] - long * v, to[2] + Math.sin(b) * u * w * h] }, { part: 'petal', net: [1, 3], colour, at: t, thin: 0.9, hangs: to[1] })
    }
  },
  // Of last year: bleached, and bent over by its own head, in one long bow. Broken over, it had a knee in every picture of the tunnel.
  straw(p, near) {
    const dry: RGB = [0.7, 0.6, 0.38], from = 0.5, bow = arched(2.5, 1.5, 2.35)
    stalk(p, near, 0.022, [0.6, 0.5, 0.32], dry, from)
    const up = (v: number): number => Math.max(0, bow(v)[1])
    p.sheet((u, v) => { const [out, high] = bow(v), r = 0.018 * (1 - 0.5 * v); return near ? [out, high, u * r] : [out + Math.cos(u * Math.PI) * r, high, Math.sin(u * Math.PI) * r] }, { part: 'stalk', net: [near ? 1 : 3, near === 2 ? 3 : near ? 5 : 9], colour: dry, at: from, thin: 0.3, hangs: (v) => Math.max(0.001, up(v)) })
    if (near < 2) for (let i = 0; i < 11; i++) { const v = 0.56 + 0.042 * i, [out, high] = bow(v); spike(p, [out, high, 0], [0.4, -0.62, i % 2 ? 0.5 : -0.5], 0.17, 0.018, () => dry, { part: 'hair', at: from, along: 2, hangs: up(v) }) }
    if (near < 2) leaf(p, near, 0.3, 2, 1.5, 0.04, { rise: 0.4, hang: 0.9, colour: dry })
  },
  // Whorls of seeds round every joint of a red stalk, each with three wings like a beech nut and on a thread of its own: against the sun it is a lit ember in the green. (As coins they had been hexagons of cardboard: two art directors, 2027-01-01.)
  sorrel(p, near) {
    stalk(p, near, 0.024, [0.42, 0.48, 0.22], [0.5, 0.3, 0.2], 1, 0.3, BOWS)
    // From afar it is a haze round a thin core.
    if (near === 2) p.sheet((u, v) => { const r = 0.05 * Math.sin(Math.PI * mix(0.08, 0.96, v)) ** 0.7 * (1.1 - 0.5 * v) * (1 + 0.25 * Math.sin(v * 31 + u * 4)); return [Math.cos(u * Math.PI) * r, 0, Math.sin(u * Math.PI) * r] }, { part: 'seed', net: [3, 2], at: (v) => 0.6 + 0.4 * v, colour: (_, v) => blend([0.42, 0.27, 0.17], [0.52, 0.29, 0.21], v), thin: 0.6, faces: (u) => [Math.cos(u * Math.PI), 0, Math.sin(u * Math.PI)] })
    const roll = dice(23), levels = [15, 10, 8][near]!, SIZES = [0.03, 0.037, 0.045, 0.053, 0.06], RUSTY: RGB = [0.5, 0.235, 0.18], GREENISH: RGB = [0.5, 0.42, 0.22]
    for (let k = 0; k < levels; k++) {
      // Below the joints are far apart, towards the tip they close up, and there is less round each.
      const v = k / levels, t = 0.6 + 0.4 * v ** 0.85, many = near === 2 ? 2 : Math.round((near ? 3 : 5) * (1.15 - 0.5 * v)), reach = (near === 2 ? 0.1 : 0.16) * (1.1 - 0.75 * v)
      for (let i = 0; i < many; i++) {
        const a = k * 2.1 + ((i + 0.6 * roll()) / many) * TAU, d = reach * (0.45 + 0.75 * roll()), up = 0.12 + 0.1 * roll(), r = SIZES[Math.floor(5 * roll())]! * [1, 1.4, 1.75][near]! * (1.1 - 0.35 * v), turn = roll() * TAU, o: P3 = [Math.cos(a) * d, up - 0.3 * d, Math.sin(a) * d], c = blend(blend(RUSTY, GREENISH, 0.8 * roll() ** 3), [0.62, 0.32, 0.22], 0.5 * roll())
        if (!near) p.sheet((u, w) => [Math.cos(a) * d * w - Math.sin(a) * u * 0.004, 1.05 * up * Math.sin(w * 2.1) - 0.3 * d * w * w, Math.sin(a) * d * w + Math.cos(a) * u * 0.004], { part: 'stalk', net: [1, 3], colour: [0.5, 0.3, 0.2], at: t, thin: 0.3, hangs: 0.01 })
        // Each wing is half a heart, round at its shoulder, and all of them meet in a point below.
        for (let w = 0; w < (near === 2 ? 2 : 3); w++) {
          const b = turn + (w * TAU) / (near === 2 ? 2 : 3), [x, z] = [Math.cos(b), Math.sin(b)]
          p.sheet((u, h) => { const q = ((u + 1) / 2) * Math.sin(Math.PI * Math.min(1, h ** 0.72)) ** 0.8 * r, s = 0.15 * q * (u + 1); return [o[0] + x * q - z * s, o[1] - 2 * r * (h - 0.25), o[2] + z * q + x * s] }, { part: 'petal', net: [1, [4, 4, 3][near]!], colour: (u, h) => { const e = 0.72 + 0.2 * (u + 1); return [c[0] * e, c[1] * e * (1 + 0.1 * h), c[2] * e] }, at: t, thin: 0.95, hangs: Math.max(0.001, o[1]) })
        }
      }
    }
    if (near < 2) for (let i = 0; i < 4; i++) leaf(p, near, 0.05 + 0.12 * i, i * 2.2, 1.7 - 0.3 * i, 0.16 - 0.03 * i, { rise: 0.85, hang: 0.5, colour: [0.33, 0.45, 0.18] })
  },
  // The daisy of those who have not been mown: on a long stalk, and larger.
  oxeye(p, near, soon) {
    stalk(p, near, 0.02, [0.4, 0.5, 0.24], [0.46, 0.5, 0.28])
    cup(p, near, 0.12, 0.07)
    if (near === 2) wedges(p, 0.1, 0.5, 9)
    else if (!soon) rays(p, near, 26, 0.11, 0.39, 0.056, 9, 0.5)
    else ring(p, near, [21, 13, 9][near]!, 0.11, 0.5, [0.055, 0.085, 0.15][near]!, { lift: 0.1, droop: 0.22, colour: (_, v) => blend([0.78, 0.79, 0.72], WHITE, v), seed: 9, blunt: 0.74 })
    dome(p, near, 0.155, 0.075, (v) => blend(YOLK, [0.8, 0.66, 0.1], v))
    if (near < 2) for (let i = 0; i < 6; i++) leaf(p, near, 0.06 + 0.11 * i, i * 2.4, 0.95 - 0.1 * i, 0.07, { rise: 0.75, hang: 0.4, teeth: near ? 0 : 0.5 })
  },
  // White clover's leaves, a handful here and there in the turf: as a sheet over it they had been a dark stain.
  trefoil(p, near) {
    const roll = dice(5)
    for (let i = 0; i < [5, 3, 2][near]!; i++) {
      const a = i * 1.4 + roll(), r = 0.1 + 0.32 * roll(), y = 0.36 + 0.34 * roll(), to: P3 = [Math.cos(a) * r, y, Math.sin(a) * r]
      if (near < 2) branch(p, near, 0, to, 0.008, [0.38, 0.47, 0.22])
      trefoil(p, near, 0, to, 0.1 + 0.05 * roll(), roll() * TAU, 0.7 * roll() - 0.15)
    }
  },
  // As small as his nose: five round petals of a blue one only sees when one looks, and a yellow eye, over a mat of leaves. No two are as large, each looks a way of its own, and one in five is still shut and pink. (Four petals of it had been blue crosses, one shape a hundred times: an art director, 2027-01-01.)
  forgetmenot(p, near, soon) {
    const roll = dice(19), many = [9, 6, 3][near]!
    for (let i = 0; i < many; i++) {
      const a = i * 2.39996, r = 0.42 * Math.sqrt((i + 0.4) / many), y = 0.44 + 0.2 * roll(), to: P3 = [Math.cos(a) * r, y, Math.sin(a) * r], turn = roll() * TAU, size = 0.066 * (0.72 + 0.5 * roll())
      // Level, they had been blue tiles over the grass.
      const leans = [Math.cos(turn * 3) * 0.75, Math.sin(turn * 3) * 0.75] as const, on = (out: number, b: number, up: number): P3 => { const [x, z] = [Math.cos(b) * out, Math.sin(b) * out]; return [to[0] + x, to[1] + up + x * leans[0] + z * leans[1], to[2] + z] }
      if (near < 2) branch(p, 1, 0, to, 0.006, [0.36, 0.46, 0.22])
      if (near < 2 && i % 5 === 3) spike(p, to, [leans[0] * 0.4, 0.85, leans[1] * 0.4], 0.06, 0.02, (_, v) => blend([0.4, 0.46, 0.3], [0.66, 0.5, 0.6], v), { at: 0, along: near ? 2 : 3, thin: 0.4 })
      // (From afar too it has five round petals: of five points a blue tile was left.)
      else if (near === 2) p.sheet((u, v) => on(size * v * (soon ? 1 : 1.16 - 0.42 * Math.abs(Math.sin(u * 2.5 * Math.PI))), turn + u * Math.PI, 0.02 * v), { part: 'petal', net: [soon ? 5 : 10, 1], colour: (_, v) => (v ? [0.42, 0.49, 0.69] : [0.78, 0.7, 0.34]), at: 0, thin: 0.5 })
      else {
        for (let k = 0; k < 5; k++) {
          const own = size * (0.9 + 0.2 * roll())
          p.sheet((u, v) => { const w = near ? (v === 0.5 ? 0.66 : v) : endwards(v, 1.5), out = own * w * Math.sqrt(1 - 0.5 * u * u * w); return on(out, turn + k * 1.2566 + u * (near && soon ? 0.47 : 0.62 * mix(0.4, 1, step(0, 0.55, w)) * (w > 0.99 ? 0.7 : 1)), 0.3 * out - 2.2 * out * out) }, {
            part: 'petal', net: near ? (soon ? [1, 1] : [2, 2]) : [2, 5], colour: (u, v) => blend(near ? [0.55, 0.6, 0.72] : [0.8, 0.81, 0.82], blend([0.42, 0.49, 0.7], [0.36, 0.43, 0.66], near ? 0 : Math.abs(u)), step(near ? 0 : 0.14, near ? 1 : 0.4, v)), at: 0, thin: 0.5 })
        }
        // Its eye: a small yellow ring, a hair above them.
        if (!soon || !near) p.sheet((u, v) => on(size * 0.24 * (1 - v), turn + u * Math.PI, size * (0.1 + 0.1 * v)), { part: 'stalk', net: [near ? 4 : 8, 1], colour: (_, v) => (near ? [0.78, 0.64, 0.16] : blend([0.84, 0.68, 0.14], [0.5, 0.4, 0.1], v)), at: 0, thin: 0.1 })
      }
      if (near < 2) for (const s of [0, 1]) p.sheet(outward({ turn: turn + 0.6 + s * Math.PI, from: [to[0] * 0.9, y * 0.55, to[2] * 0.9], fold: 0.3, along: (v) => [0.17 * v, 0.06 * v], wide: (v) => 0.06 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v)) }), { part: 'leaf', net: [1, near ? 1 : 3], colour: [0.29, 0.43, 0.17], at: 0, thin: 0.4 })
    }
  },
  // The smallest of the grasses in ear, a hand above the others and so thin that one sees through it.
  wisp(p, near, soon) {
    const roll = dice(31)
    for (let i = 0; i < [4, 3, 2][near]!; i++) {
      const a = i * 2.2 + 0.7, h = 0.72 + 0.3 * roll(), to: P3 = [Math.cos(a) * 0.26, h, Math.sin(a) * 0.26]
      branch(p, 1, 0, to, near === 2 ? 0.01 : 0.009, [0.5, 0.52, 0.28], 0.06)
      for (let k = 0; k < [9, 6, soon ? 2 : 4][near]!; k++) {
        const v = 0.66 + 0.34 * (k / [9, 6, soon ? 2 : 4][near]!), b = k * 2.39996, out = 0.12 * (1.15 - v) * 2
        spike(p, [to[0] * v + Math.cos(b) * out, to[1] * v + 0.05, to[2] * v + Math.sin(b) * out], [Math.cos(b) * 0.5, 0.75, Math.sin(b) * 0.5], [0.06, 0.07, soon ? 0.2 : 0.11][near]!, [0.011, 0.011, soon ? 0.04 : 0.014][near]!, (_, q) => blend([0.56, 0.54, 0.32], [0.64, 0.57, 0.38], q), { part: 'hair', at: 0, along: near && soon ? 1 : 2, thin: 0.9 })
      }
    }
  },
  // Here a cow has been, last year: for that the grass is darker, and broader in the blade.
  tuft(p, near) {
    const roll = dice(53)
    for (let i = 0; i < [20, 13, 6][near]!; i++) leaf(p, near, 0, i * 2.39996 + roll(), 0.72 + 0.3 * roll(), (near === 2 ? 0.06 : 0.026) * (0.8 + 0.5 * roll()), { rise: 0.72 + 0.25 * roll(), hang: 0.3 + 0.35 * roll(), colour: i % 7 === 3 ? [0.58, 0.5, 0.28] : blend([0.24, 0.4, 0.13], [0.31, 0.47, 0.16], roll()) })
  },
}

/** How a kind stands: metres from one to the next where it is densest, how high it is (from, to), how much of the wind it takes, where its head looks (up, to the sun, any way), and how large its head is where it stands far off. */
export interface Kind { id: Flower | Other; /** `soon`: for a weaker machine, where its plainest net is drawn from near by already. */ draw: (p: Plant, near: Near, soon?: boolean) => void; apart: number; tall: readonly [number, number]; limp: number; looks: readonly [up: number, sun: number, any: number]; /** Its finer nets are drawn from so many times as far: it is large, or its last one would be there before he is, whom the lens has eight metres away (`reach`, draw/alp/meadow.ts). */ fine?: number; /** In groups of a few, far from each other, and not all over. */ groups?: true; /** Some of its heads are half open, and a few all but shut: what is farther from its middle than so many metres folds up by so many radians at the most. */ folds?: readonly [from: number, most: number]; /** Some are still buds, one nods away, one is over (`AGES`, draw/alp/bloom.ts). */ ages?: true; /** From so many times as far as the others it is gone, and only the colour of its field is left: it is small and dark. */ gone?: number; /** From so many times as far there is none, and till then as many as of the others. */ ends?: number }
const kind = (id: Flower, apart: number, tall: readonly [number, number], limp: number, looks: Kind['looks']): Kind => ({ id, draw: HEADS[id], apart, tall, limp, looks })
const other = (id: Other, apart: number, tall: readonly [number, number], limp: number): Kind => ({ id, draw: EARS[id], apart, tall, limp, looks: [1, 0, 0.2] })
export const KINDS: readonly Kind[] = [
  { ...kind('daisy', 0.62, [1.2, 1.9], 0.5, [1, 0.75, 0.5]), folds: [0.11, 1] }, kind('clock', 1.9, [2.3, 3.5], 0.22, [1, 0, 0.2]), { ...kind('buttercup', 0.9, [2.5, 4.4], 1, [1, 0.45, 0.95]), fine: 1, folds: [0.05, 0.75] }, { ...kind('bellflower', 0.92, [2.2, 4.8], 0.9, [1, 0, 0.1]), fine: 1.25 },
  { ...kind('poppy', 1.5, [3.3, 7], 1.1, [1, 0.7, 0.6]), fine: 1.6, folds: [0.1, 0.5] }, { ...kind('gentian', 0.5, [0.78, 1.22], 0.3, [1, 0.3, 1.1]), fine: 0.84, gone: 0.3, ages: true }, kind('edelweiss', 0.95, [1.1, 1.8], 0.35, [1, 0.5, 0.4]),
]
/** Up to thirty wheels all of them are there; then one after the other is gone, and the stand's own tips are its outline. */
const HAZE = 0.8
export const EARED: readonly Kind[] = [{ ...other('panicle', 0.72, [5, 9], 1.2), ends: HAZE }, { ...other('timothy', 1.35, [4.6, 7.8], 0.9), ends: HAZE }, { ...other('quaking', 1.5, [3, 5], 1.2), ends: HAZE }, { ...other('straw', 3, [4, 7], 0.8), ends: HAZE }, { ...other('sorrel', 1.3, [5.5, 8.5], 0.9), groups: true, ends: HAZE }, { ...other('oxeye', 1.15, [5, 7.6], 1), looks: [1, 0.8, 0.5], groups: true, folds: [0.16, 0.95] }, { ...other('trefoil', 0.5, [1, 1], 0), groups: true, gone: 0.6 }, { ...other('forgetmenot', 1.8, [1, 1], 0), groups: true, fine: 2.2, gone: 0.45 }, { ...other('wisp', 1.5, [1, 1], 0), fine: 2, gone: 0.6 }, other('tuft', 1.9, [1, 1], 0)]
