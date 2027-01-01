import { expect, it } from 'vitest'
import type { Rules } from '../../games/alp'
import { game } from '../../games/alp'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import type { V3 } from '../../types'
import { novice, seesHer } from '../novices'
import { Lens, his } from './picture'
import { playOf } from './staged'

const w = buildNow(game.map), SHAPE = 16 / 9

// The jackdaw flew between him and the lens: going up the honey one saw black feathers and no mouse, and she was in six of the seven pictures an art director would show nobody (2027-01-01). Whoever moves the lens, or a way up, moves her too, and sees nothing of it from there.
it.each([['tree.view', 3], ['meadow.view', 9]] as const)('from %s on, whoever goes after the jackdaw never has her before him, and she is in the picture or out of it', (place, seed) => {
  const s = create(w, { ride: 'wheel', seed, at: w.spots[place]! }), r = (s.game = game.begin(s, w, 0)) as Rules
  let her: V3 | null = null, moved = { at: s.ride.at, tick: 0 }, seen = 0, cut = 0
  const rides = novice(w, s, r, 'bells', seed, () => her)
  for (let t = 0; t < 75 * 60; t++) {
    const k = game.input!(r, s, w, rides.next(s.tick - moved.tick))
    step(w, s, k)
    game.step(r, s, w, k)
    if (s.fall || s.held || Math.hypot(s.ride.at[0] - moved.at[0], s.ride.at[2] - moved.at[2]) > 1.2) moved = { at: s.ride.at, tick: s.tick }
    if (t % 2) continue
    her = seesHer(w, s, r, SHAPE)
    if (!her || !/leads|waits|comes|perches/.test((s.cast.jackdaw as { does: string }).does)) continue
    const l = new Lens(lens(eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE)), 1600, 900)), [x, y, far] = l.see(her), him = l.see([s.ride.at[0], s.ride.at[1] + 2, s.ride.at[2]])
    seen++
    // Her middle over him in the picture, and nearer than he is.
    if (far < him[2]) for (const o of his(l, s, 0.2)) expect(x > o.left && x < o.right && y > o.low && y < o.top, `${(t / 60).toFixed(1)} s, ${playOf(s)?.is}`).toBe(false)
    if (Math.abs(x) > 0.97 || Math.abs(y) > 0.97) cut++
  }
  expect(seen).toBeGreaterThan(300)
  expect(cut / seen).toBeLessThan(0.04)
})
