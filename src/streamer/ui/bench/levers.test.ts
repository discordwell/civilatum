// The levers of pace as the bench shows them: a line at each control with the sim's numbers, one figure for a job's
// seconds in the terminal and on the bench, and the cheapest lever that brings a forecast past the season inside it.
import { describe, expect, it } from 'vitest'
import { AGENTS, burnRate, gauges, harnessOf, peakAgents } from '../../sim/systems/agents'
import type { Harness, SlotCard } from '../../sim/systems/agents/types'
import { workerCap } from '../../sim/systems/upgrades'
import { buildTo } from '../../sim/systems/build'
import { CLOCK } from '../../sim/systems/clock'
import { act, goLive, newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { SPARE_DAYS, advice, cardLine, deskRate, leverLine, levers, setupOf, speedLine, termsLine } from './levers'
import { forecast } from './pace'
import { fmtMoney } from '../format'
import { jobTime } from './view'

/**
 * A careful player's bench (play-w3f): day `day`, one terminal in Regular, `made` points yesterday at `points` (no
 * faster than yesterday on the days before it, so yesterday is the pace), the money and a day's income of a first week.
 */
function careful(day: number, points: number, made: number, balance = 30_000, subs = 8_000): GameState {
  const s = newGame(3)
  buildTo(s, points)
  s.clock.day = day
  s.build.yesterday = { points: made, filed: 0, fixed: 0, stamped: 0, playtests: 0, tierFrom: 2, tierTo: 2 }
  const zero = { subs: 0, donations: 0, gifts: 0, sponsors: 0, payouts: 0, gacha: 0, mail: 0 }
  s.money.yesterday = {
    openBalance: balance - 6_000,
    closeBalance: balance,
    income: { ...zero, subs } as typeof s.money.today.income,
    spent: { tokens: 2_000, gacha: 0, upgrades: 0 } as typeof s.money.today.spent,
    creditUsed: 0,
    donations: 0,
  } as typeof s.money.today
  s.money.balance = balance
  return s
}

describe('a line at each control', () => {
  it('fast mode says its speed and its money a second, as the sim runs them', () => {
    expect(speedLine()).toContain(`${AGENTS.fastSpeed}× the speed`)
    expect(speedLine()).toContain(`${AGENTS.fastCost}× the money a second`)
  })

  // verify-teach-w3g-r2: "twice the points ... A point costs the same" measured 1.85× the points for 2.0× the money at
  // 8 letters a second (terms-ratio.ts): the line says about, and no longer that a point costs the same.
  it('the terminals say what another does, about, and where the worker cap stops them', () => {
    const s = newGame(3)
    expect(termsLine(s)).toMatch(/A second terminal runs another beside it: about twice the points, for twice the money/)
    act(s, { type: 'agents/open' })
    expect(termsLine(s)).toMatch(/^2 jobs at a time: about 2× the points, for 2× the money a second\.$/)
    expect(termsLine(s)).not.toContain('costs the same')
  })

  // verify-teach-w3g-r1: on the careful day-3 bench (cap 4, COOK IT = Planner + Swarm + Builder, 3 agents), one
  // terminal said a second made "twice the points"; open it, and the same line said the cap runs one job at a time.
  it('never promises twice the points when the worker cap runs one job\'s swarm at a time', () => {
    const s = newGame(3)
    s.agents.cards = [...s.agents.cards, 'planner', 'swarm']
    s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'swarm', 'builder'] }
    expect(peakAgents(s.agents.harnesses[0]!)).toBe(3)
    expect(workerCap(s)).toBe(4)
    const one = termsLine(s)
    expect(one).not.toMatch(/twice/)
    expect(one).toContain('adds about 33%')
    expect(one).toContain('the worker cap of 4 agents runs one 3-agent stage at a time')
    const from = setupOf(s)
    act(s, { type: 'agents/open' })
    expect(termsLine(s)).toContain('runs 1 of these jobs at a time. The rest wait: 2 terminals make 1.3× one\'s')
    // The levers count the second terminal the same way: a third more.
    expect(deskRate(setupOf(s)) / deskRate(from)).toBeCloseTo(4 / 3)
  })

  it('a card on the strap says its seconds and money a second; fast mode halves the one and raises the other', () => {
    const s = newGame(3)
    const A = AGENTS
    const lone: Harness = { spell: 'COOK IT', head: false, slots: ['builder'] }
    expect(cardLine('builder', s, lone)).toBe(`${A.stageSec.build} s at ${A.pointsPerSec} pt/s and ${fmtMoney(A.workerSec)}/s`)
    act(s, { type: 'agents/fast', on: true })
    expect(cardLine('builder', s, lone)).toContain(`${AGENTS.stageSec.build / AGENTS.fastSpeed} s`)
    expect(cardLine('builder', s, lone)).toContain(`${fmtMoney(AGENTS.workerSec * AGENTS.fastCost)}/s`)
    expect(cardLine('swarm', s, lone)).toContain(`as ${AGENTS.swarmN}`)
  })

  // verify-teach-w3g-r1: in COOK IT with the Swarm the Planner's card said $9/s, and the sim billed $9.90/s: the 10% a
  // job of several stages or a swarm pays to coordinate. Each card's money is now what its stage bills in that strap.
  it('a card\'s money a second is what its stage bills in a job of that strap', () => {
    const straps: SlotCard[][] = [['builder'], ['planner', 'builder'], ['planner', 'swarm', 'builder']]
    for (const slots of straps) {
      const s = newGame(3)
      s.agents.cards = ['builder', 'planner', 'swarm']
      const h: Harness = { spell: 'COOK IT', head: false, slots }
      s.agents.harnesses[0] = h
      goLive(s)
      const t = s.agents.terminals[0]!
      act(s, { type: 'agents/chip', term: t.id, chip: 1 })
      act(s, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
      const job = t.job!
      expect(job).not.toBeNull()
      job.stages.forEach((st, i) => {
        const card = st.kind === 'plan' ? 'planner' : 'builder'
        const billed = burnRate(s, Object.assign({}, job, { stage: i }), 1) // one agent: a Swarm's line multiplies it
        expect(cardLine(card, s, h), `${slots.join('+')} ${card}`).toContain(`${fmtMoney(billed)}/s`)
      })
    }
  })
})

describe('one figure for a job\'s seconds', () => {
  it('the terminal\'s start line prints the seconds the bench gives a job', () => {
    for (const fast of [false, true]) {
      const s = newGame(4)
      act(s, { type: 'agents/fast', on: fast })
      goLive(s)
      const t = s.agents.terminals[0]!
      const h = harnessOf(s, t.chip)
      const work = jobTime(h, gauges(h, { jobs: 20 }), fast).work
      act(s, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
      expect(t.job).not.toBeNull()
      const said = t.lines.map((l) => l.text).join('\n')
      // play-w3f: the bench said "A job 90 s" and the terminal "80 s" for the same job.
      expect(said).toContain(`${work} s`)
      expect(jobTime(h, gauges(h, { jobs: 20 }), fast).stages.reduce((a, b) => a + b, 0)).toBe(work)
    }
  })
})

describe('the lever to pull when the pace is past the season', () => {
  it('a careful player is pointed at a second terminal, the cheapest lever that brings the forecast inside', () => {
    const s = careful(3, 600, 300)
    expect(forecast(s)!.word).toBe('past')
    const tip = advice(s, setupOf(s))!
    expect(tip.lever?.id).toBe('terminal')
    expect(tip.lever!.day!).toBeLessThanOrEqual(CLOCK.lastDay)
    expect(tip.lever!.act).toEqual([{ type: 'agents/open' }])
  })

  it('pulling it shows as today\'s change, and the advice stops once the forecast is inside', () => {
    const s = careful(3, 600, 300)
    const from = setupOf(s)
    act(s, ...advice(s, from)!.lever!.act)
    const tip = advice(s, from)!
    expect(tip.today?.word).not.toBe('past')
    expect(tip.lever).toBeNull()
    expect(tip.closest).toBeNull()
  })

  // verify-teach-w3g-r1: a careful player whose day 2 made about 200 points was sent, as the closest lever, to a
  // $10,000 Swarm that left it past the season, while a second terminal and Fast together, both free, reached day
  // 11 to 14.
  it('names two levers together when no single one brings the forecast inside, and one button pulls both', () => {
    const s = careful(3, 450, 200)
    const all = levers(s, setupOf(s))!
    for (const l of all.filter((x) => x.ids.length === 1)) expect(l.word, l.id).toBe('past')
    const tip = advice(s, setupOf(s))!
    expect(tip.lever?.ids).toEqual(['terminal', 'fast'])
    expect(tip.lever!.word).not.toBe('past')
    const line = /^Open a second terminal and turn on Fast: about day \d+, a point costs 1\.25×\.$/
    expect(leverLine(tip.lever!)).toMatch(line)
    expect(tip.lever!.act).toEqual([{ type: 'agents/open' }, { type: 'agents/fast', on: true }])
    const from = setupOf(s)
    act(s, ...tip.lever!.act)
    expect(advice(s, from)!.today?.word).not.toBe('past')
  })

  it('never names a lever that adds nothing on top of the others it is named with', () => {
    const s = careful(10, 1000, 100, 60_000)
    for (const l of levers(s, setupOf(s))!)
      for (const id of l.ids.filter(() => l.ids.length > 1)) {
        const without = levers(s, setupOf(s))!.find((o) => o.id === l.ids.filter((x) => x !== id).join('+'))
        if (without) expect(l.day ?? Infinity, `${l.id} without ${id}`).toBeLessThan(without.day ?? Infinity)
      }
  })

  // verify-teach-w3g-r1: a second terminal said "about day 17" and "about day 19", and after one slow day the next
  // bench read day 21. One stream day is a noisy sample, so a lever that only just reaches the line comes second.
  it('puts a lever that leaves days to spare before one that only just reaches the season', () => {
    const s = careful(3, 560, 280)
    const all = levers(s, setupOf(s))!
    const terminal = all.find((l) => l.id === 'terminal')!
    expect(terminal.word).not.toBe('past')
    expect(terminal.day!).toBeGreaterThan(CLOCK.lastDay - SPARE_DAYS)
    const tip = advice(s, setupOf(s))!
    expect(tip.lever!.day!).toBeLessThanOrEqual(CLOCK.lastDay - SPARE_DAYS)
    expect(tip.lever!.finish).toBeGreaterThan(terminal.finish)
  })

  it('names the closest when nothing it can afford brings it inside, and nothing it cannot pay a day of', () => {
    const slow = careful(10, 1000, 100)
    const tip = advice(slow, setupOf(slow))!
    expect(tip.lever).toBeNull()
    expect(tip.closest).not.toBeNull()
    const broke = careful(3, 600, 300, 0)
    broke.money.yesterday!.income.subs = 0
    const none = advice(broke, setupOf(broke))!
    expect(none.lever).toBeNull()
    expect(none.closest).toBeNull()
  })

  // Found while fixing verify-teach-w3g-r1: a careful player with $17,705 was sent to a $15,000 worker cap; the day's
  // income arrives as the day goes, so the next day's jobs starved at $1 and it made 231 points.
  it('names nothing whose price leaves less than half a day of its tokens in hand', () => {
    const rich = careful(10, 1000, 100, 45_000, 40_000)
    const tip = advice(rich, setupOf(rich))!
    expect(tip.lever?.ids).toContain('cap')
    const thin = careful(10, 1000, 100, tip.lever!.price + tip.lever!.daily / 2 - 1, 40_000)
    const after = advice(thin, setupOf(thin))!
    expect(after.lever?.ids ?? []).not.toContain('cap')
    expect(after.closest?.ids ?? []).not.toContain('cap')
  })

  it('every lever it offers makes the forecast sooner than the desk as it stands', () => {
    const s = careful(4, 1300, 400, 60_000)
    const f = forecast(s)!
    for (const l of levers(s, setupOf(s))!) expect(l.day ?? Infinity).toBeLessThan(f.day ?? Infinity)
  })
})
