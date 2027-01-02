import { expect, it } from 'vitest'
import { alp } from '../../alp/map'
import { THICKEST } from '../../hero/snowed'
import { buildNow } from '../../land/build'
import { create } from '../../ride'
import type { State, Wheel } from '../../types'
import { worn } from './worn'

const w = buildNow(alp), yard = w.spots['yard.view']!
/** He stands in the yard with so much of the snow still on his wheel, and somebody looks at him so many ticks later. */
const after = (s: State & { ride: Wheel }, part: number, ticks: number): ReturnType<typeof worn> => { s.ride.snow = THICKEST * part; s.tick += ticks; return { ...worn(w, s) } }
const begins = (): State & { ride: Wheel } => create(w, { ride: 'wheel', seed: 1, at: yard }) as State & { ride: Wheel }

// For a quarter of a minute after the snow his cheese had been salami (two art directors, 2027-01-02).
it('rime is on his cheese as long as there is snow on it, half drops on the way, and gone with the last of it', () => {
  const s = begins()
  after(s, 1, 1)
  expect(after(s, 1, 60).rime).toBe(1)
  const half = after(s, 0.5, 180)
  expect(half.rime).toBeGreaterThan(0.5)
  expect(half.drops).toBeGreaterThan(0.5)
  expect(after(s, 0, 60)).toMatchObject({ rime: 0, drops: 0 })
})
it('whoever looks at him only in the middle of it finds as much', () => {
  const late = begins()
  late.ride.snow = THICKEST * 0.7
  expect(worn(w, late).rime).toBeGreaterThan(0.9)
})
