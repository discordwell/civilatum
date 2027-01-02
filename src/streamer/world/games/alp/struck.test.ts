import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { game, type Rules } from '.'
import { VIEWS } from './views'

// In the vault of ice the lens had set out for the bell behind the waterfall, sixty metres below: for nearly two seconds he was a dot, seven hundredths of the picture high (two art directors, 2027-01-02).
it('sets out for a bell only where he is about to ring it, and not from another end of the alp', () => {
  const w = buildNow(game.map), far: string[] = []
  for (const from of ['rocks.ice', 'rocks.view', 'hens.in', 'hut.view', 'brook.view', 'tree.view']) {
    const s: State = create(w, { seed: 1, ride: 'wheel', at: w.spots[from]! }), r = (s.game = game.begin(s, w, 0)) as Rules
    for (let t = 0; t < 60 * 20; t++) {
      const keys = game.input!(r, s, w, { drive: 1 })
      if (!game.holds!(r, s)) step(w, s, keys)
      game.step(r, s, w, keys)
      if (!r.comes) continue
      const { him } = VIEWS[r.comes.id]!, off = Math.hypot(...him.map((v, k) => v - s.ride.at[k]!))
      if (off > 30) far.push(`${from} ${t}: ${r.comes.id}, ${off.toFixed(0)} m off`)
    }
  }
  expect(far).toEqual([])
}, 60000)
