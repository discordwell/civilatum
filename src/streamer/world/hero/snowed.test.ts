import { expect, it } from 'vitest'
import { alp } from '../alp/map'
import { buildNow } from '../land/build'
import { create, step } from '../ride'
import type { State, Wheel } from '../types'
import { OF, ROUND, shedSince, snowOn, standsIn, THICKEST } from './snowed'

const w = buildNow(alp)
type Rides = State & { ride: Wheel }
/** Twelve metres before the snow, and W held. */
const begins = (): Rides => create(w, { ride: 'wheel', seed: 1, at: { at: [93.8, w.solid.under(93.8, 107, -275.6)!.y, -275.6], yaw: 0.66 } }) as Rides
const there = (s: State): number => { const c = snowOn(s); return c ? Array.from({ length: ROUND }, (_, i) => +(c.data[i * OF]! > 0.01)).reduce((a, b) => a + b, 0) / ROUND : 0 }

it('takes the snow up from the ground as he rolls, and he stands on what is there', () => {
  const s = begins(), seen: number[] = []
  let off = 0
  for (let i = 0; i < 60 * 20 && (s.ride.snow ?? 0) < THICKEST - 0.001; i++) {
    step(w, s, { drive: 1 })
    const c = snowOn(s), snow = s.ride.snow ?? 0
    seen.push(there(s))
    if (c && snow > 0.05) off = Math.max(off, Math.abs(standsIn(c, s.ride, s.ride.radius - snow).ground - s.ride.radius) / s.ride.radius)
  }
  // Not all at once, and less and less of it is bare until he has been round once. (Between its lobes one always sees the cheese.)
  expect(seen.some((u) => u > 0.2 && u < 0.5)).toBe(true)
  for (const [i, u] of seen.entries()) if (i) expect(u).toBeGreaterThan(seen[i - 1]! - 0.02)
  expect(seen.at(-1)).toBeGreaterThan(0.5)
  // (Its lobes are not all as thick as the thickest, which is what the ride goes by.)
  expect(off).toBeLessThan(0.2)
})

it('tells of every piece that comes off, also when the ride takes all of it at once', () => {
  const s = begins()
  for (let i = 0; i < 60 * 20 && (s.ride.snow ?? 0) < THICKEST - 0.001; i++) { step(w, s, { drive: 1 }); snowOn(s) }
  // (It had gone without a word: what was told of was asked of a coat that was not there any more.)
  s.ride.radius -= s.ride.snow!
  s.ride.snow = 0
  s.tick++
  const gone = shedSince(s, s.tick - 1)
  expect(gone.reduce((sum, it) => sum + it.to - it.from, 0)).toBeGreaterThan(3.2)
  expect(there(s)).toBe(0)
})

it('whoever looks at him only in the middle of it, as a film does, finds as much on him as somebody who has looked all the time', () => {
  const s = begins(), later: number[] = []
  let most = 0
  for (let i = 0; i < 60 * 20 && !(most > THICKEST - 0.001 && !s.ride.snow); i++) {
    step(w, s, { drive: 1 })
    most = Math.max(most, s.ride.snow ?? 0)
    const seen = there(s)
    // The same moment, and nobody has looked before.
    if (most > THICKEST - 0.001 && s.ride.floor !== 'snow' && i % 20 === 0) later.push(Math.abs(seen - there({ ...s })))
  }
  // A lobe is a sixth of the round, and no two are of one length.
  expect(later.length).toBeGreaterThan(8)
  expect(Math.max(...later)).toBeLessThan(0.1)
})

// It had been made for the cheese with a wedge out, and on the whole one that stretch stayed bare (2027-01-02).
it('lies all the way round, and is torn only where the tab of the wax stands off', () => {
  const s = begins()
  for (let i = 0; i < 60 * 20 && (s.ride.snow ?? 0) < THICKEST - 0.001; i++) { step(w, s, { drive: 1 }); snowOn(s) }
  for (let i = 0; i < 90; i++) { step(w, s, { drive: 1 }); snowOn(s) }
  const c = snowOn(s)!, bare = Array.from({ length: ROUND }, (_, i) => i).filter((i) => c.data[i * OF]! < 0.01)
  expect(s.ride.snow).toBeGreaterThan(THICKEST / 2)
  expect(bare.every((i) => Math.min(i, ROUND - i) <= 3), bare.join()).toBe(true)
})
// The last pieces had stood on both sides of his cheese like white slippers (two art directors, 2027-01-02).
it('draws back onto the tread as it thaws: the last of it hangs over neither side', () => {
  const s = begins()
  for (let i = 0; i < 60 * 20 && (s.ride.snow ?? 0) < THICKEST - 0.001; i++) { step(w, s, { drive: 1 }); snowOn(s) }
  const over = (): number => { const c = snowOn(s)!; return Math.max(...Array.from({ length: ROUND }, (_, i) => (c.data[i * OF]! > 0.01 ? Math.max(c.data[i * OF + 1]!, c.data[i * OF + 2]!) : -1))) }
  expect(over()).toBeGreaterThan(0.05)
  for (let i = 0; i < 60 * 20 && (s.ride.snow ?? 0) > THICKEST * 0.45; i++) { step(w, s, { drive: 1 }); snowOn(s) }
  expect(s.ride.snow).toBeGreaterThan(0)
  expect(over()).toBeLessThan(0)
})
