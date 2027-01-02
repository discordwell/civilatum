import { blend, CORNER, dice, mix, step, type Plant } from '../../flora/leafage'
import { cross, M, named, stick, unit, type Kind, type Near, type P3, type RGB } from './strips'

// A fir, and all of them on the alp are this one (sown.ts says where each bough of it goes): its boughs, what is left of those that have died, and the young ones. What makes it a fir from near by is that nothing of it is a comb: a bough goes out,
// sinks and lifts its tip; to both sides of it go twigs, at no even spaces, in three layers, each turned against the next; along each twig sit its shoots, a long one and a short one; and from it hang some more. All of it is real corners: there is no
// air in them, and no program has to ask whether there is something (draw/alp/grove/index.ts, `whole`). Only from near by the needles are cut out of the rim of a shoot.

/** A metre of it is a metre of a bough of thirty. Its foot is at the trunk, it goes along x. */
export const LONG = 30
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const toward = (...all: readonly (readonly [P3, number])[]): P3 => unit(all.reduce<P3>((s, [v, k]) => add(s, v, k), [0, 0, 0]))
const DOWN: P3 = [0, -1, 0]

/** Needles in the depth of a crown, in the light, and those of this spring. */
const DEEP: RGB = [0.1, 0.14, 0.095], GREEN: RGB = [0.17, 0.245, 0.115], FRESH: RGB = [0.33, 0.43, 0.17], TWIG: RGB = [0.27, 0.19, 0.13]
type Lit = readonly [foot: number, end: number]
const needles = (p: Plant, n: P3, [foot, end]: Lit, flex: number, own: number, part: number, long: number) => {
  const k = 0.84 + 0.32 * own, sign = part === M.shoot ? 0.5 + 2 * Math.floor(own * 15.99) : 0, up: P3 = n[1] < 0 ? [-n[0], -n[1], -n[2]] : n
  /** `look`: how far it turns away from the upper side, and to where. */
  return (q: P3, look: P3, by: number, u: number, v: number): void => { const c = blend(blend(DEEP, GREEN, Math.min(1, mix(foot, end, v))), FRESH, v * v * end * mix(0.25, 0.85, own)); p.data.push(...q, flex, ...unit(add(up, look, by)), part, c[0] * k, c[1] * k, c[2] * k, long, u, v + sign) }
}
/**
 * A shoot from near by, with as many needles round it as it has: a strip, and the painter cuts them out of its rim, and its end with them (draw/alp/grove/cut.ts). `to` is where it goes, `side` which way it is broad; its two sides look away from each other, or it were a strip of paper.
 */
const finger = (p: Plant, o: P3, to: P3, side: P3, long: number, wide: number, lit: Lit, flex: number, own: number): void => {
  const put = needles(p, cross(side, to), lit, flex, own, M.shoot, long)
  for (const [e, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]] as const) put(add(add(add(o, to, v * long), DOWN, 0.07 * v * v * long), side, e * wide), side, 0.75 * e, e, v)
}
/**
 * The same from across the path: its needles in bunches, forwards and out to both sides, no two as long, and one at its end. So its rim is ragged for an eye that no longer sees a single needle. (As one smooth piece with a point it had been a leaf, and a bough of them a garland of ivy: two art directors, 2027-01-02.)
 */
const tufts = (p: Plant, o: P3, to: P3, side: P3, long: number, wide: number, lit: Lit, flex: number, own: number, n = long > 1.7 ? 3 : long > 1 ? 2 : 1): void => {
  const put = needles(p, cross(side, to), lit, flex, own, M.needle, long), on = (v: number, e = 0): P3 => add(add(add(o, to, v * long), DOWN, 0.07 * v * v * long), side, e * wide)
  // A thin core from its foot to its end, and from that the tufts, long and swept forwards: short and broad they were the teeth of a leaf of holly.
  put(on(0, -0.3), side, -0.3, -0.3, 0.1); put(on(0, 0.3), side, 0.3, 0.3, 0.1); put(on(1.06), to, 0.4, 0, 1)
  for (let i = 0; i < n * 2; i++) {
    const e = i % 2 ? 1 : -1, die = (own * (17.3 + i * 5.1)) % 1, v = (i * 0.5 + 0.35 * die) / (n + 0.6), far = (1 - 0.45 * v) * (0.72 + 0.56 * die)
    put(on(v, -0.24 * e), side, -0.34 * e, -0.34 * e, v); put(on(Math.min(0.97, v + 1.1 / (n + 0.6)), 0.06 * e), side, 0, 0, Math.min(1, v + 0.3)); put(on(Math.min(1.04, v + (1.45 + 0.5 * die) / (n + 0.6)), e * far), side, 0.8 * e, e, Math.min(1, v + 0.4))
  }
}
/** What is so far off that one sees no end of it: one triangle, broad where it begins. */
const spike = (p: Plant, o: P3, to: P3, side: P3, long: number, wide: number, lit: Lit, flex: number, own: number): void => {
  const put = needles(p, cross(side, to), lit, flex, own, M.needle, long)
  for (const e of [-1, 1]) put(add(o, side, e * wide), side, 0.7 * e, e, 0)
  put(add(add(o, to, long), DOWN, 0.08 * long), to, 0.4, 0, 1)
}
/** How a twig is made, by how near one is: metres from one pair of shoots to the next, half of how broad each is, and how long at the most. */
const TWIGS = [{ apart: 0.64, wide: 0.25, most: 2.3 }, { apart: 1.1, wide: 0.48, most: 3 }] as const
/** `size`: of all its shoots. `lit`: how much light there is at its foot and at its end. `hangs`: so many sprays hang from it. */
interface Twig { long: number; size: number; lit: Lit; flex: number; hangs?: number; dice: () => number; near: 0 | 1 }
/** A twig with its shoots: from `o` along `to`, `up` the side that lies on top. It is a fan: the farther out the shorter they are, all of them forwards, and each close beside the next. */
const twig = (p: Plant, o: P3, to: P3, up: P3, { long, size, lit: [from, till], flex, hangs = 0, dice: d, near }: Twig): void => {
  const { apart, wide, most } = TWIGS[near], across = unit(cross(up, to)), sags = mix(0.08, 0.22, d()), at = (t: number): P3 => add(add(o, to, t * long), DOWN, sags * t * t * long), half = wide * size
  const light = (t: number): number => mix(from, till, t), shoot = near ? tufts : finger
  if (!near) stick(p, [o, at(0.45), at(0.95)], (v) => 0.075 * Math.min(1, 0.4 + long / 9) * (1 - 0.75 * v), TWIG, M.bark, () => flex, 3)
  // The spaces differ by two fifths, and of each pair one is longer than the other.
  for (let t = (apart * (0.4 + 0.5 * d()) * size) / long, big = d() > 0.5 ? 1 : -1; t < 0.95; t += (apart * size * mix(0.5, 1.5, d())) / long, big = d() > 0.35 ? -big : big) for (const e of [-1, 1]) {
    const l = Math.min(most * size, 0.48 * (1 - t) * long + 0.6 * size) * (e === big ? 1.12 : 0.7) * mix(0.72, 1.18, d()), way = toward([to, 0.8], [across, e * mix(0.45, 0.85, d())], [up, 0.6 * (d() - 0.45)], [DOWN, 0.06])
    shoot(p, at(t), way, toward([unit(cross(up, way)), 1], [up, 1.1 * (d() - 0.5)]), l, half, [light(t), Math.min(1, light(t) + 0.35)], flex, d())
  }
  // Its own end goes on. From farther off it is one shoot from end to end.
  const own = near ? 0.06 : 0.8
  shoot(p, at(own), toward([to, 1], [DOWN, near ? sags * 0.9 : 2 * sags]), toward([across, 1], [up, 0.4 * (d() - 0.5)]), near ? long * 0.97 : 0.2 * long + 0.7 * size, half * (near ? 0.8 : 1), [light(own), till], flex, 0.5 + 0.5 * d())
  // (From one that hangs itself nothing hangs.)
  for (let k = to[1] < -0.45 ? hangs : 0; k < hangs; k++) {
    const a = d() * 6.28, side: P3 = [Math.cos(a), 0, Math.sin(a)], q = at(0.12 + (0.66 * (k + d())) / hangs), way = toward([DOWN, 1], [to, 0.35 * d()], [across, 0.4 * (d() - 0.5)]), l = size * mix(1.4, 3.6, d()), lit: Lit = [0.35 * light(0.5), 0.75 * light(0.7)]
    shoot(p, q, way, side, l, half * 0.9, lit, flex, d())
    if (!near) for (const e of [-1, 1]) shoot(p, add(q, way, l * mix(0.2, 0.6, d())), toward([way, 1], [side, 0.5 * e]), side, l * mix(0.25, 0.45, d()), half * 0.8, lit, flex, d())
  }
}
/** The line of its stem, from the trunk out: it sinks, and lifts its tip again. */
const stem = (v: number): P3 => [LONG * v * (1 - 0.06 * v), -LONG * (0.3 * v - 0.235 * v ** 3), 1.2 * Math.sin(v * 5)]
const TURN = (20 * Math.PI) / 180
/**
 * A bough from so far off that a twig is one ragged spray, and what hangs from it another one or two: so many twigs, each of so many pairs of tufts. (A roof over the stem with a row of strands below it had been a comb, and a tree of them against the sky a saw: two art directors, 2027-01-02.)
 */
const sprayed = (p: Plant, many: number, tufted: number, broader: number, hanging: number): void => {
  const pieces = many > 12 ? 4 : 2
  stick(p, Array.from({ length: pieces + 1 }, (_, i) => stem(i / pieces)), (v) => 0.42 * (1 - 0.9 * v), [0.25, 0.19, 0.14], M.bark, (v) => v, 3)
  twigs(many, (o, to, up, long, v, lit, d, i, aside) => {
    tufts(p, o, to, toward([unit(cross(up, to)), 1], [up, 0.9 * (d() - 0.5)]), long, (0.165 * long + 0.46) * broader, lit, v, d(), tufted)
    for (let k = i % 2; k < hanging; k++) {
      const a = d() * 6.28, far = mix(0.1, 0.75, d())
      tufts(p, add(add(o, to, far * long), DOWN, 0.1 * far * far * long), toward([DOWN, 1], [to, 0.35 * d()], [aside, 0.3 * (d() - 0.5)]), [Math.cos(a), 0, Math.sin(a)], mix(2, 5.4, d() ** 1.4) * mix(1, 0.7, v), 0.52 * broader, [0.3 * lit[0], 0.7 * lit[1]], v, d(), tufted - 1)
    }
  })
  tufts(p, stem(0.8), toward([[1, 0.16, 0], 1]), [0, 0, 1], LONG * 0.22, 1.3 * broader, [0.7, 1], 1, 0.4, tufted)
}
/** Where the twigs of a bough are, `many` of them: from where, which way, which side of it lies on top, how long it is, how far out on the bough, in what light; its dice, the how manieth it is, and to which side it goes. */
function twigs(many: number, each: (o: P3, to: P3, up: P3, long: number, v: number, lit: Lit, dice: () => number, nth: number, aside: P3) => void): void {
  for (let i = 0; i < many; i++) {
    const d = dice(211 + i * 7), v = 0.09 + (0.87 * (i + 0.5 + 0.8 * (d() - 0.5))) / many, e = i % 2 ? 1 : -1, o = stem(v), fore = unit(add(stem(Math.min(1, v + 0.03)), stem(v - 0.03), -1)), roll = ((i % 3) - 1) * TURN + 0.25 * (d() - 0.5)
    // (Its broadest place lies before its middle, as that of a hand does; and no two twigs are of one length.)
    const long = LONG * mix(0.36, 0.1, v) * step(-0.16, 0.2, v) * mix(0.68, 1.22, d()), aside: P3 = [0, Math.sin(roll), e * Math.cos(roll)]
    each(o, toward([fore, mix(0.5, 0.95, v)], [aside, 1], [DOWN, mix(0.3, 0.05, v)]), toward([[0, 1, 0], 1], [aside, -Math.sin(roll)]), long, v, [mix(0, 0.6, v), mix(0.45, 1, v)], d, i, aside)
  }
}
export const bough: Kind = {
  // (Farther than sixty metres its needles are finer than a pixel, and cut out of a strip they run together into the lobes of an oak leaf.)
  near: [60, 125, 230], limp: 0.5,
  draw(p, near) {
    if (near === 2) return sprayed(p, 22, 3, 1, 2)
    const bits = near ? 5 : 7
    stick(p, Array.from({ length: bits + 1 }, (_, i) => stem(i / bits)), (v) => 0.42 * (1 - 0.9 * v), [0.25, 0.19, 0.14], M.bark, (v) => v, near ? 3 : 5)
    twigs(near ? 14 : 20, (o, to, up, long, v, lit, d) => twig(p, o, to, up, { long, size: mix(1.1, 0.85, v), lit, flex: v, hangs: near ? 2 : 3, dice: d, near }))
    twig(p, stem(0.86), toward([[1, 0.16, 0], 1]), [0, 1, 0], { long: LONG * 0.17, size: 0.85, lit: [0.7, 1], flex: 1, dice: dice(997), near })
  },
}
/** The same from farther off, with fewer and broader of them. */
export const branch: Kind = { near: [0, 0, 420], limp: 0.5, draw: (p) => sprayed(p, 12, 2, 1.7, 1) }
/**
 * The same bough from so far off that a shoot is thinner than a pixel: whole, and closed, for through needles that fine the sky had sparkled. It hangs to both sides of its stem like a roof. `u` is how far out from the stem a corner lies, 1 at its rim, `v` how far along: by these the painter frays the rim
 * into tufts, each as large as his wheel (draw/alp/grove/stuffs.ts, `frayed`). Which of the two it is, the painter says for each (grove/index.ts, `AFAR`).
 */
export const spray: Kind = {
  near: [0, 0, 1600], limp: 0.5,
  draw(p) {
    const parts = 3, from = 0.24, wide = (v: number): number => LONG * 0.31 * step(-0.05, 0.42, v) * (1 - 0.86 * step(0.42, 1.08, v))
    const put = (q: P3, n: P3, u: number, v: number): void => { p.data.push(...q, 0.6 * v, ...unit(n), M.spray, ...blend([0.11, 0.15, 0.1], [0.2, 0.275, 0.16], v), 0.35, u, v) }
    const at = (v: number, u: number, e: number): readonly [P3, P3] => { const o = stem(v), w = wide(v) * u; return [[o[0] + 0.28 * w, o[1] - w * (0.2 + 0.42 * u), o[2] + e * w], [0.1 + 0.3 * u, 0.95 - 0.5 * u, e * (0.25 + 0.6 * u)]] }
    for (const e of [-1, 1]) for (let i = 0; i < parts; i++) {
      const [a, b] = [i, i + 1].map((k) => mix(from, 1.05, k / parts)) as [number, number], four = [[a, 0], [b, 0], [b, 1], [a, 1]] as const
      for (const k of [0, 1, 2, 0, 2, 3]) { const [v, u] = four[k]!, [q, n] = at(v, u, e); put(q, n, u, v) }
    }
  },
}
/** How high the spruce is for which a crown is made: it comes as large as its tree. */
export const CROWN = 250
/**
 * The dark in the middle of a crown, for a spruce of 250 m: what one sees between two boughs is this and no sky. It hangs in layers as they do, or it is an egg. `u` from -1 to 1 goes round it, `v` from its foot to its top, both in the steps of `LAYERED`; y is counted from the foot of the trunk.
 * Its storeys are no higher than two of the boughs', and each hangs in tips of its own over the one below: with four of them it had an outline as straight as a wall for fifty metres, and there, beside boughs with the sky in them, the forest began like a house (an art director, 2027-01-02).
 */
export const LAYERED = [9, 20] as const
export const within = (u: number, v: number): P3 => {
  // (Close rings at its foot: broad only an eighth of its height farther up it had been a spindle on a pole.)
  const a = u * Math.PI, h = v ** 1.6, out = Math.abs(2 * ((v * LAYERED[1]) / 2 % 1) - 1), tip = Math.sin(a * 3 + v * 61) + 0.7 * Math.sin(a * 4 - v * 97), w = 18 * (v ? 1 : 0.4) * (1 - h) ** 0.92 * (0.56 + out * (0.48 + 0.24 * tip)) + 0.3
  return [Math.cos(a) * w, CROWN * mix(0.275, 0.985, h) - (6 + 2.4 * tip) * out * (1 - h), Math.sin(a) * w]
}
export const crown: Kind = {
  near: [0, 0, 1600], limp: 0,
  draw(p) { p.sheet(within, { part: 'leaf', net: LAYERED, colour: [0.13, 0.18, 0.11], at: 0, thin: 0, faces: (u) => [Math.cos(u * Math.PI), 0.1, Math.sin(u * Math.PI)] }); named(p, 0, M.deep) },
}
/** A dead branch lower down, where no light comes any more: bare, broken, grey, with beards of lichen. */
export const snag: Kind = {
  near: [40, 100, 260], limp: 0.12,
  draw(p, near) {
    const r = dice(307), long = 12, line = (v: number): P3 => [long * v, -long * (0.2 * v + 0.12 * v * v), 0.5 * Math.sin(v * 7)]
    stick(p, Array.from({ length: near ? 4 : 8 }, (_, i) => line(i / (near ? 3 : 7))), (v) => 0.26 * (1 - 0.8 * v), [0.3, 0.26, 0.23], M.bark, () => 0, near === 2 ? 3 : 5)
    if (near === 2) return
    for (let i = 0; i < 11; i++) {
      const v = 0.12 + 0.8 * (i / 11), o = line(v), e = i % 2 ? 1 : -1, l = mix(1.2, 4.2, r()) * (1 - 0.5 * v), a = e * mix(0.5, 1, r()), end: P3 = [o[0] + Math.cos(a) * l, o[1] - l * mix(0.1, 0.5, r()), o[2] + Math.sin(a) * l]
      stick(p, [o, [mix(o[0], end[0], 0.5), mix(o[1], end[1], 0.4), mix(o[2], end[2], 0.55)], end], (w) => 0.07 * (1 - 0.8 * w), [0.31, 0.27, 0.24], M.bark, () => 0.1, 3)
      // Beards: each a bundle of threads that grow thinner towards their ends. As one strip each they had been rags (an art director, 2027-01-01).
      for (let k = 0; k < (near ? 1 : 3); k++) {
        const w = mix(0.2, 1, r()), q: P3 = [mix(o[0], end[0], w), mix(o[1], end[1], w), mix(o[2], end[2], w)], h = mix(0.8, 2.3, r())
        for (let j = 0; j < (near ? 2 : 5); j++) {
          const s = r() * 6.28, far = h * mix(0.45, 1, r()), out = mix(0.04, 0.16, r()), wide = near ? 0.035 : 0.016
          p.sheet((u, t) => [q[0] + Math.cos(s) * out * Math.sin(t * 2) + u * wide * (1 - 0.8 * t) * Math.sin(s * 3) + 0.05 * far * Math.sin(t * 5 + s), q[1] - far * t, q[2] + Math.sin(s) * out * Math.sin(t * 2) + u * wide * (1 - 0.8 * t) * Math.cos(s * 3)], { part: 'hair', net: [1, near ? 2 : 3], colour: (_, t) => blend([0.4, 0.45, 0.33], [0.62, 0.66, 0.54], t), at: (t) => t, thin: 0.6 })
        }
      }
    }
  },
}
/** What is left where one of them has broken off: a grey peg, and in its end the pale wood. */
export const stub: Kind = {
  near: [26, 80, 230], limp: 0,
  draw(p, near) {
    const end: P3 = [1.5, -0.2, 0.08], round = [6, 4, 3][near]!
    stick(p, near ? [[-0.4, 0.05, 0], end] : [[-0.4, 0.05, 0], [0.7, 0, 0], end], (v) => 0.24 * (1 - 0.4 * v), [0.34, 0.3, 0.26], M.bark, () => 0, round)
    stick(p, [end, [1.9, -0.18, 0.02]], (v, u) => 0.144 * (1 - v) * (1 + 0.35 * Math.sin(u * 9)), [0.6, 0.47, 0.33], M.bark, () => 0, round)
  },
}
/** A young one that waits for one of the great ones to fall: as high as a house, eight whorls of five branches with all their needles on, and at its top one shoot. */
export const young: Kind = {
  near: [30, 85, 420], limp: 0.6,
  draw(p, near) {
    const d = dice(503), high = 15, WHORLS = 8, fine = near ? 1 : 0, shoot = near ? tufts : finger, from = p.data.length, axis = (y: number): P3 => [0.1 * Math.sin(y * 0.4), y, 0.08 * Math.sin(y * 0.5 + 1)], top = high * 0.87
    stick(p, [[0, -0.5, 0], axis(high * 0.45), axis(top)], (v) => 0.3 * (1 - 0.88 * v), [0.33, 0.25, 0.19], M.bark, (v) => v * v, near ? 4 : 6)
    let turn = 0
    for (let j = 0; j < WHORLS; j++) {
      // The older a whorl is the farther it stands off the next one.
      const v = (j + 0.25) / WHORLS, y = high * (0.06 + 0.83 * v ** 0.92), l0 = mix(5.3, 1.15, v ** 0.85), light = mix(0.35, 0.95, v)
      turn += 0.63
      for (let i = 0; i < 5; i++) {
        const a = turn + ((i + 0.55 * (d() - 0.5)) / 5) * 6.2832, long = l0 * mix(0.72, 1.15, d()), to = toward([[Math.cos(a), 0, Math.sin(a)], 1], [[0, 1, 0], mix(-0.1, 0.7, v) + 0.34 * (d() - 0.5)]), side: P3 = [-Math.sin(a), 0, Math.cos(a)], o = axis(y + 1.1 * (d() - 0.5)), size = near ? 0.62 : 0.66, up = toward([[0, 1, 0], 1], [side, 0.5 * (d() - 0.5)])
        // (From farther off a branch is its outline: three spikes.)
        if (near === 2) { for (const [e, k] of [[0, 1], [-0.55, 0.62], [0.5, 0.55]] as const) spike(p, e ? add(o, to, 0.25 * long) : o, toward([to, 1], [side, e]), toward([side, 1], [to, -e]), long * k, 0.1 * long + 0.1, [light * 0.6, 1], v * 0.7, d()); continue }
        twig(p, o, to, up, { long, size, lit: [light * 0.6, 1], flex: v * 0.7, hangs: near || j > 4 ? 0 : 1, dice: d, near: fine })
        // And from it others, to both sides, as long as what is left of it.
        for (let k = 0, many = long > 3.4 ? 4 : long > 2 ? 2 : 0; k < many; k++) { const t = 0.2 + 0.15 * k + 0.08 * d(), e = k % 2 ? 1 : -1; twig(p, add(o, to, t * long), toward([to, 1], [side, e * mix(0.7, 1, d())], [DOWN, 0.1]), [0, 1, 0], { long: long * mix(0.55, 0.3, k / 4), size: size * 0.92, lit: [light * 0.7, 1], flex: v * 0.75, dice: d, near: fine }) }
      }
      // The stem has needles of its own from one whorl to the next.
      for (let k = 0; k < [6, 3, 1][near]!; k++) { const a = d() * 6.28, out: P3 = [Math.cos(a), 0, Math.sin(a)]; shoot(p, axis(y + (high * 0.1 * k) / 6), toward([[0, 1, 0], 1], [out, 0.5]), [-out[2], 0, out[0]], near ? 1.5 : 0.95, near ? 0.3 : 0.17, [0.8 * light, light], v * v, d()) }
    }
    for (let k = 0; k < 5; k++) { const a = k * 1.2566, out: P3 = [Math.cos(a), 0, Math.sin(a)]; shoot(p, axis(top - 0.05), k ? toward([[0, 1, 0], 1], [out, 0.95]) : [0, 1, 0], [-out[2], 0, out[0]], k ? 1 : 2.1, 0.17, [0.7, 1], 0.9, 0.5 + 0.5 * d()) }
    // It is of a lighter green than the old ones, or it is black in their shade.
    for (let i = from; i < p.data.length; i += CORNER) if (p.data[i + 7] === M.needle || p.data[i + 7] === M.shoot) for (let k = 8; k < 11; k++) p.data[i + k]! *= 1.75
  },
}
