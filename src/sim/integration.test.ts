// Rules that live between units, played with every system real.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from './core'
import { TICK_SEC, WORK_END_MIN } from './types'
import type { GameEvent, GameState } from './types'
import { addAccount, planPrice, removeAccount } from './systems/compute'
import { ECONOMY } from './systems/economy'
import { JOB_TUNING } from './systems/job'
import { addOutput } from './systems/project'
import { recomputeMods, upgradeDef } from './systems/upgrades'
import { holdOthersStill, lookAt, playDay, playUntil, settled, workTheJob } from './testkit'
import { isWorkHours } from './util'

const dutiful = (s: GameState) => {
  lookAt(s, 'work')
  workTheJob(s)
}
/** A game on the morning of day 2, after a dutiful day 1. The breach starts around 10:00. */
function day2(seed: number): GameState {
  const s = createGame(seed)
  s.mods.dropInRate = 0 // the job on its own: no neighbour drops in (their dice would shift the work's)
  playDay(s, (st) => {
    if (isWorkHours(st)) dutiful(st)
  })
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/startDay' })
  return s
}
const at = (h: number, m = 0) => (s: GameState) => s.clock.minute >= h * 60 + m
const BAD: GameEvent['type'][] = ['emailMissed', 'pingMissed', 'meetingSkipped', 'calloutMissed', 'nodeCompromised', 'presence']

describe('response time is the grade (user, 2026-11-27)', () => {
  it('looking away for 5 in-game minutes costs nothing', () => {
    for (const seed of [1, 2, 3]) {
      const [stay, glance] = [day2(seed), day2(seed)]
      for (const s of [stay, glance]) playUntil(s, at(11), dutiful)
      expect(glance.incident.active).toBe(true)
      const away = playUntil(glance, at(11, 5), (s) => lookAt(s, 'home')) // 2.5 real seconds
      const back = playUntil(glance, at(11, 40), dutiful)
      playUntil(stay, at(11, 40), dutiful)
      const window = [...away, ...back]
      expect(window.filter((e) => BAD.includes(e.type))).toEqual([])
      expect(window.filter((e) => e.type === 'security' && e.delta < 0)).toEqual([])
      expect(Math.abs(glance.job.security - stay.job.security)).toBeLessThan(0.5)
    }
  })

  it('an in-game hour away during work hours costs something noticeable, and a working afternoon wins it back', () => {
    const losses: number[] = []
    for (let seed = 1; seed <= 8; seed++) {
      const s = day2(seed)
      playUntil(s, at(11), dutiful)
      const before = s.job.security
      const away = playUntil(s, at(12), (st) => lookAt(st, 'home')) // 30 real seconds
      expect(away.some((e) => e.type === 'presence' && e.presence === 'away')).toBe(true)
      losses.push(before - s.job.security)
      playUntil(s, at(17), dutiful)
      expect(s.ending).toBeNull()
      expect(s.job.security).toBeGreaterThanOrEqual(Math.min(100, before) - 1e-9)
    }
    expect(Math.min(...losses)).toBeGreaterThan(0) // showing Away always costs something
    expect(losses.reduce((a, b) => a + b, 0) / losses.length).toBeGreaterThan(2)
    expect(losses.filter((l) => l >= 2).length).toBeGreaterThanOrEqual(losses.length / 2)
    expect(Math.max(...losses)).toBeLessThan(20)
  })

  it('a whole work day never looking at the work laptop while the breach is on ends the run, or leaves security near zero', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = day2(seed)
      playUntil(s, at(10, 30), dutiful)
      expect(s.incident.active).toBe(true)
      playUntil(s, (st) => st.clock.minute >= WORK_END_MIN, (st) => lookAt(st, 'home'), 10_000)
      if (s.ending) expect(['fired', 'breach']).toContain(s.ending.kind)
      else expect(s.job.security).toBeLessThan(10)
    }
  })

  it('the mouse jiggler hides a whole day away, it does not make one safe: the misses still compound', () => {
    // Regression (adversarial playtest): the compounding keyed on the status dot, which the jiggler keeps green, so
    // with it a whole work day away under the breach cost about 20 security of 100 (a player could sit in the
    // hallway all day). Now it costs most of the bar on every seed, and all of it on some.
    const ends: number[] = []
    let fired = 0
    for (let seed = 1; seed <= 24; seed++) {
      const s = day2(seed)
      s.upgrades.owned.push('mouse-jiggler')
      recomputeMods(s)
      playUntil(s, at(10, 30), dutiful)
      expect(s.incident.active).toBe(true)
      const before = s.job.security
      const events = playUntil(s, (st) => st.clock.minute >= WORK_END_MIN, (st) => lookAt(st, 'home'), 10_000)
      expect(events.some((e) => e.type === 'presence' && e.presence === 'away')).toBe(false) // the dot stayed green
      if (s.ending) fired++
      else expect(before - s.job.security).toBeGreaterThan(40)
      ends.push(s.ending ? 0 : s.job.security)
    }
    expect(fired).toBeGreaterThanOrEqual(1)
    expect([...ends].sort((a, b) => a - b)[ends.length / 2]!).toBeLessThan(35)
  })
})

describe('opsec', () => {
  /** A work day at the work laptop (no mail, no hackers) while the agents push `perSec` units of commits. Returns
   * the heat the public commits raised. */
  function commitHeat(opsec: string[], perSec: number, fromMinute = 9 * 60): number {
    const s = createGame(3)
    s.upgrades.owned.push(...opsec)
    recomputeMods(s)
    holdOthersStill(s)
    dispatch(s, { type: 'clock/startDay' })
    const events = playUntil(s, () => false, (st) => {
      if (st.clock.minute >= fromMinute) addOutput(st, perSec * TICK_SEC, null)
    })
    return events.reduce((heat, e) => (e.type === 'heat' && e.reason === 'Public commits' ? heat + e.delta : heat), 0)
  }

  it('each opsec upgrade cuts the heat that work-hours commits raise, and commits after 5 PM raise none', () => {
    const open = commitHeat([], 2)
    const privateRepo = commitHeat(['private-repo'], 2)
    const accounts = commitHeat(['private-repo', 'commit-accounts'], 2)
    const laundered = commitHeat(['private-repo', 'commit-accounts', 'timestamp-laundering'], 2)
    expect(open).toBeGreaterThan(10)
    const share = Number(upgradeDef('private-repo')!.mods.find((m) => m.key === 'commitVisibility')!.value)
    expect(privateRepo).toBeCloseTo(open * share, 0)
    expect(accounts).toBeLessThan(privateRepo * 0.75)
    expect(laundered).toBeLessThan(accounts * 0.75)
    expect(laundered).toBeGreaterThan(0)
    expect(commitHeat([], 2, WORK_END_MIN)).toBe(0)
  })
})

describe('bedtime', () => {
  it('refuses to go to bed in work hours, with a toast, and allows it from 5:00 PM, at the bed', () => {
    const s = createGame(1)
    dispatch(s, { type: 'clock/startDay' })
    playUntil(s, at(16, 54))
    dispatch(s, { type: 'player/look', view: 'home' }) // the home laptop is on the bed
    playUntil(s, settled)
    dispatch(s, { type: 'clock/sleep' })
    expect(s.clock.phase).toBe('day')
    expect(s.toasts.at(-1)?.text).toMatch(/on the clock until 5:00 PM/)
    playUntil(s, at(17))
    dispatch(s, { type: 'clock/sleep' })
    expect(s.clock.phase).toBe('summary')
  })

  it('walks you to the bed from the work laptop, and ends the day when you get there', () => {
    const s = createGame(1)
    dispatch(s, { type: 'clock/startDay' })
    playUntil(s, at(17))
    dispatch(s, { type: 'clock/sleep' }) // at the work laptop, on the desk
    expect(s.clock.phase).toBe('day')
    expect(s.player.goTo?.spot).toBe('room/bed')
    const t0 = s.clock.elapsedSec
    playUntil(s, () => false, undefined, 5)
    expect(s.clock.phase).toBe('summary')
    expect(s.clock.elapsedSec - t0).toBeLessThan(2) // 76 paces: 1.52 s
    expect(s.summary?.day).toBe(1)
  })
})

describe('agents and research', () => {
  /** On the Research tab with Status Line bought and two agents aimed at it. */
  function researching(): GameState {
    const s = createGame(5)
    dispatch(s, { type: 'clock/startDay' })
    dispatch(s, { type: 'player/look', view: 'home' })
    playUntil(s, settled)
    dispatch(s, { type: 'player/homeTab', tab: 'research' })
    dispatch(s, { type: 'upgrades/buy', id: 'status-line' })
    dispatch(s, { type: 'agents/spawn' })
    for (const a of s.agents.list) dispatch(s, { type: 'agents/setTarget', agentId: a.id, target: { kind: 'upgrade', id: 'status-line' } })
    return s
  }
  const prompt = (s: GameState, id: string) => {
    dispatch(s, { type: 'agents/type', agentId: id, keys: 40 })
    dispatch(s, { type: 'agents/send', agentId: id })
  }

  it('an agent whose research has absorbed all the agent work it needs goes back to the game with the rest', () => {
    const s = researching()
    const [a] = s.agents.list
    prompt(s, a!.id)
    expect(a!.status).toBe('working')
    const need = upgradeDef('status-line')!.agentWork
    playUntil(s, (st) => st.upgrades.active[0]!.agentDone >= need, undefined, 120)
    playUntil(s, () => a!.target.kind === 'game', undefined, 2)
    expect(a!.target).toEqual({ kind: 'game' })
    expect(s.upgrades.active[0]!.agentDone).toBe(need) // the work beyond it went to the game
    expect(s.project.totalOutput).toBeGreaterThanOrEqual(0)
  })

  it('when research completes, every agent still aimed at it goes back to the game, idle ones included', () => {
    const s = researching()
    const [worker, idle] = s.agents.list
    prompt(s, worker!.id)
    playUntil(s, (st) => st.upgrades.active[0]!.agentDone >= 12, undefined, 120)
    expect(idle!.status).toBe('idle')
    expect(idle!.target).toEqual({ kind: 'upgrade', id: 'status-line' })
    const ev: GameEvent[] = []
    for (let i = 0; i < 3; i++) {
      dispatch(s, { type: 'upgrades/step', id: 'status-line' })
      ev.push(...playUntil(s, (st) => (st.upgrades.active[0]?.cooldown ?? 0) <= 0, undefined, 3))
    }
    ev.push(...drainOutbox(s))
    expect(s.upgrades.owned).toContain('status-line')
    expect(s.mods.agentVisibility).toBe(1)
    expect(ev.some((e) => e.type === 'upgradeDone' && e.id === 'status-line')).toBe(true)
    expect(s.agents.list.map((a) => a.target)).toEqual([{ kind: 'game' }, { kind: 'game' }])
  })
})

describe('accounts between compute, neighbours and agents', () => {
  it('a lost account moves its agents to one with usage left, or leaves them limited on one that exists', () => {
    const s = createGame(6)
    dispatch(s, { type: 'clock/startDay' })
    const theirs = addAccount(s, 'walter', 'Walter (2C)')
    const [a] = s.agents.list
    a!.accountId = theirs.id
    step(s, TICK_SEC)
    expect(drainOutbox(s)).toContainEqual({ type: 'accountAdded', accountId: theirs.id })

    removeAccount(s, theirs.id)
    step(s, TICK_SEC)
    expect(drainOutbox(s)).toContainEqual({ type: 'accountLost', accountId: theirs.id })
    expect(a!.accountId).toBe(s.compute.accounts[0]!.id)

    // Every other account spent: a working agent on the lost one is limited, on an account that exists.
    const second = addAccount(s, 'walter', 'Walter (2C)')
    dispatch(s, { type: 'player/look', view: 'home' })
    playUntil(s, settled)
    dispatch(s, { type: 'agents/type', agentId: a!.id, keys: 40 })
    dispatch(s, { type: 'agents/send', agentId: a!.id })
    a!.accountId = second.id
    s.compute.accounts[0]!.used = s.compute.accounts[0]!.cap
    removeAccount(s, second.id)
    step(s, TICK_SEC)
    expect(a!.status).toBe('limited')
    expect(s.compute.accounts.map((x) => x.id)).toContain(a!.accountId)
  })

  it('only your own accounts count toward maxSelfAccounts; a neighbour account is billed at its plan price', () => {
    const s = createGame(7)
    holdOthersStill(s) // a day at the home laptop: keep the job out of it
    dispatch(s, { type: 'clock/startDay' })
    addAccount(s, 'walter', 'Walter (2C)')
    dispatch(s, { type: 'player/look', view: 'home' })
    playUntil(s, settled)
    s.mods.maxSelfAccounts = 2
    dispatch(s, { type: 'compute/addAccount' })
    expect(s.compute.accounts.map((a) => a.owner)).toEqual(['self', 'walter', 'self'])
    playUntil(s, at(17))
    dispatch(s, { type: 'clock/sleep' }) // still at the home laptop, on the bed
    expect(s.summary!.money).toContainEqual({ label: 'Claude subscriptions (3)', amount: -15, tone: 'neutral' })
  })
})

describe('day end', () => {
  it('pays the salary before the broke check, and gives each money movement at bedtime exactly one summary line', () => {
    const s = createGame(8)
    holdOthersStill(s)
    dispatch(s, { type: 'clock/startDay' })
    addAccount(s, 'walter', 'Walter (2C)')
    dispatch(s, { type: 'player/look', view: 'home' })
    playUntil(s, settled)
    dispatch(s, { type: 'compute/rentCloud', boxes: 2 })
    playUntil(s, at(17))
    s.economy.money = -100 // overdrawn until the salary lands, against rent, two Pro plans and two boxes
    const before = s.economy.money
    dispatch(s, { type: 'clock/sleep' })
    const lines = s.summary!.money
    expect(new Set(lines.map((l) => l.label)).size).toBe(lines.length)
    expect(lines.map((l) => l.label)).toEqual(expect.arrayContaining(['Salary', 'Rent and utilities', 'Claude subscriptions (2)', 'Cloud boxes (peak 2)']))
    expect(lines.reduce((n, l) => n + (l.amount ?? 0), 0)).toBeCloseTo(s.economy.money - before, 6)
    expect(s.economy.money).toBeCloseTo(-100 + JOB_TUNING.salaryPerDay - ECONOMY.rentPerDay - 2 * planPrice(s, 'pro') - 2 * s.mods.cloudBoxCost, 6)
    expect(s.economy.money).toBeGreaterThan(0)
    expect(s.economy.brokeDays).toBe(0) // the broke check came after the salary
  })
})
