import { expect, it } from 'vitest'
import { thousands } from './hudText'

it('thousands groups digits the way the HUD always showed them', () => {
  for (const n of [0, 7, 999, 1000, 2000, 12345, 1234567, -250, -12345, 347.4, 999.6]) {
    expect(thousands(n), String(n)).toBe(Math.round(n).toLocaleString('en-US'))
  }
  expect(thousands(-0.4)).toBe('0')
})
