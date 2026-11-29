import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC } from '../../types'
import type { GameEvent, GameState, HomeTab } from '../../types'
import { UPGRADES } from '../../../content/upgrades'
import { addOutput } from '../project'
import { BASE_MODS, RESEARCH_TUNING, contributeAgentWork, recomputeMods, upgradeDef, upgradeStatus } from '.'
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
function sitAtHome(s: GameState, tab: HomeTab = 'research') {
  dispatch(s, { type: 'player/look', view: 'home' })
  run(s, DESK_TO_BED + 0.1) // the walk across the room
  dispatch(s, { type: 'player/homeTab', tab })
}
function eventsOf<T extends GameEvent['type']>(s: GameState, type: T): Extract<GameEvent, { type: T }>[] {
  return drainOutbox(s).filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)
}
const buy = (s: GameState, id: string) => dispatch(s, { type: 'upgrades/buy', id })
const click = (s: GameState, id: string) => dispatch(s, { type: 'upgrades/step', id })
const researching = (s: GameState) => s.upgrades.active.map((r) => r.id)
/** Every click a research needs, waiting out the cooldown between them. */
function clickThrough(s: GameState, id: string) {
  for (let i = 0; i < upgradeDef(id)!.humanSteps; i++) {
    click(s, id)
    run(s, RESEARCH_TUNING.stepCooldownSec)
  }
}

describe('buying research', () => {
  it('pays the cost up front and starts the research', () => {
    const s = newDay()
    sitAtHome(s)
    const money = s.economy.money
    buy(s, 'claude-md')
    expect(s.economy.money).toBe(money - upgradeDef('claude-md')!.cost)
    expect(researching(s)).toEqual(['claude-md'])
    expect(upgradeStatus(s, upgradeDef('claude-md')!)).toBe('researching')

    buy(s, 'claude-md') // twice does not charge twice
    expect(s.economy.money).toBe(money - upgradeDef('claude-md')!.cost)
  })

  it('only works with your hands on the home laptop', () => {
    const s = newDay()
    buy(s, 'claude-md') // looking at the work laptop
    expect(researching(s)).toEqual([])

    dispatch(s, { type: 'player/look', view: 'home' })
    buy(s, 'claude-md') // still turning
    expect(researching(s)).toEqual([])
  })

  it('is gated by tier and by the upgrades it requires', () => {
    const s = newDay()
    sitAtHome(s)
    const money = s.economy.money
    buy(s, 'plan-mode') // tier 1
    expect(researching(s)).toEqual([])
    expect(s.economy.money).toBe(money)
    expect(s.toasts.at(-1)?.text).toContain('Classical Era')

    addOutput(s, 90, null)
    buy(s, 'notification-hooks') // needs the status line
    expect(researching(s)).toEqual([])
    expect(s.toasts.some((t) => t.text.includes('needs Status Line'))).toBe(true)

    buy(s, 'plan-mode')
    expect(researching(s)).toEqual(['plan-mode'])
  })

  it('runs at most three at once', () => {
    const s = newDay()
    sitAtHome(s)
    for (const id of ['status-line', 'coffee', 'second-email', 'claude-md']) buy(s, id)
    expect(researching(s)).toEqual(['status-line', 'coffee', 'second-email'])
    expect(upgradeStatus(s, upgradeDef('claude-md')!)).toBe('queueFull')
  })

  it('refuses what you cannot afford', () => {
    const s = newDay()
    sitAtHome(s)
    s.economy.money = 20
    buy(s, 'claude-md')
    expect(researching(s)).toEqual([])
    expect(s.economy.money).toBe(20)
  })
})

describe('doing research', () => {
  it('takes clicks on the Research tab, one per cooldown', () => {
    const s = newDay()
    sitAtHome(s)
    buy(s, 'claude-md')
    const r = () => s.upgrades.active[0]!

    click(s, 'claude-md')
    click(s, 'claude-md')
    expect(r().humanDone).toBe(1)

    run(s, 1.0)
    click(s, 'claude-md')
    expect(r().humanDone).toBe(1)

    run(s, 0.3)
    click(s, 'claude-md')
    expect(r().humanDone).toBe(2)

    run(s, RESEARCH_TUNING.stepCooldownSec)
    dispatch(s, { type: 'player/homeTab', tab: 'agents' })
    click(s, 'claude-md')
    expect(r().humanDone).toBe(2)
  })

  it('takes agent work, absorbing only what is still needed', () => {
    const s = newDay()
    sitAtHome(s)
    buy(s, 'claude-md')
    const need = upgradeDef('claude-md')!.agentWork

    expect(contributeAgentWork(s, 'claude-md', need - 4)).toBe(need - 4)
    expect(contributeAgentWork(s, 'claude-md', 10)).toBe(4)
    expect(contributeAgentWork(s, 'claude-md', 10)).toBe(0)
    expect(contributeAgentWork(s, 'coffee', 5)).toBe(0) // not in research
  })

  it('finishes only when both your clicks and the agent work are in', () => {
    const s = newDay()
    sitAtHome(s)
    buy(s, 'claude-md')
    contributeAgentWork(s, 'claude-md', upgradeDef('claude-md')!.agentWork)
    expect(researching(s)).toEqual(['claude-md'])
    expect(s.mods.fullPromptChars).toBe(BASE_MODS.fullPromptChars)
    drainOutbox(s)

    clickThrough(s, 'claude-md')
    expect(researching(s)).toEqual([])
    expect(s.upgrades.owned).toContain('claude-md')
    expect(s.mods.fullPromptChars).toBeCloseTo(BASE_MODS.fullPromptChars * 0.75)
    expect(eventsOf(s, 'upgradeDone')).toEqual([{ type: 'upgradeDone', id: 'claude-md' }])
    expect(upgradeStatus(s, upgradeDef('claude-md')!)).toBe('owned')

    buy(s, 'status-line') // the other way round: your clicks first, then the agent
    clickThrough(s, 'status-line')
    expect(researching(s)).toEqual(['status-line'])
    expect(s.mods.agentVisibility).toBe(0)
    contributeAgentWork(s, 'status-line', upgradeDef('status-line')!.agentWork)
    expect(researching(s)).toEqual([])
    expect(s.mods.agentVisibility).toBe(1)
  })

  it('makes tonight longer the moment a bedtime upgrade lands', () => {
    const s = newDay()
    sitAtHome(s)
    const bedtime = s.clock.bedtime
    buy(s, 'coffee')
    contributeAgentWork(s, 'coffee', upgradeDef('coffee')!.agentWork)
    clickThrough(s, 'coffee')
    expect(s.clock.bedtime).toBe(bedtime + 30)
  })

  it('announces the research a new tier unlocks', () => {
    const s = newDay()
    addOutput(s, 90, null)
    run(s, TICK_SEC)
    const n = UPGRADES.filter((u) => u.tier === 1).length
    expect(s.toasts.map((t) => t.text)).toContain(`${n} new research projects unlocked.`)
  })

  it('lists research done today in the day summary', () => {
    const s = newDay()
    sitAtHome(s)
    buy(s, 'coffee')
    buy(s, 'status-line')
    contributeAgentWork(s, 'coffee', upgradeDef('coffee')!.agentWork)
    clickThrough(s, 'coffee')
    sleepNow(s)
    const labels = s.summary!.notes.map((n) => n.label)
    expect(labels).toContain('Research done: Coffee')
    expect(labels).toContain('Still in research: Status Line')
  })
})

describe('mods', () => {
  it('stack the same whatever order the upgrades were researched in', () => {
    const ids = ['prompt-library', 'voice-dictation', 'git-worktrees', 'orchestrator', 'agent-swarm', 'status-line', 'fleet-dashboard', 'private-repo', 'commit-accounts']
    const a = newDay()
    a.upgrades.owned = [...ids]
    recomputeMods(a)
    const b = newDay()
    b.upgrades.owned = [...ids].reverse()
    recomputeMods(b)

    expect(a.mods).toEqual(b.mods)
    expect(a.mods.charsPerKey).toBeCloseTo((BASE_MODS.charsPerKey + 1) * 1.5)
    const falloffAdds = ['git-worktrees', 'orchestrator', 'agent-swarm'].flatMap((id) => upgradeDef(id)!.mods.filter((d) => d.key === 'multiAgentFalloff').map((d) => d.value as number))
    expect(falloffAdds).toHaveLength(3)
    expect(a.mods.multiAgentFalloff).toBeCloseTo(BASE_MODS.multiAgentFalloff + falloffAdds.reduce((x, y) => x + y, 0))
    expect(a.mods.agentVisibility).toBe(3)
    expect(a.mods.commitVisibility).toBeCloseTo(0.5 * 0.6)
  })

  it('come back to the base values with nothing owned', () => {
    const s = newDay()
    s.upgrades.owned = UPGRADES.map((u) => u.id)
    recomputeMods(s)
    expect(s.mods).not.toEqual(BASE_MODS)
    s.upgrades.owned = []
    recomputeMods(s)
    expect(s.mods).toEqual(BASE_MODS)
  })

  it('stay in range with everything owned', () => {
    const s = newDay()
    s.upgrades.owned = UPGRADES.map((u) => u.id)
    recomputeMods(s)
    expect(s.mods.multiAgentFalloff).toBeLessThanOrEqual(0.95)
    expect(s.mods.commitVisibility).toBeGreaterThan(0)
    expect(s.mods.commitVisibility).toBeLessThan(1)
    expect(s.mods.driftFloor).toBeLessThanOrEqual(0.5) // the reviewer agent lifts it above zero, within MOD_LIMITS
    expect(s.mods.puntAccuracy).toBeLessThanOrEqual(0.95)
  })
})
