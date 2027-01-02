import { expect, it } from 'vitest'
import { three } from '../../alp/three'
import { CHIMNEY } from '../../alp/places/hut/plan'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { lined } from '../../ride/level'
import { meetsFor, sightOf } from '../../ride/sight'
import type { State } from '../../types'
import { game, type Rules } from '.'

const w = buildNow(game.map)

// Turning beside it on the roof the lens went to its other side through the stone, and he stood in a round hole with a halo (two art directors, 2027-01-02). And where he rolls down right beside it the lens had stood in the middle of it for two seconds.
it('goes past the chimney and never through it, and does not stand in it', () => {
  const { x, z, half, top } = CHIMNEY
  for (const [hand, seed] of [['w', 5], ['w', 4], ['w', 10], ['turns', 7]] as const) {
    const s: State = create(w, { seed, ride: 'wheel', at: w.spots['hut.view']! }), r = (s.game = game.begin(s, w, 0)) as Rules, his = three(hand, seed)
    let [inside, beside] = [0, 0]
    for (let t = 1; t <= 1000; t++) {
      const keys = game.input!(r, s, w, his.keys(w, s, r, t - 1))
      if (!game.holds!(r, s)) step(w, s, keys)
      game.step(r, s, w, keys)
      if (t % 2) continue
      const { at } = eyeOf(w, s, 16 / 9, false, (own) => game.eye!(r, s, w, own, 16 / 9)), off = Math.max(Math.abs(at[0] - x), Math.abs(at[2] - z)) - half
      if (at[1] < top && off < 4) beside++
      if (at[1] < top && off < 0) inside++
    }
    expect(beside, `${hand} ${seed}`).toBeGreaterThan(10)
    expect(inside, `${hand} ${seed}`).toBe(0)
  }
}, 60000)

// Under the roof of the hens the thrown spruce and the perch ran through his head in two looks of three, whoever rode there (the same two).
it('among the hens stands where nothing runs on behind his head, and sees him', () => {
  const s: State = create(w, { seed: 1, ride: 'wheel', at: w.spots['hens.in']! }), r = (s.game = game.begin(s, w, 0)) as Rules
  let [line, hid, all] = [0, 0, 0]
  for (let t = 1; t <= 840; t++) {
    const keys = game.input!(r, s, w, { drive: 1 })
    if (!game.holds!(r, s)) step(w, s, keys)
    game.step(r, s, w, keys)
    if (t % 2) continue
    const { at } = eyeOf(w, s, 16 / 9, false, (own) => game.eye!(r, s, w, own, 16 / 9)), [x, y, z] = s.ride.at
    if (t % 6) continue
    all++
    if (lined(s, meetsFor(w, s), at)) line++
    if (sightOf(w, s)(at, [x, y + 2.9, z]) < 0.9) hid++
  }
  expect(line / all).toBeLessThan(0.25)
  expect(hid / all).toBeLessThan(0.08)
}, 60000)
