import { add, cross, dice, mix3, mul, tube, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { rise } from '../../../land/noise'
import type { Prop, Put, Site } from '../../../types'
import { sheet as grown } from '../../grown'
import { along, inPond, LONG, middle, POND, POOL } from '../../stream'
import { ALP } from '../../stuff'
import { stalk } from '../garden/leaves'
import { STONES } from './stones'
import { MILL, offBoards, offChannel, WHEEL } from './works'

// What grows because the brook is there: ferns in the spray of the fall, marsh marigolds with their feet in the water, butterbur with leaves as large as a boat, sedge, and reed where it is still. The meadow is flora/'s.

const FERN: RGB = [0.24, 0.42, 0.12], YOUNG: RGB = [0.42, 0.56, 0.17], DEEP: RGB = [0.13, 0.27, 0.09], STALK: RGB = [0.36, 0.44, 0.18]
const up: V3 = [0, 1, 0]

/** A leaf as a net: `at` gives the place for how far across (-1 to 1) and how far along (0 to 1) it is. Both of its sides are seen. */
export function sheet(s: Sink, at: (u: number, v: number) => V3, across: number, down: number, colour: (u: number, v: number) => RGB, stuff: number = ALP.leaf): void {
  const all = Array.from({ length: down + 1 }, (_, j) => Array.from({ length: across + 1 }, (_, i) => {
    const [u, v] = [(i / across) * 2 - 1, j / down], p = at(u, v), e = 0.02, a = at(Math.min(1, u + e), v), b = at(Math.max(-1, u - e), v), c = at(u, Math.min(1, v + e)), d = at(u, Math.max(0, v - e))
    const n = unit(cross([c[0] - d[0], c[1] - d[1], c[2] - d[2]], [a[0] - b[0], a[1] - b[1], a[2] - b[2]]))
    return { p, n: n[1] < 0 ? (mul(n, -1) as V3) : n, c: colour(u, v) }
  }))
  s.room(across * down * 6)
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) for (const q of [all[j]![i]!, all[j]![i + 1]!, all[j + 1]![i + 1]!, all[j]![i]!, all[j + 1]![i + 1]!, all[j + 1]![i]!]) s.corner(...q.p, ...q.n, q.c, stuff)
}

/** One frond of a fern: it rises, bows over and hangs, and to both sides stand its feathers, shorter and shorter, and each of them is a row of round lobes that hang a little to its tip. (With teeth of one corner each it had been sawn out of cardboard, as large as he is, where one goes in behind the fall.) */
function frond(s: Sink, turn: number, long: number, rises: number, seed: number, near: 0 | 1 | 2): void {
  const plain = near === 2, [c, n] = [Math.cos(turn), Math.sin(turn)], out: V3 = [c, 0, n], side: V3 = [-n, 0, c], spine = (u: number): V3 => { const d = long * (0.72 * u + 0.12 * Math.sin(u * 3)), h = long * (rises * u - (rises + 0.12) * u * u * u); return add(add(mul(out, d) as V3, up, h), side, long * 0.05 * Math.sin(u * 2.4 + seed)) }
  const pairs = plain ? 9 : 17, wide = long * 0.25, LOBES = 5, ROWS = near ? 5 : LOBES * 3
  tube(s, [0, 0.25, 0.5, 0.75, 1].map((u) => ({ o: spine(u), x: side, z: unit(cross(side, out)), rx: 0.05 * (1 - u * 0.8), rz: 0.05 * (1 - u * 0.8) })), { c: STALK, stuff: ALP.stalk, segs: plain ? 3 : 5, caps: false })
  for (let i = 0; i < pairs; i++) for (const k of [1, -1]) {
    const own = dice(seed + i * 7 + k), u = 0.14 + (0.85 * (i + 0.25 * (k > 0 ? 1 : 0))) / pairs, o = spine(u), next = spine(Math.min(1, u + 0.02)), go = unit([next[0] - o[0], next[1] - o[1], next[2] - o[2]]), l = wide * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.86)) ** 0.8 * (0.88 + 0.24 * own), to = unit(add(add(mul(side, k), go, 0.36 + 0.2 * own), up, -0.1 - 0.2 * dice(seed + i * 2)))
    const w = Math.max(long * 0.03, (long * 0.5) / pairs) * (plain ? 1.5 : 1.02), across = unit(cross(to, cross(side, go))), face = unit(cross(across, to)), outline = (v: number): number => Math.sin(Math.PI * Math.min(1, 0.24 + 0.76 * v)) ** 0.85
    // How far a lobe goes out at a place along it, 0 in the cut between two of them.
    const lobe = (v: number): number => { if (near) return 0.6; const q = (v * LOBES) % 1, b = 2 * q - 1; return Math.sqrt(Math.max(0, 1 - b * b * 0.97)) }
    sheet(s, (a, v) => { const r = plain ? 1 : 0.5 + 0.5 * lobe(v), e = Math.abs(a); return add(add(add(add(o, to, l * (v + (plain ? 0 : 0.045 * e * lobe(v)))), across, a * w * outline(v) * r), up, -(0.13 + 0.16 * own) * l * v * v), face, -0.18 * w * e * e * outline(v) * r) }, 1 + (plain ? 0 : 1), plain ? 2 : ROWS,
      (a, v) => { const base = mix3(mix3(FERN, DEEP, 0.55 * (1 - v)), YOUNG, u * 0.55 * v); return plain ? base : mix3(mix3(base, YOUNG, 0.4 * (1 - Math.min(1, Math.abs(a) * 3))), DEEP, 0.5 * (1 - lobe(v)) * Math.abs(a)) }, ALP.leaf)
  }
}
const fern = (seed: number): Prop => {
  const draw = (near: 0 | 1 | 2) => (s: Sink): void => { const many = 8 + Math.floor(dice(seed) * 4); for (let i = 0; i < many; i++) frond(s, (i / many) * 6.283 + dice(seed + i) * 0.7, 4.6 + 2.6 * dice(seed + i * 3), 0.78 + 0.35 * dice(seed + i * 5), seed + i, near) }
  return { id: `fern.${seed}`, draw: draw(0), between: { upto: 24, draw: draw(1) }, far: draw(2), plain: 10, seen: 170 }
}
/** Marsh marigold: round leaves that shine, and flowers as yellow as anything can be. */
const marigold = (seed: number): Prop => {
  const r = (i: number): number => dice(seed * 9.1 + i)
  const draw = (near: 0 | 1 | 2) => (s: Sink): void => {
    const plain = near > 0
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + r(i), d = 0.4 + 1.3 * Math.sqrt(r(i + 20)), h = 0.5 + 0.9 * r(i + 40), big = 0.5 + 0.35 * r(i + 60), o: V3 = [Math.cos(a) * d, h, Math.sin(a) * d], out: V3 = [Math.cos(a), 0, Math.sin(a)], side: V3 = [-out[2], 0, out[0]]
      tube(s, [0, 0.6, 1].map((u) => ({ o: [o[0] * (0.3 + 0.7 * u), h * u, o[2] * (0.3 + 0.7 * u)] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 0.045, rz: 0.045 })), { c: STALK, stuff: ALP.stalk, segs: 4, caps: false })
      sheet(s, (u, v) => { const t = (v * 2 - 1) * 2.75, k = big * (0.25 + 0.75 * Math.abs(u)) * (1 + 0.03 * Math.sin(t * 14)); return add(add(add(o, out, Math.cos(t) * k * Math.sign(u || 1)), side, Math.sin(t) * k), up, 0.16 * Math.abs(u) * big + 0.06 * Math.sin(t * 3)) }, plain ? 1 : 2, [16, 12, 7][near]!, (u) => mix3([0.16, 0.36, 0.1], [0.3, 0.5, 0.14], Math.abs(u)), ALP.leaf)
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + 1 + r(i + 80), d = 0.3 + 1.1 * r(i + 90), h = 1.6 + 0.8 * r(i + 100), o: V3 = [Math.cos(a) * d, h, Math.sin(a) * d], lean = unit([Math.cos(a) * 0.5 + 0.35, 1, Math.sin(a) * 0.5 + 0.2]), x = unit(cross(lean, [0.3, 0, 1])), z = cross(x, lean)
      tube(s, [0, 0.5, 1].map((u) => ({ o: [o[0] * (0.4 + 0.6 * u), h * u, o[2] * (0.4 + 0.6 * u)] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 0.04, rz: 0.04 })), { c: STALK, stuff: ALP.stalk, segs: 4, caps: false })
      for (let p = 0; p < 5; p++) {
        const t = (p / 5) * 6.283 + r(i) + 0.12 * r(i + p), dir = add(mul(x, Math.cos(t)), z, Math.sin(t)), aside = add(mul(x, -Math.sin(t)), z, Math.cos(t))
        // Round at its end, and hollow as a spoon.
        sheet(s, (u, v) => { const e = 1 - (1 - v) ** 1.5; return add(add(add(o, dir, 0.04 + 0.37 * e * (1 - 0.06 * u * u)), aside, u * 0.225 * Math.sin(Math.PI * (0.14 + 0.86 * e)) ** 0.55), lean, 0.2 * e * e + 0.1 * u * u * e - 0.05 * e ** 6) }, [4, 2, 2][near]!, [8, 4, 2][near]!, (u, v) => mix3([0.8, 0.6, 0.03], [0.86, 0.76, 0.07], v * (1 - 0.3 * Math.abs(u))), ALP.petal)
      }
      if (!plain) for (let p = 0; p < 9; p++) { const t = p * 2.4, k = 0.05 * Math.sqrt(p); tube(s, [0, 0.13].map((e) => ({ o: add(add(add(o, x, Math.cos(t) * k), z, Math.sin(t) * k), lean, e), x, z, rx: 0.022, rz: 0.03 })), { c: [0.82, 0.58, 0.05], stuff: ALP.petal, segs: 3 }) }
    }
  }
  return { id: `marigold.${seed}`, draw: draw(0), between: { upto: 50, draw: draw(1) }, far: draw(2), plain: 20, seen: 130 }
}
/** A leaf of butterbur. `o`: where its stalk comes up under it; `out`: the side its tip is on; `leans` how much it looks there; `hangs`: how far its rim comes down by its own weight (less than nothing: it stands up, as a boat's does), and `domes` how high it is round its stalk, both of its size. `ribs`: they stand out of it below. */
export interface Bur { o: V3; out: V3; leans: number; size: number; hangs: number; domes: number; seed: number; ribs?: boolean }
/** The angle from its tip to where its two lobes meet behind the stalk, and how many ribs run out into its teeth from there. */
const OPEN = 2.83, RIBS = 7
/**
 * A heart as large as a boat: seven ribs run out from its stalk, its skin is swollen between them, and its rim is one round line, in shallow teeth, that stands in slow waves a hand high, and hangs by its own weight, on one side lower than on the other. Each half is one bent sheet: cut off in straight lines, with a post for a stalk, it had been a roof of cardboard (two art
 * directors, 2027-01-01); and with the waves as steep as folds it had corners of ninety degrees (two others, 2027-01-02).
 */
export function burLeaf(s: Sink, near: 0 | 1 | 2, { o, out, leans, size, hangs, domes, seed, ribs = true }: Bur): void {
  const d = (k: number): number => dice(seed * 2.7 + k), n = unit(add(up, out, leans)), x = unit(cross(n, cross(out, n))), z = cross(x, n), [p1, p2, p3] = [d(2) * 6.28, d(3) * 6.28, d(4) * 6.28], side = (d(5) - 0.5) * 1.6, many = 6 + Math.floor(3 * d(6))
  /** 1 on a rib and 0 between two of them. */
  const onRib = (a: number): number => 0.5 + 0.5 * Math.cos((a / OPEN) * Math.PI * (RIBS - 1))
  /** Its teeth: blunt, each of its own width and depth, thirty and a few of them. */
  const tooth = (a: number): number => { const t = a * 5.6 + 0.9 * Math.sin(a * 2.3 + p1) + 0.35 * Math.sin(a * 7 + p2); return Math.abs(Math.sin(t)) ** 0.7 * (0.72 + 0.28 * Math.sin(a * 3.1 + p3)) }
  const edge = (a: number): number => size * (0.88 + 0.2 * Math.cos(a)) * (1 - 0.2 * Math.exp(-(((OPEN - Math.abs(a)) / 0.24) ** 2))) * (0.97 + 0.035 * onRib(a) + 0.02 * Math.sin(a * 4 + p2) + (near === 2 ? 0 : 0.034 * (tooth(a) - 0.6)))
  /** A point of it: which way from its tip, and how far out to its rim. */
  const at = (a: number, k: number): V3 => {
    const r = edge(a) * k * (1 - 0.1 * k * k), heavy = hangs * k ** 2.6 * (0.86 - 0.2 * Math.cos(a * 2 + 0.4) + 0.34 * Math.sin(a + 0.3) * side + 0.11 * Math.sin(a * 5 + p3))
    // (Where its rim stands in waves it is longer than its leaf is wide: they grow out of nothing over the last third of the way.)
    const waves = k ** 4 * (0.062 * Math.sin(a * many * 0.5 + p1) + 0.034 * Math.sin(a * many + p3 + 2 * k)) + 0.009 * k ** 9 * Math.sin(a * 23 + p2)
    const h = size * (domes * k * (1 - 0.62 * k) - heavy - 0.055 * onRib(a) * k * (1 - k ** 3) + waves)
    return add(add(add(o, x, Math.cos(a) * r), z, Math.sin(a) * r * 0.96), n, h)
  }
  const rows = [[0.02, 0.24, 0.46, 0.66, 0.82, 0.93, 1], [0.03, 0.45, 0.8, 1], [0.04, 0.6, 1]][near]!, row = (v: number): number => rows[Math.round(v * (rows.length - 1))]!, own = 0.92 + 0.16 * d(7)
  grown(s, (u, v) => at(u * OPEN, row(v)), {
    kind: 'bur', net: [[116, 48, 16][near]!, rows.length - 1], sway: (_, v) => 0.1 + 0.08 * v, as: (u, v) => [Math.sin(u * OPEN) * row(v), 0.5 + 0.5 * Math.cos(u * OPEN) * row(v)],
    c: (u, v) => mul(mix3(mix3([0.22, 0.37, 0.12], [0.36, 0.5, 0.17], 0.3 + 0.7 * row(v)), [0.56, 0.66, 0.34], 0.6 * onRib(u * OPEN) ** 14), own) as RGB,
  })
  if (near < 2 && ribs) for (let i = 0; i < RIBS; i++) stalk(s, [0.02, 0.2, 0.42, 0.66, 0.86].map((k) => add(at(((i / (RIBS - 1)) * 2 - 1) * OPEN * (i % (RIBS - 1) ? 1 : 0.94), k), n, -0.025 * size * (1 - k))), (u) => size * 0.017 * (1 - 0.86 * u), [0.5, 0.61, 0.3], { round: near ? 3 : 5, bits: near ? 1 : 2, sway: 0.1 })
}
/** Butterbur, as it stands at every brook up there: five leaves, each on a hollow stalk as thick as his finger is long, green, and brown only where it comes out of the ground. `near`: 0 all of it, 1 from across the brook, 2 far away. */
const butterbur = (seed: number): Prop => {
  const r = (i: number): number => dice(seed * 4.7 + i)
  const draw = (near: 0 | 1 | 2) => (s: Sink): void => {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.9 + r(i), d = 0.8 + 2.6 * r(i + 10), high = 3.2 + 4.6 * r(i + 20), out: V3 = [Math.cos(a), 0, Math.sin(a)], o: V3 = [out[0] * d, high, out[2] * d]
      stalk(s, [0, 0.3, 0.62, 0.88, 1].map((u): V3 => [o[0] * u ** 1.6, high * u - 0.1 * (1 - u), o[2] * u ** 1.6]), (u) => 0.1 - 0.035 * u + 0.05 * Math.exp(-((u / 0.08) ** 2)), (u) => mix3([0.44, 0.34, 0.22], [0.4, 0.52, 0.22], rise(0, 0.35, u)), { round: [8, 5, 3][near]!, bits: near ? 1 : 3, sway: (u) => 0.1 * u * u })
      burLeaf(s, near, { o, out, leans: 0.3 + 0.2 * r(i + 40), size: 2.1 + 1.8 * r(i + 30), hangs: 0.34 + 0.18 * r(i + 50), domes: 0.3, seed: seed * 5 + i })
    }
  }
  return { id: `butterbur.${seed}`, draw: draw(0), between: { upto: 80, draw: draw(1) }, far: draw(2), plain: 24, seen: 220 }
}
/** Sedge: a tussock whose blades hang over the water on all sides. */
const sedge = (seed: number): Prop => {
  const draw = (many: number, down: number) => (s: Sink): void => {
    for (let i = 0; i < many; i++) {
      const a = i * 2.39996 + dice(seed + i), l = 2.4 + 2.6 * dice(seed + i * 3), lean = 0.35 + 0.75 * dice(seed + i * 5), out: V3 = [Math.cos(a), 0, Math.sin(a)], side: V3 = [-out[2], 0, out[0]], w = (many > 40 ? 0.05 : 0.11) * (0.8 + 0.5 * dice(seed + i)), k = dice(seed + i * 7)
      sheet(s, (u, v) => add(add(mul(out, 0.3 * k + l * lean * v * (0.4 + 0.6 * v)), up, l * (0.95 * v - (0.35 + 0.5 * lean) * v * v)), side, u * w * (1 - v ** 3) + 0.2 * Math.sin(v * 2 + i) * v), 1, down, (_, v) => mix3(mix3([0.2, 0.33, 0.1], [0.44, 0.54, 0.19], v), [0.62, 0.55, 0.32], k > 0.8 ? 0.75 : 0.25 * v ** 3), ALP.leaf)
    }
  }
  return { id: `sedge.${seed}`, draw: draw(64, 5), far: draw(22, 2), plain: 20, seen: 130 }
}
/** Reed: stalks with a joint, leaves that all hang the way the wind goes, and last year's brown heads. */
const reed = (seed: number): Prop => {
  const draw = (plain: boolean) => (s: Sink): void => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + seed, d = 1.5 * Math.sqrt(dice(seed + i)), h = 7.5 + 4.5 * dice(seed + i * 3), o: V3 = [Math.cos(a) * d, -0.6, Math.sin(a) * d], bow = (u: number): V3 => add(add(o, up, h * u), [0.5 + 0.3 * dice(i + seed), 0, 0.3], u * u), dry = dice(seed + i * 5) < 0.35, c: RGB = dry ? [0.6, 0.5, 0.3] : [0.35, 0.5, 0.17]
      tube(s, [0, 0.33, 0.66, 1].map((u) => ({ o: bow(u), x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 0.09 * (1 - 0.85 * u), rz: 0.09 * (1 - 0.85 * u) })), { c, stuff: ALP.stalk, segs: plain ? 3 : 5, caps: false })
      for (let k = 0; k < 4; k++) { const v0 = 0.28 + 0.17 * k, p = bow(v0), t = a + k * 2.2, out = unit([Math.cos(t) + 0.9, 0, Math.sin(t) + 0.4]), side: V3 = [-out[2], 0, out[0]], l = 2.6 + 1.2 * dice(seed + i + k); sheet(s, (u, v) => add(add(add(p, out, l * v * 0.8), up, l * (0.55 * v - 0.75 * v * v)), side, u * 0.13 * Math.sin(Math.PI * (0.18 + 0.82 * v))), 1, plain ? 3 : 7, (_, v) => mix3(c, dry ? [0.68, 0.6, 0.4] : [0.5, 0.62, 0.25], v), ALP.leaf) }
      if (dry || i % 3 === 0) for (let k = 0; k < (plain ? 4 : 12); k++) { const p = bow(0.9 + 0.012 * k), t = k * 2.4, l = 0.9 - 0.04 * k; sheet(s, (u, v) => add(add(p, [Math.cos(t) * 0.5 + 0.35, 0.2 - 0.6 * v, Math.sin(t) * 0.5 + 0.1], l * v), [-Math.sin(t), 0, Math.cos(t)], u * 0.05 * (1 - v)), 1, 2, () => [0.42, 0.29, 0.2], ALP.straw) }
    }
  }
  return { id: `reed.${seed}`, draw: draw(false), far: draw(true), plain: 26, seen: 170 }
}

const ferns = [3, 8, 14].map(fern), golds = [2, 5].map(marigold), burs = [4, 9].map(butterbur), sedges = [6, 12].map(sedge), reeds = [7, 11].map(reed)
/** Whether that is in the walls of the mill, or before its door. */
function atMill(x: number, z: number): boolean {
  const [dx, dz] = [x - MILL.at[0], z - MILL.at[2]], out = dx * WHEEL.axis[0] + dz * WHEEL.axis[2], down = dx * WHEEL.down[0] + dz * WHEEL.down[2]
  return Math.abs(out) < MILL.deep + 3 && down > -MILL.long - 3 && down < MILL.long + 7
}
/** Where nothing tall grows: before the ledge behind the fall (`brook.ledge`), or he sits in the middle of a fern; and where the lens stands when he is at the frog's (`brook.frog.home`): the leaves of the reed had been glass right before it, and their tips hung over the water as
 * shards. Through there one looks out over the clouds. */
const CLEARED: readonly (readonly [x: number, z: number, r: number])[] = [[164.4, -238.4, 6], [270.9, -10.2, 4.6]]
export function* plants(site: Site): Generator<void> {
  /** Nothing grows up through a bridge: so wide each of them is that it keeps off its boards. */
  const put = (prop: Prop, x: number, z: number, how: Put): void => { if (offBoards(x, z).d > 0.2 + (how.size ?? 1) * (burs.includes(prop) ? 2.2 : 0.9)) site.put(prop, x, z, how) }
  /** The dice have been thrown for it by then, so whatever comes after it stands where it did. */
  const grows = (prop: Prop, x: number, z: number, how: Put): void => { if (CLEARED.every(([a, b, far]) => Math.hypot(x - a, z - b) > far)) put(prop, x, z, how) }
  const r = (a: number, b: number): number => a + (b - a) * site.dice(), some = <T>(list: readonly T[]): T => list[Math.floor(site.dice() * list.length)]!
  /** On a bank: so many metres along, on which side, so far from the edge of the water. */
  const bank = (run: 0 | 1, i: number, side: number, out: number): [number, number] => { const m = middle(run, i); return [m.x + m.way[1] * side * (m.wide + out), m.z - m.way[0] * side * (m.wide + out)] }
  const free = (x: number, z: number, more: number): boolean => site.road(x, z) > more && !atMill(x, z) && offChannel(x, z) > 2.4 + more && !STONES.some((s) => Math.hypot(s.x - x, s.z - z) < s.r * 0.8)
  // Ferns round the fall, thick in its spray, and in the shade of the gorge.
  for (let i = 0; i < 46; i++) {
    const a = (r(-28, 206) * Math.PI) / 180, d = POOL.r + r(1.4, 8), x = POOL.x + Math.cos(a) * d, z = POOL.z + Math.sin(a) * d, b = along(1, x, z)
    if (b.d < b.wide + 0.8 || !free(x, z, 1.4)) continue
    grows(some(ferns), x, z, { yaw: r(0, 6.28), size: r(0.55, 1.15), y: -0.15 })
  }
  for (let i = 0; i < 60; i++) { const at = r(40, 170), [x, z] = bank(1, at, site.dice() < 0.5 ? 1 : -1, r(1.5, 9)); if (free(x, z, 2)) put(some(ferns), x, z, { yaw: r(0, 6.28), size: r(0.4, 0.95), y: -0.12 }) }
  yield
  // Marigolds round the spring, and wherever the bank is low.
  for (let i = 0; i < 58; i++) { const [x, z] = bank(0, r(0, 44), site.dice() < 0.5 ? 1 : -1, r(-0.7, 2.2)); if (free(x, z, 1)) put(some(golds), x, z, { yaw: r(0, 6.28), size: r(0.7, 1.15), y: -0.08 }) }
  for (let i = 0; i < 90; i++) { const at = r(30, LONG[1] - 14), [x, z] = bank(1, at, site.dice() < 0.62 ? 1 : -1, r(-0.5, 1.4)); if (Math.sin(at / 9) > -0.1 && free(x, z, 1)) put(some(golds), x, z, { yaw: r(0, 6.28), size: r(0.6, 1.05), y: -0.08 }) }
  for (let i = 0; i < 150; i++) { const at = r(24, LONG[1] - 8), [x, z] = bank(1, at, site.dice() < 0.5 ? 1 : -1, r(-0.3, 1.8)); if (free(x, z, 1)) put(some(sedges), x, z, { yaw: r(0, 6.28), size: r(0.6, 1.2), y: -0.1 }) }
  yield
  // Butterbur in three stands, each a wood of its own.
  for (const [at, side, many] of [[186, 1, 6], [236, 1, 7], [262, 1, 5], [318, -1, 7], [344, -1, 4]] as const) for (let i = 0; i < many; i++) { const [x, z] = bank(1, at + r(-6, 6), side, r(1, 7)); if (free(x, z, 3)) put(some(burs), x, z, { yaw: r(0, 6.28), size: r(0.7, 1.2), y: -0.1 }) }
  // Reed on the far side of the pond, so that one sees into it from the path, and sedge and marigolds round the rest.
  for (let i = 0; i < 60; i++) { const a = r(-2, 1.9), d = POND.r + r(-2.4, 1.4), [x, z] = [POND.x + Math.cos(a) * d, POND.z + Math.sin(a) * d], off = inPond(x, z) - POND.r; if (off > -2.2 && off < 0.9) grows(some(reeds), x, z, { yaw: r(-0.9, 0.9) + (i % 2) * Math.PI, size: r(0.7, 1.15), y: 0 }) }
  for (let i = 0; i < 26; i++) { const a = r(0, 6.28), d = POND.r + r(-0.4, 1.6), [x, z] = [POND.x + Math.cos(a) * d, POND.z + Math.sin(a) * d]; if (inPond(x, z) > POND.r - 0.5) put(some(site.dice() < 0.5 ? sedges : golds), x, z, { yaw: r(0, 6.28), size: r(0.6, 1), y: -0.08 }) }
  yield
}
