// The whole game, every system real: a scripted player who alternates laptops, answers some work, prompts the
// agents and buys the first research it can afford plays six days in each realism mode. Nothing may throw, go
// NaN, run a timer negative or grow an array without bound, and a mid-day save (JSON) must continue exactly as
// the live game does.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from './core'
import { TICK_SEC } from './types'
import type { Agent, GameState, Realism } from './types'
import { UPGRADES } from '../content/upgrades'
import { CARDS } from '../content/cards'
import { canUse, canUseAt, isWorkHours } from './util'
import { currentCard } from './systems/agents'
import { researchLeft, upgradeStatus } from './systems/upgrades'
import { fridgeRoom } from './systems/economy'
import { lookAt, stateProblems as problems, workTheJob } from './testkit'

// ---------- the player: a pure function of the state, so a saved game continues exactly as the live one ----------

/** One action a tick on the home laptop: unblock, prompt, research. */
function workTheHome(s: GameState): void {
  if (!canUse(s, 'home')) return
  const agents = s.agents.list
  const blocked = agents.find((a) => a.status === 'blocked' && a.permission)
  if (blocked) return dispatch(s, { type: 'agents/permission', agentId: blocked.id, allow: !blocked.permission!.risky })
  const deciding = agents.find((a) => a.status === 'deciding')
  if (deciding) {
    // Knows the right call on even-numbered cards and punts the rest.
    const card = currentCard(deciding)
    const right = card?.options.find((o) => o.correct)
    if (card && right && CARDS.indexOf(card) % 2 === 0) return dispatch(s, { type: 'agents/decide', agentId: deciding.id, optionId: right.id })
    return dispatch(s, { type: 'agents/punt', agentId: deciding.id })
  }
  const drifting = agents.find((a) => a.status === 'drifting')
  if (drifting) return dispatch(s, { type: 'agents/reset', agentId: drifting.id })
  const limited = agents.find((a) => a.status === 'limited')
  if (limited && Math.round(s.clock.elapsedSec * 10) % 50 === 0) return dispatch(s, { type: 'agents/switchAccount', agentId: limited.id })
  const idle = agents.find((a) => a.status === 'idle')
  if (idle) return prompt(s, idle)

  // A bigger plan once there is money for it, so the fleet is not out of usage by lunch.
  const main = s.compute.accounts[0]
  if (main && main.plan === 'pro' && s.economy.money > 300) return dispatch(s, { type: 'compute/setPlan', accountId: main.id, plan: 'max5' })
  // Research: buy the first upgrade it can afford and aim an agent at it.
  if (s.player.homeTab !== 'research') return dispatch(s, { type: 'player/homeTab', tab: 'research' })
  const buy = UPGRADES.find((u) => upgradeStatus(s, u) === 'available' && u.cost <= s.economy.money - 150)
  if (buy) return dispatch(s, { type: 'upgrades/buy', id: buy.id })
  const needsWork = s.upgrades.active.find((x) => researchLeft(x) > 0)
  const free = agents.find((a) => a.target.kind === 'game' && a.status === 'working')
  if (needsWork && free && !agents.some((a) => a.target.kind === 'upgrade' && a.target.id === needsWork.id)) {
    return dispatch(s, { type: 'agents/setTarget', agentId: free.id, target: { kind: 'upgrade', id: needsWork.id } })
  }
  if (agents.length < s.mods.localSlots + s.compute.cloudBoxes) dispatch(s, { type: 'agents/spawn' })
}

function prompt(s: GameState, a: Agent): void {
  if (s.player.focusAgentId !== a.id) return dispatch(s, { type: 'player/focusAgent', agentId: a.id })
  if (a.draft.length < s.mods.fullPromptChars) return dispatch(s, { type: 'agents/type', agentId: a.id, keys: 4 })
  dispatch(s, { type: 'agents/send', agentId: a.id })
}

/** Lunch from the fridge when hungry (walking to it first). */
function eat(s: GameState): boolean {
  if (s.economy.hunger > 35 || !(s.economy.fridge.ramen ?? 0) || s.player.busy) return false
  if (!canUseAt(s, 'room/fridge')) {
    if (s.player.goTo?.spot !== 'room/fridge') dispatch(s, { type: 'player/goTo', spot: 'room/fridge', use: false })
    return true
  }
  dispatch(s, { type: 'economy/eat', foodId: 'ramen' })
  return true
}

/** Groceries at the bodega, out front, once work hours end and the fridge runs low (it holds four things). */
function shop(s: GameState): boolean {
  if (isWorkHours(s) || (s.economy.fridge.ramen ?? 0) >= 2 || fridgeRoom(s) < 2 || s.economy.money <= 50 || s.player.busy) return false
  if (!canUseAt(s, 'street/bodega')) {
    if (s.player.goTo?.spot !== 'street/bodega') dispatch(s, { type: 'player/goTo', spot: 'street/bodega', use: false })
    return true
  }
  dispatch(s, { type: 'economy/shop', foodId: 'ramen', qty: 4 })
  return true
}

/** Twenty seconds on the work laptop, twenty on the home laptop, through work hours; the evening at home. */
function player(s: GameState): void {
  if (s.clock.phase !== 'day') return
  if (eat(s) || shop(s)) return
  const atWork = isWorkHours(s) && s.clock.elapsedSec % 40 < 20
  lookAt(s, atWork ? 'work' : 'home')
  if (atWork) workTheJob(s)
  else workTheHome(s)
}

/** Ticks until bedtime (or the end of the run), checking every second of play. */
function playDay(s: GameState, found: string[], until: (s: GameState) => boolean = () => false): void {
  if (s.clock.phase === 'brief') dispatch(s, { type: 'clock/startDay' })
  while (s.clock.phase === 'day' && !until(s)) {
    player(s)
    step(s, TICK_SEC)
    drainOutbox(s)
    if (Math.round(s.clock.elapsedSec * 10) % 10 === 0 && found.length === 0) found.push(...problems(s).map((p) => `day ${s.clock.day} ${s.clock.minute.toFixed(1)}: ${p}`))
  }
}

function night(s: GameState): void {
  if (s.clock.phase !== 'summary') return
  dispatch(s, { type: 'clock/nextDay' })
}

describe('the whole game, six days', () => {
  for (const realism of ['vibes', 'standard', 'staff'] as Realism[]) {
    it(`${realism}: a scripted player plays six days with every system real`, () => {
      const s = createGame(2026, realism)
      const found: string[] = []
      for (let d = 0; d < 6 && !s.ending; d++) {
        playDay(s, found)
        expect(found).toEqual([])
        night(s)
      }
      expect(s.ending).toBeNull()
      expect(s.clock.day).toBe(7)
      if (process.env.SMOKE_LOG) console.log(realism, JSON.stringify({ stats: s.stats, tier: s.project.tier, security: Math.round(s.job.security), heat: Math.round(s.job.heat), money: Math.round(s.economy.money), owned: s.upgrades.owned, breach: Math.round(s.incident.breach), grade: s.job.lastGrade }))
      // The player really played: work got done, agents shipped, research landed, the breach came.
      expect(s.stats.emailsDone).toBeGreaterThan(15)
      expect(s.stats.prompts + s.stats.decisionsRight + s.stats.decisionsWrong).toBeGreaterThan(15)
      expect(s.project.tier).toBeGreaterThanOrEqual(1)
      expect(s.upgrades.owned.length).toBeGreaterThan(0)
      expect(s.incident.active).toBe(true)
      if (realism !== 'vibes') expect(s.stats.decisionsRight + s.stats.decisionsWrong).toBeGreaterThan(0)
    })
  }

  it('a game saved mid-day and loaded continues exactly as the live one', () => {
    const live = createGame(77, 'staff')
    const found: string[] = []
    for (let d = 0; d < 2; d++) {
      playDay(live, found)
      night(live)
    }
    playDay(live, found, (st) => st.clock.minute >= 12 * 60)
    expect(live.clock).toMatchObject({ day: 3, phase: 'day' })
    const loaded = JSON.parse(JSON.stringify(live)) as GameState
    expect(loaded).toEqual(JSON.parse(JSON.stringify(live)))
    for (const s of [live, loaded]) {
      playDay(s, found)
      night(s)
      playDay(s, found, (st) => st.clock.minute >= 11 * 60)
    }
    expect(found).toEqual([])
    expect(JSON.stringify(loaded)).toBe(JSON.stringify(live))
  })
})
