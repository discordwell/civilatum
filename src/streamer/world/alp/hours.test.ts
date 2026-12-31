import { describe, expect, it } from 'vitest'
import { ALP, FLOATS } from '../draw/alp/block'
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
})

describe('the numbers of the alp', () => {
  it('are as many here as in the shaders', () => {
    const block = /uniform Alp \{([\s\S]*?)\n\};/.exec(ALP)![1]!
    const vec4s = [...block.matchAll(/vec4 \w+(?:\[(\d+)\])?;/g)].reduce((n, m) => n + Number(m[1] ?? 1), 0)
    expect(vec4s * 4).toBe(FLOATS)
  })
})
