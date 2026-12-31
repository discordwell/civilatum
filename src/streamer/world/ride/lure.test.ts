import { expect, it } from 'vitest'
import { bigCheese } from '../games/bigCheese'
import { buildNow } from '../land/build'
import { along } from '../places/ring/road'
import type { Input, State, V3, Wheel } from '../types'
import { create, step } from '.'
import { roadAt } from './pull'

const w = buildNow(bigCheese.map)
const at = (p: V3, yaw: number): State => {
  const s = create(w, { ride: 'wheel', seed: 1, at: { at: p, yaw } })
  s.game = bigCheese.begin(s, w, 0)
  s.saves = 99
  ;(s.ride as Wheel).v = 8
  return s
}
const goes = (s: State, ticks: number, input: Input): void => { for (let i = 0; i < ticks; i++) step(w, s, input) }

// A stranger at his first ride: "I pressed left for the roller coaster and w: he followed the track all the same." It was the seventh time (2026-12-31).
it('lets whoever steers away from the road go, and keeps whoever only holds W on it', () => {
  const p = along(150), start: V3 = [p.x, w.solid.under(p.x, 60, p.z)!.y, p.z]
  const steers = at(start, p.yaw)
  goes(steers, 40, { drive: 1 })
  goes(steers, 25, { drive: 1, lean: -1 })
  goes(steers, 200, { drive: 1 })
  expect(roadAt(w, steers.ride as Wheel)).toBeNull()

  const stays = at(start, p.yaw)
  goes(stays, 265, { drive: 1 })
  expect(roadAt(w, stays.ride as Wheel)).not.toBeNull()
})

it('brings whoever points roughly at a hat and holds only W to it', () => {
  const hat = w.hats.find((h) => h.hat === 'cowboy' && h.also)!, [x, y, z] = hat.at
  const from = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k * Math.PI) / 4).find((a) => {
    const g = w.solid.under(x - Math.cos(a) * 22, y + 3, z + Math.sin(a) * 22)
    return g && Math.abs(g.y - y) < 1.5 && !w.solid.ray([x - Math.cos(a) * 22, g.y + 1.1, z + Math.sin(a) * 22], [x, y + 1.1, z])
  })!
  const o: V3 = [x - Math.cos(from) * 22, 0, z + Math.sin(from) * 22], s = at([o[0], w.solid.under(o[0], y + 3, o[2])!.y, o[2]], from + 0.35)
  // He has just been turned that way.
  goes(s, 6, { drive: 1, lean: 1 })
  goes(s, 300, { drive: 1 })
  expect(s.found).toContain('cowboy')
})
