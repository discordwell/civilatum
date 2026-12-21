// A dead stream's night and the bench after it (user, 2026-12-19: "If you really run dead streams and burn yourself into
// poverty you just lose audience each time and you do have to play deadwatch to build up a critical audience again.
// but you can do that"): the night says chat left and when, the fans that left, that nothing else was lost, and the way
// back with Deadwatch's key; a broke or far-down bench says the same in one line; live, the line under the needle names
// Deadwatch when the money is gone or interest is near 0. Nothing counts dead streams toward anything.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { createGame, dispatch } from '../../sim/core'
import type { Why } from '../../sim/systems/audience/why'
import { clockLabel } from '../../sim/systems/clock'
import { criticalFans, isBroke } from '../../sim/systems/money'
import { act, goLive, newGame, playSec } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { TURN_LINES, WHY_TEXT } from '../../content/screens'
import { fmtInt } from '../format'
import { altCap } from '../KeyCap'
import { NEAR_ZERO, whySaid } from '../live/WhyLine'
import { headline, turnLine } from '../screens/SummaryScreen'
import { SummaryScreen } from '../screens/SummaryScreen'
import { loadState } from '../store'
import { PacePanel } from './Panels'
import { benchBack, nightBack, wayBackLine } from './wayBack'

const text = (html: string): string =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')

/** Day 2 of a player who never touches the desk: day 1 cannot die, day 2 does (as save.test.ts's older run). */
function deadDay(): GameState {
  const s = createGame(5)
  const bot = makeBot(PROFILES.absent, 5)
  playDay(s, bot)
  playDay(s, bot)
  expect(s.clock).toMatchObject({ phase: 'summary', day: 2, endedBy: 'dead' })
  return s
}

const KEY = altCap(3)

/** How far the climb has come, as the night and the bench say it, against the sim's critical audience. */
const climb = (fans: number): string => `Fans: ${fmtInt(fans)} of ${fmtInt(criticalFans())}. `
/** The climb when the channel is under the critical audience, else nothing. */
const climbIf = (fans: number): string => (fans < criticalFans() ? climb(fans) : '')
/** The bench's climb, which says what the critical audience is. */
const climbBench = (fans: number): string => `Fans: ${fmtInt(fans)} of the ${fmtInt(criticalFans())} a stream needs to pay for code. `
const climbBenchIf = (fans: number): string => (fans < criticalFans() ? climbBench(fans) : '')

describe('a dead stream\'s night', () => {
  it('says chat left and when, the fans that left today, that nothing else was lost, and Deadwatch with its key', () => {
    const s = deadDay()
    const a = s.audience.today
    const left = Math.round(a.openFans - a.closeFans)
    expect(left).toBeGreaterThan(0)
    expect(headline(s)).toBe(`Chat left at ${clockLabel(s.clock.sec)}.`)
    const w = nightBack(s)!
    expect(wayBackLine(w)).toBe(
      `${fmtInt(left)} fans left today. Your money and the build stay. ` +
        `${climbIf(a.closeFans)}The way back: Deadwatch is free. ${KEY} puts it on stream.`,
    )
    loadState(s)
    const night = text(renderToStaticMarkup(<SummaryScreen />))
    expect(night).toContain(`Chat left at ${clockLabel(s.clock.sec)}.`)
    expect(night).toContain(`${fmtInt(left)} fans left today.`)
    expect(night).toContain(`The way back: Deadwatch is free. ${KEY} puts it on stream.`)
    // No count of dead streams, and no ending at the end of them.
    expect(night).not.toMatch(/in a row|of 3\b|strike|streak|channel|season/i)
  })

  it('says nothing of it on a night chat stayed, over the critical audience', () => {
    const s = newGame(5)
    playDay(s, makeBot(PROFILES.careful, 5))
    expect(s.clock.endedBy).not.toBe('dead')
    expect(s.audience.today.closeFans).toBeGreaterThan(criticalFans())
    expect(nightBack(s)).toBeNull()
  })

  it('the next bench says the same in one line, where the pace and the levers are', () => {
    const s = deadDay()
    const y = s.audience.today
    const left = Math.round(y.openFans - y.closeFans)
    dispatch(s, { type: 'clock/nextDay' })
    expect(wayBackLine(benchBack(s)!)).toBe(
      `${fmtInt(left)} fans left with chat yesterday, and nothing else. ${climbBenchIf(s.audience.fans)}` +
        `The way back: Deadwatch is free. ${KEY} puts it on stream.`,
    )
    const bench = renderToStaticMarkup(<PacePanel s={s} />)
    expect(bench.match(/data-way-back/g)).toHaveLength(1)
    expect(text(bench)).toContain(`${fmtInt(left)} fans left with chat yesterday, and nothing else.`)
  })
})

describe('the way back on a bench that needs it', () => {
  function bench(): GameState {
    const s = newGame(5)
    playDay(s, makeBot(PROFILES.careful, 5))
    dispatch(s, { type: 'clock/nextDay' })
    return s
  }

  it('a channel doing fine is told nothing', () => {
    expect(benchBack(bench())).toBeNull()
  })

  it('a broke channel is told the money is gone and the way back', () => {
    const s = bench()
    s.money.balance = 0
    expect(wayBackLine(benchBack(s)!)).toBe(
      `You burned it all. Chat pays again once you are live: tokens and balls wait for it. ${climbBenchIf(s.audience.fans)}` +
        `The way back: Deadwatch is free. ${KEY} puts it on stream.`,
    )
    expect(text(renderToStaticMarkup(<PacePanel s={s} />))).toContain('You burned it all')
  })

  // verify-screens-w3i-r4: the floored bench ($0 after a dead stream) said only the dead stream's line, nothing beside
  // the $0.
  it('a broke channel after a dead stream is told both, then the way back', () => {
    const s = deadDay()
    const y = s.audience.today
    const left = Math.round(y.openFans - y.closeFans)
    dispatch(s, { type: 'clock/nextDay' })
    s.money.balance = 0
    expect(wayBackLine(benchBack(s)!)).toBe(
      `${fmtInt(left)} fans left with chat yesterday, and nothing else. You burned it all. Chat pays again once ` +
        `you are live: tokens and balls wait for it. ${climbBenchIf(s.audience.fans)}The way back: Deadwatch is free. ${KEY} puts it on stream.`,
    )
    const bench = renderToStaticMarkup(<PacePanel s={s} />)
    expect(bench.match(/data-way-back/g)).toHaveLength(1)
  })

  it('a channel under the critical audience is told how far the climb has come, and the way back', () => {
    const s = bench()
    s.audience.fans = 12_345
    expect(wayBackLine(benchBack(s)!)).toBe(`${climbBench(12_345)}The way back: Deadwatch is free. ${KEY} puts it on stream.`)
  })

  // play3: the bench named the way back only under half the first fans (20,000) and went silent from there to the
  // critical audience, where the comeback still pays and a stream does not yet pay for code.
  it('keeps naming it from half the first fans up to the critical audience, and stops there', () => {
    const s = bench()
    const critical = criticalFans()
    for (const fans of [20_001, 25_000, Math.floor(critical) - 1]) {
      s.audience.fans = fans
      expect(wayBackLine(benchBack(s)!)).toBe(`${climbBench(fans)}The way back: Deadwatch is free. ${KEY} puts it on stream.`)
      expect(text(renderToStaticMarkup(<PacePanel s={s} />))).toContain(climbBench(fans).trim())
    }
    s.audience.fans = Math.ceil(critical) + 1
    expect(benchBack(s)).toBeNull()
  })

  // verify-desk-w3k-r1: the floored bench said "2,000 of 31,973 fans back" when no fan had come back yet.
  it('a floored channel is told its fans against the critical audience, not that they came back', () => {
    const s = bench()
    s.audience.fans = 2_000
    s.money.balance = 0
    const line = wayBackLine(benchBack(s)!)
    expect(line).toContain(`Fans: 2,000 of the ${fmtInt(criticalFans())} a stream needs to pay for code.`)
    expect(line).not.toMatch(/fans back/)
  })
})

describe('the night of a climbing day', () => {
  // A channel floored by dead streams (as ?fixture=floored), then a day of Deadwatch played: the night says how many
  // came back, how far the climb has come and the way back.
  it('says how many came back today, how far the climb has come, and the way back', () => {
    const s = newGame(5)
    playDay(s, makeBot(PROFILES.careful, 5))
    Object.assign(s.audience.today, { openFans: 9_000, closeFans: 12_000 })
    s.audience.fans = 12_000
    expect(wayBackLine(nightBack(s)!)).toBe(
      `3,000 fans came back today. ${climb(12_000)}The way back: Deadwatch is free. ${KEY} puts it on stream.`,
    )
    loadState(s)
    const night = text(renderToStaticMarkup(<SummaryScreen />))
    expect(night).toContain('3,000 fans came back today.')
    expect(night).toContain(climb(12_000).trim())
    Object.assign(s.audience.today, { openFans: 12_000, closeFans: 11_900 })
    expect(nightBack(s)!.lead).toBe('No fans came back today.')
  })
})

describe('live, the line under the needle', () => {
  const quiet: Why = { kind: 'quiet', source: 'gacha', main: 'gacha', hands: 'game', broke: false, floor: null }

  function live(): GameState {
    const s = newGame(5)
    goLive(s)
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/focus', pane: 'gacha' })
    playSec(s, 40)
    return s
  }

  it('names Deadwatch, free, with its key, when the money is gone', () => {
    const s = live()
    s.audience.interest = 60
    expect(whySaid(s, quiet).fix).not.toBe(WHY_TEXT.fix.free)
    s.money.balance = 0
    expect(whySaid(s, quiet)).toEqual({ words: 'You burned it all', keys: [KEY], fix: 'Deadwatch is free' })
  })

  it('names Deadwatch when interest is near 0 on a day a stream can die', () => {
    const s = live()
    s.audience.interest = NEAR_ZERO - 1
    s.clock.day = 2
    expect(whySaid(s, quiet)).toEqual({ words: 'Chat is nearly gone', keys: [KEY], fix: 'Deadwatch is free' })
  })

  // verify-screens-w3i-r1: on day 1 the floor holds interest up and the stream cannot die, yet from 99 s the line read
  // "Chat is nearly gone [Alt 3] Deadwatch is free" in place of the typist's own fix, with money in hand.
  it('keeps the reason\'s own fix near 0 on day 1, where the floor holds and money is in hand', () => {
    const s = live()
    s.audience.interest = NEAR_ZERO - 1
    expect(s.clock.day).toBe(1)
    expect(whySaid(s, quiet).fix).not.toBe(WHY_TEXT.fix.free)
    s.money.balance = 0
    expect(whySaid(s, quiet).fix).toBe(WHY_TEXT.fix.free) // the money gone is real on any day
  })

  // verify-screens-w3i-r1: broke at interest 7 with the hands on Deadwatch, the line said "Code would hold chat better
  // [Alt 4][Alt ↵] on stream" while the code was on hold for money.
  it('sends hands already on Deadwatch to nothing that costs money while the money is gone', () => {
    const s = live()
    act(s, { type: 'desk/show', pane: 'deadwatch' }, { type: 'desk/focus', pane: 'deadwatch' })
    s.clock.day = 2
    s.audience.interest = 7
    const code: Why = { kind: 'better', source: 'terminal', main: 'deadwatch', hands: 'game', broke: false, floor: null }
    expect(whySaid(s, code).words).toBe('Code would hold chat better') // with money, the code is a true fix
    s.money.balance = 0
    const said = whySaid(s, code)
    expect(said.words).toBe(WHY_TEXT.noMoney)
    expect(said.keys.join()).not.toMatch(/Alt/)
    expect([WHY_TEXT.fix.callout, WHY_TEXT.fix.shoot]).toContain(said.fix)
    const gacha: Why = { ...code, source: 'gacha' }
    expect(whySaid(s, gacha).words).toBe(WHY_TEXT.noMoney)
  })

  // verify-screens-w3i-r2: on Deadwatch with $48-196 (over the broke line) and interest near 3, the line said "Code would
  // hold chat better [Alt 4][Alt ↵] on stream" for 6 s while the terminal said "On hold: out of money".
  it('sends hands on Deadwatch to no code that waits for money, over the broke line too', () => {
    const s = live()
    const t = s.agents.terminals[0]!
    act(s, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
    expect(t.job).not.toBeNull()
    act(s, { type: 'desk/show', pane: 'deadwatch' }, { type: 'desk/focus', pane: 'deadwatch' })
    s.clock.day = 2
    s.audience.interest = 3
    s.money.balance = 150
    expect(isBroke(s)).toBe(false)
    const code: Why = { kind: 'better', source: 'terminal', main: 'deadwatch', hands: 'game', broke: false, floor: null }
    expect(whySaid(s, code).words).toBe('Code would hold chat better') // the job runs: the code is a true fix
    t.job!.wait = 'money'
    const said = whySaid(s, code)
    expect(said.words).toBe(WHY_TEXT.codeWaits)
    expect(said.keys.join()).not.toMatch(/Alt/)
    expect([WHY_TEXT.fix.callout, WHY_TEXT.fix.shoot]).toContain(said.fix)
  })

  // verify-screens-w3i-r3: on Deadwatch with interest at 20 and over, the line said "Code would hold chat better" while
  // the code was on hold for money: the check waited for interest near 0.
  it('sends hands on Deadwatch to no code that waits for money, at any interest', () => {
    const s = live()
    const t = s.agents.terminals[0]!
    act(s, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
    act(s, { type: 'desk/show', pane: 'deadwatch' }, { type: 'desk/focus', pane: 'deadwatch' })
    s.clock.day = 2
    s.money.balance = 150
    const code: Why = { kind: 'better', source: 'terminal', main: 'deadwatch', hands: 'game', broke: false, floor: null }
    for (const interest of [NEAR_ZERO, 45, 90]) {
      s.audience.interest = interest
      t.job!.wait = null
      expect(whySaid(s, code).words, `interest ${interest}`).toBe('Code would hold chat better')
      t.job!.wait = 'money'
      const said = whySaid(s, code)
      expect(said.words, `interest ${interest}`).toBe(WHY_TEXT.codeWaits)
      expect(said.keys.join()).not.toMatch(/Alt/)
    }
  })

  it('keeps a line that already names it, and tells hands already playing it the reason', () => {
    const s = live()
    s.money.balance = 0
    const idle: Why = { kind: 'idle', source: 'gacha', main: 'gacha', hands: 'game', broke: true, floor: null }
    expect(whySaid(s, idle)).toEqual({ words: WHY_TEXT.broke, keys: [KEY], fix: WHY_TEXT.fix.free })
    act(s, { type: 'desk/show', pane: 'deadwatch' }, { type: 'desk/focus', pane: 'deadwatch' })
    expect(whySaid(s, { ...quiet, source: 'deadwatch', main: 'deadwatch' }).words).toBe(WHY_TEXT.quiet)
  })
})

describe('the night of a broke day that lost fans', () => {
  it('is not called a normal day', () => {
    const s = newGame(5)
    playDay(s, makeBot(PROFILES.careful, 5))
    s.money.balance = 0
    s.audience.today.closeFans = s.audience.today.openFans - 500
    s.clock.endedBy = 'time'
    expect(turnLine(s)).not.toBe(TURN_LINES.quiet)
  })

  // verify-screens-w3i-r1: the line looked only at the closing balance, under $20; a day on Deadwatch with jobs on hold
  // for money takes each dollar as it comes and closes a little over it.
  it('is not called a normal day when the till closes over the broke line with under a minute of income left', () => {
    const s = newGame(5)
    goLive(s)
    playSec(s, 30)
    dispatch(s, { type: 'clock/endStream' })
    const a = s.audience.today
    Object.assign(a, { openProgress: s.audience.inputs.progress, silenceFans: 0, liveSec: 360, closeFans: a.openFans - 400 })
    s.money.today.income.subs = 1_800 // $5 a second
    s.money.balance = 60
    s.clock.endedBy = 'time'
    expect(turnLine(s)).toBe(TURN_LINES.brokeDown)
    s.money.balance = 5_000 // well off: the fans drifted for another reason
    s.agents.today.cost = 120 // and an agent ran
    expect(turnLine(s)).toBe(TURN_LINES.quiet)
  })
})

describe('the night of a quiet day', () => {
  /** A day's end with nothing that defines it: no guest, no silence, no big spend, no new build. */
  function quietNight(): GameState {
    const s = newGame(5)
    goLive(s)
    playSec(s, 30)
    dispatch(s, { type: 'clock/endStream' })
    const a = s.audience.today
    Object.assign(a, { openProgress: s.audience.inputs.progress, silenceFans: 0, closeFans: a.openFans + 100 })
    s.money.balance = 5_000
    s.clock.endedBy = 'time'
    return s
  }

  // play3: "Chat came, chat stayed, the guys cooked" on a day no agent ran.
  it('says no agent ran when none did', () => {
    const s = quietNight()
    s.agents.today.cost = 0
    expect(turnLine(s)).toBe(TURN_LINES.quietIdle)
    s.agents.today.cost = 120
    expect(turnLine(s)).toBe(TURN_LINES.quiet)
  })

  // play3: "Best day yet" on a channel climbing back, which had once been far bigger.
  it('calls it the best day only on a channel at its biggest', () => {
    const s = quietNight()
    s.agents.today.cost = 120
    const a = s.audience.today
    s.audience.yesterday = { ...a, peakViewers: a.peakViewers / 2 }
    s.inbox.peakFans = a.closeFans * 3 // a channel once three times this size
    expect(turnLine(s)).toBe(TURN_LINES.betterDay.replace('{peak}', fmtInt(a.peakViewers)))
    s.inbox.peakFans = a.closeFans
    expect(turnLine(s)).toBe(TURN_LINES.bestDay.replace('{peak}', fmtInt(a.peakViewers)))
  })
})

describe('the night of a dead day', () => {
  // verify-screens-w3i-r3: "The agents kept working through it. Nobody was watching." on a dead day no agent ran.
  it('says the agents kept working only when one ran', () => {
    const s = newGame(5)
    goLive(s)
    playSec(s, 30)
    dispatch(s, { type: 'clock/endStream' })
    s.clock.endedBy = 'dead'
    s.agents.today.cost = 0
    expect(turnLine(s)).toBe(TURN_LINES.diedIdle)
    s.agents.today.cost = 120
    expect(turnLine(s)).toBe(TURN_LINES.died)
  })
})
