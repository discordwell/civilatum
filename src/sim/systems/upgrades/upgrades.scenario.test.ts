// Scenario tests for research: whole stretches of play through createGame / dispatch / step.
// The agent fleet is a scripted system that runs inside every tick, where the agents system makes its output.
import { afterEach, describe, expect, it } from 'vitest'
import { SYSTEMS, createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { BASE_BEDTIME_MIN, TICK_SEC } from '../../types'
import type { Action, GameEvent, GameState, HomeTab, System } from '../../types'
import { FINAL_TIER, TIERS } from '../../../content/tiers'
import { UPGRADES } from '../../../content/upgrades'
import { addOutput, tierNeed } from '../project'
import { RESEARCH_TUNING, contributeAgentWork, recomputeMods, upgradeDef, upgradeStatus } from '.'
import { holdOthersStill, skipToEvening } from '../../testkit'
import { ECONOMY } from '../economy'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

let fleetWork: ((s: GameState, dt: number) => void) | null = null
const FLEET: System = { id: 'test-fleet', init() {}, tick: (s, dt) => fleetWork?.(s, dt) }
SYSTEMS.push(FLEET) // vitest isolates each test file, so this stand-in never reaches another file's games
afterEach(() => {
  fleetWork = null
})

interface Session { s: GameState; events: GameEvent[]; toasts: string[] }
function newSession(seed = 1): Session {
  const se: Session = { s: createGame(seed), events: [], toasts: [] }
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
function play(se: Session, sec: number, hands?: (se: Session) => void) {
  for (let i = 0; i < Math.round(sec / TICK_SEC) && se.s.clock.phase === 'day'; i++) {
    holdOthersStill(se.s) // again each tick: a finished upgrade rebuilds the mods
    step(se.s, TICK_SEC)
    collect(se)
    hands?.(se)
  }
}
function sitAtHome(se: Session, tab: HomeTab = 'research') {
  act(se, { type: 'player/look', view: 'home' })
  play(se, DESK_TO_BED + 0.1) // the walk across the room
  act(se, { type: 'player/homeTab', tab })
}
/** Agents aimed at research: `rate` units a second into whatever research still needs agent work. Keeps you employed. */
function researchFleet(rate: number, money?: number) {
  fleetWork = (s, dt) => {
    s.job.security = Math.max(s.job.security, 60)
    s.incident.breach = Math.min(s.incident.breach, 50)
    if (money !== undefined) s.economy.money = Math.max(s.economy.money, money)
    let units = rate * dt
    for (const r of s.upgrades.active) units -= contributeAgentWork(s, r.id, units)
  }
}
const click = (se: Session, id: string) => act(se, { type: 'upgrades/step', id })
const ofType = <T extends GameEvent['type']>(se: Session, type: T) => se.events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)

describe('clicking research', () => {
  it('gives a player mashing the button one click every 1.2 s', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    sitAtHome(se)
    act(se, { type: 'upgrades/buy', id: 'more-ram' })
    const r = se.s.upgrades.active[0]!
    const landed: number[] = []
    click(se, 'more-ram')
    landed.push(se.s.clock.elapsedSec)
    play(se, 6, (x) => {
      const before = r.humanDone
      click(x, 'more-ram')
      if (r.humanDone > before) landed.push(x.s.clock.elapsedSec)
    })
    expect(r.humanDone).toBe(upgradeDef('more-ram')!.humanSteps)
    expect(landed.length).toBe(4)
    for (let i = 1; i < landed.length; i++) expect(landed[i]! - landed[i - 1]!).toBeCloseTo(RESEARCH_TUNING.stepCooldownSec, 6)
    expect(r.cooldown).toBe(0)
  })

  it('freezes the cooldown while paused and refuses clicks while away or turning', () => {
    const se = newSession()
    const { s } = se
    act(se, { type: 'clock/startDay' })
    sitAtHome(se)
    act(se, { type: 'upgrades/buy', id: 'prompt-library' })
    const r = s.upgrades.active[0]!
    click(se, 'prompt-library')
    play(se, 0.6)
    act(se, { type: 'clock/pause', paused: true })
    for (let i = 0; i < 20; i++) {
      step(s, TICK_SEC)
      click(se, 'prompt-library')
    }
    expect(r.humanDone).toBe(1)
    expect(r.cooldown).toBeCloseTo(0.6, 6)

    act(se, { type: 'clock/pause', paused: false })
    play(se, 1)
    expect(r.cooldown).toBe(0)
    act(se, { type: 'player/look', view: 'work' })
    click(se, 'prompt-library')
    play(se, DESK_TO_BED + 0.1)
    click(se, 'prompt-library')
    act(se, { type: 'player/look', view: 'home' })
    click(se, 'prompt-library') // still walking back
    expect(r.humanDone).toBe(1)
    play(se, DESK_TO_BED + 0.1)
    click(se, 'prompt-library')
    expect(r.humanDone).toBe(2)
  })
})

describe('a research queue', () => {
  it('holds three at once, then takes the next as soon as one finishes', () => {
    const se = newSession()
    const { s } = se
    act(se, { type: 'clock/startDay' })
    sitAtHome(se)
    for (const id of ['status-line', 'coffee', 'second-email']) act(se, { type: 'upgrades/buy', id })
    act(se, { type: 'upgrades/buy', id: 'claude-md' })
    expect(s.upgrades.active.map((r) => r.id)).toEqual(['status-line', 'coffee', 'second-email'])
    expect(se.toasts.at(-1)).toBe(`${RESEARCH_TUNING.maxActive} projects in research already. Finish one first.`)
    const cost = (id: string) => upgradeDef(id)!.cost
    expect(s.economy.money).toBe(ECONOMY.startMoney - cost('status-line') - cost('coffee') - cost('second-email'))

    researchFleet(2)
    play(se, 30, (x) => click(x, 'coffee'))
    expect(s.upgrades.owned).toEqual(['coffee'])
    expect(upgradeStatus(s, upgradeDef('claude-md')!)).toBe('available')
    act(se, { type: 'upgrades/buy', id: 'claude-md' })
    expect(s.upgrades.active.map((r) => r.id)).toEqual(['status-line', 'second-email', 'claude-md'])
    expect(s.economy.money).toBe(ECONOMY.startMoney - cost('status-line') - cost('coffee') - cost('second-email') - cost('claude-md'))
  })

  it('makes the day run to the later bedtime when Coffee lands mid-morning', () => {
    const se = newSession()
    act(se, { type: 'clock/startDay' })
    sitAtHome(se)
    act(se, { type: 'upgrades/buy', id: 'coffee' })
    researchFleet(1)
    play(se, 2000, (x) => click(x, 'coffee'))
    expect(ofType(se, 'upgradeDone')).toEqual([{ type: 'upgradeDone', id: 'coffee' }])
    expect(se.s.clock.phase).toBe('summary')
    expect(se.s.clock.minute).toBeGreaterThanOrEqual(BASE_BEDTIME_MIN + 30)
    expect(se.s.clock.minute).toBeLessThan(BASE_BEDTIME_MIN + 31)
    expect(se.s.summary!.notes.map((n) => n.label)).toContain('Research done: Coffee')
  })
})

describe('the whole tree', () => {
  it('can be researched through buy, clicks and agent work, tier by tier, over the days it takes', () => {
    const se = newSession()
    const { s } = se
    researchFleet(100, 100_000)
    const finalTier = FINAL_TIER - 1 // tier 6 would end the run
    for (let guard = 0; guard < 200_000 && s.upgrades.owned.length < UPGRADES.length; guard++) {
      if (s.clock.phase === 'brief') {
        act(se, { type: 'clock/startDay' })
        sitAtHome(se)
        continue
      }
      if (s.clock.phase === 'summary') {
        act(se, { type: 'clock/nextDay' })
        continue
      }
      step(s, TICK_SEC)
      collect(se)
      for (const def of UPGRADES) if (upgradeStatus(s, def) === 'available') act(se, { type: 'upgrades/buy', id: def.id })
      for (const r of [...s.upgrades.active]) click(se, r.id)
      const stuck = s.upgrades.active.length === 0 && UPGRADES.every((u) => upgradeStatus(s, u) !== 'available')
      if (stuck && s.project.tier < finalTier) addOutput(s, tierNeed(s) - s.project.progress, null)
    }

    expect(s.clock.phase).not.toBe('won')
    expect(s.project.tier).toBe(finalTier)
    expect([...s.upgrades.owned].sort()).toEqual(UPGRADES.map((u) => u.id).sort())
    expect(ofType(se, 'upgradeDone').map((e) => e.id)).toEqual(s.upgrades.owned)
    const spent = ofType(se, 'money').filter((e) => e.label.startsWith('Research: ')).reduce((n, e) => n - e.delta, 0)
    expect(spent).toBe(UPGRADES.reduce((n, u) => n + u.cost, 0))

    const fresh = createGame(1)
    fresh.upgrades.owned = UPGRADES.map((u) => u.id)
    recomputeMods(fresh)
    expect(s.mods).toEqual(fresh.mods)
    expect(s.mods).toMatchObject({ agentVisibility: 3, autonomousUnlocked: true, skipPermissionsUnlocked: true, crossAlerts: true, autoPresence: true, autoSwitchAccounts: true, maxSelfAccounts: 3 })

    skipToEvening(se.s)
    act(se, { type: 'clock/sleep' })
    act(se, { type: 'clock/nextDay' })
    expect(s.clock.bedtime).toBe(BASE_BEDTIME_MIN + TIERS[finalTier]!.bedtimeBonusMin + 30 + 25)
  })
})
