// The run's goal, said once before the first stream (play-first10: at ten minutes none of three new players could say
// how the run is scored): day 1's bench says what VIBESLOP is, the goal and the score, with the clock's own lines;
// later benches say the pace there instead. No day ends the run (user, 2026-12-19: "let's not have a time limit or fail
// state"), so neither names a deadline.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RUN_GOAL_TEXT } from '../../content/screens'
import { fillChannel, localChannel } from '../../identity/channel'
import { CLOCK, paceOf } from '../../sim/systems/clock'
import { newGame, nextDay, playStream } from '../../sim/testkit'
import { RunGoal, Yesterday } from './Panels'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe("the run's goal", () => {
  it('is gone from day 2, where yesterday and the pace stand', () => {
    const s = newGame(2)
    playStream(s)
    nextDay(s)
    expect(renderToStaticMarkup(<RunGoal s={s} />)).toBe('')
    expect(text(renderToStaticMarkup(<Yesterday s={s} />))).toContain('Yesterday')
  })
})
