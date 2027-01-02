import { expect, it } from 'vitest'
import { dice } from '../../../../deadwatch/ending/mesh'
import { petals } from './litter'

// Some forty of them round him, as red as his wheel, had taken the red from it (two art directors, 2027-01-02).
it('fewer than ten petals lie within three wheels of him, wherever he rides', () => {
  let n = 0
  const all = petals(() => dice(++n * 3.7)), near: number[] = []
  for (let s = -34; s <= 10; s++) for (let t = -12; t <= 12; t++) near.push(all.filter((p) => Math.hypot(p.s - s, p.t - t) < 3 * 2.6).length)
  expect(all.length).toBeGreaterThan(15)
  expect(Math.max(...near)).toBeLessThan(10)
})
