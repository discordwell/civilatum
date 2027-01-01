import { describe, expect, it } from 'vitest'
import type { V3 } from '../types'
import { beforeTheSun, cloudsAt, MOST_CLOUDS } from './clouds'
import { HOURS, lightAt } from './hours'
import { DEEP, gone, passing } from './passes'

const YARD: V3 = [0, 22, 100], DAY = 0.35, HALF = DEEP / 2

describe('the cloud before the sun of the alp', () => {
  it('comes about every ninety seconds, stays eight to fifteen, and comes and goes without a jump', () => {
    const shades: { from: number; to: number }[] = []
    let was = 0
    for (let t = 0; t < 1800; t += 1 / 60) {
      const now = gone(passing(DAY, t), YARD)
      expect(Math.abs(now - was), `at ${t}`).toBeLessThan(0.06)
      if (now > HALF && was <= HALF) shades.push({ from: t, to: t })
      if (now > HALF) shades.at(-1)!.to = t
      was = now
    }
    expect(shades).toHaveLength(20)
    for (const { from, to } of shades) {
      expect(to - from).toBeGreaterThan(7.5)
      expect(to - from).toBeLessThan(15.6)
    }
  })
  it('leaves the sunrise, the alpenglow and the night alone', () => {
    for (const at of [HOURS.sunrise, HOURS.evening, HOURS.night]) for (let t = 0; t < 360; t += 0.5) expect(passing(at, t).deep).toBe(0)
  })
  it('is the same one up there from one picture to the next', () => {
    for (let t = 0; t < 400; t += 1 / 20) {
      const a = beforeTheSun(DAY, t, YARD), b = beforeTheSun(DAY, t + 1 / 20, YARD)
      if (a && b && a.id === b.id) expect(Math.hypot(...a.at.map((v, i) => v - b.at[i]!)), `at ${t}`).toBeLessThan(0.002)
      else for (const c of [a, b]) expect(c?.much ?? 0, `at ${t}`).toBeLessThan(0.02)
    }
  })
  it('is seen before the sun just when its shade lies on him', () => {
    for (const at of [0.25, DAY, 0.5]) for (let t = 0; t < 720; t += 0.25) {
      const shade = gone(passing(at, t), YARD), c = beforeTheSun(at, t, YARD), { sun, disc = sun } = lightAt(at).light as { sun: V3; disc?: V3 }, round = ([x, , z]: V3): number => Math.atan2(z, x)
      // How far beside the sun its middle is, in its own half breadths.
      const beside = c ? (Math.abs(round(c.at) - round(disc)) * Math.hypot(disc[0], disc[2])) / c.size : 99
      if (shade > DEEP * 0.7) expect(beside, `at ${t}`).toBeLessThan(0.9)
      if (shade < 0.02) expect(beside, `at ${t}`).toBeGreaterThan(0.7)
    }
  })
})

describe('the clouds over the peaks', () => {
  it('are never more than the sky can show, and go on from one second to the next', () => {
    for (let at = 0; at <= 1; at += 0.05) for (let t = 0; t < 1200; t += 7) {
      const now = cloudsAt(at, t, YARD), next = new Map(cloudsAt(at, t + 1 / 60, YARD).map((c) => [c.id, c]))
      expect(now.length).toBeLessThanOrEqual(MOST_CLOUDS)
      for (const c of now) {
        const then = next.get(c.id)
        if (!then) expect(c.much * (1 - c.gone), `${c.id} at ${t}`).toBeLessThan(0.05)
        else expect(Math.hypot(...c.at.map((v, i) => v - then.at[i]!)), `${c.id} at ${t}`).toBeLessThan(0.01)
      }
    }
  })
})
