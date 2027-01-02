import { add, cross, dice, mix3, mul, sub, turned, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { trodden } from '../../foot'
import { ALP } from '../../stuff'
import { rock } from '../alp/forms'
import { hewn } from '../hut/timber'
import { cord, lid, skin } from '../yard/form'
import { STONES } from './stones'
import { BLACK, aged, beam, board, moss } from './timber'
import { BRIDGES, TRUNK } from './works'

// How one gets over the brook: two bridges of planks, a trunk that has fallen across the gorge, and the stepping stones (stones.ts).

const up: V3 = [0, 1, 0]
function bridge(s: Sink, { a, b, half }: (typeof BRIDGES)[number], seed: number, land: (x: number, z: number) => number): void {
  const go = unit([b[0] - a[0], 0, b[2] - a[2]]), side = cross(go, up), long = Math.hypot(b[0] - a[0], b[2] - a[2]), sag = (u: number): number => -0.32 * Math.sin(u * Math.PI)
  // Two trunks, and planks across them, each as long as it came.
  // (Each is one tree from bank to bank: of three pieces it had a seam in its middle, an art director, 2027-01-02.)
  for (const k of [-1, 1]) hewn(s, { o: add(add(mix3(a, b, 0.5), up, -0.88), side, k * half * 0.62), x: unit(sub(b, a)), y: up, z: side }, { half: [long / 2, 0.6, 0.62], c: aged(seed + k, 0, 0.9), seed: seed + k * 3, e: 0.2, rough: 0.07, bow: sag(0.5), every: 2.4 })
  for (let at = 0.2, i = 0; at < long - 0.4; i++) {
    const w = 1.15 + 0.75 * dice(seed + i), u = (at + w / 2) / long, n = seed + i * 1.3, loose = (dice(n + 2) - 0.5) * 0.07
    board(s, { o: add(add(mix3(a, b, u), up, sag(u) - 0.2 + 0.05 * dice(n + 1)), side, (dice(n + 3) - 0.5) * 0.35), x: unit(add(side, go, loose)), y: up, z: unit(add(go, side, -loose)) }, [half + 0.25 * dice(n + 4), 0.17, w / 2 - 0.05], i % 7 === 5 ? mix3(aged(n), [0.56, 0.44, 0.29], 0.5) : aged(n, 0.05), n)
    at += w
  }
  // A rail on one side, and that has been mended.
  const e = 1, posts = [0.06, 0.36, 0.66, 0.95].map((u, i) => { const o = add(add(mix3(a, b, u), up, sag(u) - 0.4), side, e * (half + 0.12)); beam(s, { a: add(o, up, -0.5), b: add(add(o, up, 5.2 + 0.3 * dice(i + seed)), side, 0.2 * (dice(i + seed + 5) - 0.5)), w: 0.27, h: 0.27, c: aged(seed + i + 20), seed: seed + i + 20, up: go, cracks: 2 }); return add(o, up, 4.8) })
  for (let i = 1; i < posts.length; i++) beam(s, { a: add(posts[i - 1]!, go, -0.7), b: add(add(posts[i]!, go, 0.7), up, (dice(i + seed) - 0.5) * 0.3), w: 0.17, h: 0.24, c: aged(seed + i + 30), seed: seed + i + 30, cracks: 2 })
  // Posts in the middle of the brook.
  for (const u of [0.5]) for (const k of [-1, 1]) { const o = add(add(mix3(a, b, u), up, sag(u) - 1.4), side, k * half * 0.62); beam(s, { a: [o[0] + side[0] * k * 0.5, land(o[0], o[2]) - 0.6, o[2] + side[2] * k * 0.5], b: o, w: 0.45, h: 0.45, c: mix3(aged(seed + k + 40), BLACK, 0.3), seed: seed + k + 40, up: go, cracks: 2, ends: null }) }
}

/** Moss along its edges. One rolls over it as over the flat cushions it has always been (`seen` false), and sees round ones, half as wide. */
function mossy(s: Sink, { a, b, half }: (typeof BRIDGES)[number], seed: number, seen: boolean): void {
  const go = unit([b[0] - a[0], 0, b[2] - a[2]]), side = cross(go, up)
  for (let i = 0; i < 16; i++) { const u = dice(i + seed), k = dice(i * 3 + seed) * 2 - 1, r = 0.25 + 0.4 * dice(i + seed + 7) ** 2; moss(s, add(add(mix3(a, b, u), up, -0.32 * Math.sin(u * Math.PI) + (seen ? 0 : 0.02)), side, Math.sign(k) * half * (0.72 + 0.25 * Math.abs(k))), up, seen ? r * 0.6 : r, i, seen ? 1.5 : 1) }
}
/** What its ends lie on: a flat stone on either side, half of it out from under the boards, and the earth that has been trodden up against them. */
function lies(s: Sink, { a, b, half }: (typeof BRIDGES)[number], seed: number, land: (x: number, z: number) => number): void {
  const go = unit([b[0] - a[0], 0, b[2] - a[2]]), side = cross(go, up), yaw = Math.atan2(-go[2], go[0])
  for (const [end, out] of [[a, mul(go, -1)], [b, go]] as const) {
    for (const k of [-1, 1]) {
      const n = seed + k + (end === a ? 0 : 9), r: V3 = [1.15 + 0.3 * dice(n), 0.55, 0.85 + 0.2 * dice(n + 1)], o = add(add(end, out, -0.75 - 0.3 * dice(n + 2)), side, k * (half - 0.1))
      rock(s, turned([o[0], end[1] - 0.44 - r[1] * 0.72, o[2]], yaw + 0.5 * (dice(n + 3) - 0.5)), r, n, { net: [22, 14], faces: 9, root: 1.4 })
    }
    trodden(s, land, add(end, go, end === a ? 0.2 : -0.45), out, half, end[1] - 0.12, seed + (end === a ? 1 : 2))
  }
}

/** The line of its upper side from bank to bank, and how thick it is there: `u` from 0 to 1. */
const line = (u: number): V3 => { const f = clamp(u) * (TRUNK.length - 1), i = Math.min(TRUNK.length - 2, Math.floor(f)); return mix3(TRUNK[i]!, TRUNK[i + 1]!, f - i) }
const thick = (u: number): number => 1.32 - 0.42 * u + 0.9 * Math.exp(-u * 22)
const GO = unit([TRUNK.at(-1)![0] - TRUNK[0]![0], -0.03, TRUNK.at(-1)![2] - TRUNK[0]![2]]), SIDE = unit(cross(GO, up)), TOP = cross(SIDE, GO), LONG = Math.hypot(...sub(TRUNK.at(-1)!, TRUNK[0]!))
/** Out of its middle, `a` from its right side up over its back. */
const radial = (a: number): V3 => add(mul(SIDE, Math.cos(a)), TOP, Math.sin(a))
const round = (a: number, many: number, on: number, seed: number): number => hills((Math.cos(a) * many) / 6 + on, (Math.sin(a) * many) / 6 - on * 0.3, seed)
/** A point of its wood, `out` metres over it; `ahead`: metres that it is farther on than `u` says, where it has broken. */
const point = (u: number, a: number, out: number, ahead = 0): V3 => add(add(add(line(u), TOP, -thick(u)), radial(a), thick(u) * (1 + 0.03 * Math.sin(a * 5 + u * 24) + 0.035 * round(a, 9, u * 9, 41)) + out), GO, ahead)
/**
 * The trunk across the gorge: a young spruce that came down one winter. Two skins: wood, silver where nothing covers it; and over that its bark, which rises out of the wood and goes down into it again, so that where it has come off its edge is a line of its own and no row of squares. It is wood all through: both its ends are broken, and one sees its years there.
 * (Of fourteen sides, in patches of three by three, and open at its ends, it had been a sliced sleeve: two art directors, 2027-01-02.)
 */
function trunk(s: Sink): void {
  const c: RGB = [0.545, 0.52, 0.475], turn = 2 * Math.PI, N = 30, M = 28
  /** How far round a broken end has split off: a few years of it more here, fewer there, and on one side a whole slab. */
  const split = (a: number, end: number): number => 0.1 * round(a, 14, end, 42) + 0.07 * round(a, 50, end, 43) - 0.42 * rise(0.25, 0.8, Math.cos(a - 2.1 - end * 2.6))
  const at = (u: number, v: number): V3 => { const a = (u === 1 ? 0 : u) * turn, e = v < 0.5 ? 0 : 1, near = Math.max(0, 1 - (Math.min(v, 1 - v) * LONG) / 0.9); return point(v, a, -0.045 * rise(0.72, 1, near), (e ? 1 : -1) * split(a, e) * near) }
  skin(s, M, N, at, { c: (u, v) => mul(c, 0.92 + 0.14 * round(u * turn, 11, v * 13, 44) + 0.06 * round(u * turn, 40, v * 3, 45)), stuff: ALP.beam, flip: true })
  // Where it broke: from that rim in and a little down, and then across, with its years round its heart.
  for (const e of [0, 1]) {
    const v = e, way = e ? 1 : -1, rim = (a: number): V3 => at(a / turn, v), flat = (a: number, k: number): V3 => add(add(add(line(v), TOP, -thick(v)), radial(a), thick(v) * k), GO, -0.13 * way)
    skin(s, M, 3, (u, w) => { const a = (u === 1 ? 0 : u) * turn, q = Math.round(w * 3); return q === 0 ? rim(a) : q === 3 ? flat(a, 0.8) : add(mix3(rim(a), flat(a, 0.8), q * 0.36), GO, way * (0.09 * round(a, 60, q + e * 3, 51) - 0.05)) }, { c: (u) => mul([0.56, 0.475, 0.36], 0.86 + 0.24 * round(u * turn, 40, e, 52)), stuff: ALP.beam, flip: !e })
    lid(s, Array.from({ length: M }, (_, i) => flat((i / M) * turn, 0.81)), mul(GO, way), [0.555, 0.515, 0.45], ALP.cut)
  }
  // Its bark: most of it is left below and where the sun never comes, and none of it by its ends. `holds` above 0: it is there.
  const holds = (v: number, a: number): number => hills(v * 7.3 + 3, Math.cos(a) * 1.1 + 5, 46) * 0.8 + 0.45 * round(a, 10, v * 21, 47) + 0.13 * round(a, 34, v * 60, 48) + 0.18 - 0.42 * Math.max(0, Math.sin(a)) - 1.4 * rise(2.6, 0.5, Math.min(v, 1 - v) * LONG)
  skin(s, 30, 62, (u, v) => { const a = (u === 1 ? 0 : u) * turn, h = holds(v, a); return point(v, a, h < 0 ? Math.max(-0.08, h * 0.5) : Math.min(0.085, h * 0.55) + 0.012 * round(a, 60, v * 90, 49)) }, { c: (u, v) => mul(mix3([0.33, 0.255, 0.195], [0.24, 0.19, 0.15], 0.5 + 0.5 * round(u * turn, 17, v * 30, 53)), holds(v, u * turn) < 0.13 ? 1.2 : 1), stuff: ALP.bark, flip: true })
  // What is left of its branches: each broken off short, thinner to its end.
  for (let i = 0; i < 8; i++) {
    const u = 0.14 + 0.095 * i, a = dice(i) * 6.28
    if (Math.sin(a) > 0.55) continue
    const o = point(u, a, -0.2), long = 0.55 + 0.9 * dice(i + 9) ** 2, go = unit(add(radial(a), GO, 0.55)), r = 0.1 + 0.05 * dice(i + 5), end = add(o, go, long)
    cord(s, [o, add(o, go, long * 0.55), add(end, TOP, -0.06 * long), add(add(end, go, 0.1), TOP, -0.08)], (v) => r * (v < 0.3 ? 1.35 : v < 0.9 ? 0.9 : 0.25), mul(c, 0.86), ALP.beam, 7)
  }
  // Moss, where the wet stays: along the upper edge of its bark and in what has split, in cushions no larger than he is, close together here and none there, each smaller towards the ends, and none by the break.
  for (let i = 0, n = 0; i < 150 && n < 34; i++) {
    const u = 0.05 + 0.88 * dice(i * 1.7), a = Math.PI * (0.06 + 0.88 * dice(i + 60)), h = holds(u, a), ends = Math.min(u, 1 - u) * LONG
    if (Math.abs(Math.cos(a)) < 0.3 || h < -0.25 || hills(u * 12, a, 50) < -0.1 || ends < 2) continue
    moss(s, point(u, a, clamp(h * 0.55, 0, 0.085)), radial(a), (0.17 + 0.36 * dice(i + 3) ** 2) * Math.min(1, ends / 5), i, 1.25)
    n++
  }
}
/** What he rolls on: the same trunk, plainer, without what grows on it. */
const plain = (s: Sink): void => skin(s, 14, 24, (u, v) => point(v, (u === 1 ? 0 : u) * 2 * Math.PI, 0), { c: [0.5, 0.5, 0.5], stuff: 0, flip: true })

export function* bridges(site: Site): Generator<void> {
  for (const [i, b] of BRIDGES.entries()) {
    site.draw((s) => bridge(s, b, 700 + i * 60, site.land), { solid: true, floor: 'wood', seen: 260 })
    site.draw((s) => lies(s, b, 700 + i * 60, site.land), { seen: 160 })
    site.draw((s) => mossy(s, b, 700 + i * 60, true), { seen: 120 })
    site.draw((s) => mossy(s, b, 700 + i * 60, false), { solid: 'only', floor: 'wood' })
    site.way({ id: b.id, points: [b.a, b.b], pull: b.half * 2 })
    yield
  }
  site.draw(trunk, { seen: 300 })
  site.draw(plain, { solid: 'only', floor: 'wood' })
  site.way({ id: 'brook.trunk', points: TRUNK, pull: 2 })
  site.way({ id: 'brook.steps', points: [[166.4, 66.95, -173.2], ...STONES.filter((s) => s.flat).map(({ x, z, top }): V3 => [x, top, z]), [194.4, 66.9, -169.7]], pull: 3 })
}
