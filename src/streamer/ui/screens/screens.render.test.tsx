// The night summary and the endings, drawn from states the rules reached: they say what happened, keep to look.md's
// word budget outside their panels, and end a run in the way it really ended.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { fixtureState } from '../../sim/fixtures'
import { DEAD_ENDINGS, SEASON_ENDINGS, WON_ENDINGS } from '../../content/screens'
import type { GameState } from '../../sim/types'
import { PhaseScreen } from '../App'
import { loadState } from '../store'
import { EndingScreen, endingKind, pickEnding } from './EndingScreen'
import { SummaryScreen, receipt } from './SummaryScreen'

const BUDGET = 45 // look.md: the calm screens keep to 45 words outside their panels

/** Words a player can read in markup, outside any element marked data-panel. */
function wordsOutsidePanels(html: string): string[] {
  const words: string[] = []
  const skip: boolean[] = []
  const VOID = /^(br|hr|img|input|path|stop|i)$/
  for (const [, close, tag, attrs, self, text] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g)) {
    if (text !== undefined) {
      if (!skip.at(-1)) words.push(...text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)))
    } else if (close) skip.pop()
    else if (!self && !VOID.test(tag!)) skip.push(Boolean(skip.at(-1)) || /data-panel/.test(attrs!))
  }
  return words
}

/** A mid-run day the expert played reading its mail, with the guests on call. */
function guestDay(): GameState {
  const s = fixtureState('bench')
  s.guests.meter = 100
  playDay(s, makeBot({ ...PROFILES.expert, mail: 'answer' }, 7))
  return s
}

const draw = (s: GameState): string => {
  loadState(s)
  return renderToStaticMarkup(<PhaseScreen />)
}

describe('the night summary', () => {
  it('says how the day went: the guests, the fans won, and the receipt adds up', () => {
    const s = guestDay()
    const html = draw(s)
    expect(html).toMatch(/Potoooooooo on call, (\d+) of \1 answered/)
    expect(html).toContain('came with the guests')
    expect(html).toContain('Next day')
    const r = receipt(s)
    const sum = r.lines.reduce((x, l) => x + l.amount, 0)
    expect(sum).toBeCloseTo(r.net, 0)
  })

  // (user, 2026-12-15) "All emails have to be responded to within a day." The summary counts the ones that lapsed.
  it('counts the mail that went unanswered', () => {
    const s = fixtureState('bench')
    playDay(s, makeBot(PROFILES.keys, 3)) // never opens the inbox
    expect(s.inbox.today.lapsed).toBeGreaterThan(0)
    expect(draw(s)).toContain(`${s.inbox.today.lapsed} emails went unanswered`)
  })

  it('keeps to 45 words outside its panels, on a good day and a dead one', () => {
    const good = wordsOutsidePanels(renderToStaticMarkup((loadState(guestDay()), <SummaryScreen />)))
    expect(good.length, good.join(' ')).toBeLessThanOrEqual(BUDGET)
    const s = fixtureState('bench')
    playDay(s, makeBot(PROFILES.silent, 3))
    expect(s.clock.endedBy).toBe('dead')
    const dead = wordsOutsidePanels(renderToStaticMarkup((loadState(s), <SummaryScreen />)))
    expect(dead.join(' ')).toMatch(/Chat left at/)
    expect(dead.join(' ')).toMatch(/Dead streams in a row: 1 of 3/)
    expect(dead.length, dead.join(' ')).toBeLessThanOrEqual(BUDGET)
  })
})

describe('the endings', () => {
  const won = (day: number): GameState => {
    const s = fixtureState('won')
    s.clock.score = { day, sec: 194 }
    return s
  }

  it('end a published run early, on time or late, each with words of its kind', () => {
    expect(endingKind(won(3))).toBe('early')
    expect(endingKind(won(7))).toBe('onTime')
    expect(endingKind(won(12))).toBe('late')
    expect(WON_ENDINGS.filter((e) => e.when === 'early')).toContain(pickEnding(won(3)))
    expect(WON_ENDINGS.filter((e) => e.when === 'late')).toContain(pickEnding(won(12)))
    expect(draw(won(3))).toContain('Published on day 3 at 6:28 PM')
  })

  it('end a lost run as the channel dying or the season running out', () => {
    const lost = fixtureState('lost')
    expect(endingKind(lost)).toBe('channel')
    expect(DEAD_ENDINGS).toContain(pickEnding(lost))
    expect(draw(lost)).toContain('Chat left.')
    lost.clock.lostBy = 'season'
    expect(SEASON_ENDINGS).toContain(pickEnding(lost))
    expect(draw(lost)).toContain('Chat moved on.')
  })

  it('keep to 45 words outside the score panel', () => {
    for (const s of [won(3), won(7), won(12), fixtureState('lost')]) {
      const words = wordsOutsidePanels(renderToStaticMarkup((loadState(s), <EndingScreen />)))
      expect(words.length, words.join(' ')).toBeLessThanOrEqual(BUDGET)
    }
  })
})
