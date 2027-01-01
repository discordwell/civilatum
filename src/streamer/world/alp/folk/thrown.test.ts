import { expect, it } from 'vitest'
import { game } from '../../games/alp'
import { meOf } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { beginFall } from '../../ride/fall'
import type { V3 } from '../../types'

// Thrown nearly straight up the snail was as slow at the top of it as whoever has come down, and sat in the grass from one tick to the next, 3.7 m lower (found 2027-01-01).
it('whoever is thrown off comes down all the way, and does not leave any of it out', () => {
  const w = buildNow(game.map), s = create(w, { ride: 'wheel', seed: 1, bugs: [], at: w.spots['yard.view']!, found: [] })
  step(w, s, {})
  const me = () => meOf(s, 'snail')!
  Object.assign(me(), { does: 'rides', since: s.tick, nth: 0, up: 0, rode: s.tick, falls: [] })
  for (let t = 0; t < 30; t++) step(w, s, {})
  beginFall(w, s, 'tip')
  while (me().does !== 'flies') step(w, s, {})
  Object.assign(me(), { v: [0.9, 4.5, 0.9] })
  let [was, most]: [V3, number] = [me().at, 0]
  for (let t = 0; t < 180 && me().does === 'flies'; t++) {
    step(w, s, {})
    most = Math.max(most, Math.hypot(...me().at.map((v, i) => v - was[i]!)))
    was = me().at
  }
  expect(me().down).toBe(1)
  expect(most).toBeLessThan(0.6)
}, 60_000)
