import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC } from '../../types'
import type { GameEvent, GameState, HomeTab } from '../../types'
import { FINAL_TIER, TIERS } from '../../../content/tiers'
import { WON_ENDINGS, rankFor } from '../../../content/endings'
import { recomputeMods, contributeAgentWork } from '../upgrades'
import { addOutput, addSlop, cleanSlop, loseProgress, pickEnding, PROJECT_TUNING } from '.'
import { sleepNow } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

function run(s: GameState, seconds: number) {
  for (let t = 0; t < seconds - 1e-9; t += TICK_SEC) step(s, TICK_SEC)
}
function newDay(seed = 1): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  drainOutbox(s)
  return s
}
function sitAtHome(s: GameState, tab: HomeTab) {
  dispatch(s, { type: 'player/look', view: 'home' })
  run(s, DESK_TO_BED + 0.1) // the walk across the room
  dispatch(s, { type: 'player/homeTab', tab })
}
/** Own upgrades outright, as if their research had just finished. */
function grant(s: GameState, ...ids: string[]) {
  s.upgrades.owned.push(...ids)
  recomputeMods(s)
}
function eventsOf<T extends GameEvent['type']>(s: GameState, type: T): Extract<GameEvent, { type: T }>[] {
  return drainOutbox(s).filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)
}
const needThrough = (tier: number) => TIERS.slice(0, tier).reduce((n, t) => n + t.need, 0)

describe('progress and slop', () => {
  it('turns agent output into progress, minus the slop tax', () => {
    const s = newDay()
    addOutput(s, 10, null)
    expect(s.project.progress).toBe(10)

    addSlop(s, 50)
    addOutput(s, 10, null)
    expect(s.project.progress).toBeCloseTo(10 + 10 * (1 - 0.6 * 0.5))
    expect(s.project.outputToday).toBeCloseTo(17)
  })

  it('turns negative output into slop, capped at 100, and refactoring removes it one for one', () => {
    const s = newDay()
    addOutput(s, -30, null)
    expect(s.project.slop).toBe(30)
    expect(s.project.progress).toBe(0)

    addOutput(s, -500, null)
    expect(s.project.slop).toBe(100)

    cleanSlop(s, 40)
    expect(s.project.slop).toBe(60)
    cleanSlop(s, 500)
    expect(s.project.slop).toBe(0)
  })

  it('drains slop on its own once a test suite exists', () => {
    const s = newDay()
    addSlop(s, 20)
    run(s, 10)
    expect(s.project.slop).toBe(20)

    grant(s, 'test-suite')
    run(s, 10)
    expect(s.project.slop).toBeCloseTo(20 - s.mods.slopDecay * 10)
  })

  it('loses progress without ever dropping a tier', () => {
    const s = newDay()
    addOutput(s, TIERS[0]!.need + 20, null)
    expect(s.project.tier).toBe(1)

    loseProgress(s, 15)
    expect(s.project.progress).toBeCloseTo(5)
    loseProgress(s, 50)
    expect(s.project.progress).toBe(0)
    expect(s.project.tier).toBe(1)
  })
})

describe('tiers', () => {
  it('climbs a tier when progress fills it, carries the overflow, and makes tonight longer at once', () => {
    const s = newDay()
    const bedtime = s.clock.bedtime
    addOutput(s, TIERS[0]!.need + TIERS[1]!.need + 5, null)
    run(s, TICK_SEC)

    expect(s.project.tier).toBe(2)
    expect(s.project.progress).toBeCloseTo(5)
    expect(eventsOf(s, 'tierUp').map((e) => e.tier)).toEqual([1, 2])
    expect(s.project.tierHistory.map((h) => h.tier)).toEqual([1, 2])
    expect(s.clock.bedtime).toBe(bedtime + TIERS[2]!.bedtimeBonusMin)
    expect(s.toasts.some((t) => t.text.includes(TIERS[2]!.era) && t.tone === 'hype')).toBe(true)
  })

  it('says so when a tier makes every agent-second burn more usage and take more wrong turns, and only then', () => {
    // Regression (economy check, 2026-11-29): Closed Beta's 5x burn was in no toast, tier text or meter.
    const burns = (tier: number) => {
      const s = newDay()
      s.project.tier = tier - 1
      addOutput(s, TIERS[tier - 1]!.need, null)
      run(s, TICK_SEC)
      return s.toasts.filter((t) => t.text.includes('codebase is big')).map((t) => t.text)
    }
    const at = TIERS.findIndex((t, i) => i > 0 && t.usageMult > TIERS[i - 1]!.usageMult)
    expect(TIERS[at]!.turnMult).toBeGreaterThan(TIERS[at - 1]!.turnMult) // the same tier: a big codebase is both
    expect(burns(at)).toEqual([`The codebase is big now: every agent burns ${TIERS[at]!.usageMult}x the usage and takes wrong turns ${TIERS[at]!.turnMult}x as often.`])
    expect(burns(at - 1)).toEqual([])
    expect(burns(at + 1)).toEqual([])
  })

  it('wins the run at the final tier, ranked by the days it took', () => {
    const s = newDay()
    addOutput(s, needThrough(FINAL_TIER), null)

    expect(s.project.tier).toBe(FINAL_TIER)
    expect(s.clock.phase).toBe('won')
    expect(s.ending?.kind).toBe('won')
    expect(s.ending?.rank).toBe(rankFor(1))
    expect(WON_ENDINGS.map((e) => e.title)).toContain(s.ending?.title)

    const progress = s.project.progress
    addOutput(s, 500, null)
    expect(s.project.progress).toBe(progress)
  })

  it('prefers the ending whose condition the run meets', () => {
    const s = newDay()
    s.clock.day = 15
    s.job.security = 50 // not 'trusted', so only the heat ending fits
    s.job.heat = 75
    expect(pickEnding(s, WON_ENDINGS).title).toBe('Overwhelmingly Positive')

    s.job.heat = 35 // nothing special about this run
    const plain = WON_ENDINGS.filter((e) => !e.when).map((e) => e.title)
    for (let i = 0; i < 10; i++) expect(plain).toContain(pickEnding(s, WON_ENDINGS).title)
  })
})

describe('commits', () => {
  it('reports output about once a second, the public share in work hours and the rest hidden', () => {
    const s = newDay()
    grant(s, 'private-repo') // half of work-hours commits are public
    for (let i = 0; i < 30; i++) {
      addOutput(s, 0.1, null) // an agent making 1 unit a second for 3 seconds
      step(s, TICK_SEC)
    }
    run(s, 1)
    const outs = eventsOf(s, 'output')
    const visible = outs.filter((e) => e.visible).reduce((n, e) => n + e.units, 0)
    const hidden = outs.filter((e) => !e.visible).reduce((n, e) => n + e.units, 0)

    expect(visible).toBeCloseTo(1.5)
    expect(hidden).toBeCloseTo(1.5)
    expect(outs.filter((e) => e.visible).length).toBeGreaterThanOrEqual(3)
    expect(outs.filter((e) => e.visible).length).toBeLessThanOrEqual(4)
  })

  it('keeps every commit private after work hours', () => {
    const s = newDay()
    run(s, (17 * 60 - 9 * 60) / 2 + 1) // past 5:00 PM
    drainOutbox(s)
    addOutput(s, 10, null)
    run(s, 1.1)
    const outs = eventsOf(s, 'output')
    expect(outs).toEqual([{ type: 'output', units: 10, visible: false }])
  })

  it('counts drift slop, refactoring and research work as commits too', () => {
    const s = newDay()
    sitAtHome(s, 'research')
    dispatch(s, { type: 'upgrades/buy', id: 'claude-md' })
    drainOutbox(s)

    addOutput(s, -2, null)
    cleanSlop(s, 3)
    contributeAgentWork(s, 'claude-md', 4)
    run(s, 1.1)
    const visible = eventsOf(s, 'output').filter((e) => e.visible).reduce((n, e) => n + e.units, 0)
    expect(visible).toBeCloseTo(9)
  })
})

describe('screenshots, wishlists and revenue', () => {
  it('posts one screenshot per tier reached, from the home laptop', () => {
    const s = newDay()
    dispatch(s, { type: 'feed/postScreenshot' }) // on the work laptop: nothing
    sitAtHome(s, 'feed')
    dispatch(s, { type: 'feed/postScreenshot' }) // tier 0: nothing to show
    expect(eventsOf(s, 'screenshotPosted')).toEqual([])

    addOutput(s, 90, null)
    dispatch(s, { type: 'feed/postScreenshot' })
    expect(eventsOf(s, 'screenshotPosted')).toEqual([{ type: 'screenshotPosted', tier: 1 }])
    expect(s.project.wishlists).toBe(PROJECT_TUNING.screenshotWishlists[1])

    dispatch(s, { type: 'feed/postScreenshot' }) // same tier again
    expect(eventsOf(s, 'screenshotPosted')).toEqual([])

    addOutput(s, 240, null)
    dispatch(s, { type: 'feed/postScreenshot' })
    expect(eventsOf(s, 'screenshotPosted')).toEqual([{ type: 'screenshotPosted', tier: 2 }])
    expect(s.project.wishlists).toBe(PROJECT_TUNING.screenshotWishlists[1]! + PROJECT_TUNING.screenshotWishlists[2]!)
  })

  it('grows wishlists through the day at the researched rate, per in-game hour', () => {
    const s = newDay()
    run(s, 30)
    expect(s.project.wishlists).toBe(0)

    grant(s, 'early-access', 'wishlist-campaign')
    run(s, 30) // one in-game hour
    expect(s.project.wishlists).toBeCloseTo(s.mods.wishlistRate, 0)
  })

  it('earns nothing before Closed Beta, then pays flat revenue and wishlist sales every night', () => {
    const s = newDay()
    grant(s, 'early-access')
    addOutput(s, needThrough(3), null)
    sleepNow(s)
    expect(eventsOf(s, 'money').filter((e) => e.label === 'Civilatum sales')).toEqual([])
    expect(s.summary?.money.some((l) => l.label === 'Civilatum sales')).toBe(false)

    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/startDay' })
    addOutput(s, TIERS[3]!.need, null)
    expect(s.project.tier).toBe(4)
    sitAtHome(s, 'feed')
    dispatch(s, { type: 'feed/postScreenshot' })
    drainOutbox(s)
    sleepNow(s)

    const expected = Math.round(s.mods.revenuePerDay + s.project.wishlists * PROJECT_TUNING.wishlistPayout)
    expect(eventsOf(s, 'money').filter((e) => e.label === 'Civilatum sales')).toEqual([{ type: 'money', delta: expected, label: 'Civilatum sales' }])
    expect(s.summary?.money).toContainEqual({ label: 'Civilatum sales', amount: expected, tone: 'good' })
    expect(s.project.revenueToday).toBe(expected)
  })
})

describe('day summary', () => {
  it('reports progress, tiers reached, lost progress, slop and wishlists', () => {
    const s = newDay()
    addOutput(s, 100, null)
    loseProgress(s, 4)
    addSlop(s, 30)
    sitAtHome(s, 'feed')
    dispatch(s, { type: 'feed/postScreenshot' })
    sleepNow(s)

    const labels = s.summary!.notes.map((n) => n.label)
    expect(s.summary!.progressGained).toBeCloseTo(100)
    expect(s.summary!.tier).toBe(1)
    expect(labels).toContain('Civilatum: +100 progress')
    expect(labels).toContain(`Reached the ${TIERS[1]!.era}: ${TIERS[1]!.name}`)
    expect(labels).toContain('Lost 4 progress to rollbacks and fixes')
    expect(labels.some((l) => l.startsWith('Slop at 30%'))).toBe(true)
    expect(labels).toContain(`Wishlists: 25 (+25 today)`)

    dispatch(s, { type: 'clock/nextDay' })
    expect(s.project.outputToday).toBe(0)
    expect(s.project.wishlistsToday).toBe(0)
  })
})
