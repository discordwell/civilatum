import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { thrownOf, throwsOn, type Thrown } from '.'
import { MARK } from './thrown'

const w = buildNow(MAPS.alp!)
/** Down the gravel into the pool under the fall, and drawn only every so many ticks. */
function rides(every: number, ticks = 96): Thrown {
  const s: State = create(w, { seed: 1, ride: 'wheel', at: { at: [166, w.solid.under(166, 96, -228.3)!.y, -228.3], yaw: 0.1 } })
  s.ride.v = 8
  for (let i = 1; i <= ticks; i++) {
    step(w, s, { drive: 1 })
    if (i === 1 || i % every === 0) throwsOn(w, s)
  }
  return thrownOf(s)!
}

it('throws the same again when the same ride is shown again, as a film does', () => {
  const [a, b] = [rides(1), rides(1)]
  expect(a.drops.n).toBeGreaterThan(200)
  expect(b.drops.n).toBe(a.drops.n)
  expect(b.drops.data).toEqual(a.drops.data)
  expect(b.skins[0].data).toEqual(a.skins[0].data)
})

it('throws as much for whoever draws fifteen pictures a second as for whoever draws sixty', () => {
  const [all, few] = [rides(1), rides(4)]
  // A skin has a foot for each tick he was in the water, and no two of them are missing.
  expect(Math.abs(few.skins[0].n - all.skins[0].n)).toBeLessThan(6)
  expect(few.drops.n / all.drops.n).toBeGreaterThan(0.85)
  expect(few.drops.n / all.drops.n).toBeLessThan(1.15)
})

// It had lain behind him as one yellow stripe up to the edge of the picture (two art directors, 2027-01-01).
it('lets the cheese run in spoonfuls, and there is dry ground between any two of them', () => {
  const s: State = create(w, { seed: 1, ride: 'wheel', at: w.spots['rocks.ice']! })
  for (let i = 0; i < 60 * 13; i++) { step(w, s, { drive: 1 }); throwsOn(w, s) }
  const { data, each, n } = thrownOf(s)!.marks, strokes: { from: [number, number]; to: [number, number] }[] = []
  for (let o = 0; o < Math.min(n * each, data.length); o += each) {
    const [ax, , az, , bx, , bz] = data.subarray(o, o + 7) as unknown as number[]
    if (data[o + 12] === MARK.melt && ax !== bx) strokes.push({ from: [ax!, az!], to: [bx!, bz!] })
  }
  expect(strokes.length).toBeGreaterThan(4)
  for (const [i, b] of strokes.entries()) if (i) expect(Math.hypot(b.from[0] - strokes[i - 1]!.to[0], b.from[1] - strokes[i - 1]!.to[1])).toBeGreaterThan(0.3)
})
