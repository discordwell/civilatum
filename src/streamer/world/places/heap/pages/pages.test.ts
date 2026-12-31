import { expect, it } from 'vitest'
import type { V3 } from '../../../types'
import { frameOf, knocked, type Page } from './index'
import { HALF } from './leaf'

/** The highest point of a page that is open (its corners curl towards whoever reads it), where his wheel is: it is a metre broad and two long. */
function highest(p: Page, foot: V3): number {
  const f = frameOf(p, [foot[0] - 9, foot[1], foot[2]], 1, knocked(p, foot))
  let most = 0
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
    const [u, v] = [(i / 10) * HALF[0] * p.size, (j / 10) * HALF[1] * p.size], up = (1 - Math.cos(Math.hypot(u, v) * 0.13)) / 0.13, [x, y, z] = ([0, 1, 2] as const).map((a) => f.o[a] + f.x[a] * u + f.y[a] * v + f.z[a] * up)
    if (Math.hypot(x! - foot[0], z! - foot[2]) < 0.75) most = Math.max(most, y! - foot[1])
  }
  return most
}
const page = (size: number): Page => ({ at: [0, 40, 0], out: Math.PI, lean: 0.35, seed: 3, what: null, size })

it('a page never stands in the middle of his wheel: before that it lies on its back', () => {
  for (const size of [0.7, 1, 1.3]) for (let x = -3; x <= 3; x += 0.1) for (const z of [-1.5, 0, 1.5]) expect(highest(page(size), [x, 40, z])).toBeLessThan(0.6)
})
it('and stands where he can read it as he comes', () => {
  expect(knocked(page(1), [-6, 40, 0])).toBe(0)
  expect(knocked(page(1), [0, 48, 0])).toBe(0)
})
