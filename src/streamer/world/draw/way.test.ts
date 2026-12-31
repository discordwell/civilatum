import { expect, test } from 'vitest'
import type { V3 } from '../../deadwatch/ending/mesh'
import { lens } from '../land/lens'
import { whole } from './way'

// The best picture of an hour, his face just before the fall, had a mug before it (2026-12-31). What stands between the eye and him goes, and what stands beside him does not.
const him: V3 = [0, 1.95, 0], shot = lens({ at: [-9, 4, 0], aim: him, up: [0, 1, 0], wide: 0.9 }, 1600, 900)
const box = ([x, y, z]: V3, r: number): number => whole([x - r, y - r, z - r], [x + r, y + r, z + r], him, shot)

test('what stands before him goes', () => {
  expect(box([-4, 2.6, 0], 0.7)).toBe(1)
  // Right before the lens, at the edge of the picture.
  expect(box([-7, 3.4, 1.1], 0.6)).toBe(1)
})
test('what stands beside him, behind him or far off stays, and so does a house', () => {
  expect(box([-4, 1, 4], 0.7)).toBe(0)
  expect(box([4, 2, 0], 1.5)).toBe(0)
  expect(box([0, 1, 1.6], 0.5)).toBe(0)
  expect(box([-4, 4, 5], 5)).toBe(0)
  // A plank on his way to where he is.
  expect(whole([-7, -0.1, -1], [-1, 0.1, 1], him, shot)).toBe(0)
})
test('what he can steer to stays, however large it stands beside him', () => {
  // The anvil of the stunt lot went just when he could have had it (2026-12-31).
  const anvil = [[-4.3, 0.2, 1.9], [-1.7, 2.3, 4.5]] as const, balloon = [[-6.6, 2.2, 1], [-5, 3.8, 2.6]] as const
  expect([whole(...anvil, him, shot), whole(...anvil, him, shot, false)]).toEqual([1, 0])
  expect(whole(...balloon, him, shot, false)).toBe(1)
})
test('in the pause a tree before him goes too, and beside him it stays', () => {
  const still = { ...shot, still: true }, tree = [[-8, 0, -5], [-1, 12, 5]] as const
  expect(whole(...tree, him, shot)).toBe(0)
  expect(whole(...tree, him, still)).toBe(1)
  expect(whole([2, 0, -5], [9, 12, 5], him, still)).toBe(0)
})
