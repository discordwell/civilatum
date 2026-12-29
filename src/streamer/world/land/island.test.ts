import { describe, expect, it } from 'vitest'
import { MAPS } from '../maps'
import { create, step } from '../ride'
import { buildNow } from './build'
import { follow } from './pilot'
import { ROADS } from './ways'

// Seven people set things down on this island. What none of them sees in his own place: that a wall of his stands on
// everybody's road, or that the island comes out another one the second time and a saved run goes on in the wrong one.
describe('the island', () => {
  const w = buildNow(MAPS.island)

  it('has a way round and one into every place', () => {
    const shut: string[] = []
    for (const { id } of ROADS) {
      const way = { ...w.ways[id], loop: false }
      const [a, b] = [way.points[0], way.points[2]]
      const s = create(w, { seed: 1, ride: 'wheel', at: { at: a, yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) } })
      let k = 0
      for (let t = 0; t < 60 * 240 && k < way.points.length - 1; t++) {
        const go = follow(s, way, k)
        k = go.k
        step(w, s, go.input)
      }
      if (k < way.points.length - 1) shut.push(`${id} at ${s.ride.at.map(Math.round)}`)
    }
    expect(shut).toEqual([])
  })

  it('is the same island every time', () => {
    const again = buildNow(MAPS.island)
    expect(again.loose.map((l) => [l.kind.id, l.at])).toEqual(w.loose.map((l) => [l.kind.id, l.at]))
    expect(again.actors.map((a) => a.id)).toEqual(w.actors.map((a) => a.id))
    expect(again.land.y).toEqual(w.land.y)
    expect(again.copies.map((c) => [c.prop.id, c.n, c.at[0]])).toEqual(w.copies.map((c) => [c.prop.id, c.n, c.at[0]]))
  })
})
