import { expect, it } from 'vitest'
import { dairy, half, roundWax } from './dairy'
import { Sculpt } from './sculpt'
import { tabLift } from '../hero/wheel'

it.each([0, 1, 2])('keeps the size and triangle budget of the whole cheese at level %i', (level) => {
  const old = new Sculpt(level), wheel = new Sculpt(level)
  for (const _ of dairy(old, true)) {}
  const { n } = roundWax(wheel, level)
  expect(n).toBeLessThanOrEqual(old.parts.whole.n)
  let radius = 0, width = 0, length = 0, normal = Infinity
  for (let i = 0; i < wheel.used; i += 12) {
    const [x, y, z, a, b, c] = wheel.p.subarray(i, i + 6)
    normal = Math.min(normal, Math.hypot(a, b, c))
    if (wheel.p[i + 11]) length = Math.max(length, x)
    else {
      radius = Math.max(radius, Math.hypot(x, y))
      width = Math.max(width, Math.abs(z))
    }
  }
  expect(normal).toBeCloseTo(1, 4)
  expect(Math.abs(radius - 1)).toBeLessThan(0.02)
  expect(Math.abs(width - half)).toBeLessThan(0.02)
  expect(length).toBeCloseTo(0.35)
})

it('lays the tab flat at the beat and lets it spring up on the trailing side', () => {
  for (const v of [-6, 6]) {
    const behind = Math.sign(v) * 0.66 - 0.17
    expect(tabLift(0, v)).toBe(0)
    expect(tabLift(2 * Math.PI, v)).toBe(0)
    expect(tabLift(behind, v)).toBeGreaterThan(tabLift(behind, 0))
    expect(tabLift(behind, v)).toBeGreaterThan(tabLift(behind, -v))
    expect(tabLift(behind, v)).toBeCloseTo(tabLift(behind + 2 * Math.PI, v))
  }
})
