import { expect, it } from 'vitest'
import { diceOf } from '../land/noise'
import { floorNo } from '../solid/floors'
import type { Land } from '../types'
import { grownParts } from './tufts'

// Grass is sown by the place alone, and drawn only where some grows: whoever leaves out a part of a field too many has a bald patch on a meadow that nobody has touched.
it('leaves out no blade that has grass under it, and draws none twice', () => {
  const side = 101, cell = 2, half = 100, roll = diceOf('meadow'), grass = floorNo('grass'), road = floorNo('road')
  const floor = new Uint8Array(side * side).fill(road)
  for (let n = 0; n < 7; n++) {
    const [x, z, r] = [roll() * side, roll() * side, 1 + roll() * 9]
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) if (Math.hypot(i - x, j - z) < r) floor[j * side + i] = grass
  }
  const land = { half, side, cell, floor } as unknown as Land
  for (const apart of [0.235, 0.42, 0.95, 0.75]) for (let n = 0; n < 12; n++) {
    const all = { x0: Math.floor(((roll() * 2 - 1.2) * half) / apart), z0: Math.floor(((roll() * 2 - 1.2) * half) / apart), wide: 20 + Math.floor(roll() * 90), deep: 20 + Math.floor(roll() * 90) }
    const parts = grownParts(land, all, apart)
    for (let j = all.z0; j < all.z0 + all.deep; j++) for (let i = all.x0; i < all.x0 + all.wide; i++) {
      const drawn = parts.filter((p) => i >= p.x0 && i < p.x0 + p.wide && j >= p.z0 && j < p.z0 + p.deep).length
      expect(drawn).toBeLessThan(2)
      // The nearest points of the land decide what is under it, and where two floors meet the edge may bulge.
      const [u, v] = [(i * apart + half) / cell, (j * apart + half) / cell]
      if (u < 0 || v < 0 || u > side - 1 || v > side - 1) continue
      const grows = [Math.floor(u), Math.ceil(u)].some((a) => [Math.floor(v), Math.ceil(v)].some((b) => floor[b * side + a] === grass))
      if (grows && !drawn) throw new Error(`nothing is drawn at ${(i * apart).toFixed(1)}, ${(j * apart).toFixed(1)}, ${apart} m apart, and there is grass`)
    }
  }
})
