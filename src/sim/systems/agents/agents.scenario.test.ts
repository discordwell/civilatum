// Whole stretches of play through createGame / dispatch / step. After every tick and every action the fleet is
// checked for what a player could catch going wrong: a pane whose last line no longer says what the agent is doing,
// a NaN or negative timer, an array that grows without bound, an event that disagrees with the state.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { isMoving } from '../../player'
import { TICK_SEC } from '../../types'
import type { Action, Agent, AgentStatus, GameEvent, GameState, Mods, Realism, View } from '../../types'
import { CARDS } from '../../../content/cards'
import { PROMPTS } from '../../../content/chatter'
import { REALISM_RULES } from './tuning'
import { addAccount, agentSlots } from '../compute'
import { canUse } from '../../util'
import { busyState } from '../../fixtures'
import { AGENT_TUNING, canSend, currentCard } from '.'
import { skipToEvening, typeTheCode } from '../../testkit'

const CARD_IDS = new Set(CARDS.map((c) => c.id))
const LONGEST_PROMPT = Math.max(...PROMPTS.map((p) => p.length))

/** What the last line of a pane must say: at agentVisibility 0 it is all the player has. */
const LAST_LINE: Record<AgentStatus, (text: string) => boolean> = {
  idle: (t) => t.endsWith('?'),
  working: (t) => !t.endsWith('?') && !t.endsWith('[y/n]'),
  drifting: (t) => !t.endsWith('?') && !t.endsWith('[y/n]'),
  blocked: (t) => t.endsWith('[y/n]'),
  deciding: (t) => /Choose 1-[23], or let me decide\.$/.test(t),
  limited: (t) => t.startsWith('Usage limit reached'),
  offline: (t) => t.startsWith('Offline'),
}

const NUMBERS = ['momentum', 'momentumStart', 'runLeft', 'runTotal', 'sincePrompt', 'drift', 'rate', 'totalOutput', 'lineIn'] as const

/** Every rule a glance at the home laptop could catch broken. Empty when the fleet is sound. */
function fleetProblems(s: GameState, afterTick: boolean): string[] {
  const out: string[] = []
  const list = s.agents.list
  const ids = new Set(list.map((a) => a.id))
  if (ids.size !== list.length) out.push('agent ids repeat')
  if (new Set(list.map((a) => a.name)).size !== list.length) out.push('agent names repeat')
  if (s.player.focusAgentId !== null && !ids.has(s.player.focusAgentId)) out.push(`focus on a closed pane ${s.player.focusAgentId}`)
  if (new Set(s.agents.seenCards).size !== s.agents.seenCards.length) out.push('seenCards repeats')
  if (s.agents.seenCards.some((id) => !CARD_IDS.has(id))) out.push('seenCards holds an unknown card')
  if (!Number.isFinite(s.project.progress) || s.project.progress < 0) out.push(`progress ${s.project.progress}`)
  if (!(s.project.slop >= 0 && s.project.slop <= 100)) out.push(`slop ${s.project.slop}`)
  for (const acct of s.compute.accounts) if (!Number.isFinite(acct.used)) out.push(`${acct.id} used ${acct.used}`)
  for (const a of list) {
    const at = `${a.name} (${a.status})`
    for (const k of NUMBERS) if (!Number.isFinite(a[k])) out.push(`${at} ${k} = ${a[k]}`)
    if (a.runLeft < 0 || a.runTotal < 0) out.push(`${at} run ${a.runLeft}/${a.runTotal}`)
    if (a.drift < 0 || a.drift > 1) out.push(`${at} drift ${a.drift}`)
    if (a.lines.length === 0 || a.lines.length > AGENT_TUNING.maxLines) out.push(`${at} has ${a.lines.length} lines`)
    const last = a.lines.at(-1)?.text ?? ''
    if (!LAST_LINE[a.status](last)) out.push(`${at} last line "${last}"`)
    if (a.status === 'blocked' && !a.permission) out.push(`${at} has no permission prompt`)
    if (a.status === 'deciding' && !currentCard(a)) out.push(`${at} has no card`)
    if (!a.draftGoal.startsWith(a.draft)) out.push(`${at} draft is not a prefix of its goal`)
    if (a.draft.length > s.mods.fullPromptChars + LONGEST_PROMPT + 1) out.push(`${at} draft is ${a.draft.length} chars`)
  }
  // Slots are matched to machines each tick, so a slot change shows up one tick later.
  if (afterTick && s.clock.phase === 'day' && list.filter((a) => a.status !== 'offline').length > agentSlots(s)) out.push('more agents online than slots')
  return out
}

/** A game with a player in it. `pins` are mods an upgrade would have set; they are held for the whole scenario. */
class Game {
  readonly s: GameState
  readonly events: GameEvent[] = []
  private readonly known = new Map<string, AgentStatus>()

  constructor(realism: Realism, seed = 3, readonly pins: Partial<Mods> = {}, from?: GameState) {
    this.s = from ?? createGame(seed, realism)
    for (const a of this.s.agents.list) this.known.set(a.id, a.status)
    this.hold()
  }

  /** Other units' endings (fired, breach, broke) must not end an agents scenario, and the pinned mods stay set. */
  private hold(): void {
    const s = this.s
    Object.assign(s.mods, this.pins)
    s.job.security = Math.max(s.job.security, 50)
    s.incident.breach = Math.min(s.incident.breach, 50)
    s.economy.money = Math.max(s.economy.money, 500)
    s.economy.hunger = Math.max(s.economy.hunger, 60)
  }

  act(action: Action): void {
    this.hold()
    dispatch(this.s, action)
    this.observe(`after ${action.type}`, false)
  }

  tick(): void {
    this.hold()
    step(this.s, TICK_SEC)
    this.observe(`at ${this.s.clock.minute.toFixed(1)}`, true)
  }

  run(sec: number): void {
    for (let t = 0; t < sec - 1e-9; t += TICK_SEC) this.tick()
  }

  runUntil(done: () => boolean, maxSec = 300): void {
    for (let t = 0; t < maxSec && !done(); t += TICK_SEC) this.tick()
    expect(done()).toBe(true)
  }

  /** Walk to `view` and get your hands on it, typing the code if the work laptop locked (user, 2026-11-28). */
  look(view: View): void {
    this.act({ type: 'player/look', view })
    this.runUntil(() => !typeTheCode(this.s) && (canUse(this.s, view) || this.s.clock.phase !== 'day'), 10)
  }

  startDay(): void {
    this.act({ type: 'clock/startDay' })
    this.look('home')
  }

  of<K extends GameEvent['type']>(type: K): Extract<GameEvent, { type: K }>[] {
    return this.events.filter((e): e is Extract<GameEvent, { type: K }> => e.type === type)
  }

  prompt(a: Agent): void {
    for (let i = 0; i < 40 && !canSend(this.s, a); i++) this.act({ type: 'agents/type', agentId: a.id, keys: 5 })
    this.act({ type: 'agents/send', agentId: a.id })
  }

  private observe(where: string, afterTick: boolean): void {
    const fresh = drainOutbox(this.s)
    this.events.push(...fresh)
    for (const ev of fresh) {
      if (ev.type !== 'agentStatus') continue
      const was = this.known.get(ev.agentId) ?? 'idle'
      expect(ev.from, `${where}: ${ev.agentId} went ${ev.from} -> ${ev.status}, but was ${was}`).toBe(was)
      this.known.set(ev.agentId, ev.status)
    }
    expect(fleetProblems(this.s, afterTick), where).toEqual([])
  }
}

interface Player {
  decide: 'right' | 'wrong' | 'punt' | 'mixed'
  resetAt: number // reset a drifting agent once its drift reaches this
  autonomous: boolean // turn long-running mode on for every other pane
  workEvery: number // seconds between trips to the work laptop
  workFor: number // seconds spent there each trip
}
const ATTENTIVE: Player = { decide: 'right', resetAt: 0.3, autonomous: false, workEvery: 40, workFor: 8 }

/** One reaction of a player at the home laptop: answer the neediest pane, or fill the fleet. */
function react(g: Game, p: Player, n: number): void {
  const s = g.s
  if (!canUse(s, 'home')) return
  const list = s.agents.list
  const find = (st: AgentStatus) => list.find((a) => a.status === st)
  const blocked = find('blocked')
  if (blocked) return g.act({ type: 'agents/permission', agentId: blocked.id, allow: !blocked.permission!.risky })
  const deciding = find('deciding')
  if (deciding) {
    const card = currentCard(deciding)!
    const style = p.decide === 'mixed' ? (['right', 'wrong', 'punt'] as const)[n % 3] : p.decide
    if (style === 'punt') return g.act({ type: 'agents/punt', agentId: deciding.id })
    const option = card.options.find((o) => o.correct === (style === 'right'))!
    return g.act({ type: 'agents/decide', agentId: deciding.id, optionId: option.id })
  }
  const lost = list.find((a) => a.status === 'drifting' && a.drift >= p.resetAt)
  if (lost) return g.act({ type: 'agents/reset', agentId: lost.id })
  const limited = find('limited')
  if (limited && n % 5 === 0) return g.act({ type: 'agents/switchAccount', agentId: limited.id })
  if (list.length < agentSlots(s)) return g.act({ type: 'agents/spawn' })
  if (p.autonomous && s.mods.autonomousUnlocked) {
    const manual = list.find((a, i) => i % 2 === 1 && !a.autonomous)
    if (manual) return g.act({ type: 'agents/setAutonomous', agentId: manual.id, on: true })
  }
  const idle = find('idle')
  if (idle) return canSend(s, idle) ? g.act({ type: 'agents/send', agentId: idle.id }) : g.act({ type: 'agents/type', agentId: idle.id, keys: 6 })
}

/** Play from the morning brief to bedtime. The player looks after the fleet and walks off to the job now and then. */
function playDay(g: Game, p: Player): void {
  const s = g.s
  expect(s.clock.phase).toBe('brief')
  g.startDay()
  let n = 0
  for (let t = 0; s.clock.phase === 'day' && t < 1500; t += TICK_SEC, n++) {
    const want: View = t % p.workEvery < p.workFor ? 'work' : 'home'
    if (s.player.view !== want && !s.player.busy && !isMoving(s)) g.act({ type: 'player/look', view: want })
    if (want === 'work') typeTheCode(s)
    if (want === 'home' && n % 3 === 0) react(g, p, n / 3)
    if (want === 'work' && canUse(s, 'work') && s.agents.list[0]) {
      const a = s.agents.list[0]
      const draft = a.draft
      g.act({ type: 'agents/type', agentId: a.id, keys: 10 })
      expect(a.draft, 'typing from the work laptop').toBe(draft)
    }
    g.tick()
  }
  expect(['summary', 'won']).toContain(s.clock.phase) // huge mods can ship the game before bedtime
}

describe('a whole day at the home laptop', () => {
  for (const realism of ['vibes', 'standard', 'staff'] as const) {
    it(`fills the fleet, keeps it prompted and runs out of usage on a ${realism} day`, () => {
      const g = new Game(realism)
      playDay(g, ATTENTIVE)
      const s = g.s
      expect(s.agents.list).toHaveLength(agentSlots(s))
      // On staff every stop a prompt led to is a card, and a right call restarts the run with no typing; the stop
      // after that card's run is a plain one, so you keep typing.
      expect(s.stats.prompts + s.stats.decisionsRight).toBeGreaterThan(4)
      expect(g.of('promptSent')).toHaveLength(s.stats.prompts)
      expect(s.project.totalOutput + s.project.tier).toBeGreaterThan(0)

      // One Pro account feeds two agents for about a minute; each account is announced once, not once per agent.
      const statuses = g.of('agentStatus')
      expect(statuses.some((e) => e.status === 'limited')).toBe(true)
      expect(g.of('usageLimit').map((e) => e.accountId)).toEqual([s.compute.accounts[0]!.id])

      const stops = statuses.filter((e) => e.from === 'working' && (e.status === 'idle' || e.status === 'deciding'))
      const cards = stops.filter((e) => e.status === 'deciding').length
      expect(stops.length).toBeGreaterThan(3)
      if (realism === 'vibes') expect(cards).toBe(0)
      // A Pro account lasts only a few stops, too few to check the 30% share (agents.test.ts does that over 80).
      if (realism === 'standard') for (const e of g.of('decisionMade')) expect(CARDS.find((c) => c.id === e.cardId)!.difficulty).toBeLessThanOrEqual(2)
      if (realism === 'staff') {
        expect(cards).toBeGreaterThanOrEqual(Math.floor(stops.length / 2))
        expect(cards).toBeLessThanOrEqual(Math.ceil(stops.length / 2))
      }
      expect(g.of('decisionMade')).toHaveLength(s.stats.decisionsRight + s.stats.decisionsWrong)
      expect(s.stats.decisionsWrong).toBe(0) // this player always makes the right call
    })
  }
})

describe('the busy fixture', () => {
  it('plays on for a minute from ?fixture=busy without breaking a pane rule', () => {
    const g = new Game('standard', 7, {}, busyState())
    expect(g.s.clock.phase).toBe('day')
    const offline = g.s.agents.list.slice(agentSlots(g.s))
    for (let t = 0, n = 0; t < 60; t += TICK_SEC, n++) {
      if (n % 3 === 0) react(g, ATTENTIVE, n / 3)
      g.tick()
    }
    for (const a of offline) expect(g.of('agentStatus').some((e) => e.agentId === a.id && e.status === 'offline')).toBe(true)
    expect(g.s.stats.prompts).toBeGreaterThan(37)
  })
})

describe('the next morning', () => {
  it('brings limited agents back at the brief and clears the off-the-rails count', () => {
    const g = new Game('standard')
    playDay(g, ATTENTIVE)
    const limited = g.s.agents.list.filter((a) => a.status === 'limited')
    expect(limited.length).toBeGreaterThan(0)
    g.s.agents.offRailsToday = 3
    g.act({ type: 'clock/nextDay' })
    expect(g.s.clock.phase).toBe('brief')
    for (const a of limited) expect(a.status).not.toBe('limited')
    expect(g.s.agents.offRailsToday).toBe(0)
  })

  it('freezes every pane overnight and picks each one up where it was', () => {
    const g = new Game('standard', 5, { autonomousUnlocked: true, offRailsRate: 0 })
    g.s.clock.day = REALISM_RULES.standard.firstCardDay // a pane deciding needs a day with cards
    g.s.compute.accounts[0]!.cap = 1e6
    g.s.compute.cloudBoxes = 2
    g.startDay()
    for (let i = 0; i < 3; i++) g.act({ type: 'agents/spawn' })
    const [working, blocked, drifting, deciding] = g.s.agents.list as [Agent, Agent, Agent, Agent]
    g.s.mods.permissionRate = 1000
    g.prompt(blocked)
    g.runUntil(() => blocked.status === 'blocked')
    g.s.mods.permissionRate = 0
    g.act({ type: 'agents/setAutonomous', agentId: drifting.id, on: true })
    g.s.mods.runLengthSec = 1
    for (let i = 0; i < 60 && (drifting.status !== 'drifting' || deciding.status !== 'deciding'); i++) {
      if (drifting.status === 'idle') g.prompt(drifting)
      if (deciding.status === 'idle') g.prompt(deciding)
      g.run(1.5)
    }
    expect([drifting.status, deciding.status]).toEqual(['drifting', 'deciding'])
    g.s.mods.runLengthSec = 22
    g.prompt(working)
    g.run(3)

    const before = JSON.stringify(g.s.agents.list.map((a) => [a.status, a.runLeft, a.momentum, a.permission?.command, a.decision?.cardId]))
    skipToEvening(g.s)
    g.act({ type: 'clock/sleep' })
    expect(g.s.clock.phase).toBe('summary')
    g.act({ type: 'clock/nextDay' })
    const after = JSON.stringify(g.s.agents.list.map((a) => [a.status, a.runLeft, a.momentum, a.permission?.command, a.decision?.cardId]))
    expect(after).toBe(before)
    g.act({ type: 'clock/startDay' })
    g.tick()
    expect(working.status).toBe('working')
    expect(working.totalOutput).toBeGreaterThan(0)
  })
})

/** A fleet with one pane in every status the player can act on, at the home laptop. */
function everyStatus(): { g: Game; panes: Record<'idle' | 'blocked' | 'deciding' | 'drifting' | 'limited' | 'working', Agent> } {
  const g = new Game('standard', 11, { autonomousUnlocked: true, offRailsRate: 0 })
  const s = g.s
  s.clock.day = REALISM_RULES.standard.firstCardDay // a pane deciding needs a day with cards
  s.compute.accounts[0]!.cap = 1e6
  const tiny = addAccount(s, 'self', 'tiny@personal.example', 'pro')
  s.compute.cloudBoxes = 4
  g.startDay()
  for (let i = 0; i < 5; i++) g.act({ type: 'agents/spawn' })
  const [idle, blocked, deciding, drifting, limited, working] = s.agents.list as [Agent, Agent, Agent, Agent, Agent, Agent]
  g.act({ type: 'agents/type', agentId: idle.id, keys: 4 })
  s.mods.permissionRate = 1000
  g.prompt(blocked)
  g.runUntil(() => blocked.status === 'blocked')
  s.mods.permissionRate = 0
  g.act({ type: 'agents/setAutonomous', agentId: drifting.id, on: true })
  s.mods.runLengthSec = 1
  for (let i = 0; i < 80 && (drifting.status !== 'drifting' || deciding.status !== 'deciding'); i++) {
    if (drifting.status === 'idle') g.prompt(drifting)
    if (deciding.status === 'idle') g.prompt(deciding)
    g.run(1.5)
  }
  s.mods.runLengthSec = 1000
  limited.accountId = tiny.id
  tiny.used = tiny.cap - 0.05
  g.prompt(limited)
  g.prompt(working)
  g.runUntil(() => limited.status === 'limited')
  const panes = { idle, blocked, deciding, drifting, limited, working }
  for (const [want, a] of Object.entries(panes)) expect(a.status, a.name).toBe(want)
  return { g, panes }
}

/** Every agents/* action the player could send at this fleet. */
function everyAction(s: GameState): Action[] {
  const out: Action[] = [{ type: 'agents/spawn' }]
  for (const a of s.agents.list) {
    const id = a.id
    out.push(
      { type: 'agents/type', agentId: id, keys: 20 },
      { type: 'agents/send', agentId: id },
      { type: 'agents/permission', agentId: id, allow: true },
      { type: 'agents/permission', agentId: id, allow: false },
      ...(currentCard(a)?.options ?? []).map((o): Action => ({ type: 'agents/decide', agentId: id, optionId: o.id })),
      { type: 'agents/punt', agentId: id },
      { type: 'agents/setTarget', agentId: id, target: { kind: 'refactor' } },
      { type: 'agents/setAutonomous', agentId: id, on: !a.autonomous },
      { type: 'agents/reset', agentId: id },
      { type: 'agents/switchAccount', agentId: id },
    )
  }
  return [...out, ...s.agents.list.map((a): Action => ({ type: 'agents/kill', agentId: a.id }))]
}

describe('hands off the home laptop', () => {
  const contexts: [string, (g: Game) => void][] = [
    ['looking at the work laptop', (g) => g.look('work')],
    ['standing in the room', (g) => g.look('room')],
    ['walking to the hallway', (g) => (g.look('room'), g.act({ type: 'player/look', view: 'hallway' }))],
    ['walking back to the home laptop', (g) => (g.look('work'), g.act({ type: 'player/look', view: 'home' }))],
    ['paused', (g) => g.act({ type: 'clock/pause', paused: true })],
    ['at the night summary', (g) => (skipToEvening(g.s), g.act({ type: 'clock/sleep' }))],
    ['at the morning brief', (g) => (skipToEvening(g.s), g.act({ type: 'clock/sleep' }), g.act({ type: 'clock/nextDay' }))],
  ]
  for (const [where, go] of contexts) {
    it(`ignores every agents action ${where}`, () => {
      const { g } = everyStatus()
      go(g)
      const snapshot = () => JSON.stringify([g.s.agents, g.s.compute, g.s.project, g.s.player.focusAgentId, g.s.toasts.length, g.s.rng])
      const before = snapshot()
      for (const action of everyAction(g.s)) g.act(action)
      expect(snapshot()).toBe(before)
    })
  }

  it('takes the same actions at the home laptop (so the checks above are not vacuous)', () => {
    const { g, panes } = everyStatus()
    for (const action of everyAction(g.s)) g.act(action)
    expect(g.s.agents.list).toHaveLength(0)
    expect(g.of('decisionMade').some((e) => e.agentId === panes.deciding.id)).toBe(true)
    expect(g.of('agentStatus').some((e) => e.agentId === panes.blocked.id && e.from === 'blocked')).toBe(true)
  })
})

describe('what a stopped pane says', () => {
  it('keeps the status on the last line when the player retargets, toggles long-running mode or switches accounts', () => {
    const { g, panes } = everyStatus()
    g.s.compute.cloudBoxes = 3 // the sixth pane goes offline
    g.tick()
    const offline = g.s.agents.list.at(-1)!
    expect(offline.status).toBe('offline')
    for (const a of [...Object.values(panes), offline]) {
      g.act({ type: 'agents/setTarget', agentId: a.id, target: { kind: 'refactor' } })
      g.act({ type: 'agents/setTarget', agentId: a.id, target: { kind: 'game' } })
      g.act({ type: 'agents/setAutonomous', agentId: a.id, on: !a.autonomous })
      g.act({ type: 'agents/setAutonomous', agentId: a.id, on: !a.autonomous })
      g.act({ type: 'agents/switchAccount', agentId: a.id })
    }
  })

  it('does not flood a pane when you mash a refused switch account', () => {
    const { g, panes } = everyStatus()
    const a = panes.limited
    for (const acct of g.s.compute.accounts) acct.used = acct.cap
    g.act({ type: 'agents/switchAccount', agentId: a.id })
    const lines = a.lines.length
    for (let i = 0; i < 30; i++) g.act({ type: 'agents/switchAccount', agentId: a.id })
    expect(a.lines.length).toBe(lines)
    expect(a.status).toBe('limited')
  })
})

describe('usage', () => {
  it('puts a limited agent back to work as soon as its account has usage again (a bigger plan, overage), without a click', () => {
    const { g, panes } = everyStatus()
    const a = panes.limited
    const { runLeft } = a
    g.run(2)
    expect(a.status).toBe('limited')
    const acct = g.s.compute.accounts.find((x) => x.id === a.accountId)!
    acct.cap += 100
    const used = acct.used
    g.tick()
    expect(a.status).toBe('working')
    expect(acct.used - used).toBeCloseTo(g.s.mods.usagePerOutput * TICK_SEC, 9) // one tick's usage, drawn once
    expect(a.runLeft).toBeLessThan(runLeft)
    expect(a.runLeft).toBeGreaterThan(runLeft - 1)
    expect(a.lines.some((l) => l.text === 'Picking up where I left off.')).toBe(true)
  })

  it('says so when an agent changes account on its own', () => {
    const g = new Game('vibes', 2, { autoSwitchAccounts: true, permissionRate: 0 })
    const spare = addAccount(g.s, 'self', 'spare@personal.example', 'pro')
    g.s.compute.accounts[0]!.used = g.s.compute.accounts[0]!.cap - 0.05
    g.startDay()
    const a = g.s.agents.list[0]!
    g.prompt(a)
    g.run(2)
    expect(a.accountId).toBe(spare.id)
    expect(a.lines.some((l) => l.text === `Switched to ${spare.label}.`)).toBe(true)
    expect(g.of('agentStatus').some((e) => e.status === 'limited')).toBe(false)
  })
})

describe('mods at their extremes', () => {
  const STRESS: Player = { decide: 'mixed', resetAt: 0.9, autonomous: true, workEvery: 30, workFor: 10 }
  const restarts = (g: Game) => g.s.stats.prompts + g.of('decisionMade').length
  const cases: [string, Partial<Mods>, (g: Game) => void][] = [
    ['runs that end at once', { runLengthSec: 0 }, (g) => expect(restarts(g)).toBeGreaterThan(10)],
    ['very short runs', { runLengthSec: 0.01 }, (g) => expect(restarts(g)).toBeGreaterThan(10)],
    ['a permission prompt every tick', { permissionRate: 1000 }, (g) => expect(g.of('agentStatus').filter((e) => e.status === 'blocked').length).toBeGreaterThan(10)],
    ['skip-permissions against a flood of prompts', { permissionRate: 1000, skipPermissionsUnlocked: true }, (g) => expect(g.of('agentStatus').some((e) => e.status === 'blocked')).toBe(false)],
    ['no multi-agent efficiency', { multiAgentFalloff: 0 }, () => {}],
    ['full multi-agent efficiency', { multiAgentFalloff: 1 }, () => {}],
    // An autonomous agent punts a card at a stop, but a card's own run ends in drift (a card never follows a card).
    ['wild drift', { driftRate: 100, offRailsRate: 1000 }, (g) => expect(g.of('agentOffRails').length).toBeGreaterThan(5)],
    ['no room to drift', { driftFloor: 0, driftRate: 100, offRailsRate: 1000 }, (g) => expect(g.of('agentOffRails')).toHaveLength(0)],
    ['a bottomless drift floor', { driftFloor: -5, driftRate: 10 }, () => {}],
    ['free usage', { usagePerOutput: 0 }, (g) => expect(g.of('usageLimit')).toHaveLength(0)],
    ['ruinous usage', { usagePerOutput: 1000 }, (g) => expect(g.of('usageLimit').length).toBeGreaterThan(0)],
    ['dead prompts', { promptBoost: 0 }, (g) => expect(g.of('promptSent').length).toBeGreaterThan(0)],
    ['huge prompts and decisions', { promptBoost: 10, decisionBonus: 5 }, () => {}],
    ['a punt that is always wrong', { puntAccuracy: 0 }, () => {}],
    ['a punt that is always right', { puntAccuracy: 1 }, () => {}],
    ['one-character prompts', { fullPromptChars: 1, minPromptChars: 1 }, (g) => expect(g.of('promptSent').every((e) => e.quality === 1)).toBe(true)],
    ['a key that types a novel', { charsPerKey: 1000 }, () => {}],
    ['a dead keyboard', { typingMult: 0 }, (g) => expect(g.s.stats.prompts).toBe(0)],
    ['no machine at all', { localSlots: 0 }, (g) => expect(g.s.project.totalOutput).toBe(0)],
    ['a server farm', { localSlots: 12 }, (g) => expect(g.s.agents.list.length).toBe(12)],
  ]
  for (const [name, pins, check] of cases) {
    it(`survives ${name}`, () => {
      for (const realism of ['standard', 'staff'] as const) {
        const g = new Game(realism, 21, { autonomousUnlocked: true, ...pins })
        g.s.compute.accounts[0]!.cap = 5000
        playDay(g, STRESS)
        if (pins.multiAgentFalloff === 0) expect(g.s.agents.list.filter((a) => a.rate !== 0).length).toBeLessThanOrEqual(1)
        check(g)
      }
    })
  }
})

describe('a week of play', () => {
  const WEEK: Player = { decide: 'mixed', resetAt: 0.5, autonomous: true, workEvery: 45, workFor: 15 }

  function week(realism: Realism, seed: number): Game {
    const g = new Game(realism, seed, { autonomousUnlocked: true })
    g.s.compute.accounts[0]!.cap = 900
    addAccount(g.s, 'self', 'second@personal.example', 'max5')
    g.s.compute.cloudBoxes = 1
    for (let day = 0; day < 5; day++) {
      playDay(g, WEEK)
      for (const acct of g.s.compute.accounts) acct.used = 0 // the morning reset, whoever owns it
      g.act({ type: 'clock/nextDay' })
    }
    return g
  }

  for (const realism of ['vibes', 'standard', 'staff'] as const) {
    it(`stays sound for five ${realism} days of autonomy, drift and mixed decisions`, () => {
      const g = week(realism, 13)
      const s = g.s
      expect(s.clock.day).toBe(6)
      expect(s.stats.prompts + s.stats.decisionsRight).toBeGreaterThan(30)
      expect(s.stats.offRails).toBe(g.of('agentOffRails').length)
      expect(g.of('decisionMade')).toHaveLength(s.stats.decisionsRight + s.stats.decisionsWrong)
      expect(s.agents.seenCards.length).toBeLessThanOrEqual(CARDS.length)
      expect(g.of('agentStatus').some((e) => e.status === 'drifting')).toBe(true) // on staff too: after a card's run
      if (realism === 'vibes') expect(g.of('decisionMade')).toHaveLength(0)
      else expect(g.of('decisionMade').some((e) => e.punted) && g.of('decisionMade').some((e) => !e.correct)).toBe(true)
    })
  }

  it('replays a week identically from its seed', () => {
    expect(JSON.stringify(week('standard', 17).s)).toBe(JSON.stringify(week('standard', 17).s))
  })
})
