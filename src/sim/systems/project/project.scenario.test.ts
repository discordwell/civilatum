// Scenario tests: whole stretches of play through createGame / dispatch / step, asserting what the player sees.
// The agent fleet is a scripted system that runs inside every tick, where the agents system makes its output.
import { afterEach, describe, expect, it } from 'vitest'
import { SYSTEMS, createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { BASE_BEDTIME_MIN, TICK_SEC } from '../../types'
import type { Action, GameEvent, GameState, HomeTab, Realism, System } from '../../types'
import { isWorkHours } from '../../util'
import { FINAL_TIER, TIERS } from '../../../content/tiers'
import { WON_ENDINGS, rankFor } from '../../../content/endings'
import { UPGRADES } from '../../../content/upgrades'
import { RESEARCH_TUNING, contributeAgentWork, recomputeMods, upgradeDef, upgradeStatus } from '../upgrades'
import { PROJECT_TUNING, addOutput, addSlop, canPostScreenshot, cleanSlop, loseProgress, revenueTonight, tierNeed } from '.'
import { MAX_TOASTS, holdOthersStill, sleepNow } from '../../testkit'
import { ECONOMY } from '../economy'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

// ---------- harness ----------

let fleetWork: ((s: GameState, dt: number) => void) | null = null
const FLEET: System = { id: 'test-fleet', init() {}, tick: (s, dt) => fleetWork?.(s, dt) }
SYSTEMS.push(FLEET) // vitest isolates each test file, so this stand-in never reaches another file's games
afterEach(() => {
  fleetWork = null
})

interface Session {
  s: GameState
  events: GameEvent[]
  toasts: string[] // every toast the player was shown, in order
  made: { all: number; workHours: number } // ground truth: units the fleet pushed, and the share in work hours
}

function newSession(seed = 1, realism: Realism = 'standard'): Session {
  const se: Session = { s: createGame(seed, realism), events: [], toasts: [], made: { all: 0, workHours: 0 } }
  holdOthersStill(se.s) // no mail, pings, meetings or hackers: these scenarios are about the project and research
  collect(se)
  return se
}
function collect(se: Session) {
  for (const ev of drainOutbox(se.s)) {
    se.events.push(ev)
    if (ev.type === 'toast') {
      const t = se.s.toasts.find((x) => x.id === ev.toastId)
      if (t) se.toasts.push(t.text)
    }
  }
}
function act(se: Session, a: Action) {
  dispatch(se.s, a)
  collect(se)
}
/** To bed now: the clock to 5:00 PM if it is earlier, onto the bed, asleep (testkit sleepNow). */
function toBed(se: Session) {
  sleepNow(se.s)
  collect(se)
}
/** Play `sec` real seconds of the day; `hands` runs between ticks like the player's hands. Stops at the day's end. */
function play(se: Session, sec: number, hands?: (se: Session) => void) {
  for (let i = 0; i < Math.round(sec / TICK_SEC) && se.s.clock.phase === 'day'; i++) {
    holdOthersStill(se.s) // again each tick: a finished upgrade rebuilds the mods
    step(se.s, TICK_SEC)
    collect(se)
    hands?.(se)
  }
}
function sitAtHome(se: Session, tab: HomeTab) {
  act(se, { type: 'player/look', view: 'home' })
  play(se, DESK_TO_BED + 0.1) // the walk across the room
  act(se, { type: 'player/homeTab', tab })
}
/** Hold off the other units' ways to end a run (fired, breach) so a scenario can play whole days. */
function keepEmployed(s: GameState) {
  s.job.security = Math.max(s.job.security, 60)
  s.incident.breach = Math.min(s.incident.breach, 50)
}
/** A fleet making `rate` units a second: research that still needs agent work first, the game after. */
function hire(se: Session, rate: (s: GameState) => number) {
  fleetWork = (s, dt) => {
    keepEmployed(s)
    let units = rate(s) * dt
    if (units === 0 || s.project.tier >= FINAL_TIER) return
    se.made.all += Math.abs(units)
    if (isWorkHours(s)) se.made.workHours += Math.abs(units)
    for (const r of s.upgrades.active) units -= contributeAgentWork(s, r.id, units)
    if (units !== 0) addOutput(s, units, null)
  }
}
const outputs = (se: Session, visible: boolean) => se.events.filter((e): e is Extract<GameEvent, { type: 'output' }> => e.type === 'output' && e.visible === visible)
const sum = (xs: { units: number }[]) => xs.reduce((n, e) => n + e.units, 0)
const ofType = <T extends GameEvent['type']>(se: Session, type: T) => se.events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)
const needThrough = (tier: number) => TIERS.slice(0, tier).reduce((n, t) => n + t.need, 0)
const labels = (s: GameState) => s.summary!.notes.map((n) => n.label)

/** Everything in this unit's slices that must hold after any tick of any run. Returns what is broken. */
function violations(s: GameState): string[] {
  const bad: string[] = []
  const must = (ok: boolean, what: string) => {
    if (!ok) bad.push(`day ${s.clock.day} ${s.clock.minute.toFixed(1)}: ${what}`)
  }
  const p = s.project
  const nums = { tier: p.tier, progress: p.progress, slop: p.slop, totalOutput: p.totalOutput, outputToday: p.outputToday, wishlists: p.wishlists, revenueToday: p.revenueToday, screenshotsToday: p.screenshotsToday, wishlistsToday: p.wishlistsToday, lostToday: p.lostToday, lastScreenshotTier: p.lastScreenshotTier, ...p.outputBatch }
  for (const [k, v] of Object.entries(nums)) must(Number.isFinite(v), `project.${k} = ${v}`)
  must(Number.isInteger(p.tier) && p.tier >= 0 && p.tier <= FINAL_TIER, `tier ${p.tier}`)
  must(p.progress >= 0 && (p.tier === FINAL_TIER || p.progress < tierNeed(s)), `progress ${p.progress} at tier ${p.tier}`)
  must(p.slop >= 0 && p.slop <= 100, `slop ${p.slop}`)
  must(p.lastScreenshotTier <= p.tier, 'screenshot of a tier not reached')
  must(p.outputBatch.visible >= 0 && p.outputBatch.units >= p.outputBatch.visible - 1e-9, 'output batch shares')
  must(p.outputBatch.reportIn > 0 && p.outputBatch.reportIn <= PROJECT_TUNING.outputReportSec + 1e-9, `reportIn ${p.outputBatch.reportIn}`)
  must(p.tierHistory.length === p.tier && p.tierHistory.every((h, i) => h.tier === i + 1), 'tier history')

  const u = s.upgrades
  must(u.active.length <= RESEARCH_TUNING.maxActive, `${u.active.length} in research`)
  for (const r of u.active) {
    const def = upgradeDef(r.id)
    must(!!def, `unknown research ${r.id}`)
    if (!def) continue
    must(r.cooldown >= 0 && r.cooldown <= RESEARCH_TUNING.stepCooldownSec, `${r.id} cooldown ${r.cooldown}`)
    must(Number.isFinite(r.agentDone) && r.humanDone <= def.humanSteps && r.agentDone <= def.agentWork + 1e-9, `${r.id} overfilled`)
    must(!u.owned.includes(r.id), `${r.id} owned and in research`)
  }
  must(new Set(u.owned).size === u.owned.length, 'owned twice')
  must(new Set(u.doneToday).size === u.doneToday.length && u.doneToday.every((id) => u.owned.includes(id)), 'doneToday')
  for (const [k, v] of Object.entries(s.mods)) must(typeof v === 'boolean' || Number.isFinite(v), `mods.${k} = ${v}`)
  must(s.toasts.length <= MAX_TOASTS, 'toasts pile up')
  return bad
}
function checkInvariants(s: GameState) {
  const bad = violations(s)
  if (bad.length > 0) expect(bad).toEqual([])
}

// ---------- scenarios ----------

describe('a scripted first day', () => {
  it('researches two upgrades, reaches the Classical Era by lunch and stays up 40 minutes later', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    sitAtHome(se, 'research')
    act(se, { type: 'upgrades/buy', id: 'claude-md' })
    act(se, { type: 'upgrades/buy', id: 'status-line' })
    expect(se.s.economy.money).toBe(ECONOMY.startMoney - upgradeDef('claude-md')!.cost - upgradeDef('status-line')!.cost)

    // A steady fleet that makes the Classical Era early but falls short of Units Move by bedtime.
    const RATE = 0.4
    expect(RATE * 290).toBeLessThan(TIERS[0]!.need + TIERS[1]!.need)
    hire(se, () => RATE)
    const mashResearch = (x: Session) => {
      for (const r of [...x.s.upgrades.active]) act(x, { type: 'upgrades/step', id: r.id })
    }
    play(se, 1000, mashResearch) // until bedtime ends the day
    const s = se.s

    // the research landed, once each, and its mods are live
    expect(ofType(se, 'upgradeDone').map((e) => e.id)).toEqual(['claude-md', 'status-line'])
    expect(s.mods.agentVisibility).toBe(1)
    expect(s.mods.fullPromptChars).toBeCloseTo(90 * 0.75)

    // tier 1 before 5 PM, and the day ran to the later bedtime
    expect(ofType(se, 'tierUp').map((e) => e.tier)).toEqual([1])
    expect(s.project.tierHistory[0]!.minute).toBeLessThan(17 * 60)
    expect(se.toasts).toContain('Classical Era reached: Hexes Render. Tonight just got 40 minutes longer.')
    expect(s.clock.phase).toBe('summary')
    expect(s.clock.minute).toBeGreaterThanOrEqual(BASE_BEDTIME_MIN + 40)
    expect(s.clock.minute).toBeLessThan(BASE_BEDTIME_MIN + 41)

    // every unit pushed was reported: the work-hours share as public commits, the evening hidden
    expect(se.made.workHours).toBeGreaterThan(235 * RATE)
    expect(sum(outputs(se, true))).toBeCloseTo(se.made.workHours, 6)
    expect(sum(outputs(se, true)) + sum(outputs(se, false))).toBeCloseTo(se.made.all, 6)
    expect(outputs(se, true).length).toBeGreaterThanOrEqual(235) // about once a second
    expect(outputs(se, true).length).toBeLessThanOrEqual(245)
    const fiveOClock = se.events.findIndex((e) => e.type === 'workHoursEnd')
    expect(se.events.slice(fiveOClock).filter((e) => e.type === 'output' && e.visible).length).toBeLessThanOrEqual(1)

    // the report card
    const game = s.project.outputToday
    expect(s.summary!.progressGained).toBeCloseTo(game)
    expect(s.summary!.tier).toBe(1)
    expect(labels(s)).toEqual(
      expect.arrayContaining([
        `Civilatum: +${Math.round(game)} progress`,
        'Reached the Classical Era: Hexes Render',
        `Next: Units Move, ${Math.ceil(TIERS[1]!.need - s.project.progress)} progress to go`,
        'Research done: CLAUDE.md, Status Line',
      ]),
    )
    expect(labels(s).some((l) => l.startsWith('Still in research') || l.startsWith('Lost') || l.startsWith('Slop'))).toBe(false)
    checkInvariants(s)
  })
})

describe('actions from the wrong place or time', () => {
  /** Tier 1 reached, CLAUDE.md in research with no clicks, sitting at the Research tab. */
  function ready(): Session {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    sitAtHome(se, 'research')
    act(se, { type: 'upgrades/buy', id: 'claude-md' })
    addOutput(se.s, 100, null)
    play(se, 0.1)
    return se
  }
  const situations: [string, (se: Session) => void][] = [
    ['looking at the work laptop', (se) => { act(se, { type: 'player/look', view: 'work' }); play(se, 1) }],
    ['mid-swivel back to the home laptop', (se) => { act(se, { type: 'player/look', view: 'work' }); play(se, 1); act(se, { type: 'player/look', view: 'home' }) }],
    ['leaning back in the room', (se) => { act(se, { type: 'player/look', view: 'room' }); play(se, 1) }],
    ['walking to the hallway', (se) => { act(se, { type: 'player/look', view: 'room' }); play(se, 1); act(se, { type: 'player/look', view: 'hallway' }) }],
    ['standing in the hallway', (se) => { act(se, { type: 'player/look', view: 'room' }); play(se, 1); act(se, { type: 'player/look', view: 'hallway' }); play(se, 3) }],
    ['paused', (se) => act(se, { type: 'clock/pause', paused: true })],
    ['at the night summary', (se) => toBed(se)],
    ['at the next morning brief', (se) => { toBed(se); act(se, { type: 'clock/nextDay' }) }],
  ]
  for (const [where, go] of situations) {
    it(`does nothing ${where}`, () => {
      const se = ready()
      go(se)
      const { s } = se
      const money = s.economy.money
      const wishlists = s.project.wishlists
      const events = se.events.length
      act(se, { type: 'upgrades/buy', id: 'coffee' })
      act(se, { type: 'upgrades/step', id: 'claude-md' })
      act(se, { type: 'feed/postScreenshot' })

      expect(s.economy.money).toBe(money)
      expect(s.upgrades.active.map((r) => r.id)).toEqual(['claude-md'])
      expect(s.upgrades.active[0]!.humanDone).toBe(0)
      expect(s.project.wishlists).toBe(wishlists)
      expect(canPostScreenshot(s)).toBe(true)
      expect(se.events.slice(events)).toEqual([]) // not even a refusal toast
    })
  }

  it('takes research clicks only on the Research tab, but buys and posts from any home tab', () => {
    const se = ready()
    act(se, { type: 'player/homeTab', tab: 'agents' })
    act(se, { type: 'upgrades/step', id: 'claude-md' })
    expect(se.s.upgrades.active[0]!.humanDone).toBe(0)

    act(se, { type: 'upgrades/buy', id: 'coffee' })
    act(se, { type: 'feed/postScreenshot' })
    expect(se.s.upgrades.active.map((r) => r.id)).toEqual(['claude-md', 'coffee'])
    expect(ofType(se, 'screenshotPosted')).toEqual([{ type: 'screenshotPosted', tier: 1 }])
  })
})

describe('screenshots', () => {
  it('bring wishlists, a hype post of the build on the feed, and heat', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    addOutput(se.s, 90, null)
    sitAtHome(se, 'feed')
    const heat = se.s.job.heat
    const posts = se.s.feed.posts.length
    act(se, { type: 'feed/postScreenshot' })

    expect(se.s.project.wishlists).toBe(PROJECT_TUNING.screenshotWishlists[1])
    expect(se.s.job.heat).toBeCloseTo(heat + PROJECT_TUNING.screenshotHeat * se.s.mods.heatGain)
    expect(ofType(se, 'heat').at(-1)?.delta).toBeGreaterThan(0)
    expect(se.s.feed.posts.length).toBe(posts + 1)
    const post = se.s.feed.posts[0]!
    expect(post.category).toBe('hype')
    expect(post.text).toContain(TIERS[1]!.name)
    expect(post.text).toContain(TIERS[1]!.previewNote)
    expect(ofType(se, 'postAdded').at(-1)).toEqual({ type: 'postAdded', postId: post.id, category: 'hype' })
  })
})

describe('day rollover', () => {
  it('carries research, tier and wishlists into the next day and resets the day counters', () => {
    const se = newSession()
    const { s } = se
    act(se, { type: 'clock/startDay' })
    sitAtHome(se, 'research')
    act(se, { type: 'upgrades/buy', id: 'more-ram' })
    act(se, { type: 'upgrades/step', id: 'more-ram' })
    play(se, RESEARCH_TUNING.stepCooldownSec)
    act(se, { type: 'upgrades/step', id: 'more-ram' })
    const ramWork = upgradeDef('more-ram')!.agentWork - 1 // all but one unit, so it carries over
    contributeAgentWork(s, 'more-ram', ramWork)
    act(se, { type: 'upgrades/buy', id: 'coffee' }) // finished today
    for (let i = 0; i < 3; i++) {
      act(se, { type: 'upgrades/step', id: 'coffee' })
      play(se, RESEARCH_TUNING.stepCooldownSec)
    }
    contributeAgentWork(s, 'coffee', 10)
    addOutput(s, 100, null)
    loseProgress(s, 3)
    act(se, { type: 'player/homeTab', tab: 'feed' })
    act(se, { type: 'feed/postScreenshot' })
    toBed(se)

    expect(labels(s)).toEqual(expect.arrayContaining(['Research done: Coffee', 'Still in research: More RAM', 'Wishlists: 25 (+25 today)', 'Lost 3 progress to rollbacks and fixes']))
    act(se, { type: 'clock/nextDay' })

    expect(s.clock.day).toBe(2)
    expect(s.upgrades.active).toEqual([{ id: 'more-ram', humanDone: 2, agentDone: ramWork, cooldown: expect.any(Number) }])
    expect(s.upgrades.doneToday).toEqual([])
    expect(s.project).toMatchObject({ tier: 1, wishlists: 25, lastScreenshotTier: 1, outputToday: 0, wishlistsToday: 0, lostToday: 0, screenshotsToday: 0, revenueToday: 0 })
    expect(s.project.progress).toBeCloseTo(100 - TIERS[0]!.need - 3) // 100 pushed, tier 0 filled, 3 lost

    act(se, { type: 'clock/startDay' })
    sitAtHome(se, 'research')
    act(se, { type: 'feed/postScreenshot' }) // tier 1 was posted yesterday
    expect(ofType(se, 'screenshotPosted').length).toBe(1)
    expect(se.toasts.at(-1)).toBe('You already posted this tier. Reach the next one first.')

    for (let i = 0; i < 4; i++) {
      act(se, { type: 'upgrades/step', id: 'more-ram' }) // the first may still wait out last night's cooldown
      play(se, RESEARCH_TUNING.stepCooldownSec)
    }
    expect(s.upgrades.active[0]!.humanDone).toBe(4)
    contributeAgentWork(s, 'more-ram', 100)
    play(se, 0.1)
    expect(s.upgrades.owned).toEqual(['coffee', 'more-ram'])
    expect(s.mods.localSlots).toBe(3)
    toBed(se)

    expect(labels(s)).toContain('Research done: More RAM')
    expect(labels(s)).toContain('Wishlists: 25 (+0 today)')
    expect(labels(s).some((l) => l.startsWith('Still in research') || l.startsWith('Reached the') || l.startsWith('Lost'))).toBe(false)
    expect(s.summary!.notes.find((n) => n.label.startsWith('Wishlists'))!.tone).toBe('neutral')
  })

  it('pays Civilatum sales every night from Closed Beta, growing with the wishlists', () => {
    const se = newSession()
    const { s } = se
    s.upgrades.owned.push('early-access', 'wishlist-campaign')
    recomputeMods(s)
    act(se, { type: 'clock/startDay' })
    addOutput(s, needThrough(4), null)
    sitAtHome(se, 'feed')
    act(se, { type: 'feed/postScreenshot' })
    hire(se, () => 0) // nobody works; the store page does

    const paid: number[] = []
    for (let night = 0; night < 3; night++) {
      if (night > 0) {
        act(se, { type: 'clock/nextDay' })
        act(se, { type: 'clock/startDay' })
      }
      const before = s.project.wishlists
      const from = s.clock.minute
      play(se, 2000)
      expect(s.clock.phase).toBe('summary')
      const hours = (s.clock.minute - from) / 60
      expect(s.project.wishlists - before).toBeCloseTo(25 * hours, 0)
      const line = s.summary!.money.find((l) => l.label === 'Civilatum sales')!
      expect(line.amount).toBe(Math.round(s.mods.revenuePerDay + s.project.wishlists * PROJECT_TUNING.wishlistPayout))
      paid.push(line.amount!)
    }
    expect(ofType(se, 'money').filter((e) => e.label === 'Civilatum sales').map((e) => e.delta)).toEqual(paid)
    expect(paid[1]).toBeGreaterThan(paid[0]!)
    expect(paid[2]).toBeGreaterThan(paid[1]!)
    expect(revenueTonight(s)).toBe(paid[2])
  })
})

describe('mods at their extremes', () => {
  it('keeps nothing at full slop with a 100% tax, but still pushes the commits', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    se.s.mods.slopTax = 1
    addSlop(se.s, 100)
    hire(se, () => 1)
    play(se, 30)
    expect(se.s.project.progress).toBe(0)
    toBed(se)
    expect(sum(outputs(se, true))).toBeCloseTo(se.made.workHours, 6)
    expect(labels(se.s)).toContain('Slop at 100%: agents keep only 0% of their output')
  })

  it('never turns output into negative progress when the tax is tuned above 100%', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    se.s.mods.slopTax = 5
    addSlop(se.s, 50)
    hire(se, () => 2)
    play(se, 20)
    expect(se.s.project.progress).toBe(0)
    expect(se.s.project.outputToday).toBe(0)
  })

  it('hides every commit when commit visibility is zero', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    se.s.mods.commitVisibility = 0
    hire(se, () => 3)
    play(se, 20)
    expect(outputs(se, true)).toEqual([])
    expect(sum(outputs(se, false))).toBeCloseTo(se.made.all - se.s.project.outputBatch.units, 6)
  })

  it('drains slop to zero, never below, under a huge decay', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    addSlop(se.s, 80)
    se.s.mods.slopDecay = 1e6
    play(se, 0.1)
    expect(se.s.project.slop).toBe(0)
    play(se, 5)
    expect(se.s.project.slop).toBe(0)
  })

  it('stays finite with an absurd wishlist rate and pays for it at night', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    addOutput(se.s, needThrough(4), null)
    se.s.mods.wishlistRate = 1e9
    hire(se, () => 0)
    play(se, 2000)
    expect(Number.isFinite(se.s.project.wishlists)).toBe(true)
    expect(se.s.project.wishlists).toBeGreaterThan(1e9)
    expect(Number.isFinite(se.s.summary!.money.find((l) => l.label === 'Civilatum sales')!.amount!)).toBe(true)
  })

  it('climbs every tier in order and wins from one huge burst of output', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    hire(se, (s) => (s.clock.elapsedSec > 2 ? 1e7 : 0))
    play(se, 5)
    expect(ofType(se, 'tierUp').map((e) => e.tier)).toEqual([1, 2, 3, 4, 5, 6])
    expect(ofType(se, 'ended')).toEqual([{ type: 'ended', kind: 'won' }])
    expect(se.s.project.progress).toBe(0)
  })
})

describe('the last tier', () => {
  it('ends the run on the spot with a rank for the days it took, and nothing moves after', () => {
    const se = newSession()
    const { s } = se
    act(se, { type: 'clock/startDay' })
    s.clock.day = 9
    addOutput(s, needThrough(FINAL_TIER) - 30, null)
    hire(se, () => 5)
    play(se, 60)

    expect(s.clock.phase).toBe('won')
    expect(s.ending).toMatchObject({ kind: 'won', days: 9, rank: rankFor(9) })
    expect(WON_ENDINGS.map((e) => e.title)).toContain(s.ending!.title)
    expect(ofType(se, 'ended')).toEqual([{ type: 'ended', kind: 'won' }])
    expect(se.toasts).toContain(`${TIERS[FINAL_TIER]!.era} reached: ${TIERS[FINAL_TIER]!.name}.`)

    const frozen = JSON.stringify(s)
    step(s, TICK_SEC)
    act(se, { type: 'upgrades/buy', id: 'coffee' })
    act(se, { type: 'feed/postScreenshot' })
    addOutput(s, 50, null)
    expect(JSON.stringify(s)).toBe(frozen)
  })
})

describe('bad numbers from another unit', () => {
  it('leave the tower and the research untouched instead of poisoning the save', () => {
    const se = newSession()
    const { s } = se
    act(se, { type: 'clock/startDay' })
    sitAtHome(se, 'research')
    act(se, { type: 'upgrades/buy', id: 'claude-md' })
    for (let i = 0; i < 3; i++) {
      act(se, { type: 'upgrades/step', id: 'claude-md' })
      play(se, RESEARCH_TUNING.stepCooldownSec)
    }
    addOutput(s, 40, null)
    addSlop(s, 10)
    const before = JSON.stringify({ project: s.project, upgrades: s.upgrades })

    for (const bad of [NaN, Infinity, -Infinity]) {
      addOutput(s, bad, null)
      addSlop(s, bad)
      cleanSlop(s, bad)
      loseProgress(s, bad)
      expect(contributeAgentWork(s, 'claude-md', bad)).toBe(0)
    }
    expect(JSON.stringify({ project: s.project, upgrades: s.upgrades })).toBe(before)
    expect(s.upgrades.active.map((r) => r.id)).toEqual(['claude-md']) // the clicks are in, but no agent work yet
    play(se, 3)
    checkInvariants(s)
  })
})

describe('a long run', () => {
  /** A player who sits at the Research tab: buys the cheapest research, mashes every research, posts each tier. */
  function playerTurn(se: Session) {
    const s = se.s
    if (s.clock.phase === 'brief') return act(se, { type: 'clock/startDay' })
    if (s.clock.phase === 'summary') return act(se, { type: 'clock/nextDay' })
    if (s.clock.phase !== 'day') return
    if (s.player.busy) return // on the way
    if (s.player.view !== 'home') return act(se, { type: 'player/look', view: 'home' })
    if (s.player.homeTab !== 'research') act(se, { type: 'player/homeTab', tab: 'research' })
    for (const def of [...UPGRADES].sort((a, b) => a.cost - b.cost)) {
      if (upgradeStatus(s, def) === 'available') act(se, { type: 'upgrades/buy', id: def.id })
    }
    for (const r of [...s.upgrades.active]) act(se, { type: 'upgrades/step', id: r.id })
    if (canPostScreenshot(s)) act(se, { type: 'feed/postScreenshot' })
  }
  /** Agents that mostly work, drift into slop for 3 s in every 40, refactor when slop builds and now and then wreck progress. */
  function messyFleet(se: Session) {
    fleetWork = (s, dt) => {
      keepEmployed(s)
      s.economy.money = Math.max(s.economy.money, 3000)
      const t = s.clock.elapsedSec
      const rate = 3.5 * s.mods.agentBaseRate * s.mods.modelMult
      if (t % 40 < 3) return addOutput(s, -1.5 * dt, null)
      let units = rate * dt
      if (s.project.slop > 15) {
        cleanSlop(s, units / 3)
        units -= units / 3
      }
      for (const r of s.upgrades.active) units -= contributeAgentWork(s, r.id, units)
      addOutput(s, units, null)
      if (t % 90 < dt) loseProgress(s, 8)
    }
  }
  function live(seed: number, realism: Realism, maxDays: number): Session {
    const se = newSession(seed, realism)
    messyFleet(se)
    for (let guard = 0; guard < 1e6 && (se.s.clock.phase === 'day' || se.s.clock.phase === 'brief' || se.s.clock.phase === 'summary') && se.s.clock.day <= maxDays; guard++) {
      if (se.s.clock.phase === 'day') {
        step(se.s, TICK_SEC)
        collect(se)
      }
      playerTurn(se)
      checkInvariants(se.s)
    }
    return se
  }

  for (const realism of ['vibes', 'standard', 'staff'] as const) {
    it(`plays to a win over several days without NaN, stuck timers or growing lists (${realism})`, () => {
      const se = live(11, realism, 30)
      const { s } = se
      expect(s.clock.phase).toBe('won')
      expect(s.ending).toMatchObject({ kind: 'won', rank: rankFor(s.clock.day) })
      expect(s.clock.day).toBeGreaterThan(2)
      expect(ofType(se, 'tierUp').map((e) => e.tier)).toEqual([1, 2, 3, 4, 5, 6])
      expect(ofType(se, 'screenshotPosted').map((e) => e.tier)).toEqual(s.project.tierHistory.filter((h) => h.tier < FINAL_TIER).map((h) => h.tier))
      const done = ofType(se, 'upgradeDone').map((e) => e.id)
      expect(new Set(done).size).toBe(done.length)
      expect(s.upgrades.owned).toEqual(done)
      expect(done.length).toBeGreaterThan(20)
      const days = s.project.tierHistory.map((h) => h.day)
      expect(days).toEqual([...days].sort((a, b) => a - b))
      expect(ofType(se, 'output').every((e) => Number.isFinite(e.units) && e.units > 0)).toBe(true)
    })
  }

  it('replays identically from the same seed and script', () => {
    const a = live(5, 'standard', 2)
    const b = live(5, 'standard', 2)
    expect(a.s.clock.day).toBe(3)
    expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s))
    expect(JSON.stringify(a.events)).toBe(JSON.stringify(b.events))
  })
})
