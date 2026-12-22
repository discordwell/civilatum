// The run's goal is explained once, on the bench before the first stream (play-first10: at ten minutes none of three new
// players could say how the run is scored). From day 2 what happened yesterday stands in its place.
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { newGame, nextDay, playStream } from '../../sim/testkit'
import { RunGoal, Yesterday } from './Panels'

it("explains the run on day 1's bench only, and looks back at yesterday from day 2", () => {
  const s = newGame(2)
  expect(renderToStaticMarkup(<RunGoal s={s} />)).toContain('data-goal')
  expect(renderToStaticMarkup(<Yesterday s={s} />)).toBe('')
  playStream(s)
  nextDay(s)
  expect(renderToStaticMarkup(<RunGoal s={s} />)).toBe('')
  expect(renderToStaticMarkup(<Yesterday s={s} />)).not.toBe('')
})
