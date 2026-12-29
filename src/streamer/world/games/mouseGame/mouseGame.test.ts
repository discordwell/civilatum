import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { mouseGame as game } from './index'

// The ride puts whoever is lost twice in a row back to where a map begins. A round that keeps a spot of its own for him must win over
// that, or he is dropped at the beginning and called back up the road for ever (Drag did that until 2026-12-29).
it('gets everybody to the end who only holds W, however often he falls', () => {
  for (const level of [0, 2, 3]) {
    const w = buildNow(game.maps!(level))
    for (const bugs of [[], ['cubeWheel']]) for (const seed of [1, 2]) {
      const s = create(w, { seed, ride: game.ride, bugs })
      const r = s.game = game.begin(s, w, level)
      while (!game.goal(r, s).done && s.tick < 60 * 240) {
        const keys = game.input!(r, s, w, { drive: 1 })
        step(w, s, keys)
        game.step(r, s, w, keys)
      }
      expect(game.goal(r, s).done, `round ${level + 1}, seed ${seed}, ${bugs[0] ?? 'no bug'}`).toBe(true)
    }
  }
})
