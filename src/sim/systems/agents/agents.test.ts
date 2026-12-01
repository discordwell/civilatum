// Drives the agents the way the game does (createGame, dispatch, step) and checks what a player could see.
import { describe, expect, it } from 'vitest'
import { TIERS } from '../../../content/tiers'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC } from '../../types'
import type { Action, Agent, AgentStatus, GameEvent, GameState, Issue, Realism } from '../../types'
import { DRIFT_LINES, ERAS, IDLE_QUESTIONS, NUDGE_LINES, OFF_RAILS, PROMPTS, REREAD_LINES, WORKING_LINES, WRONG_TURNS } from '../../../content/chatter'
import { UPGRADES } from '../../../content/upgrades'
import { addAccount, agentSlots, usagePerSec } from '../compute'
import { typingFactor } from '../economy'
import { issueDrag } from '../feed'
import { adjustSecurity } from '../job'
import { AGENT_TUNING, REALISM_RULES, agentEfficiency, agentsUrgency, canClose, currentCard, promptAhead, promptQuality } from '.'
import { takeTurn } from './lifecycle'
import { recomputeMods } from '../upgrades'
import { holdWorkStill, skipToEvening } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

// What a player at agentVisibility 0 reads on the last line the moment an agent changes status.
const LAST_LINE: Record<AgentStatus, RegExp> = {
  idle: /\?$/,
  working: /./,
  drifting: /on my own/,
  blocked: /\[y\/n\]$/,
  deciding: /Choose 1-\d, or let me decide\.$/,
  limited: /^Usage limit reached/,
  offline: /^Offline/,
}

/** A day in progress with the player at the home laptop. Every status change is checked against LAST_LINE. */
class Session {
  readonly s: GameState
  readonly events: GameEvent[] = []
  private readonly seen = new Map<string, AgentStatus>()

  constructor(realism: Realism = 'vibes', seed = 1) {
    this.s = createGame(seed, realism)
    this.s.mods.permissionRate = 0 // tests about permission prompts turn them back on
    this.s.mods.wrongTurnRate = 0 // and tests about wrong turns, wrong turns
    this.s.mods.dropInRate = 0 // the agents on their own: nobody knocks on your door
    this.act({ type: 'clock/startDay' })
    this.act({ type: 'player/look', view: 'home' })
    this.run(DESK_TO_BED + 0.1) // the walk across the room
  }
  get agent(): Agent {
    return this.s.agents.list[0]!
  }
  act(action: Action): void {
    dispatch(this.s, action)
    this.collect()
  }
  step(): void {
    step(this.s, TICK_SEC)
    this.collect()
  }
  run(sec: number): void {
    for (let t = 0; t < sec - 1e-9; t += TICK_SEC) this.step()
  }
  runUntil(done: () => boolean, maxSec = 200): void {
    for (let t = 0; t < maxSec && !done(); t += TICK_SEC) this.step()
    expect(done()).toBe(true)
  }
  type(a: Agent, keys: number): void {
    this.act({ type: 'agents/type', agentId: a.id, keys })
  }
  prompt(a: Agent = this.agent): void {
    this.type(a, 80)
    this.act({ type: 'agents/send', agentId: a.id })
  }
  spawn(): Agent {
    this.act({ type: 'agents/spawn' })
    return this.s.agents.list.at(-1)!
  }
  of<K extends GameEvent['type']>(type: K): Extract<GameEvent, { type: K }>[] {
    return this.events.filter((e): e is Extract<GameEvent, { type: K }> => e.type === type)
  }
  statuses(a: Agent = this.agent): AgentStatus[] {
    return this.of('agentStatus').filter((e) => e.agentId === a.id).map((e) => e.status)
  }
  lastLine(a: Agent = this.agent): string {
    return a.lines.at(-1)!.text
  }
  private collect(): void {
    this.events.push(...drainOutbox(this.s))
    for (const a of this.s.agents.list) {
      if (this.seen.get(a.id) === a.status) continue
      expect(this.lastLine(a), `${a.name} became ${a.status}`).toMatch(LAST_LINE[a.status])
      this.seen.set(a.id, a.status)
    }
  }
}

/** Run, punting or re-prompting as needed, until the agent stops `count` times. Returns the cards it raised. */
function collectStops(g: Session, count: number) {
  const cards = []
  let stops = 0
  g.prompt()
  while (stops < count) {
    g.runUntil(() => g.agent.status === 'idle' || g.agent.status === 'deciding')
    stops += 1
    if (g.agent.status === 'deciding') {
      cards.push(currentCard(g.agent)!)
      g.act({ type: 'agents/punt', agentId: g.agent.id })
    } else g.prompt()
  }
  return cards
}

function deciding(realism: Realism): Session {
  const g = new Session(realism)
  g.s.clock.day = REALISM_RULES[realism].firstCardDay
  g.s.mods.runLengthSec = 1
  g.prompt()
  for (let i = 0; i < 40 && g.agent.status !== 'deciding'; i++) {
    g.runUntil(() => g.agent.status === 'idle' || g.agent.status === 'deciding')
    if (g.agent.status === 'idle') g.prompt()
  }
  expect(g.agent.status).toBe('deciding')
  return g
}

function openIssue(id: string): Issue {
  return { id, contentId: id, title: 'Warrior walks on water', body: '', kind: 'real-bug', state: 'open', closingComment: '', ageSec: 0 }
}

describe('prompting', () => {
  it('types the corpus a few characters per key and sends once the draft is long enough', () => {
    const g = new Session()
    const perKey = g.s.mods.charsPerKey * g.s.mods.typingMult * typingFactor(g.s)
    g.type(g.agent, 4)
    expect(Math.abs(g.agent.draft.length - 4 * perKey)).toBeLessThanOrEqual(1)
    expect(g.agent.draftGoal.startsWith(g.agent.draft)).toBe(true)

    g.act({ type: 'agents/send', agentId: g.agent.id })
    expect(g.agent.status).toBe('idle')
    expect(g.of('promptSent')).toHaveLength(0)

    g.type(g.agent, 6)
    const sent = g.agent.draft
    const chars = sent.length
    expect(chars).toBeGreaterThanOrEqual(g.s.mods.minPromptChars)
    g.act({ type: 'agents/send', agentId: g.agent.id })
    const quality = promptQuality(g.s, chars)
    expect(g.agent.status).toBe('working')
    expect(g.agent.momentum).toBeCloseTo(g.s.mods.promptBoost * (0.4 + 0.6 * quality))
    expect(g.agent.runLeft).toBe(g.s.mods.runLengthSec)
    expect(g.of('promptSent')[0]?.quality).toBeCloseTo(quality)
    expect(g.agent.lines).toContainEqual({ text: `> ${sent}`, tone: 'user' })
    expect(g.agent.draft).toBe('')
  })

  it('caps quality at a full prompt, and stops typing once the draft is full and the sentence is done', () => {
    const g = new Session()
    g.type(g.agent, 500)
    expect(g.agent.draft.length).toBeGreaterThanOrEqual(g.s.mods.fullPromptChars)
    expect(g.agent.draft).toBe(g.agent.draftGoal)
    g.act({ type: 'agents/send', agentId: g.agent.id })
    expect(g.agent.momentum).toBeCloseTo(g.s.mods.promptBoost)
  })

  it('types slower when you are hangry', () => {
    const fed = new Session()
    fed.s.economy.hunger = 100
    fed.type(fed.agent, 10)
    const hangry = new Session()
    hangry.s.economy.hunger = 5
    hangry.type(hangry.agent, 10)
    expect(hangry.agent.draft.length).toBeLessThan(fed.agent.draft.length)
    const expected = 10 * hangry.s.mods.charsPerKey * hangry.s.mods.typingMult * typingFactor(hangry.s)
    expect(Math.abs(hangry.agent.draft.length - expected)).toBeLessThanOrEqual(1)
  })

  // (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing."
  it('types exactly the characters type mode sends, into the text promptAhead showed, with no dice', () => {
    const g = new Session()
    g.s.economy.hunger = 5 // hangry changes what a mashed key types, never a typed character
    const ahead = promptAhead(g.s, g.agent)
    expect(ahead.length).toBeGreaterThanOrEqual(g.s.mods.fullPromptChars)
    const dice = g.s.rng
    for (let i = 0; i < ahead.length + 20; i++) g.act({ type: 'agents/typeText', agentId: g.agent.id, chars: 1 })
    expect(g.s.rng).toBe(dice)
    expect(g.agent.draft).toBe(ahead) // every prompt it appended on the way is the one promptAhead promised
    expect(promptAhead(g.s, g.agent)).toBe('')

    g.act({ type: 'agents/send', agentId: g.agent.id })
    const next = promptAhead(g.s, g.agent)
    g.act({ type: 'agents/typeText', agentId: g.agent.id, chars: 7 })
    expect(g.agent.draft).toBe(next.slice(0, 7))
    expect(promptAhead(g.s, g.agent)).toBe(next.slice(7))
  })

  it('only reaches the agents from the home laptop', () => {
    const g = new Session()
    g.act({ type: 'player/look', view: 'work' })
    g.run(0.5)
    g.type(g.agent, 30)
    g.act({ type: 'agents/spawn' })
    expect(g.agent.draft).toBe('')
    expect(g.s.agents.list).toHaveLength(1)
  })
})

describe('runs and momentum', () => {
  it('falls linearly from its start to momentumEndShare of it over the run, and the output becomes progress', () => {
    const g = new Session()
    g.prompt()
    const m0 = g.agent.momentum
    const total = g.agent.runTotal
    g.run(total / 2)
    const end = AGENT_TUNING.momentumEndShare
    expect(g.agent.momentum).toBeCloseTo(m0 * (1 - (1 - end) * 0.5), 1)
    g.runUntil(() => g.agent.runLeft <= TICK_SEC * 1.5)
    expect(g.agent.momentum).toBeCloseTo(m0 * end, 1)
    expect(g.s.project.totalOutput).toBeGreaterThan(0)
    expect(g.agent.totalOutput).toBeGreaterThan(0)
  })

  it('stops a normal agent at the end of its run with a question on the last line', () => {
    const g = new Session()
    g.prompt()
    g.runUntil(() => g.agent.status === 'idle')
    expect(IDLE_QUESTIONS).toContain(g.lastLine())
    expect(g.statuses()).toEqual(['working', 'idle'])
    g.step()
    expect(g.agent.rate).toBe(0)
  })

  // (user, 2026-11-30) "for multiple agents working on the same task--there's a penalty, but you can mitigate it"
  it('makes the second agent on a target worth falloff and the third falloff squared, in list order', () => {
    const g = new Session()
    g.s.compute.cloudBoxes = 1
    g.s.project.slop = 50 // something to refactor
    const a = g.agent
    const b = g.spawn()
    const c = g.spawn()
    expect(g.s.agents.list).toHaveLength(3)
    for (const x of [a, b, c]) g.prompt(x)
    g.run(AGENT_TUNING.coldReadSec + TICK_SEC) // the new panes read the codebase first
    const f = g.s.mods.multiAgentFalloff
    expect(b.rate / a.rate).toBeCloseTo(f, 6)
    expect(c.rate / a.rate).toBeCloseTo(f * f, 6)

    // On another target, the third is the only one there and works at full efficiency.
    g.act({ type: 'agents/setTarget', agentId: c.id, target: { kind: 'refactor' } })
    g.step()
    expect(c.rate / a.rate).toBeCloseTo(1, 6)
    expect(b.rate / a.rate).toBeCloseTo(f, 6)

    // With the first agent stopped, the second is the first on the game and works at full efficiency.
    g.act({ type: 'agents/kill', agentId: a.id })
    g.step()
    expect(c.rate / b.rate).toBeCloseTo(1, 6)
  })

  it('lets the orchestrator split the work for every agent on a target, steered or long-running alike', () => {
    const g = new Session()
    g.s.compute.cloudBoxes = 1
    g.s.compute.accounts[0]!.cap = 1e9
    g.s.upgrades.owned = ['long-running', 'git-worktrees', 'orchestrator']
    recomputeMods(g.s)
    g.s.mods.permissionRate = 0
    g.s.mods.wrongTurnRate = 0
    expect(g.s.mods.multiAgentFalloff).toBeCloseTo(0.9)
    const a = g.agent
    const b = g.spawn()
    const c = g.spawn()
    for (const x of [a, b, c]) g.prompt(x)
    g.act({ type: 'agents/setAutonomous', agentId: c.id, on: true })
    g.run(AGENT_TUNING.coldReadSec + TICK_SEC)
    const f = g.s.mods.multiAgentFalloff
    expect(b.rate / a.rate).toBeCloseTo(f, 6)
    expect(c.rate / a.rate).toBeCloseTo(f ** 2, 6) // third on the game: long-running keeps no more than steered
  })

  // Regression (checker, round 3): the orchestrator and the swarm raised the same-target share of long-running agents
  // only, to 0.95 against 0.7, so with two agents or more on one target a workflow made more per token than the same
  // agents steered. (user, 2026-11-30) "When you get workflows, those are less efficient per token."
  it('never lets a workflow make more per token than the same agents steered, however many share a target', () => {
    const LATE = ['long-running', 'git-worktrees', 'orchestrator', 'prompt-caching', 'agent-swarm']
    const fleetEff = (n: number, workflow: boolean): number => {
      const g = new Session()
      g.s.upgrades.owned = [...LATE]
      recomputeMods(g.s)
      g.s.mods.permissionRate = 0
      g.s.mods.wrongTurnRate = 0
      g.s.compute.cloudBoxes = 4
      g.s.compute.accounts[0]!.cap = 1e9
      for (let i = 1; i < n; i++) g.spawn()
      for (const a of g.s.agents.list) {
        if (workflow) g.act({ type: 'agents/setAutonomous', agentId: a.id, on: true })
        g.prompt(a)
      }
      for (let t = 0; t < 120; t += TICK_SEC) {
        for (const a of g.s.agents.list) if (a.status === 'idle') g.prompt(a) // steered: a full prompt at every stop
        g.step()
      }
      if (workflow) expect(g.s.agents.list.every((a) => a.lines.some((l) => l.text.startsWith('Orchestrator: next ticket.')))).toBe(true)
      return g.s.agents.effOut / g.s.agents.effUse
    }
    for (const n of [1, 2, 4]) expect(fleetEff(n, true), `${n} agents`).toBeLessThan(fleetEff(n, false))
  })

  it('pays the same-target penalty in efficiency, which git worktrees and the orchestrator soften', () => {
    const fleetEff = (owned: string[]) => {
      const g = new Session()
      g.s.compute.cloudBoxes = 1
      g.s.compute.accounts[0]!.cap = 1e9
      g.s.upgrades.owned = owned
      recomputeMods(g.s)
      g.s.mods.permissionRate = 0
      g.s.mods.wrongTurnRate = 0
      g.spawn()
      g.spawn()
      for (const x of g.s.agents.list) g.prompt(x)
      g.run(AGENT_TUNING.coldReadSec) // the new panes read the codebase first
      g.s.agents.effOut = 0
      g.s.agents.effUse = 0
      g.run(5)
      return g.s.agents.effOut / g.s.agents.effUse
    }
    const alone = (() => {
      const g = new Session()
      g.prompt()
      g.run(5)
      return g.s.agents.effOut / g.s.agents.effUse
    })()
    const three = fleetEff([])
    const mitigated = fleetEff(['git-worktrees'])
    expect(three).toBeLessThan(alone * 0.7)
    expect(mitigated).toBeGreaterThan(three * 1.1)
    expect(mitigated).toBeLessThan(alone)
  })

  it('loses output to open GitHub issues', () => {
    const clean = new Session()
    const distracted = new Session()
    clean.s.feed.issues = []
    distracted.s.feed.issues = [openIssue('i1'), openIssue('i2'), openIssue('i3')]
    for (const g of [clean, distracted]) {
      g.prompt()
      g.step()
    }
    expect(distracted.agent.rate / clean.agent.rate).toBeCloseTo(1 - issueDrag(distracted.s), 6)
    expect(issueDrag(distracted.s)).toBeGreaterThan(0)
  })
})

// (user, 2026-11-30) "If you're slamming more prompts into the agent, it doesn't always help. I would like it to be more
// like real-life programming. ... if I give a prompt to my agent mid-stream, I'm going to get more bang for my buck than
// if I had written twice as much in my initial prompt."
describe('prompting like real programming', () => {
  /** A fresh session with a prompt of exactly `chars` corpus characters sent. */
  function sent(chars: number, seed = 1): Session {
    const g = new Session('vibes', seed)
    g.s.compute.accounts[0]!.cap = 1e9
    g.agent.draft = PROMPTS.join(' ').slice(0, chars)
    g.act({ type: 'agents/send', agentId: g.agent.id })
    expect(g.agent.status).toBe('working')
    return g
  }
  /** Send a short message of `chars` characters to a working agent. */
  function message(g: Session, chars = 24): void {
    g.agent.draft = PROMPTS.join(' ').slice(0, chars)
    g.act({ type: 'agents/send', agentId: g.agent.id })
  }
  const outputOfRun = (g: Session): number => {
    g.runUntil(() => g.agent.status === 'idle')
    return g.agent.totalOutput
  }

  it('gives diminishing returns on prompt length: writing twice as much buys little', () => {
    const momentum = (chars: number) => sent(chars).agent.momentum
    expect(momentum(45) / momentum(24)).toBeGreaterThan(momentum(90) / momentum(45)) // each doubling buys less
    expect(momentum(90) / momentum(45)).toBeLessThan(1.15) // twice as long, under 15% better
    expect(momentum(500)).toBeCloseTo(momentum(90)) // past a full prompt, nothing
  })

  it('takes a wrong turn at most once a run, says so in the stream, and lands it when nobody steers', () => {
    const g = sent(90)
    g.s.mods.wrongTurnRate = 1000
    g.step()
    const course = g.agent.course!
    const def = WRONG_TURNS.find((w) => w.id === course.turnId)!
    expect(g.agent.lines.at(-1)).toEqual({ text: def.turn, tone: 'warn' })
    expect(g.of('wrongTurn').map((e) => e.stage)).toEqual(['taken'])
    g.step()
    expect(g.agent.rate / g.agent.momentum).toBeCloseTo(AGENT_TUNING.offCourseShare, 2)
    g.run(AGENT_TUNING.turnLandSec - 1)
    expect(g.agent.lines.filter((l) => def.follow.includes(l.text)).every((l) => l.tone === 'warn')).toBe(true)
    expect(g.agent.lines.some((l) => def.follow.includes(l.text))).toBe(true)
    const momentum = g.agent.momentum
    const used = g.s.compute.accounts[0]!.used
    const slop = g.s.project.slop
    g.run(1.1)
    expect(g.agent.course).toBeNull()
    expect(g.agent.lines.some((l) => l.text === def.landed && l.tone === 'bad')).toBe(true)
    expect(g.agent.momentum).toBeLessThan(momentum * (AGENT_TUNING.turnLandMomentum + 0.01))
    expect(g.s.compute.accounts[0]!.used - used).toBeGreaterThan(AGENT_TUNING.turnLandUsageSec)
    expect(g.s.project.slop - slop).toBe(def.effect === 'slop' ? AGENT_TUNING.turnLandSlop : 0)
    expect(g.of('wrongTurn').map((e) => e.stage)).toEqual(['taken', 'landed'])
    g.run(5)
    expect(g.of('wrongTurn')).toHaveLength(2) // one a run
  })

  // (Recheck of round 3) A big codebase has more wrong ways to go: from Closed Beta, as usage goes 5x, wrong turns come
  // twice as often, so nobody watches every stream and the orchestrator's catch is worth its usage.
  it('takes wrong turns more often in the tiers where the codebase is big (TierDef.turnMult)', () => {
    /** Share of 1 s runs that took a wrong turn, over a whole day at the home laptop on each of four seeds. */
    const share = (tier: number) => {
      let runs = 0
      let turns = 0
      for (const seed of [1, 2, 3, 4]) {
        const g = new Session('vibes', seed)
        g.s.project.tier = tier
        g.s.mods.wrongTurnRate = 3 // often enough to count in a day; the tiers keep their ratio
        g.s.mods.runLengthSec = 1
        g.s.compute.accounts[0]!.cap = 1e9
        while (g.s.clock.phase === 'day') {
          if (g.agent.status === 'idle') g.prompt()
          g.step()
        }
        runs += g.of('promptSent').length
        turns += g.of('wrongTurn').filter((e) => e.stage === 'taken').length
      }
      return turns / runs
    }
    const big = TIERS.findIndex((t) => t.turnMult > 1)
    expect(big).toBe(TIERS.findIndex((t) => t.usageMult > 1)) // the same tier: a big codebase is both
    const k = TIERS[big]!.turnMult
    const r = AGENT_TUNING.turnPerSec * 3
    const want = (1 - Math.exp(-r * k)) / (1 - Math.exp(-r)) // per run of 1 s, at most one turn a run
    const ratio = share(big) / share(big - 1)
    expect(ratio).toBeGreaterThan(want * 0.8)
    expect(ratio).toBeLessThan(want * 1.2)
  })

  it('pays a short steer at a wrong turn more than a first prompt twice as long', () => {
    const short = sent(45)
    const long = sent(90)
    for (const g of [short, long]) {
      g.run(6)
      takeTurn(g.s, g.agent)
      g.run(1.5) // the time it takes to see it and type
    }
    message(short, 24)
    expect(short.of('promptSent').at(-1)?.kind).toBe('steer')
    expect(short.agent.lines.some((l) => l.tone === 'good' && WRONG_TURNS.some((w) => w.steered === l.text))).toBe(true)
    const steered = outputOfRun(short)
    const wordy = outputOfRun(long)
    expect(steered).toBeGreaterThan(wordy * 1.25)
    expect(agentEfficiency(short.agent)!).toBeGreaterThan(agentEfficiency(long.agent)!)
  })

  it('gains little from a message to an agent on course', () => {
    const left = sent(90)
    const nudged = sent(90)
    nudged.run(6)
    message(nudged, 24)
    expect(nudged.of('promptSent').at(-1)?.kind).toBe('nudge')
    expect(nudged.agent.runLeft).toBeLessThan(nudged.s.mods.runLengthSec - 5) // the run goes on: no restart
    const gain = outputOfRun(nudged) / outputOfRun(left)
    expect(gain).toBeGreaterThan(0.98)
    expect(gain).toBeLessThan(1.06)
  })

  // Regression (rules play-test, round 3): every message steered an agent off course, and a message every 10 s had faded
  // by the next, so a short prompt on a 10 s timer, sent without reading the stream, caught 80% of wrong turns for a
  // nudge's price: 70% of what reading and steering 3 s after a turn gained over sending one prompt and waiting.
  it('pays reading the stream more than prompting blind on a timer, at any rhythm', () => {
    type Hands = (a: Agent, sinceMessage: number) => boolean
    /** Output per usage of one agent over a whole day at `tier`: a full prompt at every stop, and a message when `hands` say. */
    const efficiency = (tier: number, hands: Hands): number => {
      let out = 0
      let use = 0
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const g = new Session('vibes', seed)
        g.s.mods.wrongTurnRate = 1
        g.s.project.tier = tier
        g.s.compute.accounts[0]!.cap = 1e9
        let last = -Infinity
        while (g.s.clock.phase === 'day') {
          const a = g.agent
          if (a.status === 'idle') {
            a.draft = PROMPTS.join(' ').slice(0, 90)
            g.act({ type: 'agents/send', agentId: a.id })
          } else if (a.status === 'working' && hands(a, g.s.clock.elapsedSec - last)) {
            last = g.s.clock.elapsedSec
            message(g, 24)
          }
          g.step()
        }
        out += g.agent.totalOutput
        use += g.s.agents.usedToday
      }
      return out / use
    }
    const reader = (react: number): Hands => (a) => a.course !== null && a.course.sec >= react
    const blind = (every: number): Hands => (_, since) => since >= every
    for (const tier of [0, 4]) {
      const waits = efficiency(tier, () => false)
      const reads = efficiency(tier, reader(3))
      expect(reads).toBeGreaterThan(waits * 1.2)
      for (const every of [5, 8, 10, 12, 15, 20, 25, 30]) {
        const gain = (efficiency(tier, blind(every)) - waits) / (reads - waits)
        expect(gain, `tier ${tier}, a message every ${every} s`).toBeLessThan(0.5)
      }
    }
  })

  it('makes slamming cost: every message on top of the last re-reads longer and gains nothing', () => {
    const left = sent(90)
    const slammed = sent(90)
    const used0 = slammed.s.compute.accounts[0]!.used
    while (slammed.agent.status === 'working') {
      message(slammed, 24)
      slammed.run(1)
    }
    expect(slammed.of('promptSent').filter((e) => e.kind === 'slam').length).toBeGreaterThan(10)
    expect(slammed.agent.lines.some((l) => l.tone === 'dim' && /re-read|reading|top|context/i.test(l.text))).toBe(true)
    // Regression (checker, round 3): a slam ended on an acknowledgement ("Sure. Adding it to the list."), so at
    // visibility 0 it read as accepted. Its last line is the re-read it costs.
    const after = sent(90)
    after.run(2)
    message(after, 24)
    message(after, 24)
    expect(after.of('promptSent').at(-1)?.kind).toBe('slam')
    expect(REREAD_LINES).toContain(after.lastLine())
    expect(NUDGE_LINES).not.toContain(after.lastLine())
    expect(slammed.agent.totalOutput).toBeLessThan(outputOfRun(left) * 0.4)
    expect(slammed.s.compute.accounts[0]!.used - used0).toBeGreaterThan(left.s.mods.runLengthSec * 0.9) // the usage burned all the same
  })

  // Regression (checker, round 3): a message no longer restarted a run, but closing the pane and opening a fresh agent
  // did, at full momentum: killing and reopening every 10 s made 13% more than reading the stream and steering.
  it('makes a new pane read the codebase first, so closing a working pane and opening a fresh one never pays', () => {
    const g = new Session()
    g.s.compute.accounts[0]!.cap = 1e9
    const b = g.spawn()
    expect(b.lines.at(-1)!.text).toMatch(/^New session/)
    g.prompt(b)
    expect(g.lastLine(b)).toMatch(/reading the codebase/)
    const used = g.s.compute.accounts[0]!.used
    g.run(AGENT_TUNING.coldReadSec - TICK_SEC)
    expect(b.totalOutput).toBe(0) // it reads, and makes nothing
    expect(g.s.compute.accounts[0]!.used - used).toBeGreaterThan(AGENT_TUNING.coldReadSec * 0.9) // the usage burns
    g.run(2 * TICK_SEC)
    expect(b.rate).toBeGreaterThan(0)
    g.runUntil(() => b.status === 'idle')
    g.prompt(b)
    expect(b.rereadLeft).toBe(0) // once a session has read it, it knows the codebase
    expect(g.agent.lines.some((l) => /reading the codebase/.test(l.text))).toBe(false) // the pane you left last night knows it too

    /** Output of one agent over 300 s: full prompts at every stop, and with `every`, closed and reopened that often. */
    const output = (every: number | null, runMult = 1): number => {
      const h = new Session()
      h.s.mods.runLengthSec *= runMult
      h.s.compute.accounts[0]!.cap = 1e9
      let made = 0
      let born = 0
      for (let t = 0; t < 300; t += TICK_SEC) {
        const a = h.agent
        if (every !== null && a.status === 'working' && t - born >= every) {
          made += a.totalOutput
          h.act({ type: 'agents/kill', agentId: a.id })
          h.spawn()
          born = t
        }
        if (h.agent.status === 'idle') h.prompt(h.agent)
        h.step()
      }
      return made + h.agent.totalOutput
    }
    for (const runMult of [1, 1.4]) {
      const letRun = output(null, runMult)
      for (const every of [4, 6, 10, 15, 20]) expect(output(every, runMult), `every ${every} s, runs x${runMult}`).toBeLessThan(letRun)
    }
  })

  it('starts a fresh run, not a message, when the agent has stopped', () => {
    const g = sent(90)
    g.runUntil(() => g.agent.status === 'idle')
    message(g, 60)
    expect(g.of('promptSent').at(-1)?.kind).toBe('start')
    expect(g.agent.runLeft).toBe(g.s.mods.runLengthSec)
    expect(g.agent.interrupts).toBe(0)
  })
})

describe('decision cards', () => {
  it('never raises a card in vibes mode', () => {
    const g = new Session('vibes')
    g.s.mods.runLengthSec = 1
    const cards = collectStops(g, 15)
    expect(cards).toHaveLength(0)
    expect(g.statuses()).not.toContain('deciding')
  })

  it('raises a card at about 30% of stops in standard mode, difficulty 1-2 only', () => {
    const g = new Session('standard')
    g.s.clock.day = 2
    g.s.mods.runLengthSec = 1
    holdWorkStill(g.s) // the agents' own dice: no mail, so no phish for anyone to click and no hackers let in
    const cards = collectStops(g, 80)
    expect(cards.length / 80).toBeGreaterThan(0.15)
    expect(cards.length / 80).toBeLessThan(0.45)
    for (const c of cards) expect(c.difficulty).toBeLessThanOrEqual(2)
  })

  // (user, 2026-11-28) "Having words at the beginning makes it hard": a card is paragraphs to read, so Standard,
  // the default mode, holds them until day 2. Staff still asks on day 1.
  it('raises no card on Standard\'s first day, and cards from day 2; Staff asks from day 1', () => {
    const first = new Session('standard')
    first.s.mods.runLengthSec = 1
    expect(collectStops(first, 30)).toHaveLength(0)
    first.s.clock.day = 2
    expect(collectStops(first, 30).length).toBeGreaterThan(0)

    const staff = new Session('staff')
    staff.s.mods.runLengthSec = 1
    expect(collectStops(staff, 2)).toHaveLength(1)
    expect(REALISM_RULES.vibes.cardChance).toBe(0)
  })

  it('raises a card at every stop a prompt led to in staff mode, of any difficulty, fresh and at or below the tier', () => {
    const g = new Session('staff')
    g.s.mods.runLengthSec = 1
    const cards = collectStops(g, 32)
    expect(cards).toHaveLength(16) // every other stop: a card's own run ends in a plain stop
    expect(new Set(cards.map((c) => c.id)).size).toBe(16)
    expect(cards.every((c) => c.tier === 0)).toBe(true)
    expect(cards.some((c) => c.difficulty === 3)).toBe(true)

    g.s.project.tier = 2
    const later = collectStops(g, 10)
    expect(later.every((c) => c.tier <= 2)).toBe(true)
  })

  it('never follows a card with a card, so a run of right calls still needs your prompts (balance rule)', () => {
    const g = new Session('staff')
    g.s.mods.runLengthSec = 1
    const stops: AgentStatus[] = []
    g.prompt()
    for (let i = 0; i < 12; i++) {
      g.runUntil(() => g.agent.status === 'idle' || g.agent.status === 'deciding')
      stops.push(g.agent.status)
      if (g.agent.status === 'deciding') {
        const right = currentCard(g.agent)!.options.find((o) => o.correct)!
        g.act({ type: 'agents/decide', agentId: g.agent.id, optionId: right.id })
      } else g.prompt()
    }
    expect(stops).toEqual(Array.from({ length: 12 }, (_, i) => (i % 2 === 0 ? 'deciding' : 'idle')))
    expect(g.s.stats.prompts).toBe(1 + 6)
  })

  it('rewards a correct call with no typing and a longer, stronger run', () => {
    const g = deciding('staff')
    const m = g.s.mods
    const card = currentCard(g.agent)!
    expect(g.agent.lines.some((l) => l.text === `  1. ${card.options[0]!.text}`)).toBe(true)
    const right = card.options.find((o) => o.correct)!
    g.act({ type: 'agents/decide', agentId: g.agent.id, optionId: right.id })
    expect(g.agent.status).toBe('working')
    const bonus = 1 + m.decisionBonus + REALISM_RULES.staff.rightBonus // staff pays more for a right call
    expect(REALISM_RULES.staff.rightBonus).toBeGreaterThan(0)
    expect(g.agent.momentum).toBeCloseTo(m.promptBoost * bonus)
    expect(g.agent.runTotal).toBeCloseTo(m.runLengthSec * bonus)
    expect(g.agent.lastOutcome).toBe(right.outcome)
    expect(g.agent.lines.some((l) => l.text === right.outcome && l.tone === 'good')).toBe(true)
    expect(g.s.stats.decisionsRight).toBe(1)
    expect(g.of('decisionMade')).toEqual([{ type: 'decisionMade', agentId: g.agent.id, cardId: card.id, correct: true, punted: false }])
  })

  it('charges slop for a wrong call, more on staff, then runs half as long at momentum 0.4', () => {
    const slop: Record<string, number> = {}
    for (const realism of ['standard', 'staff'] as const) {
      const g = deciding(realism)
      const card = currentCard(g.agent)!
      const wrong = card.options.find((o) => !o.correct)!
      const before = g.s.project.slop
      g.act({ type: 'agents/decide', agentId: g.agent.id, optionId: wrong.id })
      slop[realism] = g.s.project.slop - before
      expect(slop[realism]).toBeCloseTo(REALISM_RULES[realism].wrongSlop)
      expect(g.agent.status).toBe('working')
      expect(g.agent.runTotal).toBeCloseTo(g.s.mods.runLengthSec * 0.5)
      expect(g.agent.momentum).toBeCloseTo(0.4)
      expect(g.agent.lines.some((l) => l.text === wrong.outcome && l.tone === 'bad')).toBe(true)
      expect(g.s.stats.decisionsWrong).toBe(1)
    }
    expect(slop.staff).toBeGreaterThan(slop.standard!)
  })

  it('lets the agent decide, right with probability puntAccuracy', () => {
    for (const accuracy of [1, 0]) {
      const g = deciding('staff')
      g.s.mods.puntAccuracy = accuracy
      g.act({ type: 'agents/punt', agentId: g.agent.id })
      expect(g.of('decisionMade')[0]).toMatchObject({ correct: accuracy === 1, punted: true })
      expect(g.agent.status).toBe('working')
    }
  })

  it('will not take a typed prompt while a decision is waiting', () => {
    const g = deciding('staff')
    g.type(g.agent, 40)
    g.act({ type: 'agents/send', agentId: g.agent.id })
    expect(g.agent.status).toBe('deciding')
    expect(g.of('promptSent')).toHaveLength(1)
  })
})

describe('long-running mode', () => {
  function drifting(realism: Realism = 'vibes'): Session {
    const g = new Session(realism)
    g.s.mods.autonomousUnlocked = true
    g.s.mods.offRailsRate = 0
    g.s.mods.runLengthSec = 2
    g.s.compute.accounts[0]!.cap = 1e9
    g.act({ type: 'agents/setAutonomous', agentId: g.agent.id, on: true })
    g.prompt()
    return g
  }

  it('needs research first', () => {
    const g = new Session()
    g.act({ type: 'agents/setAutonomous', agentId: g.agent.id, on: true })
    expect(g.agent.autonomous).toBe(false)
  })

  // (user, 2026-11-30) "When you get workflows, those are less efficient per token."
  it('burns more usage for the same output, which prompt caching and swarm orchestration soften', () => {
    const run = (autonomous: boolean, owned: string[] = []) => {
      const g = new Session()
      g.s.upgrades.owned = ['long-running', ...owned]
      recomputeMods(g.s)
      g.s.mods.permissionRate = 0
      g.s.mods.wrongTurnRate = 0
      g.s.compute.accounts[0]!.cap = 1e9
      if (autonomous) g.act({ type: 'agents/setAutonomous', agentId: g.agent.id, on: true })
      g.prompt()
      g.run(5)
      return { used: g.s.compute.accounts[0]!.used, eff: g.s.agents.effOut / g.s.agents.effUse }
    }
    const steered = run(false)
    const workflow = run(true)
    expect(workflow.used / steered.used).toBeCloseTo(1.4, 1)
    expect(workflow.eff).toBeLessThan(steered.eff * 0.75)
    expect(run(true, ['prompt-caching']).used / steered.used).toBeCloseTo(1.2, 1)
    expect(run(true, ['prompt-caching', 'git-worktrees', 'orchestrator', 'agent-swarm']).used / steered.used).toBeCloseTo(1.1, 1)
  })

  // Regression (checker, round 3): the 1.4x was charged per tick while long-running mode was on, and the orchestrator's
  // ticket paid out at the run's end, so turning the mode on for the last tick and off once the ticket started got
  // every ticket at a steered agent's usage: a workflow with no cost.
  it('burns the workflow usage for a whole ticket, even with long-running mode turned off on it', () => {
    const play = (toggle: boolean) => {
      const g = new Session()
      g.s.upgrades.owned = ['long-running', 'git-worktrees', 'orchestrator']
      recomputeMods(g.s)
      g.s.mods.permissionRate = 0
      g.s.mods.wrongTurnRate = 0
      g.s.compute.accounts[0]!.cap = 1e9
      const a = g.agent
      g.prompt()
      const used0 = g.s.compute.accounts[0]!.used
      let tickets = 0
      for (let t = 0; t < 200; t += TICK_SEC) {
        if (toggle && a.status === 'working') {
          const ticket = a.runFrom === 'ticket'
          if (!ticket && !a.autonomous && a.runLeft <= TICK_SEC * 1.5) g.act({ type: 'agents/setAutonomous', agentId: a.id, on: true })
          if (ticket && a.autonomous) {
            tickets += 1
            g.act({ type: 'agents/setAutonomous', agentId: a.id, on: false })
            expect(g.lastLine()).toMatch(/after this ticket/)
            const before = g.s.compute.accounts[0]!.used
            g.step()
            expect((g.s.compute.accounts[0]!.used - before) / TICK_SEC).toBeCloseTo(g.s.mods.workflowUsageMult * usagePerSec(g.s), 6)
          }
        }
        if (a.status === 'idle') g.prompt()
        g.step()
      }
      return { out: a.totalOutput, used: g.s.compute.accounts[0]!.used - used0, tickets }
    }
    const typed = play(false)
    const toggled = play(true)
    expect(toggled.tickets).toBeGreaterThan(3)
    // Every other run is the orchestrator's ticket at the workflow's usage: per token, worse than typing every prompt.
    expect(toggled.out / toggled.used).toBeLessThan((typed.out / typed.used) * 0.92)
  })

  it('gets its next task from the orchestrator instead of drifting', () => {
    const g = drifting()
    g.s.mods.orchestrated = true
    g.run(5) // more than two runs of 2 s
    expect(g.agent.status).toBe('working')
    expect(g.statuses()).toEqual(['working'])
    expect(g.agent.momentumStart).toBeCloseTo(g.s.mods.promptBoost * AGENT_TUNING.ticketShare)
    expect(g.agent.lines.some((l) => l.text.startsWith('Orchestrator: next ticket.'))).toBe(true)
    expect(g.s.stats.prompts).toBe(1) // yours only

    // A wrong turn of an agent it runs, the orchestrator catches: later than you would, before it lands.
    g.agent.runLeft = 10 // a long ticket
    takeTurn(g.s, g.agent)
    g.run(AGENT_TUNING.orchestratorCatchSec + 0.2)
    expect(g.agent.course).toBeNull()
    expect(g.of('wrongTurn').map((e) => e.stage)).toEqual(['taken', 'caught'])

    // One already drifting when the orchestrator lands gets a ticket too.
    const late = drifting()
    late.runUntil(() => late.agent.status === 'drifting')
    late.s.mods.orchestrated = true
    late.step()
    expect(late.agent.status).toBe('working')
  })

  // Regression (checker, round 3 recheck): long-running mode turned on for an agent that had stopped said "I will not
  // stop to ask", and the pane went on waiting on you with the orchestrator in, until you prompted it.
  it('turned on for a stopped agent, does what its line says: the orchestrator hands it a ticket, or it asks for a task', () => {
    const g = new Session()
    g.s.mods.autonomousUnlocked = true
    g.act({ type: 'agents/setAutonomous', agentId: g.agent.id, on: true })
    expect(g.agent.status).toBe('idle')
    expect(g.agent.lines.at(-2)?.text).toBe('Long-running mode on. Give me a task and I will not stop to ask.')
    expect(IDLE_QUESTIONS).toContain(g.lastLine()) // still waiting on you, and saying so

    const o = new Session()
    o.s.upgrades.owned = ['long-running', 'git-worktrees', 'orchestrator']
    recomputeMods(o.s)
    o.act({ type: 'agents/setAutonomous', agentId: o.agent.id, on: true })
    expect(o.agent.status).toBe('working')
    expect(o.agent.runFrom).toBe('ticket')
    expect(o.lastLine()).toMatch(/^Orchestrator: next ticket\./)
    expect(o.s.stats.prompts).toBe(0)
    // A pane you just opened reads the codebase first, ticket or prompt: closing and reopening never skips the read.
    const fresh = o.spawn()
    o.act({ type: 'agents/setAutonomous', agentId: fresh.id, on: true })
    expect(fresh.status).toBe('working')
    expect(fresh.rereadLeft).toBe(AGENT_TUNING.coldReadSec)
    expect(o.lastLine(fresh)).toMatch(/reading the codebase/)
  })

  it('keeps going past the run, falls through zero to the floor, and turns its output into slop', () => {
    const g = drifting()
    g.runUntil(() => g.agent.status === 'drifting')
    expect(g.statuses()).toEqual(['working', 'drifting'])
    const m1 = g.agent.momentum
    g.run(1)
    expect(m1 - g.agent.momentum).toBeCloseTo(0.03 * g.s.mods.driftRate, 2)

    g.runUntil(() => g.agent.momentum < 0)
    const slop = g.s.project.slop
    g.run(2)
    expect(g.agent.drift).toBeGreaterThan(0)
    expect(g.agent.rate).toBeLessThan(0)
    expect(g.s.project.slop).toBeGreaterThan(slop)

    g.runUntil(() => g.agent.momentum === g.s.mods.driftFloor)
    g.run(3)
    expect(g.agent.momentum).toBe(g.s.mods.driftFloor)
    expect(g.agent.drift).toBe(1)
    const driftLines = new Set([...DRIFT_LINES.mild, ...DRIFT_LINES.medium, ...DRIFT_LINES.severe])
    expect(driftLines.has(g.lastLine())).toBe(true)
  })

  it('goes back to idle on git reset --hard, and stops on its own when long-running mode is turned off', () => {
    const g = drifting()
    g.runUntil(() => g.agent.status === 'drifting')
    g.act({ type: 'agents/reset', agentId: g.agent.id })
    expect(g.agent.status).toBe('idle')
    expect(g.agent.momentum).toBe(0)
    const slop = g.s.project.slop
    g.run(5)
    expect(g.s.project.slop).toBe(slop)

    g.prompt()
    g.runUntil(() => g.agent.status === 'drifting')
    g.act({ type: 'agents/setAutonomous', agentId: g.agent.id, on: false })
    expect(g.agent.status).toBe('idle')
  })

  it('ignores git reset --hard on an agent that is not drifting', () => {
    const g = new Session()
    g.prompt()
    g.act({ type: 'agents/reset', agentId: g.agent.id })
    expect(g.agent.status).toBe('working')
  })

  it('punts its own decision cards silently instead of stopping, then drifts on once the card run ends', () => {
    const g = drifting('staff')
    const statuses = new Set<AgentStatus>()
    for (let i = 0; i < 200; i++) {
      g.step()
      for (const st of g.statuses()) statuses.add(st)
    }
    expect(statuses.has('deciding')).toBe(false)
    expect(statuses.has('idle')).toBe(false)
    const made = g.of('decisionMade')
    expect(made.length).toBeGreaterThanOrEqual(1)
    expect(made.every((e) => e.punted)).toBe(true)
    expect(g.s.agents.seenCards).toHaveLength(0)
    expect(g.agent.status).toBe('drifting') // a card never follows a card: after its card run it drifts
  })

  it('goes off the rails while drifting, and each incident lands on the system that owns its cost', () => {
    const g = drifting()
    g.s.job.security = 100
    g.s.project.progress = 80
    g.runUntil(() => g.agent.drift > 0.5)
    g.s.mods.offRailsRate = 60
    const byId = new Map(OFF_RAILS.map((d) => [d.id, d]))
    const effects = new Set<string>()
    for (let i = 0; i < 400 && g.of('agentOffRails').length < 40; i++) {
      // Forty incidents can cost more than a whole job; keep the run alive so the summary can be read.
      if (g.s.job.security < 40) adjustSecurity(g.s, 60, 'test: keep the run going')
      const before = { slop: g.s.project.slop, progress: g.s.project.progress, heat: g.s.job.heat, money: g.s.economy.money, used: g.s.compute.accounts[0]!.used, security: g.s.job.security }
      const seen = g.of('agentOffRails').length
      g.step()
      const hit = g.of('agentOffRails').slice(seen)
      if (hit.length !== 1) continue
      const def = byId.get(hit[0]!.contentId)!
      effects.add(def.effect)
      const s = g.s
      if (def.effect === 'slop') expect(s.project.slop - before.slop).toBeGreaterThanOrEqual(Math.min(1, 100 - before.slop))
      if (def.effect === 'lostProgress') expect(s.project.progress).toBeLessThan(Math.max(before.progress, 1e-9))
      if (def.effect === 'heat') expect(s.job.heat - before.heat).toBeGreaterThanOrEqual(Math.min(1, 100 - before.heat))
      if (def.effect === 'money') expect(before.money - s.economy.money).toBeGreaterThanOrEqual(1)
      if (def.effect === 'usage') expect(s.compute.accounts[0]!.used - before.used).toBeGreaterThanOrEqual(1)
      if (def.effect === 'jobSecurity') expect(before.security - s.job.security).toBeGreaterThanOrEqual(Math.min(1, before.security))
    }
    const incidents = g.of('agentOffRails').length
    expect(incidents).toBeGreaterThanOrEqual(20)
    expect(effects.size).toBeGreaterThanOrEqual(4)
    expect(g.s.stats.offRails).toBe(incidents)
    expect(g.s.toasts.some((t) => t.tone === 'bad' && t.text.startsWith(g.agent.name))).toBe(true)

    skipToEvening(g.s)
    g.act({ type: 'clock/sleep' })
    expect(g.s.summary?.notes.some((n) => n.label.includes(`off the rails ${incidents} times`))).toBe(true)
  })
})

describe('permission prompts', () => {
  function asking(): Session {
    const g = new Session()
    g.s.mods.runLengthSec = 1000
    g.s.compute.accounts[0]!.cap = 1e9
    g.s.mods.permissionRate = 50
    g.prompt()
    g.runUntil(() => g.agent.status === 'blocked')
    return g
  }

  it('come about every 45 seconds from a working agent, and pause the run until answered', () => {
    const g = new Session()
    g.s.mods.runLengthSec = 1000
    g.s.compute.accounts[0]!.cap = 1e9
    g.s.mods.permissionRate = 1
    g.prompt()
    let asked = 0
    for (let t = 0; t < 250; t += TICK_SEC) {
      g.step()
      if (g.agent.status !== 'blocked') continue
      asked += 1
      if (asked === 1) {
        const { runLeft, totalOutput } = g.agent
        g.run(5)
        expect(g.agent.runLeft).toBe(runLeft)
        expect(g.agent.totalOutput).toBe(totalOutput)
        expect(g.agent.rate).toBe(0)
        expect(g.agent.permission!.waited).toBeGreaterThan(4.5)
      }
      g.act({ type: 'agents/permission', agentId: g.agent.id, allow: !g.agent.permission!.risky })
    }
    expect(asked).toBeGreaterThanOrEqual(1)
    expect(asked).toBeLessThanOrEqual(14)
  })

  it('carry on when you allow a safe one, and lose 30% of the remaining run when you deny it', () => {
    const g = asking()
    g.agent.permission = { command: 'npm test', risky: false, waited: 0 }
    let left = g.agent.runLeft
    g.act({ type: 'agents/permission', agentId: g.agent.id, allow: true })
    expect(g.agent.status).toBe('working')
    expect(g.agent.runLeft).toBe(left)

    g.runUntil(() => g.agent.status === 'blocked')
    g.agent.permission = { command: 'npm test', risky: false, waited: 0 }
    left = g.agent.runLeft
    g.act({ type: 'agents/permission', agentId: g.agent.id, allow: false })
    expect(g.agent.status).toBe('working')
    expect(g.agent.runLeft).toBeCloseTo(left * (1 - AGENT_TUNING.denySafeRunLoss))
    expect(AGENT_TUNING.denySafeRunLoss).toBe(0.3)
  })

  it('leave slop behind when you deny a safe one, a cost the next prompt does not wipe away', () => {
    // Regression (adversarial playtest): the only cost of denying a safe command was a shorter run, and a player who
    // re-prompts restarts the run anyway, so pressing N on every prompt unread beat reading them (the bot's
    // deny-all probe shipped 2 real minutes sooner than the expert with no skip-permissions). Slop lasts until
    // refactored.
    const g = asking()
    g.agent.permission = { command: 'npm test', risky: false, waited: 0 }
    const slop = g.s.project.slop
    g.act({ type: 'agents/permission', agentId: g.agent.id, allow: false })
    expect(g.s.project.slop).toBeCloseTo(slop + AGENT_TUNING.denySafeSlop)
    expect(AGENT_TUNING.denySafeSlop).toBeGreaterThan(0)
    g.act({ type: 'agents/type', agentId: g.agent.id, keys: 40 })
    g.act({ type: 'agents/send', agentId: g.agent.id })
    expect(g.s.project.slop).toBeCloseTo(slop + AGENT_TUNING.denySafeSlop)

    // A risky one denied leaves none.
    g.runUntil(() => g.agent.status === 'blocked')
    g.agent.permission = { command: 'git push --force origin main', risky: true, waited: 0 }
    const before = g.s.project.slop
    g.act({ type: 'agents/permission', agentId: g.agent.id, allow: false })
    expect(g.s.project.slop).toBe(before)
  })

  it('give a small bonus when you deny a risky one, and go off the rails half the time you allow one', () => {
    const g = asking()
    g.agent.permission = { command: 'git push --force origin main', risky: true, waited: 0 }
    const momentum = g.agent.momentum
    g.act({ type: 'agents/permission', agentId: g.agent.id, allow: false })
    expect(g.agent.momentum).toBeGreaterThan(momentum)
    expect(g.of('agentOffRails')).toHaveLength(0)

    g.s.job.security = 100
    for (let i = 0; i < 40; i++) {
      g.runUntil(() => g.agent.status === 'blocked')
      g.agent.permission = { command: 'git push --force origin main', risky: true, waited: 0 }
      g.act({ type: 'agents/permission', agentId: g.agent.id, allow: true })
      expect(g.agent.status).toBe('working')
    }
    const incidents = g.of('agentOffRails').length
    expect(incidents).toBeGreaterThanOrEqual(10)
    expect(incidents).toBeLessThanOrEqual(30)
  })

  it('stop once skip-permissions is researched', () => {
    const g = new Session()
    g.s.mods.permissionRate = 50
    g.s.mods.skipPermissionsUnlocked = true
    g.prompt()
    g.run(10)
    expect(g.statuses()).not.toContain('blocked')
  })
})

describe('targets', () => {
  it('turns refactor output into slop removed, one unit per unit, with no progress', () => {
    const g = new Session()
    g.s.project.slop = 50
    g.act({ type: 'agents/setTarget', agentId: g.agent.id, target: { kind: 'refactor' } })
    g.prompt()
    g.run(5)
    expect(50 - g.s.project.slop).toBeCloseTo(g.agent.totalOutput, 6)
    expect(g.s.project.totalOutput).toBe(0)
  })

  it('sends a refactor agent back to the game when there is no slop left', () => {
    const g = new Session()
    g.s.project.slop = 0.5
    g.act({ type: 'agents/setTarget', agentId: g.agent.id, target: { kind: 'refactor' } })
    g.prompt()
    g.run(3)
    expect(g.agent.target).toEqual({ kind: 'game' })
    expect(g.s.project.totalOutput).toBeGreaterThan(0)
    expect(g.agent.lines.some((l) => l.text.includes('No slop left'))).toBe(true)
  })

  it('spends upgrade output on that research, then sends the agent back to the game', () => {
    const g = new Session()
    const def = UPGRADES[0]!
    const other = UPGRADES[1]!
    g.act({ type: 'agents/setTarget', agentId: g.agent.id, target: { kind: 'upgrade', id: def.id } })
    expect(g.agent.target).toEqual({ kind: 'game' }) // not in research yet

    g.s.upgrades.active = [{ id: def.id, agentDone: 0 }]
    g.act({ type: 'agents/setTarget', agentId: g.agent.id, target: { kind: 'upgrade', id: def.id } })
    expect(g.agent.target).toEqual({ kind: 'upgrade', id: def.id })
    g.prompt()
    g.run(2)
    expect(g.s.upgrades.active[0]!.agentDone).toBeCloseTo(g.agent.totalOutput, 6)
    expect(g.s.project.totalOutput).toBe(0)

    g.s.upgrades.active[0]!.agentDone = def.agentWork - 0.01
    g.step()
    expect(g.s.upgrades.owned).toContain(def.id)
    expect(g.agent.target).toEqual({ kind: 'game' })
    expect(g.agent.lines.some((l) => l.text.includes(def.name))).toBe(true)
    g.act({ type: 'agents/setTarget', agentId: g.agent.id, target: { kind: 'upgrade', id: other.id } })
    expect(g.agent.target).toEqual({ kind: 'game' })
  })

  // Regression (first-time play-test, round 3): an agent on Token Meter streamed the game's work ("city founded"), so a
  // player could not tell from its stream that it was researching.
  it('says in its stream that it is researching, and what', () => {
    const g = new Session()
    const def = UPGRADES.reduce((a, b) => (b.agentWork > a.agentWork ? b : a))
    g.s.upgrades.active = [{ id: def.id, agentDone: 0 }]
    g.act({ type: 'agents/setTarget', agentId: g.agent.id, target: { kind: 'upgrade', id: def.id } })
    g.prompt()
    g.run(12)
    expect(g.agent.target).toEqual({ kind: 'upgrade', id: def.id })
    const streamed = g.agent.lines.filter((l) => l.tone === 'out')
    expect(streamed.length).toBeGreaterThan(2)
    for (const l of streamed) expect(l.text).toContain(def.name)
  })
})

describe('usage and accounts', () => {
  it('burns usagePerOutput a second from the account of an agent at work', () => {
    const g = new Session()
    const acct = g.s.compute.accounts[0]!
    const used = acct.used
    g.prompt()
    g.run(5)
    expect(acct.used - used).toBeCloseTo(5 * g.s.mods.usagePerOutput, 0)
  })

  it("burns the tier's usageMult times that from Closed Beta on: the bigger the codebase, the more each run reads", () => {
    const burnAt = (tier: number) => {
      const g = new Session()
      g.s.project.tier = tier
      const acct = g.s.compute.accounts[0]!
      acct.cap = 1e6
      g.prompt()
      g.run(5)
      return acct.used
    }
    expect(burnAt(3)).toBeCloseTo(5 * TIERS[3]!.usageMult, 0)
    expect(burnAt(4)).toBeCloseTo(5 * TIERS[4]!.usageMult, 0)
    expect(burnAt(4)).toBeGreaterThan(2 * burnAt(3))
  })

  it('limits an agent whose account is spent until you switch it, holding its run', () => {
    const g = new Session()
    const acct = g.s.compute.accounts[0]!
    acct.used = acct.cap - 0.5
    g.prompt()
    g.runUntil(() => g.agent.status === 'limited')
    expect(g.of('usageLimit')).toEqual([{ type: 'usageLimit', accountId: acct.id }])
    const { runLeft, totalOutput } = g.agent
    g.run(3)
    expect(g.agent.runLeft).toBe(runLeft)
    expect(g.agent.totalOutput).toBe(totalOutput)

    g.act({ type: 'agents/switchAccount', agentId: g.agent.id })
    expect(g.agent.status).toBe('limited')
    expect(g.agent.lines.at(-2)?.text).toMatch(/Every account is spent/)
    expect(g.lastLine()).toMatch(/^Usage limit reached/)

    const spare = addAccount(g.s, 'self', 'spare@personal.example', 'pro')
    g.act({ type: 'agents/switchAccount', agentId: g.agent.id })
    expect(g.agent.status).toBe('working')
    expect(g.agent.accountId).toBe(spare.id)
    expect(g.agent.runLeft).toBe(runLeft)
    g.step()
    expect(g.agent.totalOutput).toBeGreaterThan(totalOutput)
  })

  it('moves agents to an account with room by itself once auto-switch is researched', () => {
    const g = new Session()
    g.s.mods.autoSwitchAccounts = true
    const acct = g.s.compute.accounts[0]!
    acct.used = acct.cap - 0.5
    const spare = addAccount(g.s, 'self', 'spare@personal.example', 'pro')
    g.prompt()
    g.run(3)
    expect(g.statuses()).not.toContain('limited')
    expect(g.agent.accountId).toBe(spare.id)
  })

  it('brings limited agents back at the morning reset', () => {
    const g = new Session()
    const acct = g.s.compute.accounts[0]!
    acct.used = acct.cap - 0.5
    g.prompt()
    g.runUntil(() => g.agent.status === 'limited')
    skipToEvening(g.s)
    g.act({ type: 'clock/sleep' })
    g.act({ type: 'clock/nextDay' })
    expect(g.agent.status).toBe('working')
  })
})

describe('slots', () => {
  it('spawns panes while slots are free; agents past the slots go offline and come back', () => {
    const g = new Session()
    const slots = agentSlots(g.s)
    while (g.s.agents.list.length < slots) g.spawn()
    g.act({ type: 'agents/spawn' })
    expect(g.s.agents.list).toHaveLength(slots)

    g.s.compute.cloudBoxes += 1
    const extra = g.spawn()
    expect(g.s.agents.list).toHaveLength(slots + 1)
    expect(g.s.player.focusAgentId).toBe(extra.id)
    g.prompt(extra)
    g.run(1)

    g.s.compute.cloudBoxes -= 1
    g.step()
    expect(extra.status).toBe('offline')
    const { runLeft } = extra
    const used = g.s.compute.accounts[0]!.used
    g.run(2)
    expect(extra.rate).toBe(0)
    expect(extra.runLeft).toBe(runLeft)
    expect(g.s.compute.accounts[0]!.used).toBe(used)

    g.s.compute.cloudBoxes += 1
    g.step()
    expect(extra.status).toBe('working')
    expect(g.s.compute.accounts[0]!.used).toBeGreaterThan(used)
  })

  it('frees a slot and moves focus when you close a pane', () => {
    const g = new Session()
    const b = g.spawn()
    g.act({ type: 'agents/kill', agentId: b.id })
    expect(g.s.agents.list).toHaveLength(1)
    expect(g.s.player.focusAgentId).toBe(g.agent.id)
    const c = g.spawn()
    expect(c.name).toBe('claude-2')
  })

  it('keeps a pane open while its agent waits on a permission prompt or a decision card', () => {
    // Regression (adversarial playtest): closing the pane and opening a fresh agent dodged both questions for free.
    // A coin-flip card player who did that on staff shipped in 55 real minutes instead of 84, and closing every
    // agent that asked permission beat reading the prompts.
    const g = new Session('staff')
    g.s.mods.permissionRate = 50
    g.s.mods.runLengthSec = 1000
    g.s.compute.accounts[0]!.cap = 1e9
    g.prompt()
    g.runUntil(() => g.agent.status === 'blocked')
    g.act({ type: 'agents/kill', agentId: g.agent.id })
    expect(g.s.agents.list).toHaveLength(1)
    expect(g.agent.status).toBe('blocked')
    expect(canClose(g.agent)).toBe(false)

    g.act({ type: 'agents/permission', agentId: g.agent.id, allow: true })
    g.s.mods.permissionRate = 0
    g.agent.runLeft = 0.05
    g.runUntil(() => g.agent.status === 'deciding')
    g.act({ type: 'agents/kill', agentId: g.agent.id })
    expect(g.s.agents.list).toHaveLength(1)
    expect(g.agent.status).toBe('deciding')

    // Answered (here by "you decide"), it can go.
    g.act({ type: 'agents/punt', agentId: g.agent.id })
    expect(canClose(g.agent)).toBe(true)
    g.act({ type: 'agents/kill', agentId: g.agent.id })
    expect(g.s.agents.list).toHaveLength(0)
  })

  it('keeps that pane when its machine goes too: a waiting agent taken offline still holds its question', () => {
    // Regression (home-fleet playtest): returning a cloud box took the waiting agent offline, offline panes closed
    // freely, and renting the box back cost nothing under peak billing, so any card or permission prompt on the
    // last pane could be dodged for $30 a day.
    for (const wait of ['deciding', 'blocked'] as const) {
      const g = new Session('staff')
      g.s.mods.runLengthSec = wait === 'deciding' ? 1 : 1000
      g.s.mods.permissionRate = wait === 'blocked' ? 50 : 0
      g.s.compute.accounts[0]!.cap = 1e9
      g.act({ type: 'compute/rentCloud', boxes: 1 })
      const slots = agentSlots(g.s)
      while (g.s.agents.list.length < slots) g.spawn()
      const last = g.s.agents.list.at(-1)!
      g.prompt(last)
      g.runUntil(() => last.status === wait)

      g.act({ type: 'compute/rentCloud', boxes: 0 })
      g.step()
      expect(last.status).toBe('offline')
      expect(canClose(last)).toBe(false)
      g.act({ type: 'agents/kill', agentId: last.id })
      expect(g.s.agents.list, wait).toContain(last)
      expect(g.s.toasts.at(-1)?.text).toMatch(/first$/)

      // Renting the box back brings the same question back; nothing was dodged.
      g.act({ type: 'compute/rentCloud', boxes: 1 })
      g.step()
      expect(last.status).toBe(wait)
      expect(wait === 'deciding' ? last.decision : last.permission).not.toBeNull()
    }
  })
})

describe('urgency', () => {
  it('glows hardest for a question you must answer, then an idle agent, and barely for a fresh run', () => {
    const g = new Session()
    const idle = agentsUrgency(g.s)
    g.prompt()
    const working = agentsUrgency(g.s)
    g.s.mods.permissionRate = 50
    g.runUntil(() => g.agent.status === 'blocked')
    const blocked = agentsUrgency(g.s)
    expect(working).toBeLessThan(0.1)
    expect(idle).toBeGreaterThan(working)
    expect(blocked).toBeGreaterThan(idle)
    expect(blocked).toBeLessThanOrEqual(1)
  })
})

describe('terminal', () => {
  it('streams working lines from the era the agents are building', () => {
    const g = new Session()
    g.s.project.tier = 3
    g.s.compute.accounts[0]!.cap = 1e9
    g.prompt()
    g.run(15)
    const every = new Set(ERAS.flatMap((e) => WORKING_LINES[e]))
    const streamed = g.agent.lines.filter((l) => every.has(l.text)).map((l) => l.text)
    expect(streamed.length).toBeGreaterThan(2)
    for (const line of streamed) expect(WORKING_LINES.renaissance).toContain(line)
  })

  it('keeps the question mark for stopped agents: chatter never ends in one, idle questions always do', () => {
    const offRails = OFF_RAILS.map((o) => o.description) // a drifting agent's last line after an incident
    const chatter = [...ERAS.flatMap((e) => WORKING_LINES[e]), ...DRIFT_LINES.mild, ...DRIFT_LINES.medium, ...DRIFT_LINES.severe, ...offRails]
    for (const line of chatter) expect(line).not.toMatch(/\?$/)
    for (const q of IDLE_QUESTIONS) expect(q).toMatch(/\?$/)
  })
})

describe('determinism', () => {
  it('replays a busy fleet identically from the same seed', () => {
    const [a, b] = [new Session('standard', 9), new Session('standard', 9)]
    for (const g of [a, b]) {
      g.s.mods.permissionRate = 1
      g.s.mods.wrongTurnRate = 1
      g.spawn()
      for (const x of g.s.agents.list) g.prompt(x)
      g.run(90)
    }
    expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s))
  })
})
