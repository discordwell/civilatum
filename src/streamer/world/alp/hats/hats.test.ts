import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { fleshed } from '../../cast/craft/flesh'
import { hats } from '../../hats'
import { hatOf, rises, sinks } from '../../hero/hats'
import { alpHats } from './index' // not '.': that is hats.ts beside this folder

/** The highest and the lowest corner of a hat within so much of its axis, in metres. */
function reach(s: Sink, r: number): { low: number; high: number } {
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i < s.n; i += FLOATS) {
    const [x, y, z] = [s.data[i]!, s.data[i + 1]!, s.data[i + 2]!]
    if (Math.hypot(x, z) > r) continue
    low = Math.min(low, y)
    high = Math.max(high, y)
  }
  return { low, high }
}

it('each hat of the alp stands on something and ends about where the next one is set down', () => {
  const s = new Sink()
  for (const hat of alpHats) {
    s.clear()
    hat.draw(s, 0, {})
    const all = fleshed(s, 1), { low } = reach(all, 9), { high } = reach(all, 0.35)
    expect(low, `${hat.id}: its foot`).toBeGreaterThan(-0.06)
    expect(low, `${hat.id}: its foot`).toBeLessThan(0.06)
    // A stalk or a leaf may look out over it, and goes into the next one.
    expect(high, `${hat.id}: its top`).toBeGreaterThan(hat.tall - 0.07)
  }
})

it('one inside the other they still go up, in any order, and an island hat sits where it always sat', () => {
  for (const under of alpHats) for (const over of alpHats) expect(rises(under, over), `${over.id} on ${under.id}`).toBeGreaterThan(0.02)
  for (const under of hats) for (const over of hats) expect(sinks(under, over)).toBe(0)
  expect(sinks(null, hats[0]!)).toBe(0)
  for (const hat of alpHats) expect(hatOf(hat.id)).toBe(hat)
})
