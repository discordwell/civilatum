import { expect, it } from 'vitest'
import { T } from '../../roll/tuning'
import { standing } from '../../roll/pose'
import type { Wheel } from '../types'
import { example } from './demo'
import { size } from './frame'
import { rindAt } from './rind'
import { grown } from './splat'
import { paces } from './soles'
import { stride } from './stride'

/** How far the lower of his two soles is over the highest cheese under it, in metres, where the gap has come round to `a`. `alp`: as he walks there, on a whole one (soles.ts). */
function over(v: number, a: number, alp = false, danger = 0): number {
  const s = example('Trot', 1, 0, 0), r = s.ride as Wheel, p = standing()
  Object.assign(r, { v, turn: Math.PI + a, danger, air: 0, whole: alp })
  if (alp) paces(p, s, r, 1, false)
  else stride(p, s, r, 1, false)
  const mine = size * grown(s), radius = r.radius / mine, sinks = alp ? 1 : Math.cos(Math.max(0, T.wedge - Math.abs(a)) * 0.68)
  return Math.min(...p.feet.map(([x, y, z]) => {
    // The hub stands so far under the place he stands on; and a sole is so thick.
    const up = y + radius * sinks, from = a - Math.atan2(x, up), far = Math.hypot(x, up) - 0.067
    let most = -1
    for (let i = -6; i <= 6; i++) for (const w of [-0.07, 0, 0.07]) most = Math.max(most, (alp ? 1 : rindAt(from + i * 0.033, z / radius + w)) * Math.cos(i * 0.033))
    // Over the gap itself it is the round that would be there.
    return (far - (most < 0 ? 1 : most) * radius) * mine
  }))
}

it('a sole of his is on the cheese, also over the bites and at the edges of the gap, or he is so far off it that one sees it', () => {
  for (const v of [0, 0.6, 2, 5, 8, 13, 18]) {
    // One turn of the wheel, tick by tick.
    const ticks = Math.min(400, Math.round((2 * Math.PI * 60) / Math.max(v, 1))), high = Array.from({ length: ticks }, (_, i) => over(v, -Math.PI + (i / ticks) * 2 * Math.PI))
    const hangs = high.filter((h) => h > 0.05 && h < 0.16).length, flies = high.filter((h) => h >= 0.16).length
    if (process.env.LIST) console.log(v, 'deepest', Math.min(...high).toFixed(3), 'highest', Math.max(...high).toFixed(3), 'hangs', hangs, 'flies', flies, 'of', ticks)
    expect(Math.min(...high), `at ${v} m/s a sole is in the cheese`).toBeGreaterThan(-0.05)
    // Neither on it nor off it he is only on his way up and down.
    expect(hangs / 60, `at ${v} m/s it hangs over it`).toBeLessThan(0.15)
    if (v >= 5) {
      expect(Math.max(...high), `at ${v} m/s he hops over the gap`).toBeGreaterThan(0.28)
      expect((hangs + flies) / 60, `at ${v} m/s for so long`).toBeGreaterThan(0.12)
    }
  }
})

it('on the alp one of his soles is on the cheese all the way round, and in none of it', () => {
  // Both feet in the air over the gap, and he and his cheese had parted in seven pictures of 110 (two art directors, 2027-01-01).
  for (const v of [0, 0.6, 2, 4, 7.5, 12, 18]) for (const danger of [0, 1]) {
    const ticks = Math.min(400, Math.round((2 * Math.PI * 60) / Math.max(v, 1))), high = Array.from({ length: ticks }, (_, i) => over(v, -Math.PI + (i / ticks) * 2 * Math.PI, true, danger))
    if (process.env.LIST) console.log('alp', v, 'deepest', Math.min(...high).toFixed(3), 'highest', Math.max(...high).toFixed(3))
    expect(Math.min(...high), `at ${v} m/s a sole is in the cheese`).toBeGreaterThan(-0.05)
    expect(Math.max(...high), `at ${v} m/s he has parted from it`).toBeLessThan(0.06)
  }
})
