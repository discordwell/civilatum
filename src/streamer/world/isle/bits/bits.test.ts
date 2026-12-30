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
  w.loose.forEach(({ kind, at }, i) => {
    if (!kind.id.startsWith('bit ') || i % 5) return
    // From one side another one may lie before it, or something else may stand there: from any will do.
    let tried = false
    for (const yaw of [0.4, 2, 3.5, 5]) {
      const x = at[0] - Math.cos(yaw) * 3, z = at[2] + Math.sin(yaw) * 3, ground = w.solid.under(x, at[1] + 2, z)
      if (!ground || Math.abs(ground.y - at[1]) > 1.2) continue
      tried = true
      const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, ground.y, z], yaw } })
      s.ride.v = 7
      for (let k = 0; k < 40; k++) {
        step(w, s, { drive: 1 })
        if (s.loose.some((l) => l.i === i)) return
      }
    }
    if (tried) through.push(`${kind.id} at ${at.map(Math.round).join(' ')}`)
  })
  expect(through).toEqual([])
})
