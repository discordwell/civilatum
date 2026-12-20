// The levers of pace as the bench shows them: a line at each control with the sim's numbers, one figure for a job's
// seconds in the terminal and on the bench, and the cheapest lever that brings a Late forecast sooner.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AGENTS, burnRate, gauges, harnessOf, peakAgents } from '../../sim/systems/agents'
import type { Harness, SlotCard } from '../../sim/systems/agents/types'
import { workerCap } from '../../sim/systems/upgrades'
import { buildTo } from '../../sim/systems/build'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { dispatch } from '../../sim/core'
import { act, goLive, newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import {
  advice,
  cardLine,
  deskRate,
  leverLine,
  levers,
  needOf,
  setupOf,
  speedLine,
  termsLine,
  wantingLine,
} from './levers'
import { forecast } from './pace'
import { PacePanel } from './Panels'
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
  s.build.yesterday = { points: made, filed: 0, fixed: 0, stamped: 0, playtests: 0, testSec: 0, tierFrom: 2, tierTo: 2 }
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

// user, 2026-12-19: "let's not have a time limit or fail state". Late has no end, so the lever is how to publish
// sooner: under a Late forecast, the cheapest lever the player can afford that brings the day sooner, or, when none is
// affordable, the one that needs the least money and what it lacks. Early and On time are where the score wants them.
describe('the lever to pull when the pace reads Late', () => {
  it('a careful player is pointed at a second terminal, the cheapest lever that brings the publish day sooner', () => {
    const s = careful(3, 600, 300)
    const f = forecast(s)!
    expect(f.word).toBe('late')
    const tip = advice(s, setupOf(s))!
    expect(tip.lever?.id).toBe('terminal')
    expect(tip.lever!.day!).toBeLessThan(f.day!)
    expect(tip.lever!.act).toEqual([{ type: 'agents/open' }])
    expect(tip.wanting).toBeNull()
  })

  it('of the levers it can afford that bring the day sooner, it names the one that finishes the build cheapest', () => {
    const s = careful(10, 1000, 100, 60_000)
    const f = forecast(s)!
    const tip = advice(s, setupOf(s))!
    const sooner = levers(s, setupOf(s))!.filter((l) => l.day !== null && l.day < f.day!)
    expect(sooner.length).toBeGreaterThan(1)
    for (const l of sooner.filter((x) => needOf(x, 8_000) <= 60_000))
      expect(tip.lever!.finish, l.id).toBeLessThanOrEqual(l.finish)
  })

  it('pulling it shows as today\'s change, sooner, and any lever named after it is sooner still', () => {
    const s = careful(3, 600, 300)
    const from = setupOf(s)
    const before = forecast(s)!.day!
    act(s, ...advice(s, from)!.lever!.act)
    const tip = advice(s, from)!
    expect(tip.today!.day!).toBeLessThan(before)
    if (tip.lever) expect(tip.lever.day!).toBeLessThan(tip.today!.day!)
  })

  it('names nothing to a run whose forecast is Early or On time', () => {
    for (const [day, points, made] of [
      [3, 6000, 3500],
      [7, 6000, 1300],
    ]) {
      const s = careful(day!, points!, made!, 60_000)
      expect(forecast(s)!.word).not.toBe('late')
      expect(advice(s, setupOf(s))).toMatchObject({ lever: null, wanting: null })
    }
  })

  // verify-teach-w3g-r1: a careful player whose day 2 made about 200 points was sent to a $10,000 Swarm that did little,
  // while a second terminal and Fast together, both free, did far more.
  it('names two levers together when that is the cheapest, and one button pulls both', () => {
    const s = careful(3, 450, 200)
    const tip = advice(s, setupOf(s))!
    expect(tip.lever).not.toBeNull()
    for (const l of levers(s, setupOf(s))!) {
      if (l.ids.length === 2 && l.ids.includes('terminal') && l.ids.includes('fast')) {
        expect(leverLine(l)).toMatch(/^Open a second terminal and turn on Fast: about day \d+, a point costs 1\.25×\.$/)
        expect(l.act).toEqual([{ type: 'agents/open' }, { type: 'agents/fast', on: true }])
      }
    }
  })

  it('never names a lever that adds nothing on top of the others it is named with', () => {
    const s = careful(10, 1000, 100, 60_000)
    for (const l of levers(s, setupOf(s))!)
      for (const id of l.ids.filter(() => l.ids.length > 1)) {
        const without = levers(s, setupOf(s))!.find((o) => o.id === l.ids.filter((x) => x !== id).join('+'))
        if (without) expect(l.day ?? Infinity, `${l.id} without ${id}`).toBeLessThan(without.day ?? Infinity)
      }
  })

  // land-day1-w3h: since money binds, most careful players can afford no lever on day 2's bench, and the bench said
  // nothing. It names the lever that needs the least, what it costs, how much is missing, and what earns it.
  it('names the lever that needs the least, its money, what is missing and what earns it, when it can afford none', () => {
    const broke = careful(3, 600, 300, 0)
    broke.money.yesterday!.income.subs = 0
    broke.money.yesterday!.income.donations = 1_234
    const tip = advice(broke, setupOf(broke))!
    expect(tip.lever).toBeNull()
    const w = tip.wanting!
    expect(w.lever.id).toBe('terminal')
    expect(w.have).toBe(0)
    expect(w.need).toBeGreaterThan(0)
    expect(w.earned).toBe(1_234)
    const line = wantingLine(w)
    const need = fmtMoney(w.need)
    expect(line).toContain(`It needs ${need} in hand so the money lasts the day: ${need} short.`)
    expect(line).toContain(`the last stream earned ${fmtMoney(1_234)}.`)
    expect(line).not.toContain('Regular')
  })

  // land-screens-w3i held a93e080: a careful player with $13,684 and Fast on (seed 9, day 5, a stream that made
  // $32,955) was told a free second terminal was affordable, since a day of its tokens at the run's pace fit the money
  // and the day's income; opened, its jobs waited 135 s for money and the publish day came 2 days later. Money was the
  // limit (user, 2026-12-14: "money is your primary limit"): the bench says what it needs and the cheaper point.
  it('calls a lever affordable only when the money and a day\'s income run its desk all day in Regular', () => {
    const fastBench = (balance: number): GameState => {
      const s = careful(3, 600, 300, balance, 8_000)
      act(s, { type: 'agents/fast', on: true })
      return s
    }
    const terminal = (s: GameState) => levers(s, setupOf(s))!.find((l) => l.id === 'terminal')!
    const l = terminal(fastBench(0))
    const dayAtPace = Math.max(l.daily / 8, l.daily - 8_000)
    const short = fastBench(l.carry - 8_000 - 1)
    expect(short.money.balance).toBeGreaterThan(dayAtPace) // a day at the run's pace fits, as on seed 9's bench
    const tip = advice(short, setupOf(short))!
    expect(tip.lever?.ids ?? []).not.toContain('terminal')
    expect(tip.wanting?.lever.id).toBe('terminal')
    const line = wantingLine(tip.wanting!)
    expect(line).toContain(`It needs ${fmtMoney(l.carry - 8_000)} in hand so the money lasts the day: $1 short.`)
    const point = +(AGENTS.fastSpeed / AGENTS.fastCost).toFixed(2)
    expect(line).toContain(`Fast is on: in Regular a point costs ${point}×, so the same money builds more.`)
    const enough = fastBench(l.carry - 8_000)
    expect(advice(enough, setupOf(enough))!.lever?.id).toBe('terminal')
  })

  // Found while fixing verify-teach-w3g-r1: a careful player with $17,705 was sent to a $15,000 worker cap; the day's
  // income arrives as the day goes, so the next day's jobs starved at $1 and it made 231 points.
  // The day's income is $80,000, enough that the end of the day (Lever.carry) asks less than the start does here.
  it('names nothing to pull whose price leaves less than half a day of its tokens in hand', () => {
    const rich = careful(10, 1000, 100, 45_000, 80_000)
    const caps = levers(rich, setupOf(rich))!.filter((l) => l.ids.includes('cap'))
    expect(caps.length).toBeGreaterThan(0)
    const least = Math.min(...caps.map((l) => l.price + l.daily / 2))
    expect(least).toBe(Math.min(...caps.map((l) => needOf(l, 80_000))))
    const thin = careful(10, 1000, 100, least - 1, 80_000)
    const after = advice(thin, setupOf(thin))!
    expect(after.lever).not.toBeNull()
    expect(after.lever!.ids).not.toContain('cap')
  })

  it('every lever it offers makes the forecast sooner than the desk as it stands', () => {
    const s = careful(4, 1300, 400, 60_000)
    const f = forecast(s)!
    for (const l of levers(s, setupOf(s))!) expect(l.day ?? Infinity).toBeLessThan(f.day ?? Infinity)
  })

  // fix-screens-w3i-r1: a careful run (seed 1211, day 7) with Fast on, a Swarm harness and 8 agents had no lever left
  // that brings the day sooner, and its Late bench said nothing.
  it('says no lever is left, and what still makes points, when the desk has pulled every one', () => {
    const s = careful(10, 1000, 100, 60_000)
    for (let n = s.agents.terminals.length; n < AGENTS.maxTerminals; n++) act(s, { type: 'agents/open' })
    act(s, { type: 'agents/fast', on: true })
    s.agents.cards.push('swarm')
    s.mods.owned.push('workers8', 'workers16', 'workers32')
    expect(forecast(s)!.word).toBe('late')
    const tip = advice(s, setupOf(s))!
    expect(tip).toMatchObject({ lever: null, wanting: null, maxed: true })
    const panel = renderToStaticMarkup(<PacePanel s={s} />)
    expect(panel).toContain('No lever left brings it sooner. Keep a prompt in every terminal.')
  })

  // verify-screens-w3i-r1: the day after a stream that died with nothing billed, a channel with $196 was told a second
  // terminal was an affordable way to publish sooner (its money was billed from yesterday's tokens: $0). Taken, its jobs
  // waited for money 182-245 s of the day and the next forecast came later than without it.
  it('calls nothing affordable to a channel whose money cannot pay the run\'s own pace', () => {
    const s = newGame(4)
    const careful = makeBot(PROFILES.careful, 4)
    playDay(s, careful)
    playDay(s, careful)
    playDay(s, makeBot(PROFILES.absent, 4))
    expect(s.clock.endedBy).toBe('dead')
    dispatch(s, { type: 'clock/nextDay' })
    Object.assign(s.money.yesterday!, { creditUsed: 0 }) // the verifier's stream billed nothing before chat left
    s.money.yesterday!.spent.tokens = 0
    s.money.balance = 196
    expect(forecast(s)!.word).toBe('late')
    const tip = advice(s, setupOf(s))!
    expect(tip.lever).toBeNull()
    expect(tip.wanting!.need).toBeGreaterThan(196)
  })
})
