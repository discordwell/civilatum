import { expect, it } from 'vitest'
import { FIGURES, sculpt } from '../../cast/craft/figure'
import { NUMBERS } from '../../cast/craft/clay'
import '.'

const net = (n: number, level: number) => { const work = sculpt(FIGURES[n]!, level); let r = work.next(); while (!r.done) r = work.next(); return r.value }

// What grows on a skin is planted along ways that whoever makes a figure writes by hand: one that goes nowhere at some point had made corners that are nowhere.
it.each(FIGURES.filter((f) => f.alp).map((f) => [f.id, f] as const))('%s is whole, and coarser from afar', (_, f) => {
  const all = [0, 1, 2].map((level) => net(f.n, level))
  for (const { data, ix } of all) {
    expect(data.every(Number.isFinite)).toBe(true)
    expect(ix.every((i) => i * NUMBERS < data.length)).toBe(true)
    for (let i = 0; i < data.length; i += NUMBERS) expect(Math.hypot(data[i]!, data[i + 1]!, data[i + 2]!)).toBeLessThan(f.reach * 1.6 + 8)
  }
  expect(all[0]!.ix.length).toBeLessThan(all[1]!.ix.length)
  expect(all[1]!.ix.length).toBeLessThan(all[2]!.ix.length)
})
