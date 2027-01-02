import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { thrownOf, throwsOn, type Thrown } from '.'
import { BIT } from './thrown'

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

// Wax leaves nothing behind (user, 2027-01-02): what comes off it does so in a fall.
it('leaves shavings of its wax where he falls and nowhere else', () => {
  const s: State = create(w, { seed: 1, ride: 'wheel', at: w.spots['meadow.view']! }), curls = (): number => { const { data, each, n } = thrownOf(s)!.bits; return Array.from({ length: Math.min(n, data.length / each) }, (_, i) => +(data[i * each + 9] === BIT.curl)).reduce((a, b) => a + b, 0) }
  const goes = (ticks: number, jumps = false): void => { for (let i = 0; i < ticks; i++) { step(w, s, { drive: 1, jump: jumps && i % 90 > 60 }); throwsOn(w, s) } }
  goes(600, true)
  expect(s.fall).toBeNull()
  expect(curls()).toBe(0)
  Object.assign(s.ride, { lean: 1.5 })
  goes(70)
  expect(s.fall).toBeTruthy()
  expect(curls()).toBeGreaterThan(3)
})
