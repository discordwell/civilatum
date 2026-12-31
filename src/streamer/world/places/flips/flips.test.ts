import { expect, it } from 'vitest'
import { buildNow, MAPS } from '../../index'
import { create, eyeOf, step } from '../../ride'
import { canvas, TOP } from './canvas'
import type { IslandJury } from './jury'
import { F, GATE, SEESAW } from './plan'
import { SPOT, type SkyCarState } from './sky-car'

const w = buildNow(MAPS.flips)
const flat = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!)

// The jury's lift once stood where the eye goes that looks after him: a second of nothing but the inside of a duck.
it('whoever holds W over the seesaws, from either end, has the anvil, and never the jury right before the eye', () => {
  // Behind the last of them stand the pins now: from there he comes through between them and the plank.
  for (const [x, yaw] of [[233.6, Math.PI], [166, 0]] as const) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, F, SEESAW.z - (x < 200 ? 1 : 0)], yaw } })
    let near = 99
    for (let t = 0; t < 690; t++) {
      // The end of a plank that is up comes down to him first.
      step(w, s, t < 90 ? {} : { drive: 1 })
      const lift = (s.cast['flips.lift'] as IslandJury | undefined)?.at
      if (!lift) continue
      const { at, aim } = eyeOf(w, s)
      const before = (aim[0] - at[0]) * (lift[0] - at[0]) + (aim[2] - at[2]) * (lift[2] - at[2])
      if (before > 0) near = Math.min(near, flat(at, lift))
    }
    expect(s.found).toContain('anvil')
    expect(near).toBeGreaterThan(9)
  }
})

// The canvas sinks under him, and the eye took what lies under it for a roof over his head, and came down to him.
it('the eye stays where it is when the car comes down on him and the canvas sinks', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [SPOT[0], TOP, SPOT[1]], yaw: 0.6 } })
  let [least, held] = [99, 0]
  for (let t = 0; t < 400; t++) {
    step(w, s, {})
    const { at } = eyeOf(w, s)
    if (s.held !== canvas.id) continue
    held++
    least = Math.min(least, flat(at, s.ride.at))
  }
  expect(held).toBeGreaterThan(5)
  expect(least).toBeGreaterThan(7)
})

// On his way to the gate the car hangs in the air a little longer or falls a little sooner, so that it lands when he is in. The jury waits for two ticks of its hop, and has to get both.
it('lands soon after he has come in along the road, whatever it was doing, and leaves out no tick for which the jury waits', () => {
  const island = buildNow(MAPS.island), [x, z] = [100, -80], y = island.solid.under(x, 60, z)!.y
  let whole = 0
  for (const phase of [5, 95, 185, 275]) {
    const s = create(island, { seed: 1, ride: 'wheel', at: { at: [x, y, z], yaw: 0.62 } })
    step(island, s, {})
    const car = s.cast['flips.car'] as SkyCarState, seen: number[] = []
    Object.assign(car, { t: phase, high: 18 })
    let into = -1, lands = -1
    for (let i = 0; i < 900 && lands < 0; i++) {
      step(island, s, { drive: 1 })
      if (seen.at(-1) !== car.t) seen.push(car.t)
      if (into < 0 && s.ride.at[0] > GATE.x + 1.6 && s.ride.at[2] < -108) into = i
      if (into >= 0 && car.t < 2) lands = (i - into) / 60
    }
    expect(lands).toBeGreaterThan(1)
    expect(lands).toBeLessThan(3)
    const hops = seen.join(' ').split(/ (?=0 )/).slice(1, -1)
    whole += hops.length
    for (const hop of hops) for (const tick of [1, 160]) expect(hop.split(' ')).toContain(String(tick))
  }
  expect(whole).toBeGreaterThan(1)
})
