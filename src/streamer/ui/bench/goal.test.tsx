// The run's goal, said once before the first stream (play-first10: at ten minutes none of three new players could say
// how the run is scored): day 1's bench says what VIBESLOP is, the goal and the score, with the clock's own lines;
// later benches say the pace there instead. No day ends the run (user, 2026-12-19: "let's not have a time limit or fail
// state"), so neither names a deadline.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RUN_GOAL_TEXT } from '../../content/screens'
import { DEFAULT_CHANNEL, fillChannel, localChannel } from '../../identity/channel'
import { CLOCK, paceOf } from '../../sim/systems/clock'
import { newGame, nextDay, playStream } from '../../sim/testkit'
import { RunGoal, Yesterday } from './Panels'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe("the run's goal", () => {
  it("is on day 1's bench, with the score's lines and no last day", () => {
    const s = newGame(2)
    const said = text(renderToStaticMarkup(<RunGoal s={s} />))
    expect(said).toContain(fillChannel(RUN_GOAL_TEXT.what, localChannel(DEFAULT_CHANNEL)))
    expect(said).toContain(
      `The day you publish is the score: Early by day ${CLOCK.earlyBy}, On time on days ${CLOCK.earlyBy + 1} to ` +
        `${CLOCK.lateFrom - 1}, Late after that. No day is too late.`,
    )
    expect(said).not.toMatch(/season|last day|deadline|ends after/i)
    expect(paceOf(CLOCK.earlyBy)).toBe('early')
    expect(paceOf(CLOCK.earlyBy + 1)).toBe('onTime')
    expect(paceOf(CLOCK.lateFrom - 1)).toBe('onTime')
    expect(paceOf(CLOCK.lateFrom)).toBe('late')
    expect(paceOf(120)).toBe('late')
    expect(renderToStaticMarkup(<Yesterday s={s} />)).toBe('') // nothing to look back on: the goal stands there
  })

  it('is gone from day 2, where yesterday and the pace stand', () => {
    const s = newGame(2)
    playStream(s)
    nextDay(s)
    expect(renderToStaticMarkup(<RunGoal s={s} />)).toBe('')
    expect(text(renderToStaticMarkup(<Yesterday s={s} />))).toContain('Yesterday')
  })
})
