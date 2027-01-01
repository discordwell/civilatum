import { expect, it } from 'vitest'
import { box, FLOATS, hex, Sink, tube, WORLD } from '../../deadwatch/ending/mesh'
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
