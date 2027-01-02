import { expect, it } from 'vitest'
import type { Rules } from '../../games/alp'
import { game } from '../../games/alp'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import type { Shot, V3 } from '../../types'
import { seesHer, three } from '../three'
import { Lens, his } from './picture'
import { playOf, staged } from './staged'

const w = buildNow(game.map), SHAPE = 16 / 9

// The jackdaw flew between him and the lens: going up the honey one saw black feathers and no mouse, and she was in six of the seven pictures an art director would show nobody (2027-01-01). Whoever moves the lens, or a way up, moves her too, and sees nothing of it from there.
it.each([['tree.view', 7], ['meadow.view', 9]] as const)('from %s on, whoever goes after the jackdaw never has her where he is in the picture', (place, seed) => {
  const s = create(w, { ride: 'wheel', seed, at: w.spots[place]! }), r = (s.game = game.begin(s, w, 0)) as Rules
  let her: V3 | null = null, seen = 0
  const hand = three('bells', seed)
  for (let t = 0; t < 75 * 60; t++) {
    const k = game.input!(r, s, w, hand.keys(w, s, r, t, her))
    step(w, s, k)
    game.step(r, s, w, k)
    if (t % 2) continue
    her = seesHer(w, s, r, SHAPE)
    if (!her || !/leads|waits|comes|perches/.test((s.cast.jackdaw as { does: string }).does)) continue
    const l = new Lens(lens(eyeOf(w, s, SHAPE, false, (own) => game.eye!(r, s, w, own, SHAPE)), 1600, 900)), [x, y, far] = l.see(her)
    seen++
    // Her middle where he is in the picture, before him or right behind him. (Far off on her bell she is a dot.)
    if (far < 30) for (const o of his(l, s, 0.2)) expect(x > o.left && x < o.right && y > o.low && y < o.top, `${(t / 60).toFixed(1)} s, ${playOf(s)?.is}`).toBe(false)
  }
  expect(seen).toBeGreaterThan(300)
})

// From one bell to the next she flies round him, and nobody has told her there which way he goes: her place was no number for one picture, and her feet and her tail, which go on from where they were, were none until the end of the ride (2027-01-01).
it('from a bell on his left to one on his right she goes round him, and stays whole', () => {
  const s = create(w, { ride: 'wheel', seed: 1, at: w.spots['meadow.view']! }), shot = (): Shot => lens(eyeOf(w, s, SHAPE, false), 1600, 900), l = new Lens(shot()), [left, right]: V3[] = [l.put([-0.6, 0], 24), l.put([0.6, 0], 24)]
  const does = (at: V3, ticks: number): void => {
    for (let t = 0; t < ticks; t++) {
      step(w, s, {})
      const her = staged(s, w, shot(), { is: 'there', at })
      if (her) expect([...her.mid, ...her.frame.o, ...her.frame.x, her.feet, her.tuck, her.works].every(Number.isFinite), `tick ${t}, ${playOf(s)?.is}`).toBe(true)
    }
    expect([playOf(s)?.is, playOf(s)?.seat]).toEqual(['sits', at])
  }
  does(left!, 200)
  does(right!, 200)
})
