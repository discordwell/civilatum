import { beforeAll, expect, it } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { create, eyeOf, step } from '../../ride'
import type { Input, State, World } from '../../types'
import { mend } from '../../saved'
import { storyOf } from '../story'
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

// The page goes on where one left it, and what is new in a run comes out of one that has just begun (saved.ts): then the play was on and had never started, and everybody who waits for his
// turn in it, the window, Grandma, the arrow, would have waited for ever (found before it was live, 2026-12-30).
it('a run from before there was a play has its window, its Grandma and its duck', () => {
  const at = { at: [-6, 6, 168] as const, yaw: Math.PI / 2 }, fresh = create(w, { seed: 1, ride: 'wheel' })
  fresh.game = bigCheese.begin(fresh, w, 0)
  const s = create(w, { seed: 3, ride: 'wheel', at: { at: [...at.at], yaw: at.yaw } })
  s.game = bigCheese.begin(s, w, 0)
  Reflect.deleteProperty(s.cast, 'first')
  mend(w, s, fresh)
  const r = s.game as Rules
  s.tick += 3000
  // And he has rolled about for all of that (story/story.ts).
  Object.assign(storyOf(s)!, { rode: 3000 })
  for (let i = 0; i < 1500 && !storyOf(s)?.show; i++) {
    step(w, s, bigCheese.input!(r, s, w, {}))
    bigCheese.step(r, s, w, {})
  }
  expect(storyOf(s)?.show?.text).toBe('"mouse" is still in use.')
  // Her stop is ten metres from there: she has come over to him, and does not wait somewhere far out for her turn in a play that never begins.
  expect((s.cast.grandma as { at: number[] }).at[0]).toBeLessThan(100)
  expect(s.gifts?.away['gift-duck-0-181']).toBeUndefined()
})

// The letters are carried through the air fast asleep, and what sleeps the eye makes room for: it had whipped 50 to 80 degrees round him in a tenth of a second, in everybody's third
// second (2026-12-30).
it('the eye stays where it is while his title flies about him', () => {
  for (const from of [80, 130]) {
    const s = create(w, { seed: from, ride: 'wheel' })
    s.game = bigCheese.begin(s, w, 0)
    const r = s.game as Rules
    let [last, most] = [0, 0]
    while (s.tick < from + 420) {
      const keys = bigCheese.input!(r, s, w, s.tick < from ? {} : { drive: 1 })
      step(w, s, keys)
      bigCheese.step(r, s, w, keys)
      if (s.tick % 6) continue
      const { at } = eyeOf(w, s), a = Math.atan2(at[2] - s.ride.at[2], at[0] - s.ride.at[0])
      if (s.tick > from + 60) most = Math.max(most, Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last))))
      last = a
    }
    expect((most * 180) / Math.PI, `degrees in a tenth of a second, from tick ${from}`).toBeLessThan(20)
  }
})
