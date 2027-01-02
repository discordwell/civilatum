import { expect, it } from 'vitest'
import { landsIn } from '../../hero/hats'
import { game } from '../../games/alp'
import { meOf } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { say } from '../../ride/moments'

// Hedgehog, snail, hat and half an eggshell had been in the air together, and the shell came out of nowhere under whoever was just about to land (two art directors, 2027-01-02).
it('nobody sets out for his head while a hat is on its way there', () => {
  const w = buildNow(game.map), ride = (hat: boolean): number => {
    const s = create(w, { ride: 'wheel', seed: 1, bugs: [], at: w.spots['yard.view']!, found: [] })
    step(w, s, {})
    const me = meOf(s, 'hedgehog')!, [x, y, z] = s.ride.at
    Object.assign(me, { does: 'comes', since: s.tick - 60, at: [x + 1.5, y, z + 1.5], saw: s.tick })
    if (hat) say(s, 'hat', 4, s.ride.at, 1, 'felt')
    const from = s.tick
    for (let t = 0; t < 200; t++) { step(w, s, {}); if (me.does === 'hops') return s.tick - from }
    return Infinity
  }
  expect(ride(false)).toBeLessThan(5)
  expect(ride(true)).toBeGreaterThan(landsIn('felt'))
  expect(ride(true)).toBeLessThan(90)
}, 60_000)
