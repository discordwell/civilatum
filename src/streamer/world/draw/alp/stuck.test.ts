import { expect, test } from 'vitest'
import type { Floor, Moment } from '../../types'
import { LONG, places, sticks, type Sticks } from './stuck'

const at = places(), long = (it: Sticks): number => it.to.subarray(LONG).reduce((n, on) => n + on, 0)
/** Rolls on so many turns from there. */
function rolls(floor: Floor, turns: number, was?: Sticks): Sticks {
  let it = was ?? sticks({ tick: 0, moments: [] }, { turn: 0, air: 0, floor }, at)
  for (let i = 0, { turn, tick } = it; i < turns * 20; i++) it = sticks({ tick: ++tick, moments: [] }, { turn: (turn += Math.PI / 10), air: 0, floor }, at, it)
  return it
}

// Two blades lay on his cheese in the cellar, and two art directors saw a green line in it (2027-01-01).
test('no blade sticks to his cheese before he has been in the grass', () => {
  expect(long(rolls('stone', 0))).toBe(0)
  expect(long(rolls('dirt', 40))).toBe(0)
  expect(long(rolls('grass', 40))).toBeGreaterThan(0)
})
test('the next bump has them off', () => {
  const it = rolls('grass', 40), bump = { kind: 'land', tick: it.tick + 1, power: 0.4 } as Moment
  expect(long(sticks({ tick: it.tick + 1, moments: [bump] }, { turn: it.turn, air: 0, floor: 'stone' }, at, it))).toBe(0)
})
// Blades that stayed on were strokes of a pen on the red wax, in six pictures of an art director's (2027-01-02).
test('off the grass a blade is gone after a turn or two', () => {
  expect(long(rolls('dirt', 3, rolls('grass', 40)))).toBe(0)
})
