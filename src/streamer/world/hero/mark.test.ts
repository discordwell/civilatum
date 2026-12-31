import { expect, it } from 'vitest'
import { bigCheese } from '../games/bigCheese'
import { buildNow } from '../land/build'
import { along } from '../places/ring/road'
import { create, step } from '../ride'
import type { Wheel } from '../types'
import { landing } from './mark'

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
