import { expect, it } from 'vitest'
import { add, dot, sub } from '../../../deadwatch/ending/mesh'
import { buildNow } from '../../land/build'
import { island } from '../../land/island'
import { create, eyeOf, step } from '../../ride'
import { frameAt } from '../../ride/loose'
import { past, sightOf } from '../../ride/sight'
import type { V3 } from '../../types'
import { plate } from './index'
import { TOP } from './ground'

const w = buildNow({ ...island, places: [plate], build: undefined })

// The town lends an eye of its own (round.ts), and houses stand in it like cards. Whoever comes in between them from the west saw
// nothing but brown cardboard until 2026-12-29.
it('never looks at him through a house of the town', () => {
  for (const [x, z, yaw] of [[-62, 238, 0], [-62, 238, -0.3], [-60, 241, 0]] as const) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, TOP, z], yaw } })
    let [hidden, most] = [0, 0]
    while (s.tick < 300) {
      for (let i = 0; i < 3; i++) step(w, s, { drive: s.ride.v > 6 ? 0 : 1 })
      const [a, b, c] = s.fall?.him.at ?? s.ride.at
      hidden = past(sightOf(w, s), [a, b + (s.fall ? 0.3 : 2.3), c], eyeOf(w, s).at) < 1 ? hidden + 3 : 0
      most = Math.max(most, hidden)
    }
    expect(most, `from ${x}, ${z}, facing ${yaw}: ticks behind a wall`).toBeLessThan(15)
  }
})

// Regression (a stranger, 2026-12-31): "the mouse and wheel stand INSIDE the letter, body cut off by it", in his first two seconds.
it('no letter of the title flies through him, however he goes through it', () => {
  // Aslant he is at the next letter before its turn has come: at eleven of thirty-eight angles one had gone through him (2026-12-31).
  for (const [x, lean, long = 40] of [[0, 0], [-3, 0], [4, 0], [0, 1], [0, 1, 24], [0, 1, 32], [0, 1, 54]] as const) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { ...w.spots.start!, at: add(w.spots.start!.at, [x, 0, 0]) } })
    for (let t = 0; t < 330; t++) {
      step(w, s, { drive: 1, lean: t > 60 && t < 60 + long ? lean : 0 })
      if (s.fall || s.ride.kind !== 'wheel') break
      const { at, yaw } = s.ride, go: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
      // His head, his middle, his axle, and the rim before and behind it.
      const him = [add(at, [0, 3.2, 0]), add(at, [0, 2.3, 0]), add(at, [0, 1, 0]), add(add(at, [0, 1, 0]), go, 0.9), add(add(at, [0, 1, 0]), go, -0.9)]
      for (const { i, at: o, q } of s.loose) {
        const { id, half } = w.loose[i]!.kind
        if (!id.startsWith('letter')) continue
        const f = frameAt(o, q), inside = him.some((p) => [f.x, f.y, f.z].every((a, k) => Math.abs(dot(sub(p, o), a)) < half[k]!))
        expect(inside, `${id} at ${t}, from ${x}`).toBe(false)
      }
    }
  }
})
