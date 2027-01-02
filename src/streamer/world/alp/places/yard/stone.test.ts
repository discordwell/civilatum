import { expect, it } from 'vitest'
import { cheese, T } from '../../../games/alp/bed'
import { HIS } from './cheeses'
import { CELLAR, FLOOR } from './stone'

/** Metres from there to the nearest edge of the flagstone it lies on; less than nothing: in a joint. */
const inside = (x: number, z: number): number => Math.max(...CELLAR.map(({ at, round }) => Math.min(...round.map(([ax, az], i) => {
  const [bx, bz] = round[(i + 1) % round.length]!, [ex, ez] = [bx - ax, bz - az], off = (px: number, pz: number): number => (ex * (pz - az) - ez * (px - ax)) / Math.hypot(ex, ez)
  return off(x - at[0], z - at[1]) * Math.sign(off(0, 0))
}))))

// The first picture of the game, and he stood over a black gap (two art directors, 2027-01-02).
it('he comes down from his shelf onto a flagstone, and stands on one in the aisle', () => {
  const [x, , z] = cheese({ at: [HIS.x + 0.1, HIS.y, HIS.z], yaw: 0, floor: FLOOR }, T.down).at
  expect(inside(x, z)).toBeGreaterThan(1)
  expect(inside(9, -28.5)).toBeGreaterThan(1)
})
