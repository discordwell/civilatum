// The home laptop's juice against the real sim: what a player does, the events the sim emits, what lights up.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../../sim/core'
import { canUse } from '../../../sim/util'
import { holdOthersStill } from '../../../sim/testkit'
import { TICK_SEC } from '../../../sim/types'
import { currentCard } from '../../../sim/systems/agents'
import { WRONG_TURNS } from '../../../content/chatter'
import type { Action, Agent, GameState, Realism } from '../../../sim/types'
import { CHAIN_IDLE_SEC, createJuice, juiceEvent, juiceFrame, notePick, noteSend, noteTyping, paneJuice } from './juice'
import type { Juice } from './juice'

class Home {
  readonly s: GameState
  readonly j: Juice = createJuice()
  now = 0

  constructor(realism: Realism = 'vibes') {
    this.s = createGame(11, realism)
    this.s.mods.skipPermissionsUnlocked = true // no permission prompt may block a scripted prompt
    this.s.mods.wrongTurnRate = 0 // the wrong turns these tests steer, they put there themselves
    holdOthersStill(this.s) // these tests never turn to the work laptop: the job must not fire them mid-scenario
    this.act({ type: 'clock/startDay' })
    this.act({ type: 'player/look', view: 'home' })
    while (!canUse(this.s, 'home')) this.tick()
    this.frame()
  }
  get a(): Agent {
    return this.s.agents.list[0]!
  }
  private pump(): void {
    for (const ev of drainOutbox(this.s)) juiceEvent(this.j, ev, this.s, this.now)
  }
  act(action: Action): void {
    dispatch(this.s, action)
    this.pump()
  }
  tick(): void {
    step(this.s, TICK_SEC)
    this.now += TICK_SEC * 1000
    this.pump()
  }
  frame(): void {
    juiceFrame(this.j, this.s, this.now)
  }
  run(sec: number): void {
    for (let t = 0; t < sec; t += TICK_SEC) {
      this.tick()
      this.frame()
    }
  }
  /** Mash a prompt of the given quality and hit Enter, the way the home screen does. */
  prompt(quality = 1): void {
    while (this.a.draft.length < quality * this.s.mods.fullPromptChars) this.act({ type: 'agents/type', agentId: this.a.id, keys: 1 })
    noteSend(this.j, this.a)
    this.act({ type: 'agents/send', agentId: this.a.id })
  }
  /** Put the working agent on a wrong turn, as its stream would show it, and steer it back with a short prompt. */
  steer(): void {
    this.a.course = { turnId: WRONG_TURNS[0]!.id, sec: 0 }
    this.prompt(0.3)
  }
}

describe('home juice against the sim', () => {
  it('bursts on a full send and pops the output it bought once a tick has run', () => {
    const h = new Home()
    h.prompt(1)
    expect(paneJuice(h.j, h.a.id, h.now).burst).toBeDefined()
    expect(paneJuice(h.j, h.a.id, h.now).pop).toBeUndefined()
    h.run(TICK_SEC)
    const pop = paneJuice(h.j, h.a.id, h.now).pop
    expect(pop?.text).toBe(`+${Math.round((h.a.rate / h.s.mods.agentBaseRate) * 100)}% output`)
  })

  it('does not burst on a short prompt', () => {
    const h = new Home()
    h.prompt(0.4)
    expect(h.a.status).toBe('working')
    expect(paneJuice(h.j, h.a.id, h.now).burst).toBeUndefined()
  })

  // (user, 2026-11-30) "if I give a prompt to my agent mid-stream, I'm going to get more bang for my buck than if I had
  // written twice as much in my initial prompt." The chain counts steers, not prompts.
  it('chains steers off a wrong turn, short ones too, not prompts that wake an idle agent or nudge one on course', () => {
    const h = new Home()
    h.prompt(1)
    expect(h.j.chain).toBe(0)
    h.run(2)
    h.prompt(1) // on course: a nudge
    expect(h.a.status).toBe('working')
    expect(h.j.chain).toBe(0)
    h.run(TICK_SEC * 15)
    h.steer()
    expect(paneJuice(h.j, h.a.id, h.now).burst).toBeDefined()
    h.run(2)
    h.steer()
    expect(h.j.chain).toBe(2)
  })

  it('pops what a steer bought once the agent has re-read its context', () => {
    const h = new Home()
    h.prompt(1)
    h.run(2)
    h.steer()
    h.run(TICK_SEC)
    expect(paneJuice(h.j, h.a.id, h.now).pop).toBeUndefined() // still re-reading
    h.run(1.2)
    expect(paneJuice(h.j, h.a.id, h.now).pop?.text).toMatch(/^\+\d+% output$/)
  })

  it('breaks the chain when you slam a working agent, or miss its wrong turn', () => {
    const slammed = new Home()
    slammed.prompt(1)
    slammed.run(1)
    slammed.steer()
    expect(slammed.j.chain).toBe(1)
    slammed.prompt(0.3) // a second message on top of the first: it is still re-reading
    expect(slammed.j.chain).toBe(0)

    const missed = new Home()
    missed.prompt(1)
    missed.run(1)
    missed.steer()
    missed.run(2)
    missed.a.course = { turnId: WRONG_TURNS[1]!.id, sec: 0 }
    missed.run(10)
    expect(missed.a.course).toBeNull()
    expect(missed.j.chain).toBe(0)
  })

  it('breaks the chain when an agent sits idle past the grace, and says what was lost', () => {
    const h = new Home()
    h.prompt(1)
    for (let i = 0; i < 3; i++) {
      h.run(1.5)
      h.steer()
    }
    expect(h.j.chain).toBe(3)
    while (h.a.status === 'working') h.run(TICK_SEC)
    expect(h.a.status).toBe('idle')
    expect(h.j.chain).toBe(3)
    h.run(CHAIN_IDLE_SEC + 0.5)
    expect(h.j.chain).toBe(0)
    expect(h.j.broke?.n).toBe(3)
  })

  it('keeps the chain while you type into an idle agent', () => {
    const h = new Home()
    h.prompt(1)
    h.run(1.5)
    h.steer()
    h.run(1.5)
    h.steer()
    while (h.a.status === 'working') h.run(TICK_SEC)
    for (let t = 0; t < CHAIN_IDLE_SEC * 2; t += 1) {
      h.run(1)
      noteTyping(h.j, h.s, h.a.id)
      h.act({ type: 'agents/type', agentId: h.a.id, keys: 1 })
    }
    expect(h.j.chain).toBe(2)
  })

  it('stamps the pane and breaks the chain when an agent goes off the rails', () => {
    const h = new Home()
    h.prompt(1)
    h.run(1.5)
    h.steer()
    h.run(1.5)
    h.steer()
    expect(h.j.chain).toBe(2)
    juiceEvent(h.j, { type: 'agentOffRails', agentId: h.a.id, contentId: 'x', title: 'Rewrote combat in Rust', severity: 2 }, h.s, h.now)
    expect(paneJuice(h.j, h.a.id, h.now).stamp?.title).toBe('Rewrote combat in Rust')
    expect(h.j.chain).toBe(0)
  })

  it('forgets everything when a new game replaces the state', () => {
    const h = new Home()
    h.prompt(1)
    h.run(1)
    h.steer()
    expect(h.j.chain).toBe(1)
    juiceFrame(h.j, createGame(12), h.now)
    expect(h.j.chain).toBe(0)
    expect(paneJuice(h.j, h.a.id, h.now).burst).toBeUndefined()
  })

  it('shows the option the agent chose when you let it decide, and chains only your own right calls', () => {
    const h = new Home('staff')
    h.s.compute.accounts[0]!.cap = 1e6 // three long rounds must not run the account out of usage
    for (let round = 0; round < 3; round++) {
      // Each prompt wakes a stopped agent, so the prompts add nothing to the chain either.
      h.prompt(1)
      for (let i = 0; i < 2000 && h.a.status === 'working'; i++) h.run(TICK_SEC)
      expect(h.a.status).toBe('deciding')
      const card = currentCard(h.a)!
      notePick(h.j, h.a.id, 'punt', card)
      h.act({ type: 'agents/punt', agentId: h.a.id })
      const r = h.j.result!
      expect(r.by).toBe('punt')
      expect(card.options.find((o) => o.id === r.picked)?.outcome).toBe(h.a.lastOutcome)
      expect(r.card.id).toBe(card.id)
      expect(card.options.find((o) => o.id === r.picked)?.correct).toBe(r.correct)
      // A card never follows a card: the run the answer started ends in a plain stop.
      for (let i = 0; i < 2000 && h.a.status === 'working'; i++) h.run(TICK_SEC)
      expect(h.a.status).toBe('idle')
    }
    expect(h.j.chain).toBe(0)
  })
})
