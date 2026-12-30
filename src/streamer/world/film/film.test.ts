import { describe, expect, it } from 'vitest'
import { bigCheese } from '../games/bigCheese'
import { buildNow } from '../land/build'
import { create, step } from '../ride/engine'
import type { Rules } from '../games/bigCheese/rules'
import type { Input } from '../types'
import { forget, remember, tape, touched } from './memory'
import { replay } from './replay'

// The film tells the run again from a copy and the keys. Whoever keeps something of the rules outside of the State (in a module, in a closure of an actor), or
// throws dice of his own, breaks that, and sees nothing of it where he works.
describe('what he remembers', () => {
  it('is told again tick for tick, over a fall, a pause and a bug that is reported', () => {
    const w = buildNow(bigCheese.map)
    const s = create(w, { ride: 'wheel', seed: 11, at: w.spots['trail.gate'], found: ['box'], bugs: ['cubeWheel'] })
    const game = (s.game = bigCheese.begin(s, w, 0)) as Rules
    forget()
    const play = (ticks: number, keys: (i: number) => Input): void => {
      for (let i = 0; i < ticks; i++) {
        const k = keys(i), input = bigCheese.input!(game, s, w, k)
        if (!bigCheese.holds!(game, s)) step(w, s, input)
        bigCheese.step(game, s, w, input)
        remember(w, bigCheese, s, k)
      }
    }
    const press = (): void => (bigCheese.key!(game, 'p', s, w), touched())
    play(420, (i) => ({ drive: 1, lean: i % 90 < 30 ? 0.4 : 0, jump: i % 100 > 60 }))
    press()
    play(30, () => ({}))
    press()
    // Over he goes.
    play(200, () => ({ drive: 1, lean: 1 }))
    s.bugs = []
    play(500, (i) => ({ drive: 1, lean: i % 200 < 20 ? -1 : 0, squeak: i % 70 === 0 }))
    const t = tape()!
    expect(t.moments.some((m) => m.kind === 'fall')).toBe(true)
    const r = replay({ ...t, taken: t.taken.slice(0, 1).concat(t.taken.filter((x) => x.tick === 421)) }, t.from)
    while (r.next());
    expect(r.true).toBe(true)
    expect(JSON.parse(JSON.stringify(r.s))).toEqual(JSON.parse(JSON.stringify(s)))
  })
})
