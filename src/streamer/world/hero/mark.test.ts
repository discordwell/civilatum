import { expect, it } from 'vitest'
import { bigCheese } from '../games/bigCheese'
import { buildNow } from '../land/build'
import { along } from '../places/ring/road'
import { create, step } from '../ride'
import type { Wheel, World } from '../types'
import { landing, offTheEnd } from './mark'

const w = buildNow(bigCheese.map)

// The shadow works his flight out for itself, by the numbers of the ride: whoever changes how he flies hears of it here. In a gap, and on a road, one steers by it.
it('his shadow lies where he comes down', () => {
  let jumps = 0
  for (const [far, v, crouch] of [[330, 8, 30], [120, 9.5, 12], [500, 6, 30], [40, 11, 30]] as const) {
    const { x, z, yaw } = along(far), s = create(w, { seed: 3, ride: 'wheel', at: { at: [x, w.solid.under(x, 40, z)!.y, z], yaw } }), r = s.ride as Wheel
    r.v = v
    for (let i = 0; i < 40; i++) step(w, s, { drive: 1 })
    for (let i = 0; i < crouch; i++) step(w, s, { drive: 1, jump: true })
    for (let i = 0; i < 60 && !r.air; i++) step(w, s, { drive: 1 })
    const said: [number, number][] = []
    let up = 0
    while (r.air && up++ < 200) {
      const it = landing(s, w)
      // From when it has run out from under him.
      if (it && up > 22) said.push([it.at[0], it.at[2]])
      step(w, s, { drive: 1 })
    }
    if (!said.length || s.fall) continue
    jumps++
    const { at } = r
    for (const [a, b] of said) expect(Math.hypot(a - at[0], b - at[2]), `${far} m along the ring at ${v}`).toBeLessThan(1)
  }
  expect(jumps).toBeGreaterThan(2)
})

// In a picture of him as he rolled off the ramp of the yard his cheese stood over a step of air, and no shadow lay under it (two art directors, 2027-01-01).
it('his shadow lies there as soon as the board ends under him, and comes little by little', () => {
  // A board three metres up that ends at x = 0.
  const world = { solid: { under: (x: number, from: number) => ({ y: x < 0 && from > 3 ? 3 : 0 }) } } as unknown as World
  const at = (x: number, more = {}) => offTheEnd(world, { at: [x, 3, 0], yaw: 0, v: 5, air: 0, radius: 1, ...more }, x < 0 ? 3 : 0)
  const seen = [-0.1, 0.05, 0.2, 0.35, 0.5, 0.65].map((x) => at(x))
  expect(seen[0]).toBe(0)
  for (const [i, u] of seen.entries()) if (i) expect(u).toBeGreaterThan(seen[i - 1]!)
  expect(at(1.2, { air: 4 })).toBe(1)
  expect(at(1.2, { air: 4, leapt: true })).toBe(0)
})
