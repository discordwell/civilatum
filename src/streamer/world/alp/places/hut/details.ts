import { add, dice, mix3, turned, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { rope } from './hoist'
import { roofAt, WALL } from './plan'
import { bead, between, cap, each, GREY, hewn, HONEY, once, place, pole, SILVER, skin, stone } from './timber'

// What hangs along the eastern wall under the eave, where the path goes by, and who has built under the beams. Everything has its peg.

const X = WALL.x + 0.9
const peg = (s: Sink, y: number, z: number, long = 1.5): void => pole(s, turned([X + long / 2 - 0.9, y, z], 0, 0, 0.16), { half: long, r: [0.3, 0.24], c: HONEY, seed: z, sides: 7, knots: 0, crook: 0.02 })

/** The long ladder lies on three pegs; whoever needs it takes it down. Two poles that were one trunk, and rungs of ash. */
function ladder(site: Site): void {
  const [z0, z1] = [-33, 12], y = 55.4, x = X + 1.1
  for (const k of [1, -1]) once(site, 'ladder', [x, y + k * 2.7, (z0 + z1) / 2], -Math.PI / 2, 0, (s) => pole(s, turned([x, y + k * 2.7, (z0 + z1) / 2], -Math.PI / 2), { half: (z1 - z0) / 2, r: [0.62, 0.44], c: each(SILVER, k + 5), seed: 21, sides: 9, crook: 0.25, knots: 5 }), { seen: 420 })
  once(site, 'rungs', [x, y, (z0 + z1) / 2], 0, Math.PI / 2, (s) => { for (let i = 0; i < 10; i++) { const z = z0 + 2.2 + i * 4.5; if (i !== 6) pole(s, turned([x, y, z], 0, 0, Math.PI / 2 + 0.03 * (dice(i) - 0.5)), { half: 3.3, r: [0.29, 0.29], c: i === 3 ? HONEY : each(GREY, i), seed: i, sides: 7, knots: 0, crook: 0.03 }) } }, { seen: 420 })
  site.draw((s) => {
    for (const z of [z0 + 6, z0 + 22, z1 - 5]) { peg(s, y - 3.5, z, 1.9); peg(s, y + 1.7, z, 1.9) }
    // One rung is missing, and in its place somebody has tied a rope.
    const z = z0 + 2.2 + 6 * 4.5
    rope(s, [x, y - 2.6, z], [x, y + 2.6, z], 0.17)
    for (const k of [1, -1]) for (let i = 0; i < 3; i++) rope(s, [x + 0.62, y + k * 2.7 - 0.5 + i * 0.4, z - 0.4], [x + 0.62, y + k * 2.7 - 0.5 + i * 0.4, z + 0.4], 0.14, 0, undefined, 1)
  }, { seen: 200 })
}
/** The scythe hangs by its handle; its edge is thin and bright, and looks to the wall. */
function scythe(site: Site): void {
  const o: V3 = [X + 0.7, 57.5, 33], foot: V3 = [X + 0.5, 34.6, 30.2], g = between(foot, o)
  once(site, 'snath', g.f.o, g.yaw, g.roll, (s) => {
    pole(s, g.f, { half: g.half + 1.2, r: [0.34, 0.27], c: [0.6, 0.5, 0.38], seed: 31, sides: 9, crook: 0.7, knots: 1 })
    for (const u of [0.1, 0.62]) { const a = place(g.f, [g.half * (u * 2 - 1), 0, 0]), b = between(a, add(a, [0.6, 0.6, 2.6])); pole(s, b.f, { half: b.half, r: [0.26, 0.3], c: HONEY, seed: 3, sides: 8, knots: 0, crook: 0.05 }) }
  }, { seen: 420 })
  site.draw((s) => {
    // (As crooked as it has grown, its peg is where its handle is.)
    { const u = g.half * 0.9, at = place(g.f, [u, 0.7 * hills(u / 13, 31, 8), 0.7 * hills(u / 13, 40, 8)]); peg(s, at[1] - 0.1, at[2] + 0.42, 1.7) }
    // The blade: a long bow of iron, thick at its back.
    const N = 14, rows = Array.from({ length: N + 1 }, (_, i): V3[] => {
      const u = i / N, z = foot[2] + 0.6 + 13.2 * u, y = foot[1] - 0.4 + 2.5 * Math.sin(u * 1.75) - 1.1 * u, w = 1.25 * (1 - u) ** 0.55 + 0.05, x = foot[0]
      return [[x + 0.16, y + w * 0.5, z], [x + 0.2, y + w * 0.36, z], [x + 0.03, y - w * 0.5, z], [x - 0.03, y - w * 0.5, z], [x - 0.1, y + w * 0.36, z], [x, y + w * 0.54, z]]
    })
    skin(s, rows, (_, j) => (j === 1 || j === 2 ? [0.56, 0.57, 0.58] : [0.24, 0.23, 0.22]), ALP.iron)
    cap(s, [...rows[0]!].reverse(), [0, 0, -1], [0.24, 0.23, 0.22], ALP.iron)
    rope(s, add(foot, [0.3, 0.3, -0.5]), add(foot, [0.3, -0.5, 1]), 0.14, 0, [0.3, 0.28, 0.26], 1)
    // Beside it the horn with the whetstone, and a rake whose teeth have all been there once.
    const horn = Array.from({ length: 7 }, (_, i): V3[] => { const u = i / 6, r = 0.18 + 0.52 * u ** 0.8, c: V3 = [X + 0.5, 50.5 + 3.6 * u, 39.4 - 0.9 * (1 - u) ** 2]; return Array.from({ length: 9 }, (_, j): V3 => { const a = -(j / 9) * Math.PI * 2; return [c[0] + Math.cos(a) * r * 0.8, c[1], c[2] + Math.sin(a) * r] }) })
    skin(s, horn, (i) => mix3([0.5, 0.42, 0.3], [0.2, 0.16, 0.12], 1 - i / 6), ALP.horn)
    stone(s, turned([X + 0.5, 54.6, 39.4], 0, 0, Math.PI / 2 - 0.1), [1, 0.2, 0.26], [0.45, 0.46, 0.47], 5, { fine: 8, square: 0.1, flat: 2 })
    peg(s, 53.5, 40.2, 1)
    // The rake stands on two of them, and leans on a third.
    for (const z of [39.3, 43.5]) peg(s, 32.45, z, 1.1)
    peg(s, 58.5, 43.75, 1.2)
  }, { seen: 260 })
  const r = between([X + 0.5, 33, 41.5], [X + 0.8, 62, 43.4])
  once(site, 'rake', r.f.o, r.yaw, r.roll, (s) => pole(s, r.f, { half: r.half, r: [0.3, 0.22], c: SILVER, seed: 8, sides: 8, crook: 0.3, knots: 2 }), { seen: 420 })
  site.draw((s) => {
    const head: Frame = turned([X + 0.55, 33.2, 41.5], Math.PI / 2)
    hewn(s, head, { half: [4.4, 0.36, 0.3], c: SILVER, seed: 9, e: 0.12, every: 4 })
    for (let i = 0; i < 11; i++) if (i !== 3 && i !== 8) pole(s, turned(place(head, [-3.9 + i * 0.78, -0.75, 0]), 0, 0, Math.PI / 2 + 0.05 * (dice(i) - 0.5)), { half: 0.62, r: [0.09, 0.14], c: each(HONEY, i), seed: i, sides: 5, knots: 0, crook: 0, every: 2 })
  }, { seen: 260 })
}
/** Two swallows have built here every year: a cup of mud, bead upon bead, with a straw in it here and there. From these spots they fly (`folk2`). */
export const NESTS: readonly { at: V3; out: V3 }[] = [{ at: [18.9, roofAt(21) - 5.2, WALL.z + 0.3], out: [0, 0, 1] }, { at: [WALL.x + 0.3, 66.6, 8.5], out: [1, 0, 0] }, { at: [WALL.x + 0.3, 66.4, 26.5], out: [1, 0, 0] }]
function nests(site: Site): void {
  site.draw((s) => {
    for (const [n, { at, out }] of NESTS.entries()) {
      const side: V3 = [out[2], 0, -out[0]], mud = (k: number): RGB => each(mix3([0.42, 0.36, 0.28], [0.55, 0.49, 0.4], dice(k)), k, 0.16)
      for (let row = 0; row < 8; row++) { const u = row / 7, r = 1.25 * Math.sin(0.25 + u * 1.3), y = -1.5 + 1.75 * u, m = 5 + row; for (let i = 0; i <= m; i++) { const a = (i / m) * Math.PI + 0.1 * (row % 2), k = n * 200 + row * 20 + i, p = add(add([at[0], at[1] + y, at[2]], side, Math.cos(a) * r), out, Math.sin(a) * r * 0.95); bead(s, p, [0.24, 0.16, 0.22], mud(k), ALP.soil) } }
      const rim = Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * Math.PI; return add(add([at[0], at[1] + 0.12, at[2]], side, Math.cos(a) * 1.15), out, Math.sin(a) * 1.1) })
      s.room(33)
      for (let i = 0; i < 10; i++) for (const p of [[at[0], at[1] + 0.1, at[2]] as V3, rim[i]!, rim[i + 1]!]) s.corner(p[0], p[1], p[2], 0, 1, 0, [0.09, 0.075, 0.06], ALP.soil)
      for (let i = 0; i < 6; i++) { const a = 0.4 + i * 0.45, p = add(add([at[0], at[1] - 0.2 - 0.9 * dice(i + n), at[2]], side, Math.cos(a) * 1.2), out, Math.sin(a) * 1.15), g = between(p, add(p, [0.5 * (dice(i) - 0.5), -0.6 - 0.5 * dice(i + 4), 0.4 * dice(i + 2)])); pole(s, g.f, { half: g.half, r: [0.022, 0.016], c: [0.72, 0.62, 0.4], seed: i, sides: 3, knots: 0, crook: 0, every: 9, stuff: ALP.straw }) }
    }
  }, { seen: 160 })
}
export function* details(site: Site): Generator<void, void, void> {
  ladder(site)
  yield
  scythe(site)
  yield
  nests(site)
}
