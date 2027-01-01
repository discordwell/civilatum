import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { APART, LEAVES, LIES, lying, MOST } from './lying'

const WHEEL = 2.6
/** How many points its outline has, seen from above: corners of the smallest shape without a dent round all of it. */
function outline(draw: (s: Sink) => void): number {
  const s = new Sink(), p: [number, number][] = []
  draw(s)
  for (let i = 0; i < s.n; i += FLOATS) p.push([s.data[i]!, s.data[i + 2]!])
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (all: [number, number][]): number => {
    const h: [number, number][] = []
    for (const q of all) {
      while (h.length > 1 && (h.at(-1)![0] - h.at(-2)![0]) * (q[1] - h.at(-2)![1]) - (h.at(-1)![1] - h.at(-2)![1]) * (q[0] - h.at(-2)![0]) <= 1e-9) h.pop()
      h.push(q)
    }
    return h.length - 1
  }
  return half(p) + half(p.reverse())
}

it('lies in groups with room between them: wherever he is, at most three within four wheels', () => {
  const work = lying(() => true, () => 9)
  let step = work.next()
  while (!step.done) step = work.next()
  const all = step.value, most = Math.max(...all.flatMap((a) => [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const r = i ? 2.5 * WHEEL : 0, x = a.x + r * Math.cos(i * 1.05), z = a.z + r * Math.sin(i * 1.05)
    return all.filter((b) => Math.hypot(b.x - x, b.z - z) < 4 * WHEEL).length
  })))
  expect(all.length).toBeGreaterThan(500)
  expect(most).toBeLessThanOrEqual(MOST)
  expect(APART).toBeGreaterThan(8 * WHEEL)
})

it('no stone has a corner in its outline, and no leaf is a pane', () => {
  // Regression (2027-01-01): as plants of the meadow they had their plainest net from six metres on, stones of five corners and leaves of two, and lay before him like folded paper in 15 of 44 pictures.
  for (const { id, draw, between, plain } of LIES) expect([id, outline(draw) >= 24, outline(between!.draw) >= 20, between!.upto * 0.4 > 20, plain! * 0.4 >= 8]).toEqual([id, true, true, true, true])
  for (const { id, draw } of LEAVES) expect([id, outline(draw) >= 14]).toEqual([id, true])
})
