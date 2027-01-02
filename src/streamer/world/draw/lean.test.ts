import { expect, it } from 'vitest'
import { box, FLOATS, hex, Sink, tube, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { lean, sparse } from './lean'

/** What is left of what `draw` draws when corners closer together than `grid` are one: how many triangles, and how many before. */
function left(draw: (s: Sink) => void, grid: number): [after: number, before: number] {
  const s = new Sink()
  s.bevel = 0.045
  draw(s)
  const n = s.n / FLOATS
  return [lean(n, (i, a) => s.data[i * FLOATS + a]!, Uint32Array.from({ length: n }, (_, i) => i), grid).whose.length, n / 3]
}

// Blocks, figures and the sea all go through it (still.ts, troupe.ts, bay.ts), and what it loses is only seen from far away.
it('takes the round edges off a box and leaves its six sides', () => {
  const [after, before] = left((s) => box(s, WORLD, [1, 1, 1], hex(0xffffff)), 0.12)
  expect(before).toBeGreaterThan(12)
  expect(after).toBe(12)
})

it('leaves a pole where it is, however thin', () => {
  const pole = (y: number) => ({ o: [0, y, 0] as const, x: [1, 0, 0] as const, z: [0, 0, 1] as const, rx: 0.02, rz: 0.02 })
  const [after, before] = left((s) => tube(s, [pole(0), pole(8)], { c: hex(0xffffff), segs: 6, caps: false }), 0.12)
  expect(after).toBe(before)
})

/** Triangles of a heap of thin things when one of `every` is left, and how many there were. */
function fewer(draw: (s: Sink) => void, every: number): [after: number, before: number] {
  const s = new Sink()
  draw(s)
  const n = s.n / FLOATS, at = (i: number, a: number): number => s.data[i * FLOATS + a]!
  return [sparse(lean(n, at, Uint32Array.from({ length: n }, (_, i) => i), 0.2), every, at, () => {}), n / 3]
}
const thread = (s: Sink, a: readonly [number, number, number], b: readonly [number, number, number]): void => s.quad(a, b, [b[0], b[1], b[2] + 0.02], [a[0], a[1], a[2] + 0.02], [0, 1, 0], hex(0xffffff), 0)

it('takes blades out of a heap of hay, and leaves the three ropes of a swing', () => {
  const [hay, all] = fewer((s) => { for (let i = 0; i < 60; i++) thread(s, [i * 0.37, 0, (i * 0.71) % 5], [i * 0.37 + 0.3, 2, (i * 0.71) % 5]) }, 4)
  expect(hay).toBe(all / 4)
  const [ropes, were] = fewer((s) => { for (let i = 0; i < 3; i++) thread(s, [i, 0, 0], [i, 9, 0]) }, 4)
  expect(ropes).toBe(were)
})

// The milk can, the lantern and the hen house had holes on weaker machines: what was thinner than the grid had become one sheet out of its two sides (2027-01-01).
it('leaves the two sides of a board apart, where it is told which way each corner looks', () => {
  const s = new Sink()
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (const side of [1, -1] as const) {
    const y = side * 0.1, [a, b, c, d] = [[i, y, j], [i, y, j + 1], [i + 1, y, j + 1], [i + 1, y, j]].map(([x, h, z]) => [x! * 0.3, h!, z! * 0.3] as const) as unknown as [V3, V3, V3, V3]
    s.quad(a, b, c, d, [0, side, 0], hex(0xffffff), 0)
  }
  const n = s.n / FLOATS, at = (i: number, a: number): number => s.data[i * FLOATS + a]!, all = Uint32Array.from({ length: n }, (_, i) => i)
  /** Triangles with corners on both sides. */
  const torn = ({ lies, whose }: ReturnType<typeof lean>): number => Array.from(whose).filter((_, t) => new Set([0, 1, 2].map((c) => at(lies[t * 3 + c]!, 1) > 0)).size > 1).length
  const told = lean(n, at, all, 0.8, undefined, (i, a) => at(i, 3 + a))
  expect(torn(told)).toBe(0)
  expect([1, -1].map((side) => Array.from(told.whose).filter((_, t) => at(told.lies[t * 3]!, 1) === Math.fround(side * 0.1)).length > 4)).toEqual([true, true])
  expect(told.whose.length).toBeLessThan(n / 3 / 3)
})

// On a weaker machine black rags hung in the edge of the ice: its top, its lip and the next piece of the land had each moved their corners by themselves (two art directors, 2027-01-02).
it('opens no gap in snow: neither where two of its pieces meet, nor where its edge bends over', () => {
  const s = new Sink(), N = 24, high = (x: number, z: number): number => 0.3 * Math.sin(x * 1.3) + 0.2 * Math.cos(z * 1.7), p = (i: number, j: number): V3 => [i * 0.25, high(i * 0.25, j * 0.25), j * 0.25]
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) s.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [0, 1, 0], hex(0xffffff), 0)
  // The edge: from there it goes down, and each of its corners looks another way than the one of the top it lies on.
  for (let i = 0; i < N; i++) { const [a, b] = [p(i, 0), p(i + 1, 0)]; s.quad([a[0], a[1] - 0.6, 0], a, b, [b[0], b[1] - 0.6, 0], [0, 0.5, -0.87], hex(0xffffff), 0) }
  const n = s.n / FLOATS, at = (i: number, a: number): number => s.data[i * FLOATS + a]!, all = Uint32Array.from({ length: n }, (_, i) => i)
  /** The sides that only one triangle has. */
  const rim = (corners: ArrayLike<number>): string[] => {
    const many = new Map<string, number>(), name = (i: number): string => [0, 1, 2].map((a) => at(i, a).toFixed(4)).join()
    for (let t = 0; t < corners.length; t += 3) for (let c = 0; c < 3; c++) { const key = [name(corners[t + c]!), name(corners[t + ((c + 1) % 3)]!)].sort().join(' '); many.set(key, (many.get(key) ?? 0) + 1) }
    return [...many].filter(([, k]) => k === 1).map(([key]) => key)
  }
  const were = new Set(rim(all)), opened = ({ lies }: ReturnType<typeof lean>): number => rim(lies).filter((side) => !were.has(side)).length, looks = (i: number, a: number): number => at(i, 3 + a)
  const skin = lean(n, at, all, 0.8, undefined, looks, () => true)
  expect(opened(lean(n, at, all, 0.8, undefined, looks))).toBeGreaterThan(0)
  expect(opened(skin)).toBe(0)
  expect(skin.whose.length).toBeLessThan(n / 3 / 2)
})
