import { describe, expect, it, vi } from 'vitest'
import { Sink } from '../../deadwatch/ending/mesh'
import { MAPS } from '../maps'
import { create, step } from '../ride'
import type { Place } from '../types'
import { buildNow } from './build'
import { follow } from './pilot'
import { ROADS } from './ways'

// Seven people set things down on this island. What none of them sees in his own place: that a wall of his stands on
// everybody's road, or that the island comes out another one the second time and a saved run goes on in the wrong one.
describe('the island', () => {
  const w = buildNow(MAPS.island)

  // Big Cheese's own page has a place loaded before the island, and it did not start: that place took the island's height from the file that has the list of all places (2026-12-30).
  it('has all its places, whichever of them is loaded before it', async () => {
    vi.resetModules()
    const { PLACES } = await import('../places')
    const { island } = await import('./island')
    expect(island.places).toBe(PLACES)
  })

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

  it('has shapes that do not mind being drawn later', () => {
    // The builder draws them one by one when their place has had its turn: one that reads a variable of a loop comes out as the last of all.
    let dice: (() => number) | null = null
    const sum = (shape: (s: Sink) => void): number => {
      const s = new Sink()
      let rolled = 0
      dice = () => (rolled++ * 0.618) % 1
      shape(s)
      dice = null
      let n = s.n
      for (let i = 0; i < s.n; i++) n = (n * 31 + Math.round(s.data[i] * 1000)) | 0
      return n
    }
    const changed: string[] = []
    const watched = (p: Place): Place => ({ ...p, build(site) {
      let i = 0
      return p.build({ ...site, dice: () => (dice ?? site.dice)(), draw(shape, how) {
        const [at, now] = [i++, sum(shape)]
        site.draw((s) => {
          if (sum(shape) !== now) changed.push(`${p.id}, number ${at}`)
          shape(s)
        }, how)
      } })
    } })
    buildNow({ ...MAPS.island, places: MAPS.island.places.map(watched) })
    expect(changed).toEqual([])
  })
})
