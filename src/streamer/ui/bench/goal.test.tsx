// The run's goal, said once before the first stream (play-first10: at ten minutes none of three new players could say
// how the run is scored): day 1's bench says what VIBESLOP is, the goal and the score, with the clock's own lines;
// later benches say the pace there instead. No day ends the run (user, 2026-12-19: "let's not have a time limit or fail
// state"), so neither names a deadline.
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RUN_GOAL_TEXT } from '../../content/screens'
import { CLOCK, paceOf } from '../../sim/systems/clock'
import { newGame, nextDay, playStream } from '../../sim/testkit'
import { RunGoal, Yesterday } from './Panels'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe("the run's goal", () => {
  it("is on day 1's bench, with the score's lines and no last day", () => {
    const s = newGame(2)
    const said = text(renderToStaticMarkup(<RunGoal s={s} />))
    expect(said).toContain(RUN_GOAL_TEXT.what)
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

  it('is on the front card: publish the game, scored by the day you publish, in the clock\'s lines, no deadline', () => {
    // The front imports nothing from the game, so its words are checked here.
    const front = readFileSync(new URL('../../../front/FrontScreen.tsx', import.meta.url), 'utf8')
    const pitch = /pitch:\s*'(Publish[^']*)'(?:\s*\+\s*'([^']*)')?/.exec(front)?.slice(1).join('') ?? ''
    expect(pitch).toContain('Publish your game')
    expect(pitch).toContain(`early by day ${CLOCK.earlyBy}, on time by ${CLOCK.lateFrom - 1}, or late, whenever.`)
    expect(pitch).not.toMatch(/season|last day|deadline/i)
  })
})
