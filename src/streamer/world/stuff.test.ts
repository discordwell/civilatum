import { expect, test } from 'vitest'
import { STUFF } from './types'

// Two builders had taken the same number for two materials, git joined them without a word, and all the wires of the basket stood before him again (2026-12-30).
test('every material has a number of its own', () => {
  const numbers = Object.values(STUFF)
  expect(new Set(numbers).size).toBe(numbers.length)
})
