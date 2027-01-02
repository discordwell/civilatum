import { describe, expect, it } from 'vitest'
import { box, hex, Sink, stamp, tube, turned, WORLD, type V3 } from '../../../deadwatch/ending/mesh'
import { ALP } from '../../alp/stuff'
import { skin, timber } from '../../alp/places/yard/form'
import { STEP } from '../gpu'
import { axes, LAID, pieceOf } from './axes'

// The axes are read off the order in which the drawing tools put their corners down. Whoever changes that order sees nothing break but the grain of all timber.

const read = (draw: (s: Sink) => void) => {
  const s = new Sink()
  draw(s)
  const work = axes(s.data, s.n)
  let it = work.next()
  while (!it.done) it = work.next()
  const d = it.value
  return Array.from({ length: s.n / 10 }, (_, i) => ({ along: d[i * LAID]! / STEP, across: d[i * LAID + 1]! / STEP, long: d[i * LAID + 2]! / STEP, wide: d[i * LAID + 3]! / STEP, own: d[i * LAID + 4]!, at: [...s.data.subarray(i * 10, i * 10 + 3)] as unknown as V3 }))
}
const wood = hex(0x8f8171)

describe('how a thing lies on its own axes', () => {
  for (const bevel of [0, 0.045]) for (const yaw of [0, 0.7]) it(`grain runs along a beam${bevel ? ' with worn edges' : ''}, turned by ${yaw}, and rings are on its two ends`, () => {
    const f = turned([3, 2, 1], yaw, 0.2), all = read((s) => { s.bevel = bevel; box(s, f, [1, 0.5, 6], wood, ALP.beam) }), ends = all.filter((c) => c.long < 0)
    // An end is its face, and with worn edges the two of them that are laid beside it.
    expect(ends).toHaveLength(bevel ? 36 : 12)
    const z = (c: (typeof all)[number]): number => (c.at[0] - 3) * f.z[0] + (c.at[1] - 2) * f.z[1] + (c.at[2] - 1) * f.z[2]
    for (const c of ends) expect(Math.abs(z(c))).toBeGreaterThan(5.9)
    // From one end to the other, whichever it begins at: but the same one all round.
    const sides = all.filter((c) => c.long > 0), way = Math.sign((sides[0]!.along - 6) * z(sides[0]!))
    for (const c of sides) expect(c.along).toBeCloseTo(6 + way * z(c), 1)
    // One tree, and a number for each of its four sides.
    expect(new Set(all.map((c) => pieceOf(c.own))).size).toBe(1)
    expect(new Set(sides.map((c) => c.own)).size).toBe(4)
  })
  it('knows the four sides of a beam that an axe has squared, and how large its ends are, wherever their fans begin', () => {
    // Half as high and half as wide as it is, and so much of each edge is off.
    const [h, w, e] = [0.2, 1.5, 0.05], round = [[h, w - e], [h - e, w], [e - h, w], [-h, w - e], [-h, e - w], [e - h, -w], [h - e, -w], [h, e - w]] as const
    for (const mid of [true, false]) {
      const all = read((s) => {
        for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) { const at = (n: number, j: number): V3 => [n * 4, ...round[j % 8]!]; for (const p of [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i, k), at(i + 1, k + 1), at(i + 1, k)]) s.corner(...p, 0, ...round[k]!, wood, ALP.board) }
        for (const [x, n] of [[0, -1], [12, 1]] as const) for (let k = mid ? 0 : 1; k < (mid ? 8 : 7); k++) for (const p of [mid ? [0, 0] as const : round[0]!, round[k]!, round[(k + 1) % 8]!]) s.corner(x, ...p, n, 0, 0, wood, ALP.cut)
      })
      const sides = all.filter((c) => c.long > 0), ends = all.filter((c) => c.long < 0)
      expect(new Set(all.map((c) => pieceOf(c.own))).size).toBe(1)
      for (const c of sides) { expect(c.long).toBeCloseTo(12, 1); expect(c.wide).toBeGreaterThan(0); expect(c.across).toBeLessThanOrEqual(c.wide + 0.01) }
      expect([...new Set(sides.map((c) => +c.wide.toFixed(1)))].sort()).toEqual([0.3, 3])
      expect(ends).toHaveLength(mid ? 48 : 36)
      for (const c of ends) { expect([-c.long, c.wide].sort().map((x) => +x.toFixed(1))).toEqual([0.4, 3]); expect(Math.hypot(c.along, c.across)).toBeCloseTo(Math.hypot(c.at[1], c.at[2]), 1) }
    }
  })
  it('goes along a trunk from ring to ring and once round it, and its lids are ends with the heart in the middle', () => {
    const all = read((s) => tube(s, [[0, 2], [3, 1.5], [9, 1]].map(([y, r]) => ({ o: [0, y!, 0] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r!, rz: r! })), { c: wood, stuff: ALP.bark, segs: 16 }))
    const skin = all.filter((c) => c.long > 0), lids = all.filter((c) => c.long < 0)
    expect(lids.length).toBe(16 * 3 * 2)
    for (const c of skin) expect(c.along).toBeCloseTo(c.at[1], 0)
    for (const c of skin) expect(c.wide).toBeLessThan(0)
    expect(Math.max(...skin.map((c) => c.across))).toBeCloseTo(-skin[0]!.wide, 1)
    for (const c of lids) expect(Math.hypot(c.along, c.across)).toBeCloseTo(Math.hypot(c.at[0], c.at[2]), 1)
  })
  // The racks of the cellar, the benches, the tub: nothing of them had known its grain, and that ran across the staves (an art director, 2027-01-02).
  it('knows the grain of whatever is built with the tools of the yard, seen from either side', () => {
    for (const flip of [false, true]) {
      const all = read((s) => skin(s, 3, 4, (u, v) => [u, v * 5, 0.1 * Math.sin(u * 3)], { c: wood, stuff: ALP.board, flip }))
      for (const c of all) { expect(c.along).toBeCloseTo(c.at[1], 1); expect(c.long).toBeCloseTo(5, 1) }
    }
    const beam = read((s) => timber(s, [1, 2, 3], [1, 2, 15], { high: 0.4, wide: 0.5, c: wood, stuff: ALP.beam, cut: ALP.cut, n: 3 }))
    for (const c of beam.filter((c) => c.long > 0)) expect(c.along).toBeCloseTo(c.at[2] - 3, 0)
    expect(beam.every((c) => c.long)).toBe(true)
  })
  for (const inside of [false, true]) it(`lays the courses of a vault along it, one over the other round its arch, seen from ${inside ? 'inside' : 'outside'}`, () => {
    const at = (u: number, z: number): V3 => [Math.cos(Math.PI * u) * 10, 5 + Math.sin(Math.PI * u) * 10, z], n = 12
    const all = read((s) => {
      for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
        const [a, b, c, d] = [at(i / n, j * 3), at((i + 1) / n, j * 3), at((i + 1) / n, j * 3 + 3), at(i / n, j * 3 + 3)]
        for (const [k, p] of (inside ? [a, d, c, a, c, b] : [a, b, c, a, c, d]).entries()) s.corner(...p, 0, 1, k / 9, wood, ALP.wall)
      }
    })
    for (const c of all) expect(c.along).toBeCloseTo(c.at[2], 1)
    for (const c of all) expect(Math.abs(c.across)).toBeCloseTo((Math.acos(Math.max(-1, Math.min(1, c.at[0] / 10))) / Math.PI) * 2 * 10 * n * Math.sin(Math.PI / 2 / n), 1)
  })
  it('is the same for a part that is stamped, and says nothing of what is not of the alp', () => {
    const part = new Sink()
    box(part, WORLD, [4, 0.2, 1], wood, ALP.board)
    const all = read((s) => { stamp(s, part, turned([5, 5, 5], 1)); box(s, WORLD, [1, 1, 1], wood, 30) })
    expect(all.slice(0, 36).filter((c) => c.long < 0)).toHaveLength(12)
    expect(all.slice(36).every((c) => !c.long && !c.wide)).toBe(true)
  })
})
