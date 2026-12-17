// The night summary and the endings, drawn from states the rules reached: they say what happened, keep to look.md's
// word budget outside their panels, and end a run in the way it really ended.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { createGame } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { DEAD_ENDINGS, SEASON_ENDINGS, SILENCE_TEXT, TURN_LINES, WON_ENDINGS } from '../../content/screens'
import type { GameState } from '../../sim/types'
import { PhaseScreen } from '../App'
import { fmtInt } from '../format'
import { loadState } from '../store'
import { EndingScreen, endingKind, pickEnding } from './EndingScreen'
import { SummaryScreen, receipt, turnLine } from './SummaryScreen'

const BUDGET = 45 // look.md: the calm screens keep to 45 words outside their panels

/** Words a player can read in markup, outside any element marked data-panel. */
function wordsOutsidePanels(html: string): string[] {
  const words: string[] = []
  const skip: boolean[] = []
  // Elements with no closing tag. React closes the rest, svg's path and stop and an empty i included: counting those as
  // void let their closing tags end a panel early, and the panel's own words were counted outside it.
  const VOID = /^(br|hr|img|input|meta|link|source|wbr)$/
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
    expect(html).toMatch(/\+[\d,]+ of them came with Potoooooooo</)
    expect(html).toContain('Next day')
    const r = receipt(s)
    const sum = r.lines.reduce((x, l) => x + l.amount, 0)
    expect(sum).toBeCloseTo(r.net, 0)
  })

  // Regression (verify-polish-w3e-r1): "+3,937 of them came with Potoooooooo" under "Fans +3,304". The guest's fans
  // come at the day's end, and the stream before it can lose more than they bring.
  it("calls the guest's fans a part of the day's gain only when they are one, and else gives both parts", () => {
    const s = createGame(3)
    s.guests.meter = 100
    playDay(s, makeBot({ ...PROFILES.silent, mail: 'answer' }, 3))
    const a = s.audience.today
    const fans = Math.round(a.closeFans - a.openFans)
    const bonus = Math.round(a.bonusFans)
    expect(bonus).toBeGreaterThan(fans) // the guest came, and the silent stream lost fans
    const html = draw(s)
    expect(html).not.toContain('of them came with')
    expect(html).toContain(`+${fmtInt(bonus)} came with Potoooooooo, −${fmtInt(bonus - fans)} during the stream`)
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
    // A stream dies of what is on it (user, 2026-12-15: "Silence doesn't end a stream"): here, nothing.
    const s = createGame(3)
    const absent = makeBot(PROFILES.absent, 3)
    playDay(s, absent) // day 1 cannot die
    playDay(s, absent)
    expect(s.clock.endedBy).toBe('dead')
    const dead = wordsOutsidePanels(renderToStaticMarkup((loadState(s), <SummaryScreen />)))
    expect(dead.join(' ')).toMatch(/Chat left at/)
    expect(dead.join(' ')).toMatch(/Dead streams in a row: 1 of 3/)
    expect(dead.length, dead.join(' ')).toBeLessThanOrEqual(BUDGET)
  })
})

// (user, 2026-12-15) "You'll start losing followers": the night counts the fans a day's long silences cost.
describe('the night after a silence', () => {
  it('says how many fans left while you said nothing, under the fans, and only on a day that cost some', () => {
    const talker = createGame(3)
    playDay(talker, makeBot(PROFILES.keys, 3))
    expect(talker.audience.today.silenceFans).toBe(0)
    expect(draw(talker)).not.toContain('data-line="silence-fans"')

    const s = createGame(3)
    playDay(s, makeBot({ ...PROFILES.keys, quiet: { at: 100, sec: 150 } }, 3))
    const lost = Math.round(s.audience.today.silenceFans)
    expect(lost).toBeGreaterThan(s.audience.today.openFans * 0.05)
    const html = renderToStaticMarkup((loadState(s), <SummaryScreen />))
    const line = html.match(/<p class="note" data-line="silence-fans">(.*?)<\/p>/)?.[1]?.replace(/<[^>]+>/g, '')
    expect(line).toBe(SILENCE_TEXT.fans.replace('{fans}', `−${lost.toLocaleString('en-US')}`))
  })

  it('makes the silence the day\'s line when nothing bigger happened, with the fans it cost', () => {
    const s = createGame(3)
    const { code: _, ...noCode } = PROFILES.silent // no new build to outrank it
    playDay(s, makeBot(noCode, 3))
    expect(turnLine(s)).toBe(
      TURN_LINES.silent.replace('{fans}', Math.round(s.audience.today.silenceFans).toLocaleString('en-US')),
    )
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

  // Regression (play-w3d, 2026-12-17): a run that lost the season with 0% built ended on "One build, very well lit".
  it('end a lost run with words that fit how far the build got', () => {
    const lost = fixtureState('lost')
    for (const lostBy of ['season', 'channel'] as const)
      for (const [tier, points, band] of [
        [0, 0, 'none'],
        [0, 290, 'started'],
        [3, 2600, 'part'],
        [5, 7100, 'nearly'],
        [6, 9900, 'nearly'],
      ] as const) {
        const said = new Set<string>()
        for (let seed = 0; seed < 12; seed++) {
          Object.assign(lost, { seed })
          Object.assign(lost.clock, { lostBy })
          Object.assign(lost.build, { tier, points })
          const e = pickEnding(lost)
          expect(e.built === undefined || e.built === band, `${lostBy}, tier ${tier}: ${e.title}`).toBe(true)
          said.add(e.text)
        }
        expect(said.size, `${lostBy}, tier ${tier}`).toBeGreaterThan(1)
      }
    Object.assign(lost.clock, { lostBy: 'season' })
    Object.assign(lost.build, { tier: 0, points: 0 })
    for (let seed = 0; seed < 12; seed++) {
      Object.assign(lost, { seed })
      expect(draw(lost)).not.toMatch(/One build|kept building|Last Exit/)
    }
    // Regression (verify-shell-w3e-r1, 2026-12-17): at 290 points, still tier 0, the ending said "not one line of
    // VIBESLOP" beside Built 2%.
    Object.assign(lost.build, { tier: 0, points: 290 })
    for (const lostBy of ['season', 'channel'] as const)
      for (let seed = 0; seed < 12; seed++) {
        Object.assign(lost, { seed })
        Object.assign(lost.clock, { lostBy })
        expect(draw(lost)).not.toMatch(/not one line|empty|still a folder|nothing was built|One build|Last Exit/)
      }
  })

  it('keep to 45 words outside the score panel', () => {
    for (const s of [won(3), won(7), won(12), fixtureState('lost')]) {
      const words = wordsOutsidePanels(renderToStaticMarkup((loadState(s), <EndingScreen />)))
      expect(words.length, words.join(' ')).toBeLessThanOrEqual(BUDGET)
    }
  })
})
