// The engine decides a ball's prize as it drops; the board and the fall drawn over it are other files.
import { expect, it } from 'vitest'
import { BINS, FALL_SEC, ballAt, ballPath, binAt } from './board'
import { SLOT_LOOK } from './draw'
import { SLOT_TABLE, createMachine, land, spin } from './engine'

it('every ball is seen to fall into the bin the engine paid it from, and the bin says what it pays', () => {
  const m = createMachine(8)
  const seen = new Set<string>()
  for (let t = 0; t < 2000; t++) {
    spin(m, 100, 1, t)
    for (const d of land(m, t)) {
      expect(BINS[binAt(ballAt(ballPath(d), FALL_SEC).x)]!.slot).toBe(d.slot)
      expect(SLOT_LOOK[d.slot].label).toBe(`${SLOT_TABLE[d.slot].pays}×`)
      seen.add(d.slot)
    }
  }
  expect([...seen].sort()).toEqual(Object.keys(SLOT_TABLE).sort())
})
