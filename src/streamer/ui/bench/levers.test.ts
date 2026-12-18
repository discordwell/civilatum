// The levers of pace as the bench shows them: a line at each control with the sim's numbers, one figure for a job's
// seconds in the terminal and on the bench, and the cheapest lever that brings a forecast past the season inside it.
import { describe, expect, it } from 'vitest'
import { AGENTS, gauges, harnessOf } from '../../sim/systems/agents'
import { buildTo } from '../../sim/systems/build'
import { CLOCK } from '../../sim/systems/clock'
import { act, goLive, newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { advice, cardLine, levers, setupOf, speedLine, termsLine } from './levers'
import { forecast } from './pace'
import { jobTime } from './view'

/**
 * A careful player's bench (play-w3f): day `day`, one terminal in Regular, `made` points yesterday at `points` (no faster
 * than yesterday on the days before it, so yesterday is the pace), the money and a day's income of a first week.
 */
function careful(day: number, points: number, made: number, balance = 30_000): GameState {
  const s = newGame(3)
  buildTo(s, points)
  s.clock.day = day
  s.build.yesterday = { points: made, filed: 0, fixed: 0, stamped: 0, playtests: 0, tierFrom: 2, tierTo: 2 }
  const zero = { subs: 0, donations: 0, gifts: 0, sponsors: 0, payouts: 0, gacha: 0, mail: 0 }
  s.money.yesterday = {
    openBalance: balance - 6_000,
    closeBalance: balance,
    income: { ...zero, subs: 8_000 } as typeof s.money.today.income,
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

  it('the terminals say what another does, and where the worker cap stops them', () => {
    const s = newGame(3)
    expect(termsLine(s)).toMatch(/A second terminal runs another/)
    act(s, { type: 'agents/open' })
    expect(termsLine(s)).toMatch(/^2 jobs at a time: 2× the points/)
  })

  it('a card on the strap says its seconds and money a second; fast mode halves the one and raises the other', () => {
    const s = newGame(3)
    const A = AGENTS
    expect(cardLine('builder', s)).toBe(`${A.stageSec.build} s at ${A.pointsPerSec} pt/s and $${A.workerSec}/s`)
    act(s, { type: 'agents/fast', on: true })
    expect(cardLine('builder', s)).toContain(`${AGENTS.stageSec.build / AGENTS.fastSpeed} s`)
    expect(cardLine('builder', s)).toContain(`$${AGENTS.workerSec * AGENTS.fastCost}/s`)
    expect(cardLine('swarm', s)).toContain(`as ${AGENTS.swarmN}`)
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

  it('names the closest lever when none brings it inside alone, and none it cannot pay a day of', () => {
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

  it('every lever it offers makes the forecast sooner than the desk as it stands', () => {
    const s = careful(4, 1300, 400, 60_000)
    const f = forecast(s)!
    for (const l of levers(s, setupOf(s))!) expect(l.day ?? Infinity).toBeLessThan(f.day ?? Infinity)
  })
})
