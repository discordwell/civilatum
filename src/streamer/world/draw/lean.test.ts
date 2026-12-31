import { expect, it } from 'vitest'
import { box, FLOATS, hex, Sink, tube, WORLD } from '../../deadwatch/ending/mesh'
import { lean } from './lean'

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
