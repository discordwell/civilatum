import { describe, expect, it } from 'vitest'
import { CODE_STYLES, PROFILES, makeBot, playDay } from '../../bot'
import { earnedOf, incomeRate } from '../money'
import { CARRY_SEC, codeActions, makeCoder } from './bot'
import { TIERS } from '../../../builds'
import { act, capAt, goLive, newGame, playSec, playUntil } from '../../testkit'
import type { GameEvent, GameState } from '../../types'
import { buildTo, setBugs } from '../build'
import { startVisit } from '../guests'
import { fixtureState } from '../../fixtures'
import {
  AGENTS,
  BROKE_WAY_BACK,
  burnRate,
  agentsWanted,
  cardNotes,
  compile,
  gauges,
  grant,
  greenfield,
  harnessBurn,
  heldAgents,
  lockLabel,
  presetHarness,
  promptPower,
  shopItems,
  UNLOCKS,
  unlockStatus,
} from '.'
import type { CardKind, Harness, SlotCard, SpellWord, Terminal } from './types'

const ALL_CARDS: CardKind[] = ['builder', 'planner', 'tester', 'judge', 'swarm', 'conductor']

/** Set the agents up as days of shopping would have: every card, the Exo Rig, a cap, these spells' harnesses. */
function equip(s: GameState, spells: SpellWord[], cap: 4 | 8 | 16 | 32 = 16): void {
  const a = s.agents
  a.cards = [...ALL_CARDS]
  a.strap = 'exo'
  capAt(s, cap)
  a.harnesses = spells.map((sp) => presetHarness(sp, a.cards, 'exo'))
}

const harness = (code: string): Harness => {
  const L: Record<string, SlotCard> = { B: 'builder', P: 'planner', T: 'tester', J: 'judge', S: 'swarm' }
  return { spell: 'COOK IT', head: false, slots: code.split('').map((c) => L[c]!) }
}

/** Type `chars` characters of a terminal's suggested prompt by mashing, and press Enter. */
function prompt(s: GameState, term = 1, chars = 30): void {
  act(s, { type: 'agents/mash', term, keys: chars }, { type: 'agents/send', term })
}

const ofType = <T extends GameEvent['type']>(ev: GameEvent[], type: T) =>
  ev.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)

describe('harness cards (harness.md 3)', () => {
  it('run left to right: a Planner helps the Builders after it, a Swarm runs the next card as three', () => {
    expect(compile(harness('PSBTB')).map((st) => [st.kind, st.agents, st.planned, st.tired])).toEqual([
      ['plan', 1, false, 0],
      ['build', 3, true, 0],
      ['test', 1, true, 0],
      ['build', 1, true, 0], // the Tester refreshed it
    ])
  })

  it('a Builder straight after a Builder is tired; two Swarms make nine', () => {
    expect(compile(harness('BB')).map((st) => st.tired)).toEqual([0, 1])
    expect(compile(harness('SSB'))).toMatchObject([{ kind: 'build', agents: 9 }])
  })

  it('the bench says which placements do nothing, and allows them', () => {
    expect(cardNotes(harness('JPPBS'))).toEqual([
      'Does nothing here: nothing built before it.',
      null,
      'Does nothing here: already planned.',
      null,
      'Does nothing here: nothing after it.',
    ])
  })

  it('a spell fills its harness from its preset with the cards owned, cut to the strap', () => {
    expect(presetHarness('COOK IT', ['builder'], 'lanyard').slots).toEqual(['builder', 'builder'])
    const cookIt = ['planner', 'swarm', 'builder', 'tester', 'builder']
    expect(presetHarness('COOK IT', ALL_CARDS, 'racing').slots).toEqual(cookIt)
    expect(presetHarness('CRANK IT', ALL_CARDS, 'lanyard').slots).toEqual(['swarm', 'builder'])
    expect(presetHarness('LET HIM COOK', ALL_CARDS, 'chestRig').head).toBe(true)
  })
})

describe('the prompt line', () => {
  it('suggests a line in his voice that type mode takes letter by letter, a wrong key doing nothing', () => {
    const s = newGame()
    goLive(s)
    const t = s.agents.terminals[0]!
    const text = t.prompt.text
    expect(text.length).toBeGreaterThan(12)
    act(s, { type: 'agents/key', term: 1, key: '#' })
    expect(t.prompt.at).toBe(0)
    act(s, { type: 'agents/key', term: 1, key: text[0]! })
    expect(t.prompt.at).toBeGreaterThan(0)
    expect(s.senses.twoTrack.keyAt).toBe(s.clock.sec) // two-track hears the prompt keys
  })

  it('sends from 12 characters; more characters are more power, and a ramble past 60 more still', () => {
    expect(promptPower(12)).toBeCloseTo(0.685, 2)
    expect(promptPower(60)).toBeCloseTo(1, 5)
    expect(promptPower(300)).toBeCloseTo(1 + AGENTS.rambleBonus, 5)
    const s = newGame()
    goLive(s)
    const ev = (() => {
      act(s, { type: 'agents/mash', term: 1, keys: 5 }, { type: 'agents/send', term: 1 })
      return playSec(s, 0.1)
    })()
    expect(ofType(ev, 'agents/refused')).toHaveLength(1)
    expect(s.agents.terminals[0]!.job).toBeNull()
    act(s, { type: 'agents/mash', term: 1, keys: 25 })
    const chars = s.agents.terminals[0]!.prompt.at
    act(s, { type: 'agents/send', term: 1 })
    expect(s.agents.terminals[0]!.job).toMatchObject({ feature: 'car', power: promptPower(chars) })
  })

  it('offers shouts or rambles: a ramble is a long line', () => {
    const s = newGame()
    goLive(s)
    prompt(s)
    act(s, { type: 'agents/form', term: 1, form: 'long' })
    expect(s.agents.terminals[0]!.prompt.text.length).toBeGreaterThan(150)
    act(s, { type: 'agents/form', term: 1, form: 'short' })
    expect(s.agents.terminals[0]!.prompt.text.length).toBeLessThan(80)
  })
})

describe('a job', () => {
  it('builds the ticket, bills money per worker-second, and prints a receipt', () => {
    const s = newGame()
    goLive(s)
    prompt(s)
    const ev = playUntil(s, () => s.agents.terminals[0]!.job === null && s.build.points > 0, (x) => {
      const t = x.agents.terminals[0]!
      if (t.job?.pass?.ask?.state === 'asking') act(x, { type: 'agents/answer', term: 1, allow: !t.job.pass.ask.risky })
    })
    const receipt = ofType(ev, 'agents/receipt')[0]!
    expect(receipt.feature).toBe('car')
    expect(receipt.points).toBeGreaterThan(20)
    expect(receipt.text).toMatch(/^COOK IT done \d+ s · Car \+\d+ \(\d+%\)/)
    // COOK IT with only Builder cards is two Builders: two build stages of one agent, 10% to coordinate.
    expect(receipt.cost).toBeCloseTo(2 * AGENTS.stageSec.build * AGENTS.workerSec * AGENTS.overhead, 0)
    expect(s.money.tokens).toBeCloseTo(receipt.cost, 6)
  })

  /** Terminal 1's one-Builder job from the first tick, every permission prompt answered, the build read each tick. */
  const oneStage = (s: GameState): { at: number; made: number }[] => {
    s.agents.harnesses[0] = harness('B')
    goLive(s)
    prompt(s)
    const t = s.agents.terminals[0]!
    const out: { at: number; made: number }[] = []
    playUntil(s, () => !t.job, (x) => {
      const ask = t.job?.pass?.ask
      if (ask?.state === 'asking') act(x, { type: 'agents/answer', term: 1, allow: !ask.risky })
      const was = out.reduce((a, o) => a + o.made, 0)
      if (x.build.points > was && t.job) out.push({ at: t.job.done, made: x.build.points - was })
    })
    return out
  }

  // build-money-w3t: one Enter works three times as long as it did, and the build must not stand still for it.
  it('lands its points every pass, so a big job moves the build as it goes', () => {
    const passes = AGENTS.stageSec.build / AGENTS.passSec
    expect(passes).toBeGreaterThanOrEqual(2)
    const landed = oneStage(newGame(5))
    expect(landed.length).toBe(passes - 1) // and the last as the job ends
    landed.forEach((x, i) => expect(x.at).toBeCloseTo((i + 1) * AGENTS.passSec, 0))
  })

  it('a job saved before the passes existed lands its stage whole', () => {
    const s = newGame(5)
    s.agents.harnesses[0] = harness('B')
    goLive(s)
    prompt(s)
    playSec(s, 1)
    const job = s.agents.terminals[0]!.job!
    delete job.pass!.from
    delete job.pass!.to
    Object.assign(job.pass!, { ask: null, turns: [] })
    job.stages[0]!.sec = 40
    playSec(s, 30)
    expect(s.build.points).toBe(0)
    playSec(s, 12)
    expect(s.build.points).toBeGreaterThan(0)
    expect(s.agents.terminals[0]!.job).toBeNull()
  })

  it('a new project builds faster until the first playable build, and the part past it counts as it is', () => {
    const s = newGame()
    const line = TIERS[1]!.points
    const x = AGENTS.greenfield
    expect(greenfield(s, 50)).toBeCloseTo(50 * x, 9)
    s.build.points = line - 50 // 50 points to the line: 50 / x of these fill it, the rest count once
    expect(greenfield(s, 50)).toBeCloseTo(50 + (50 - 50 / x), 9)
    s.build.points = line
    expect(greenfield(s, 50)).toBe(50)
  })

  it('fast mode does the work fastSpeed times as fast for fastCost times the money a second', () => {
    const run = (fast: boolean) => {
      const s = newGame(4)
      goLive(s)
      act(s, { type: 'agents/fast', on: fast }, { type: 'agents/chip', term: 1, chip: 0 })
      prompt(s)
      playSec(s, 0.5) // before any permission prompt can stop it
      return { done: s.agents.terminals[0]!.job!.done, spent: s.money.tokens }
    }
    const slow = run(false)
    const fast = run(true)
    expect(fast.done / slow.done).toBeCloseTo(AGENTS.fastSpeed, 1)
    expect(fast.spent / slow.spent).toBeCloseTo(AGENTS.fastCost, 1)
  })

  it('a wrong turn offers a steer for a few seconds; steered, the agent loses a tenth instead of half', () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'agents/chip', term: 1, chip: 0 })
      prompt(s)
      const t = s.agents.terminals[0]!
      playUntil(s, () => t.prompt.kind === 'steer' || !t.job, (x) => {
        const ask = t.job?.pass?.ask
        if (ask?.state === 'asking') act(x, { type: 'agents/answer', term: 1, allow: !ask.risky })
      })
      if (t.prompt.kind !== 'steer') continue
      const steer = t.prompt.text
      act(s, { type: 'agents/mash', term: 1, keys: steer.length }, { type: 'agents/send', term: 1 })
      expect(t.job!.pass!.turns.some((x) => x.state === 'steered')).toBe(true)
      expect(t.prompt.kind).not.toBe('steer')
      expect(s.agents.today.steers).toBe(1)
      return
    }
    throw new Error('no wrong turn in 60 seeds')
  })

  it('a permission prompt stops the lit card until it is answered', () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'agents/chip', term: 1, chip: 0 })
      prompt(s)
      playUntil(s, () => s.agents.terminals[0]!.job?.pass?.ask?.state === 'asking' || !s.agents.terminals[0]!.job)
      const job = s.agents.terminals[0]!.job
      if (!job) continue
      const done = job.done
      const spent = s.money.tokens
      playSec(s, 5)
      expect(job.done).toBe(done)
      expect(s.money.tokens).toBe(spent) // a blocked agent burns nothing
      act(s, { type: 'agents/answer', term: 1, allow: !job.pass!.ask!.risky })
      playSec(s, 1)
      expect(job.done).toBeGreaterThan(done)
      return
    }
    throw new Error('no permission prompt in 60 seeds')
  })

  it('a prompt on top of a running job is a slam: it re-reads, burning, making nothing', () => {
    const s = newGame()
    goLive(s)
    act(s, { type: 'agents/chip', term: 1, chip: 0 })
    prompt(s)
    playSec(s, 2)
    const job = s.agents.terminals[0]!.job!
    prompt(s)
    expect(job.reread).toBe(1)
    const done = job.done
    const spent = s.money.tokens
    playSec(s, 0.5)
    expect(job.done).toBe(done)
    expect(s.money.tokens).toBeGreaterThan(spent)
  })

  // Regression (verify-economy-w3e-r1): one of the slam lines printed "Re-reading everything, {secs} s." unfilled.
  it('says how many seconds a slam costs, never a bare placeholder', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'agents/chip', term: 1, chip: 0 })
      prompt(s)
      playSec(s, 1)
      const t = s.agents.terminals[0]!
      for (let n = 1; n <= 3; n++) {
        prompt(s)
        const said = t.lines.at(-1)!
        expect(said.kind).toBe('error')
        expect(said.text).not.toMatch(/\{\w+\}/)
      }
      expect(t.job!.reread).toBe(1 + 2 + 3) // a second per slam so far, each time
    }
  })

  // Regression (integrate2): the agents billed from a caching flag of their own, so prompt caching bought in the shop
  // took nothing off.
  it('costs a quarter less a worker-second with prompt caching bought in the shop', () => {
    const tokens = (caching: boolean): number => {
      const s = newGame()
      s.money.balance = 200_000
      if (caching) act(s, { type: 'mods/buy', id: 'caching' })
      goLive(s)
      prompt(s)
      playSec(s, 3)
      return s.money.tokens
    }
    expect(tokens(false)).toBeGreaterThan(0)
    expect(tokens(true) / tokens(false)).toBeCloseTo(0.75, 6)
  })

  it('PAUSE IT stops every stage and nothing burns', () => {
    const s = newGame()
    goLive(s)
    prompt(s)
    playSec(s, 2)
    act(s, { type: 'agents/pause', paused: true })
    const spent = s.money.tokens
    const done = s.agents.terminals[0]!.job!.done
    playSec(s, 10)
    expect(s.money.tokens).toBe(spent)
    expect(s.agents.terminals[0]!.job!.done).toBe(done)
  })
})

describe('the worker cap', () => {
  it('limits agents across all terminals: a job that would pass it waits in its terminal', () => {
    const s = newGame()
    s.money.balance = 1_000_000
    equip(s, ['SWARM IT'], 4)
    act(s, { type: 'agents/open' })
    goLive(s)
    prompt(s, 1)
    prompt(s, 2)
    const ev = playSec(s, 0.5)
    expect(heldAgents(s)).toBe(3)
    expect(s.agents.terminals[1]!.job!.wait).toBe('agents')
    expect(ofType(ev, 'agents/stall')).toContainEqual({ type: 'agents/stall', term: 2, why: 'agents' })
    // verify-project-w2-r1: the line said "All 4 are on something; this step needs 3" with one of the four free.
    expect(agentsWanted(s, s.agents.terminals[1]!.job!)).toEqual({ need: 3, busy: 3, cap: 4, behind: null })
    expect(s.agents.terminals[1]!.lines.at(-1)?.text).toBe(
      'Waiting for a free agent. This step needs 3 and 3 of 4 are on something.',
    )
    // The player answers the permission prompts, so the first job finishes and lets its agents go.
    const answering = (x: GameState): void => {
      for (const t of x.agents.terminals) {
        const ask = t.job?.pass?.ask
        if (ask?.state === 'asking') act(x, { type: 'agents/answer', term: t.id, allow: !ask.risky })
      }
    }
    playUntil(s, () => s.agents.terminals[1]!.job?.held === 3, answering, 2 * AGENTS.stageSec.build)
    expect(s.agents.terminals[1]!.job!.held).toBe(3)
  })

  // Regression (integrate2): the agents kept a cap of their own, so a rung bought in the shop and the guests' extra
  // agents never reached a job.
  it("is the shop's rung, plus the guests' agents while they are on call", () => {
    const s = newGame()
    s.money.balance = 50_000
    act(s, { type: 'mods/buy', id: 'workers8' })
    s.agents.cards.push('swarm')
    s.agents.harnesses = [presetHarness('SWARM IT', s.agents.cards, s.agents.strap)]
    act(s, { type: 'agents/open' }, { type: 'agents/open' })
    goLive(s)
    for (const term of [1, 2, 3]) {
      act(s, { type: 'agents/chip', term, chip: 1 })
      prompt(s, term)
    }
    playSec(s, 0.5)
    expect(heldAgents(s)).toBe(6) // a third job of three would pass 8
    expect(s.agents.terminals[2]!.job!.wait).toBe('agents')
    startVisit(s, { guest: 'trq212', seconds: 180, credit: 0, interest: 0, workers: 8 })
    playSec(s, 0.5)
    expect(heldAgents(s)).toBe(9)
  })

  // Regression (fix-economy-w3e-r1): a swarm that needed the whole cap waited for days. Each time a stage ended on
  // another terminal its Conductor took the agents back within seconds, so they were never all free at once.
  it('seats stages first come, first served: a swarm needing the whole cap starts once the running stages end', () => {
    const s = newGame(4)
    s.money.balance = 1_000_000
    equip(s, ['COOK IT'], 8)
    const swarm9 = harness('SSB') // nine asked, the cap's eight given
    const conducted = (code: string): Harness => ({ ...harness(code), head: true })
    s.agents.harnesses = [swarm9, conducted('SB'), conducted('B')]
    act(s, { type: 'agents/open' }, { type: 'agents/open' }, { type: 'agents/open' })
    goLive(s)
    const chips: [number, number][] = [[2, 2], [3, 2], [4, 3], [1, 1]]
    for (const [term, chip] of chips) act(s, { type: 'agents/chip', term, chip })
    // A player's terminals, prompted a few seconds apart: their stages end at different times.
    for (const term of [2, 3, 4]) {
      prompt(s, term)
      playSec(s, 12)
    }
    prompt(s, 1) // the swarm asks last
    const t1 = s.agents.terminals[0]!
    playSec(s, 0.5)
    expect(t1.job!.wait).toBe('agents')
    expect(t1.lines.at(-1)?.text).toBe('Waiting for a free agent. This step needs 8 and 7 of 8 are on something.')
    // The Conductors keep prompting; the swarm holds the line, and the others wait behind it and say so. The last of
    // the three running stages ends within a stage's seconds and the Conductors' answers to their permission prompts.
    const ev = playUntil(s, () => t1.job?.held === 8, undefined, 2 * AGENTS.stageSec.build)
    expect(t1.job?.held).toBe(8)
    const said = (t: Terminal): boolean => t.lines.some((l) => /in line behind terminal 1/.test(l.text))
    const behind = s.agents.terminals.filter((t) => t.id !== 1 && said(t))
    expect(behind.length).toBeGreaterThan(0)
    expect(ofType(ev, 'agents/stall').some((e) => e.term !== 1)).toBe(true)
  })

  // verify-project-w2-r1: every job and every stage read "Waiting for a free agent" for a tick with the cap empty.
  it('a job waits for agents only when the cap is full, never as a stage starts', () => {
    const s = newGame(3)
    s.money.balance = 1_000_000
    equip(s, ['COOK IT'], 4)
    goLive(s)
    prompt(s)
    const t = s.agents.terminals[0]!
    const stages = new Set<number>()
    playUntil(s, () => !t.job, (x) => {
      if (!t.job) return
      stages.add(t.job.stage)
      expect(t.job.wait).toBeNull()
      const ask = t.job.pass?.ask
      if (ask?.state === 'asking') act(x, { type: 'agents/answer', term: 1, allow: !ask.risky })
    })
    expect(stages.size).toBeGreaterThan(2)
    expect(t.lines.some((l) => l.text.startsWith('Waiting for a free agent'))).toBe(false)
  })
})

describe('bugs', () => {
  // Regression (fix-economy-w3e-r1): a build stage rolled bugs for every point its agents would have made, landed or
  // not, and on a finished game it went on for its whole 40 s after the fixes, taking wrong turns that bring bugs. So
  // a swarm sent to fix the last bug brought new ones, and a fixed bug came back (a fixed bug returns once a feature
  // has every other one); the best bot lost most of a day to it.
  it('come only with points that land: a fix job on a finished game fixes, ends, and brings no new bug', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const s = newGame(seed)
      s.money.balance = 1_000_000
      equip(s, ['COOK IT'], 16)
      s.agents.harnesses = [harness('SSB')]
      buildTo(s, 10_000)
      setBugs(s, ['nightNeverEnds'], 'known')
      goLive(s)
      act(s, { type: 'agents/fast', on: true })
      prompt(s)
      const job = s.agents.terminals[0]!.job!
      playUntil(s, () => !s.agents.terminals[0]!.job, (x) => {
        const ask = x.agents.terminals[0]!.job?.pass?.ask
        if (ask?.state === 'asking') act(x, { type: 'agents/answer', term: 1, allow: !ask.risky })
      })
      expect(job.points).toBe(0)
      expect(job.bugs, `seed ${seed}`).toBe(0)
      expect(job.sec).toBeLessThan(AGENTS.fixOnlySec + 1)
      expect(s.build.bugs.nightNeverEnds).not.toBe('known')
    }
  })
})

describe('money', () => {
  // verify-project-w2-r1: the stall's line came twice, once as the error and once from the broke moment's script.
  // Regression (verify-money-w3g-r2 nit 8, by hand at go-live broke with jobs running, fix-money-w3g-r2): the hold
  // line was all the screen said, and nothing on it pointed to Deadwatch, the free way back.
  it('at $0 the terminal says it is broke once, and that Deadwatch is free', () => {
    const s = newGame(3)
    goLive(s)
    act(s, { type: 'agents/chip', term: 1, chip: 0 })
    prompt(s)
    playSec(s, 4, (x) => void (x.money.balance = 0))
    const t = s.agents.terminals[0]!
    expect(t.job!.wait).toBe('money')
    const broke = t.lines.filter((l) => /balance \$0\.00/.test(l.text))
    expect(broke).toHaveLength(1)
    expect(broke[0]!.text).toContain(BROKE_WAY_BACK)
  })

  // Regression (verify-economy-w3e-r1): a fast swarm the money refused said "API balance $0.00. The guys are staring
  // at you." with $235 in the top bar, and the prompt's foot showed the bare word "money". Nothing said fast mode or
  // the swarm was why, or that Regular would start it.
  it('a start the money refuses says what it needs, what there is, why, and what would start it now', () => {
    const s = newGame(3)
    equip(s, ['CRANK IT'], 16) // two Swarms and a Builder: nine agents
    goLive(s)
    act(s, { type: 'agents/fast', on: true })
    const t = s.agents.terminals[0]!
    // Agents x a worker-second's price x fast mode's spend x 10% to coordinate (more than one agent) x 10 s to start:
    // nine in fast mode $2,970 at $12 a worker-second and 2.5x.
    const need = (agents: number, fast: boolean): number =>
      agents * AGENTS.workerSec * (fast ? AGENTS.fastCost : 1) * (agents > 1 ? AGENTS.overhead : 1) * AGENTS.startGuardSec
    const usd = (n: number): string => '$' + Math.round(n).toLocaleString('en-US')
    const [nine, nineRegular, raw, rawRegular] = [need(9, true), need(9, false), need(1, true), need(1, false)]
    const tries: [number, string, string][] = [
      [(nine + nineRegular) / 2, `Regular mode starts it for ${usd(nineRegular)}.`, ` · Regular: ${usd(nineRegular)}`],
      [(nineRegular + raw) / 2, `One agent (RAW) starts for ${usd(raw)}.`, ` · RAW: ${usd(raw)}`],
      [(raw + rawRegular) / 2, `One agent (RAW) in Regular mode starts for ${usd(rawRegular)}.`, ` · RAW, Regular: ${usd(rawRegular)}`],
      [rawRegular / 2, `The guys are staring at you. ${BROKE_WAY_BACK}`, ''],
    ]
    for (const [balance, then, foot] of tries) {
      s.money.balance = Math.round(balance)
      prompt(s)
      const ev = playSec(s, 0.1)
      expect(t.job).toBeNull()
      const have = usd(balance)
      expect(t.lines.at(-1)!.text).toBe(`Fast mode with 9 agents needs ${usd(nine)} to start; you have ${have}. ${then}`)
      const why = `Needs ${usd(nine)}, you have ${have}${foot}`
      const cost = expect.closeTo(nine, 6)
      expect(ofType(ev, 'agents/refused')).toEqual([{ type: 'agents/refused', term: 1, why, cost }])
    }
    act(s, { type: 'agents/fast', on: false })
    s.money.balance = Math.round((raw + rawRegular) / 2)
    prompt(s)
    const said = `9 agents need ${usd(nineRegular)} to start; you have ${usd(s.money.balance)}.`
    expect(t.lines.at(-1)!.text).toBe(`${said} One agent (RAW) starts for ${usd(rawRegular)}.`)
    s.money.balance = nineRegular + 10
    prompt(s)
    expect(t.job).not.toBeNull() // Regular mode, as it said
  })

  // Regression (verify-money-w3g-r1): during a guest's rush fast mode costs what Regular does, and a refused fast start
  // said "Regular mode starts it for $119" for a start that Regular then refused again at $297.
  it("during a guest's rush a refused start offers only a change that would start it", () => {
    for (const harnessed of [false, true]) {
      const s = newGame(3)
      if (harnessed) equip(s, ['CRANK IT'], 16)
      goLive(s)
      act(s, { type: 'agents/fast', on: true })
      startVisit(s, { guest: 'trq212', seconds: 180, credit: 0, interest: 0, workers: 8 })
      const t = s.agents.terminals[0]!
      for (const balance of [50, 150, 300, 600, 1_200, 2_400]) {
        act(s, { type: 'agents/fast', on: true })
        s.money.balance = balance
        prompt(s)
        if (t.job) {
          t.job = null
          continue
        }
        const line = t.lines.at(-1)!.text
        const offer = /(Regular mode|One agent \(RAW\)|One agent \(RAW\) in Regular mode) starts (?:it )?for \$([\d,]+)\./
        const m = offer.exec(line)
        if (!m) continue
        expect(Number(m[2]!.replace(/,/g, '')), line).toBeLessThanOrEqual(balance)
        if (m[1] === 'Regular mode') {
          act(s, { type: 'agents/fast', on: false })
          prompt(s)
          expect(t.job, `${line} (then Regular)`).not.toBeNull()
          t.job = null
        }
      }
      // The rush prices fast mode at Regular's rate, so Regular is never the cheaper way in.
      s.money.balance = 150
      act(s, { type: 'agents/fast', on: true })
      prompt(s)
      expect(t.lines.at(-1)!.text).not.toMatch(/Regular mode starts/)
    }
  })

  // Regression (verify-money-w3g-r1): the event's gifts were all money and agents, so a keys player already in fast mode
  // with agents to spare, its hands the limit, built less with a guest than without on 2 seeds of 8. A prompt sent while
  // a guest is on call lands as a full ramble, whatever was typed.
  it("a short prompt sent while a guest is on call lands as a full ramble's brief", () => {
    const power = (rush: boolean): number => {
      const s = newGame(3)
      goLive(s)
      s.money.balance = 50_000
      if (rush) startVisit(s, { guest: 'trq212', seconds: 180, credit: 0, interest: 0, workers: 8 })
      prompt(s, 1, 12)
      const t = s.agents.terminals[0]!
      expect(t.job, t.lines.at(-1)?.text).not.toBeNull()
      return t.job!.power
    }
    expect(power(false)).toBeLessThan(1 + AGENTS.rambleBonus)
    expect(power(true)).toBe(1 + AGENTS.rambleBonus)
  })

  it('a job needs 10 s of its burn to start; at $0 running jobs stall and resume when money carries them 30 s', () => {
    const s = newGame()
    goLive(s)
    // The first harness's first stage, 10 s of it, with 10% to coordinate.
    const start = AGENTS.workerSec * AGENTS.overhead * AGENTS.startGuardSec
    s.money.balance = start - 10
    prompt(s)
    expect(s.agents.terminals[0]!.job).toBeNull()
    s.money.balance = start + 10
    prompt(s)
    const job = s.agents.terminals[0]!.job!
    s.money.balance = 0
    const ev = playSec(s, 0.1)
    expect(job.wait).toBe('money')
    expect(ofType(ev, 'agents/stall')).toContainEqual({ type: 'agents/stall', term: 1, why: 'money' })
    const done = job.done
    const resume = burnRate(s, job) * AGENTS.resumeSec
    s.money.balance = resume - 50
    playSec(s, 0.1, (x) => void (x.money.balance = resume - 50))
    expect(job.wait).toBe('money')
    s.money.balance = resume + 50
    playSec(s, 1)
    expect(job.wait).toBeNull()
    expect(job.done).toBeGreaterThan(done)
  })

  // Regression (verify-money-w3g-r3, by hand from d4-broke-841): held jobs restarted at 2 s of burn and took each dollar
  // as it came, so a broke player on Deadwatch earned $1,823 and ended the day with $59. (user, 2026-12-19) "you can
  // pretty much always recover your run"
  it('broke with jobs on hold, the money that comes in stays in hand until it carries them 30 s', () => {
    for (const seed of [1, 2, 3]) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'agents/fast', on: true })
      prompt(s)
      const t = s.agents.terminals[0]!
      const job = t.job!
      s.money.balance = 0
      playSec(s, 0.1)
      expect(job.wait).toBe('money')
      const resume = burnRate(s, job) * AGENTS.resumeSec
      // The hold line says when the work picks up, and what keeps the money meanwhile: Regular and PAUSE IT.
      const line = t.lines.find((l) => /balance \$0\.00/.test(l.text))!.text
      expect(line).toContain(`Back to work at $${Math.round(resume).toLocaleString('en-US')}, 30 s of the burn`)
      expect(line).toContain('Regular mode costs less.')
      expect(line).toContain('PAUSE IT keeps it all.')
      expect(line).toContain(BROKE_WAY_BACK)
      const spent = s.money.today.spent.tokens
      const earned = (): number => earnedOf(s.money.today)
      const [before, had] = [earned(), s.money.balance]
      // Half a minute on hold. The old rule started the job again at 2 s of its burn, and it took each dollar after that
      // as it came in (fix-rules-w3i-r1: this fails there on the tokens bought). Now every dollar is still in hand.
      playSec(s, 30)
      expect(s.money.today.spent.tokens, `seed ${seed}: tokens bought on hold`).toBe(spent)
      expect(s.money.balance - had).toBeCloseTo(earned() - before, 0)
      expect(s.money.balance, `seed ${seed}: the money piled up`).toBeGreaterThan(3 * burnRate(s, job))
      expect(s.money.balance).toBeLessThan(resume)
      expect(job.wait).toBe('money')
    }
  })

  it('PAUSE IT keeps every dollar while jobs are on hold for money', () => {
    const s = newGame(2)
    goLive(s)
    prompt(s)
    const job = s.agents.terminals[0]!.job!
    s.money.balance = 0
    playSec(s, 0.1)
    expect(job.wait).toBe('money')
    act(s, { type: 'agents/pause', paused: true })
    const resume = burnRate(s, job) * AGENTS.resumeSec
    s.money.balance = resume * 2
    playSec(s, 5)
    expect(s.money.balance).toBeGreaterThanOrEqual(resume * 2)
    expect(job.wait).toBe('money')
  })
})

describe('a Conductor in the head ring', () => {
  it('takes the next ticket on its own after the first prompt, at power 0.85, until stopped', () => {
    const s = newGame()
    s.money.balance = 1_000_000
    equip(s, ['LET HIM COOK'])
    act(s, { type: 'agents/fast', on: true }) // two of its jobs in Regular run past midnight
    goLive(s)
    prompt(s)
    expect(s.agents.terminals[0]!.auto).toBe(true)
    const first = s.agents.terminals[0]!.job!.id
    // The Conductor answers its own permission prompts.
    playUntil(s, () => (s.agents.terminals[0]!.job?.id ?? first) !== first, undefined, 200)
    const next = s.agents.terminals[0]!.job!
    expect(next.id).not.toBe(first)
    expect(next.power).toBe(AGENTS.autoPower)
    expect(s.agents.today.prompts).toBe(1)
    act(s, { type: 'agents/stop', term: 1 })
    playUntil(s, () => !s.agents.terminals[0]!.job, undefined, 200)
    playSec(s, 5)
    expect(s.agents.terminals[0]!.job).toBeNull()
  })
})

describe('unlocks for the shop', () => {
  it('open at their tier, are granted once, and a strap widens every harness', () => {
    const s = newGame()
    expect(unlockStatus(s, 'planner')).toBe('locked')
    expect(grant(s, 'planner')).toBe(false)
    buildTo(s, 300)
    expect(unlockStatus(s, 'planner')).toBe('open')
    expect(grant(s, 'planner')).toBe(true)
    expect(s.agents.cards).toContain('planner')
    expect(grant(s, 'planner')).toBe(false)
    expect(grant(s, 'climbing')).toBe(true)
    expect(s.agents.harnesses[0]!.slots).toHaveLength(3)
    const chestRig = UNLOCKS.find((u) => u.id === 'chestRig')!
    expect(shopItems(s).find((x) => x.id === 'chestRig')).toMatchObject({ status: 'locked', price: chestRig.price })
    expect(grant(s, 'harness2')).toBe(true)
    expect(s.agents.harnesses[1]!.spell).toBe('SWARM IT')
  })
})

describe('a locked unlock', () => {
  // Regression (verify-economy-w3e-r1): at Flip Lot the binder's Conductor said "At Cone Rally", a build already
  // behind the player; what it waited for was the Chest Rig.
  it('says what it waits for: its build, then what must be bought first', () => {
    const s = newGame()
    s.money.balance = 100_000
    expect(lockLabel(s, 'conductor')).toBe('At Cone Rally')
    buildTo(s, 2_500) // Flip Lot
    expect(lockLabel(s, 'conductor')).toBe('Needs Chest Rig')
    expect(lockLabel(s, 'chestRig')).toBe('Needs Climbing Harness')
    act(s, { type: 'agents/buy', id: 'climbing' }, { type: 'agents/buy', id: 'chestRig' })
    expect(unlockStatus(s, 'conductor')).toBe('open')
    expect(lockLabel(s, 'exo')).toBe('At Trail West')
  })
})

describe('what the terminals print', () => {
  // verify-project-w2-r1: an idle terminal asked its question again each day, the same words under the last.
  it('never says the same line twice in a row, in the fixtures or through days of play', () => {
    const repeats = (s: GameState): string[] =>
      s.agents.terminals.flatMap((t) => t.lines.filter((l, i) => i > 0 && l.text === t.lines[i - 1]!.text))
        .map((l) => l.text)
    for (const name of ['midRun', 'agents', 'playtest'] as const) expect(repeats(fixtureState(name))).toEqual([])
    const s = newGame(5)
    equip(s, ['COOK IT', 'SWARM IT'])
    act(s, { type: 'agents/open' })
    const bot = makeBot(PROFILES.expert, 5)
    for (let day = 0; day < 3; day++) playDay(s, bot)
    expect(repeats(s)).toEqual([])
  })

  // Regression (verify-economy-w3e-r1, and the play-test before it): one view of an ordinary COOK IT job showed the
  // same Write line three times and the same Thinking line four. The guard dropped only a line equal to the one right
  // above it, and a 40 s stage prints twice the working lines of the old 20 s one.
  it('prints a working line again only once it has left the screen', () => {
    const s = newGame(5)
    equip(s, ['COOK IT', 'SWARM IT'])
    act(s, { type: 'agents/open' })
    const bot = makeBot(PROFILES.expert, 5)
    const checked = new WeakSet<object>()
    const again: string[] = []
    let working = 0
    for (let day = 0; day < 2; day++)
      playDay(s, bot, (x) => {
        for (const t of x.agents.terminals) {
          const last = t.lines.at(-1)
          if (!last || checked.has(last)) continue
          checked.add(last)
          if (last.kind !== 'tool' && last.kind !== 'think') continue
          working++
          const shown = t.lines.slice(-AGENTS.shownLines, -1)
          if (shown.some((l) => l.text === last.text)) again.push(last.text)
        }
      })
    expect(working).toBeGreaterThan(200)
    expect(again).toEqual([])
  })

  it('fills every placeholder, through days of a bot coding with every card', () => {
    const s = newGame(5)
    equip(s, ['COOK IT', 'SWARM IT', 'LET HIM COOK'])
    const bot = makeBot(PROFILES.expert, 5)
    const seen = new Set<string>()
    for (let day = 0; day < 2; day++)
      playDay(s, bot, (x) => {
        for (const t of x.agents.terminals) {
          for (const l of t.lines) seen.add(l.text)
          seen.add(t.prompt.text)
        }
      })
    expect(seen.size).toBeGreaterThan(100)
    expect([...seen].filter((text) => /\{\w+\}/.test(text))).toEqual([])
  })
})

describe('the bench gauges', () => {
  it('no arrangement of up to three cards is cheaper per point than a lone agent (economy.md)', () => {
    const codes = ['B', 'P', 'T', 'J', 'S']
    const single = gauges(harness('B'), { jobs: 2000 }).costPerPoint
    for (const a of codes)
      for (const b of ['', ...codes])
        for (const c of ['', ...codes]) {
          const h = harness(a + b + c)
          const stages = compile(h)
          // A Swarm at the end changes nothing: that is a lone agent.
          const lone = stages.length === 1 && stages[0]!.kind === 'build' && stages[0]!.agents === 1
          if (!stages.some((st) => st.kind === 'build') || lone) continue
          expect(gauges(h, { jobs: 2000 }).costPerPoint, a + b + c).toBeGreaterThan(single)
        }
  })

  it('read like harness.md 6: swarms are speed for money, planners are fewer bugs, long harnesses buy hands', () => {
    const g = (code: string) => gauges(harness(code), { jobs: 4000 })
    const [b, sb, pb, psbtb] = [g('B'), g('SB'), g('PB'), g('PSBTB')]
    expect(sb.perSec).toBeGreaterThan(1.8 * b.perSec)
    expect(sb.costPerPoint).toBeGreaterThan(1.4 * b.costPerPoint)
    expect(pb.bugsPer1000).toBeLessThan(0.6 * b.bugsPer1000)
    expect(psbtb.handsPer1000).toBeLessThan(0.4 * b.handsPer1000)
  })
})

describe('the bot and fast mode', () => {
  // Regression (verify-money-w3g-r2): with every terminal busy the bot still asked the money to carry one more job of
  // its biggest harness before it went fast, so it sat in Regular with the money for its running jobs in hand, and the
  // season's `held` column counted those seconds as money holding the build back.
  it('goes fast when the money carries the jobs that run, with no terminal free for another', () => {
    const s = newGame(3)
    equip(s, ['COOK IT', 'CRANK IT'])
    goLive(s)
    act(s, { type: 'agents/open' })
    s.money.balance = 1e6
    prompt(s, 1)
    prompt(s, 2)
    playSec(s, 1)
    expect(s.agents.terminals.every((t) => t.job && !t.job.wait)).toBe(true)
    const over = (perSec: number): number => CARRY_SEC * Math.max(0, perSec - incomeRate(s))
    const fastNow = s.agents.burn.perSec * AGENTS.fastCost
    const another = Math.max(...s.agents.harnesses.map((h) => harnessBurn(s, h, true)))
    // Enough for what runs, in fast mode; short of that and one more of its biggest harness.
    s.money.balance = (over(fastNow) + over(fastNow + another)) / 2
    s.money.credit = 0
    const coder = makeCoder()
    const style = { ...CODE_STYLES.keys, fast: true, big: true, thrift: CARRY_SEC }
    const out = codeActions(s, coder, style, { rng: 5 }, false)
    expect(out).toContainEqual({ type: 'agents/fast', on: true })
    expect(coder.heldFast).toBe(false)
  })
})
