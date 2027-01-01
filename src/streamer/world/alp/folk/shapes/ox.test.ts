import { expect, it } from 'vitest'
import { AT, NUMBERS } from '../../../cast/craft/clay'
import { sculpt, STUFFS } from '../../../cast/craft/figure'
import { GREG } from './ox'

it('keeps short hairs on their bones and within the triangle budget', () => {
  const work = sculpt(GREG, 2)
  let made = work.next()
  while (!made.done) made = work.next()
  const { data: d, ix } = made.value
  expect(ix.length / 3).toBeLessThanOrEqual(120000)
  expect(d.every(Number.isFinite)).toBe(true)

  // The three corners must travel together when the jaw slides or the neck turns.
  let hairs = 0, longest = 0, torn = 0, blunt = 0
  const hide = STUFFS.indexOf('hide')
  for (let j = 0; j < ix.length; j += 3) {
    const a = ix[j]! * NUMBERS, b = ix[j + 1]! * NUMBERS, c = ix[j + 2]! * NUMBERS
    if (d[a + AT.stuff] !== hide || d[a + AT.marks + 3]! >= 0 || d[a + AT.marks + 1]! >= 8) continue
    if (d[a + AT.wrap] !== -1 || d[b + AT.wrap] !== 1 || d[c + AT.wrap] !== 0 || d[c + AT.wrap + 1] !== 1) blunt++
    hairs++
    for (let k = AT.bones; k < AT.stuff; k++) {
      if (d[a + k] !== d[b + k] || d[a + k] !== d[c + k]) torn++
    }
    const delta = (i: number) => d[c + i]! - 0.5 * (d[a + i]! + d[b + i]!)
    longest = Math.max(longest, Math.hypot(delta(0), delta(1), delta(2)))
  }
  expect(hairs).toBeGreaterThan(0)
  expect(torn).toBe(0)
  expect(blunt).toBe(0)
  expect(longest).toBeLessThanOrEqual(0.2)
})
