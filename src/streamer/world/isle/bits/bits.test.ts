import { beforeAll, expect, it } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { World } from '../../types'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

// Of all that lies near anybody who moves the ride had looked at the first two hundred only, and near anybody meant all of the island as soon as a duck drove at its other end: he rolled
// through every small thing in the meadows, and through whatever else came late in the list (2026-12-30).
it('whatever lies about is hit by whoever rolls over it, wherever on the island', () => {
  const through: string[] = []
  let tried = 0
  w.loose.forEach(({ kind, at }, i) => {
    if (!kind.id.startsWith('bit ') || i % 5) return
    const yaw = 0.4, x = at[0] - Math.cos(yaw) * 3, z = at[2] + Math.sin(yaw) * 3, ground = w.solid.under(x, at[1] + 2, z)
    // Something else stands before it on that side.
    if (!ground || Math.abs(ground.y - at[1]) > 1.2) return
    if ([-0.6, 0, 0.6].some((side) => { const [a, b] = [Math.sin(yaw) * side, Math.cos(yaw) * side]; return w.solid.ray([x + a, ground.y + 0.8, z + b], [at[0] + a, ground.y + 0.8, at[2] + b]) })) return
    tried++
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, ground.y, z], yaw } })
    s.ride.v = 7
    for (let k = 0; k < 40 && !s.loose.some((l) => l.i === i); k++) step(w, s, { drive: 1 })
    if (!s.loose.some((l) => l.i === i)) through.push(`${kind.id} at ${at.map(Math.round).join(' ')}`)
  })
  expect(through).toEqual([])
  expect(tried).toBeGreaterThan(30)
})
