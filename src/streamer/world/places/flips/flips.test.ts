import { expect, it } from 'vitest'
import { buildNow, MAPS } from '../../index'
import { create, eyeOf, step } from '../../ride'
import { canvas, TOP } from './canvas'
import type { IslandJury } from './jury'
import { F, SEESAW } from './plan'
import { SPOT } from './sky-car'

const w = buildNow(MAPS.flips)
const flat = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!)

// The jury's lift once stood where the eye goes that looks after him: a second of nothing but the inside of a duck.
it('whoever holds W over the seesaws, from either end, has the anvil, and never the jury right before the eye', () => {
  for (const [x, yaw] of [[238, Math.PI], [166, 0]] as const) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, F, SEESAW.z - 1], yaw } })
    let near = 99
    for (let t = 0; t < 600; t++) {
      step(w, s, { drive: 1 })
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
  expect(least).toBeGreaterThan(10)
})
