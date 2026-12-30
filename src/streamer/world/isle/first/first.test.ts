import { beforeAll, expect, it } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State, World } from '../../types'
import { firstOf } from './index'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

/** From the plate, W from tick `from` on, and `hangs` while he hangs over the edge; until that is over, or he lies there. */
function opens(from: number, hangs: (side: number) => Input): State {
  const s = create(w, { seed: from, ride: 'wheel' })
  s.game = bigCheese.begin(s, w, 0)
  const r = s.game as Rules
  while (s.tick < from + 540 && !s.fall && firstOf(s)?.had.near === undefined) {
    const near = firstOf(s)?.near, keys = bigCheese.input!(r, s, w, s.tick < from ? {} : near && s.tick - near.tick > 14 ? hangs(near.side) : { drive: 1 })
    step(w, s, keys)
    bigCheese.step(r, s, w, keys)
  }
  return s
}

// Everybody learns within the first seconds what this game is about, and nobody is punished for it. The letters that come down beside him had pulled one in five over (2026-12-30).
it('the letter that shoves him never throws him, whatever he presses', () => {
  for (const from of [48, 64, 104, 112]) for (const [name, keys] of Object.entries({ nothing: () => ({}), W: () => ({ drive: 1 }), 'the wrong key': (side: number) => ({ drive: 1, lean: side }), 'the right one': (side: number) => ({ drive: 1, lean: -side }) })) {
    const s = opens(from, keys)
    expect(s.fall, `${name}, from tick ${from}`).toBe(null)
    expect(firstOf(s)?.had.near, `${name}, from tick ${from}`).toBeGreaterThan(0)
    expect(s.ride.v).toBeGreaterThan(9)
  }
})
