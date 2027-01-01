import { expect, test } from 'vitest'
import { Sink } from '../../deadwatch/ending/mesh'
import { pack, PACKED } from '../draw/gpu'
import { BOARD, KEPT, KEPT_BOARD, UNCUT } from '../draw/kept'
import { STUFF } from '../types'
import { corner, KINDS, sheet, type Kind } from './grown'
import { ALP } from './stuff'

// What a corner knows beside its colour stands in the same three numbers as that: if either side changes how, every leaf of the alp has the wrong veins and the wrong green, and no type says so.
test('a corner of what has grown comes out of the packing with its colour, its place on the leaf, its kind and its sway', () => {
  const s = new Sink(), all = Object.keys(KINDS) as Kind[], asked = all.map((kind, i) => ({ kind, u: -1 + (2 * i) / (all.length - 1), v: i / (all.length - 1), c: [0, 0.5, 0.999].map((k) => (k + i * 0.013) % 1) as [number, number, number], sway: (i % 5) / 4 }))
  s.room(asked.length * 3)
  for (const { kind, u, v, c, sway } of asked) for (let k = 0; k < 3; k++) corner(s, [k, k % 2, 0], [0, 0, 1], c, kind, u, v, sway)
  const out = pack(s.data, s.n), short = new Int16Array(out.buffer)
  asked.forEach(({ u, v, c, sway }, i) => {
    const at = i * 3 * PACKED, lies = short.subarray((at + 20) / 2, (at + 28) / 2)
    c.forEach((value, k) => expect(out[at + 16 + k]! / 255).toBeCloseTo(value, 1.9))
    expect(lies[0]! / 16380 - 1).toBeCloseTo(u, 2)
    expect(lies[1]! / 32760).toBeCloseTo(v, 2)
    expect(lies[2]).toBe(i)
    expect(lies[3]! / 63).toBeCloseTo(sway, 1.5)
  })
})
// It was 90 at first, which is a screen that keeps its colour in a plan (40 and 50): such a one would have been read as a leaf, and have swayed in the wind (2026-12-31).
test('no stuff of the island has the number of what has grown, whatever is added to it', () => {
  expect(Object.values(STUFF).flatMap((n) => [0, 10, KEPT, UNCUT, KEPT_BOARD, BOARD].map((more) => n + more))).not.toContain(ALP.grown)
  expect(ALP.grown).toBeLessThan(256)
})
test('a sheet is solid from the side its normals look to: up where v goes away and u to the left, and `flip` turns it over', () => {
  for (const flip of [false, true]) {
    const s = new Sink()
    sheet(s, (u, v) => [-u, 0, -v], { kind: 'earth', net: [1, 1], c: [0.3, 0.2, 0.1], flip })
    expect(s.data[4]).toBeCloseTo(flip ? -1 : 1)
  }
})
