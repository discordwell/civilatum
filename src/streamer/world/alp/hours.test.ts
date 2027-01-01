import { describe, expect, it } from 'vitest'
import { ALP, FLOATS } from '../draw/alp/block'
import { hourOf } from '../games/alp/day'
import { airAt, HOURS, lightAt, sunsAt } from './hours'

const far = (a: readonly number[], b: readonly number[]): number => Math.hypot(...a.map((v, i) => v - b[i]!))

describe('the hours of the alp', () => {
  it('goes through the day without a jump: where the light changes its side, there is none', () => {
    const STEPS = 2000
    for (let i = 0; i < STEPS; i++) {
      const [a, b] = [lightAt(i / STEPS), lightAt((i + 1) / STEPS)], bright = Math.max(...a.light.glow!, ...b.light.glow!)
      if (far(a.light.sun!, b.light.sun!) > 0.03) expect(bright, `at ${i / STEPS}`).toBeLessThan(0.02)
      expect(far(a.light.glow!, b.light.glow!), `at ${i / STEPS}`).toBeLessThan(0.03)
      expect(far(airAt(i / STEPS).peak, airAt((i + 1) / STEPS).peak), `at ${i / STEPS}`).toBeLessThan(0.12)
    }
  })
  it('has all of the light on the peaks at every hour', () => {
    for (const at of [...Object.values(HOURS), 0.1, 0.5, 0.66, 0.9]) expect(sunsAt(at).reduce((a, b) => a + b)).toBeCloseTo(1)
  })
  it('never rests by day with the sun behind whoever rides north, and never has it overhead', () => {
    // So it was until 2027-01-01: every path up was a pale biscuit without a shadow. The first ride, the next two bells, and all of the afternoon.
    for (const at of [0.3, 1, 2, 7, 8, 9, 10, 11].map((n) => (n < 1 ? n : hourOf(n / 12)))) {
      const [x, y, z] = lightAt(at).light.sun!
      expect(Math.abs(Math.atan2(x, z)), `at ${at}`).toBeGreaterThan(Math.PI / 6)
      expect(y, `at ${at}`).toBeLessThan(Math.sin((38 * Math.PI) / 180))
    }
  })
})

describe('the numbers of the alp', () => {
  it('are as many here as in the shaders', () => {
    const block = /uniform Alp \{([\s\S]*?)\n\};/.exec(ALP)![1]!
    const vec4s = [...block.matchAll(/vec4 \w+(?:\[(\d+)\])?;/g)].reduce((n, m) => n + Number(m[1] ?? 1), 0)
    expect(vec4s * 4).toBe(FLOATS)
  })
})
