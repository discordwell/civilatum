import { expect, it } from 'vitest'
import { alp } from '../alp/map'
import { buildNow } from '../land/build'
import { create, step } from '../ride'
import type { State, Wheel } from '../types'
import { ROUND, shedSince, snowOn } from './snowed'

const w = buildNow(alp)
type Rides = State & { ride: Wheel }
/** Twelve metres before the snow, and W held. */
const begins = (): Rides => create(w, { ride: 'wheel', seed: 1, at: { at: [93.8, w.solid.under(93.8, 107, -275.6)!.y, -275.6], yaw: 0.66 } }) as Rides
/** How much of the round has some on it. */
const there = (s: State): number => (snowOn(s)?.crust.filter((c) => c > 0.5).length ?? 0) / ROUND
const rides = (s: Rides, until: () => boolean, each = (): void => {}): void => { for (let i = 0; i < 60 * 30 && !until(); i++) { step(w, s, { drive: 1 }); each() } }

it('takes the snow up from the ground as he rolls, until it lies all the way round', () => {
  const s = begins(), seen: number[] = []
  rides(s, () => s.ride.snow === 1, () => seen.push(there(s)))
  expect(seen.some((u) => u > 0.2 && u < 0.5)).toBe(true)
  for (const [i, u] of seen.entries()) if (i) expect(u).toBeGreaterThanOrEqual(seen[i - 1]!)
  expect(seen.at(-1)).toBeGreaterThan(0.9)
})

// Regression (two art directors, 2027-01-02): white blocks had been left at two poles of the wheel, one propped it up and the other lay under his feet. And earlier (2027-01-01) whoever was put back with snow on him had kept the larger wheel for good.
it('his cheese is no larger for it, and in the first turn on dry ground all of it breaks off behind him', () => {
  const s = begins(), { radius } = s.ride
  rides(s, () => s.ride.snow === 1, () => snowOn(s))
  rides(s, () => s.ride.floor !== 'snow' && !s.ride.air, () => { snowOn(s); expect(s.ride.radius).toBe(radius) })
  const from = s.ride.turn, tick = s.tick, had = there(s)
  let again = false
  rides(s, () => Math.abs(s.ride.turn - from) > 2 * Math.PI + 0.2 || again, () => { snowOn(s); again ||= s.ride.floor === 'snow' && !s.ride.air })
  expect(had).toBeGreaterThan(0.9)
  expect(again).toBe(false)
  expect(there(s)).toBe(0)
  expect(new Set(shedSince(s, tick).map((it) => it.at)).size).toBeGreaterThan(0.9 * ROUND)
  expect(s.ride.radius).toBe(radius)
  // And where it has been the wax is still wet.
  expect(Math.min(...snowOn(s)!.damp)).toBeGreaterThan(0.2)
})

it('tells of every piece that comes off, also when the ride takes all of it at once', () => {
  const s = begins()
  rides(s, () => s.ride.snow === 1, () => snowOn(s))
  // (It had gone without a word: what was told of was asked of a coat that was not there any more.)
  s.ride.snow = 0
  s.tick++
  const gone = shedSince(s, s.tick - 1)
  expect(gone.length).toBeGreaterThan(0.8 * ROUND)
  expect(gone.every((it) => it.bursts)).toBe(true)
  for (let i = 0; i < 6; i++) { s.tick++; snowOn(s) }
  expect(there(s)).toBe(0)
})

it('whoever looks at him only in the middle of it, as a film does, finds as much on him as somebody who has looked all the time', () => {
  const s = begins(), off: number[] = []
  let full = false
  rides(s, () => full && !s.ride.snow, () => {
    full ||= s.ride.snow === 1
    const seen = there(s)
    // The same moment, and nobody has looked before.
    if (s.tick % 20 === 0 && !s.ride.air) off.push(Math.abs(seen - there({ ...s })))
  })
  expect(off.length).toBeGreaterThan(8)
  expect(off.reduce((a, b) => a + b, 0) / off.length).toBeLessThan(0.1)
})
