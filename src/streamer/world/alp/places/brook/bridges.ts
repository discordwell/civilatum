import { add, cross, dice, mix3, mul, sub, turned, unit, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { trodden } from '../../foot'
import { ALP } from '../../stuff'
import { rock } from '../alp/forms'
import { hewn } from '../hut/timber'
import { STONES } from './stones'
import { BLACK, aged, beam, board, GREEN, moss } from './timber'
import { BRIDGES, TRUNK } from './works'

// How one gets over the brook: two bridges of planks, a trunk that has fallen across the gorge, and the stepping stones (stones.ts).

const up: V3 = [0, 1, 0]
function bridge(s: Sink, { a, b, half }: (typeof BRIDGES)[number], seed: number, land: (x: number, z: number) => number): void {
  const go = unit([b[0] - a[0], 0, b[2] - a[2]]), side = cross(go, up), long = Math.hypot(b[0] - a[0], b[2] - a[2]), sag = (u: number): number => -0.32 * Math.sin(u * Math.PI)
  // Two trunks, and planks across them, each as long as it came.
  // (Each is one tree from bank to bank: of three pieces it had a seam in its middle, an art director, 2027-01-02.)
  for (const k of [-1, 1]) hewn(s, { o: add(add(mix3(a, b, 0.5), up, -0.95), side, k * half * 0.62), x: unit(sub(b, a)), y: up, z: side }, { half: [long / 2, 0.6, 0.62], c: aged(seed + k, 0, 0.9), seed: seed + k * 3, e: 0.2, rough: 0.07, bow: sag(0.5), every: 2.4 })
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

/** The trunk across the gorge: a young spruce that came down one winter, its bark half gone, moss where it is damp, stubs of its branches; it is thinner over there. */
function trunk(s: Sink): void {
  const n = 34, m = 14, at = (u: number): V3 => { const f = u * (TRUNK.length - 1), i = Math.min(TRUNK.length - 2, Math.floor(f)); return mix3(TRUNK[i]!, TRUNK[i + 1]!, f - i) }, go = unit([TRUNK.at(-1)![0] - TRUNK[0]![0], -0.03, TRUNK.at(-1)![2] - TRUNK[0]![2]]), side = unit(cross(go, up)), top = cross(side, go)
  const r = (u: number): number => 1.32 - 0.42 * u + 0.9 * Math.exp(-u * 22), rows = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => {
    const u = i / n, a = (j / m) * Math.PI * 2, d = add(side.map((v) => v * Math.cos(a)) as unknown as V3, top, Math.sin(a)), bare = dice(Math.floor(i / 3) * 3 + Math.floor(j / 3) * 17) < 0.4 + 0.25 * Math.sin(a), k = r(u) * (1 + 0.035 * Math.sin(a * 5 + i * 0.7) + (bare ? -0.05 : 0.02 * Math.sin(a * 13 + i)))
    return { p: add(add(at(u), top, -r(u)), d, k), d, c: bare ? aged(i * 0.3 + Math.floor(j / 3), 0.1, 1.05) : mix3([0.3, 0.235, 0.18], [0.2, 0.16, 0.13], dice(i * 3 + j)), bare }
  }))
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const q = [rows[i]![j]!, rows[i + 1]![j]!, rows[i + 1]![j + 1]!, rows[i]![j + 1]!] as const
    s.room(6)
    for (const k of [0, 1, 2, 0, 2, 3] as const) s.corner(...q[k].p, ...q[k].d, q[k].c, q[0].bare ? ALP.beam : ALP.bark)
  }
  for (let i = 0; i < 9; i++) { const u = 0.12 + 0.09 * i, a = dice(i) * 6.28, d = add(side.map((v) => v * Math.cos(a)) as unknown as V3, top, Math.sin(a) * 0.8), o = add(at(u), top, -r(u)); if (Math.sin(a) > 0.55) continue; beam(s, { a: add(o, d, r(u) * 0.7), b: add(add(o, d, r(u) + 0.7 + 1.3 * dice(i + 9)), go, 0.5), w: 0.13, h: 0.13, c: aged(i), seed: i, cracks: 0 }) }
  for (let i = 0; i < 40; i++) { const u = dice(i * 1.7), a = Math.PI * (0.15 + 0.7 * dice(i + 60)), d = add(side.map((v) => v * Math.cos(a)) as unknown as V3, top, Math.sin(a)); if (Math.abs(Math.cos(a)) < 0.35) continue; moss(s, add(add(at(u), top, -r(u)), d, r(u)), unit(d), 0.35 + 0.7 * dice(i + 3) ** 2, i) }
  void GREEN
}
export function* bridges(site: Site): Generator<void> {
  for (const [i, b] of BRIDGES.entries()) {
    site.draw((s) => bridge(s, b, 700 + i * 60, site.land), { solid: true, floor: 'wood', seen: 260 })
    site.draw((s) => lies(s, b, 700 + i * 60, site.land), { seen: 160 })
    site.draw((s) => mossy(s, b, 700 + i * 60, true), { seen: 120 })
    site.draw((s) => mossy(s, b, 700 + i * 60, false), { solid: 'only', floor: 'wood' })
    site.way({ id: b.id, points: [b.a, b.b], pull: b.half * 2 })
    yield
  }
  site.draw(trunk, { solid: true, floor: 'wood', seen: 300 })
  site.way({ id: 'brook.trunk', points: TRUNK, pull: 2 })
  site.way({ id: 'brook.steps', points: [[166.4, 66.95, -173.2], ...STONES.filter((s) => s.flat).map(({ x, z, top }): V3 => [x, top, z]), [194.4, 66.9, -169.7]], pull: 3 })
}
