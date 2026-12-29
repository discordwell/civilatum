// Flip Lot stands on the car, the park and the engine, which others change: does one still get through it, and does a saved
// evening go on as it was?
import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { State, World } from '../../types'
import { rules } from './rules'
import type { Evening } from './state'

const w: World = buildNow(rules.map)
function begin(bugs: string[] = []): State {
  const s = create(w, { ride: 'stunt', seed: 5, bugs })
  s.game = rules.begin(s, w, 0)
  return s
}
function play(s: State, seconds: number): State {
  for (let i = 0; i < seconds * 60 && !rules.goal(s.game as Evening, s).done; i++) {
    const r = s.game as Evening
    if (r.phase === 'title') rules.key!(r, 'Enter', s, w)
    const key = rules.input!(r, s, w, rules.bot(r, s, w))
    if (!rules.holds!(r, s)) step(w, s, key)
    rules.step(r, s, w, key)
  }
  return s
}

it('somebody who likes to jump gets his three tens, by the second evening', () => {
  const s = play(begin(), 300)
  expect(rules.goal(s.game as Evening, s)).toMatchObject({ have: 3, need: 3, done: true })
})

it('a saved evening goes on as if nobody had saved it, and is small', () => {
  const s = play(begin(['hornStuck', 'wheelsOff']), 21)
  const text = JSON.stringify(s)
  expect(text.length).toBeLessThan(60_000)
  const again = JSON.parse(text) as State
  expect(JSON.stringify(play(again, 6))).toBe(JSON.stringify(play(s, 6)))
})
