// The levers of pace as the bench shows them: a line at each control with the sim's numbers, one figure for a job's
// seconds in the terminal and on the bench, and the lever that brings the publish day sooner for one pair of hands.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AGENTS, burnRate, gauges, harnessOf, peakAgents } from '../../sim/systems/agents'
import type { Harness, SlotCard } from '../../sim/systems/agents/types'
import { workerCap } from '../../sim/systems/upgrades'
import { buildTo } from '../../sim/systems/build'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { createGame, dispatch } from '../../sim/core'
import { SENSES, notePromptKey } from '../../sim/systems/senses'
import { act, goLive, newGame, playSec } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { gauges as measureGauges } from '../../sim/systems/agents/measure'
import { capped, jobsTheCapRuns, paceRatio } from './hands'
import {
  advice,
  afford,
  cardLine,
  costlyLine,
  deskRate,
  leverLine,
  levers,
  needOf,
  needsLine,
  setupOf,
  speedLine,
  termsLine,
  todayLine,
  typingLine,
  wantingLine,
} from './levers'
import { dayAt, forecast } from './pace'
import { Gauges, PacePanel, useGauges } from './Panels'
import { fmtMoney } from '../format'
import { LEVER_TEXT } from '../../content/screens'
import { jobTime } from './view'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

/**
 * A careful player's bench (play-w3f): day `day`, one terminal in Regular, `made` points yesterday at `points` (no
 * faster than yesterday on the days before it, so yesterday is the pace), the money and a day's income of a first week.
 */
function careful(day: number, points: number, made: number, balance = 60_000, subs = 16_000): GameState {
  const s = newGame(3)
  buildTo(s, points)
  s.clock.day = day
  s.build.yesterday = { points: made, filed: 0, fixed: 0, stamped: 0, playtests: 0, testSec: 0, tierFrom: 2, tierTo: 2 }
  const zero = { subs: 0, donations: 0, gifts: 0, sponsors: 0, payouts: 0, gacha: 0, mail: 0 }
  s.money.yesterday = {
    openBalance: balance - 12_000,
    closeBalance: balance,
    income: { ...zero, subs } as typeof s.money.today.income,
    spent: { tokens: 4_000, gacha: 0, upgrades: 0 } as typeof s.money.today.spent,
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

  // play3-season: the second terminal's line said "about twice the points"; for the scripted person, who types every
  // prompt, a second made 1.7x on day 2 (notes/build-bench-w3o grid): the line says the model's figure for one pair of
  // hands, and that the prompts grow with it.
  it('the terminals say what one more does for one pair of hands, and never twice the points', () => {
    const s = newGame(3)
    const one = setupOf(s)
    const x = +paceRatio({ ...one, terms: 2 }, one).toFixed(1)
    expect(x).toBeGreaterThan(1.2)
    expect(x).toBeLessThan(2)
    expect(termsLine(s)).toBe(`One job at a time. A second makes about ${x}× the points for one pair of hands, and ${x}× the prompts to type.`)
    act(s, { type: 'agents/open' })
    const two = setupOf(s)
    const y = +paceRatio({ ...two, terms: 3 }, two).toFixed(1)
    expect(termsLine(s)).toBe(`2 jobs at a time. A third makes about ${y}× the points for one pair of hands, and ${y}× the prompts.`)
    act(s, { type: 'agents/open' }, { type: 'agents/open' })
    expect(termsLine(s)).toBe('4 jobs at a time: every terminal the desk holds.')
    for (const line of [termsLine(s)]) expect(line).not.toMatch(/twice/)
  })

  // play3-season: "Mash: ... Sooner prompts, same price" had one right answer and said nothing of what Type gives.
  // verify-bench-w3o-r1: the longer line that replaced it wrapped Go live and the harness tabs onto two lines.
  it('Type and Mash say what each does, in no more letters than the line the header was laid out for', () => {
    expect(typingLine()).toBe('Mash: any key types. Typing while you talk wows chat 2× sooner')
    expect(typingLine().length).toBeLessThanOrEqual('Mash: any key types the next letter. Sooner prompts, same price'.length)
    // What it says of the sim: talking while typed keys go in fills the two-track combo twice as fast as mashed ones.
    const combo = (mash: boolean): number => {
      const s = newGame(3)
      act(s, { type: 'stream/senses', mic: 'level', camera: false })
      goLive(s)
      playSec(s, SENSES.talkHoldSec + 2, (x) => {
        act(x, { type: 'stream/voice', speaking: true, level: 0.6, yell: false })
        notePromptKey(x, { mash, words: ['make', 'the', 'cars', 'fly'] })
      })
      return s.senses.twoTrack.combo
    }
    expect(combo(false)).toBeGreaterThan(0)
    expect(combo(false) / combo(true)).toBeCloseTo(2, 1)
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
    const from = setupOf(s)
    const add = Math.round(100 * (paceRatio({ ...from, terms: 2 }, from) - 1))
    const runs = +jobsTheCapRuns(from).toFixed(1)
    expect(runs).toBeLessThan(2) // the cap's 4 agents run less than two of these 3-agent jobs
    expect(one).toBe(`One job at a time. A second adds about ${add}%: the worker cap of 4 agents runs about ${runs} of these jobs at once.`)
    act(s, { type: 'agents/open' })
    expect(termsLine(s)).toMatch(new RegExp(`^2 terminals, and the worker cap of 4 agents runs about ${runs} of their jobs at once: (a third adds about \\d+%|on this strap a third adds nothing)\\.$`))
    // What the money must carry counts the second terminal the same way: the cap's jobs, not two.
    expect(deskRate(setupOf(s)) / deskRate(from)).toBeCloseTo(jobsTheCapRuns(from))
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

// A person's bench on day 2 (fix-person-w3m-r2's lever table): one terminal running COOK IT as two Builders, the first
// build reached so the Swarm and the Climbing Harness are for sale, the money of a first week.
function personBench(): GameState {
  const s = careful(3, 600, 300, 120_000, 60_000)
  s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['builder', 'builder'] }
  return s
}

// The bench names, for one pair of hands, the lever the money carries that brings the publish day soonest, whatever its
// kind, and says what a lever that adds typing costs the stream (build-lever-w3q: measured to publishing, a terminal or
// Fast brought the person's day sooner on nearly every bench, notes/lever-to-publishing.md). Wave 3o's rule, `keeps`,
// named only a lever that adds no typing (play3-season: the first lever each morning made a keys stream worse each time;
// fix-person-w3m-r2: the bench named a terminal or Fast first on 47 of 48 of the person's benches); it stays for the
// measurement, and the tests of it ask for it by name.
describe('the lever to pull', () => {
  // verify-bench-w3o-r1: a new run's strap was made one Builder, and the first night and day 2's bench then said "Fill
  // harness 1 from its COOK IT recipe", Builder + the tired Builder, which for one pair of hands made more points, income
  // and money over the first three days on every seed. A new run starts on the strap its first advice would fill.
  it('starts a new run on the strap its first advice would fill: no fill lever on its first benches', () => {
    for (const seed of [4631, 4651, 4652]) {
      const s = newGame(seed)
      expect(s.agents.harnesses[0]!.slots, `seed ${seed}`).toEqual(['builder', 'builder'])
      playDay(s, makeBot(PROFILES.brute, seed)) // a player who leaves the strap as it comes
      dispatch(s, { type: 'clock/nextDay' })
      expect(s.agents.harnesses[0]!.slots, `seed ${seed}`).toEqual(['builder', 'builder'])
      expect(levers(s, setupOf(s))?.flatMap((l) => l.ids) ?? [], `seed ${seed}`).not.toContain('fill')
    }
  })

  // build-lever-w3q: the score is the day of publishing, and a second terminal on day 2 brought the person's day 10 to
  // 11 sooner (seeds 4201-4208), while wave 3o's rule named nothing there.
  it('names the soonest lever the money carries, whatever its kind, and says when it adds typing', () => {
    const s = personBench()
    const f = forecast(s)!
    const m = s.money.yesterday!
    const income = Object.values(m.income).reduce((x, y) => x + y, 0) - m.spent.gacha
    const all = levers(s, setupOf(s))!
    const carried = all.filter((l) => l.day! < f.day! && afford(l, income) <= s.money.balance)
    const tip = advice(s, setupOf(s))!
    expect(tip.lever).not.toBeNull()
    expect(tip.lever!.day).toBe(Math.min(...carried.map((l) => l.day!)))
    expect(tip.lever!.stream).toBeGreaterThan(0) // on this bench every lever left adds typing
    expect(leverLine(tip.lever!)).toMatch(/ It adds prompts to type, and chat pays less while you type\.$/)
    const panel = renderToStaticMarkup(<PacePanel s={s} />)
    expect(panel).toContain(`data-lever="${tip.lever!.id}"`)
    expect(text(panel)).toContain('It adds prompts to type, and chat pays less while you type.')
    expect(text(panel)).not.toMatch(/would bring the day sooner/)
    // A lever that adds no typing says nothing of it.
    const keep = all.find((l) => l.stream === 0)!
    expect(leverLine(keep)).not.toContain('prompts to type')
  })

  it('under wave 3o\'s rule, names one that leaves the stream as it is, never a terminal or Fast', () => {
    const s = personBench()
    const f = forecast(s)!
    const tip = advice(s, setupOf(s), 'keeps')!
    expect(tip.lever).not.toBeNull()
    expect(tip.lever!.stream).toBe(0)
    expect(tip.lever!.day!).toBeLessThan(f.day!)
    expect(tip.lever!.ids).toEqual(['swarm', 'climbing']) // the Swarm's job as long as two Builders': no more prompts
    expect(leverLine(tip.lever!)).toMatch(
      /^Buy the Swarm and the Climbing Harness, then fill harness 1 from its COOK IT recipe: about day \d+, \d+ days? sooner, \$30,000 in the shop/,
    )
    const all = levers(s, setupOf(s))!
    for (const id of ['terminal', 'fast']) expect(all.find((x) => x.id === id)!.stream, id).toBeGreaterThan(0)
  })

  it('never names the worker cap, the second harness, or a strap whose new sleeves no card owned fills', () => {
    const s = careful(3, 600, 300, 120_000, 60_000) // only a Builder owned: Climbing's third sleeve would stay empty
    s.agents.harnesses[0] = { spell: 'LOCK IN', head: false, slots: ['builder', null] } // a recipe with no Swarm
    const ids = levers(s, setupOf(s))!.flatMap((l) => l.ids)
    expect(ids).not.toContain('climbing')
    for (const l of levers(personBench(), setupOf(personBench()))!) {
      const weighed = ['terminal', 'terminals2', 'terminals3', 'fast', 'swarm', 'climbing', 'chestRig', 'racing', 'exo', 'conductor', 'ring', 'fill']
      expect(l.ids.filter((id) => !weighed.includes(id))).toEqual([])
      if (l.ids.includes('climbing')) expect(l.ids).toContain('swarm')
    }
  })

  // build-lever-w3q: "Income lost on the way is a cost to state, not a veto, unless the run goes broke for it." On person
  // seed 5702's day-2 bench the soonest lever by the model was a second terminal, Fast and the Swarm; taken, its money ran
  // out within two minutes, its first day built 519 points (1,302 with the money topped up), and the next bench said day
  // 19 where it had said 10. A lever that adds typing is named only when the money in hand and the income it leaves
  // carry its desk all day in its own mode.
  it('names no lever that adds typing whose desk the money and the income it leaves cannot carry all day', () => {
    const s = createGame(5702)
    const bot = makeBot(PROFILES.person, 5702)
    while (!(s.clock.phase === 'bench' && s.clock.day === 2)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    const m = s.money.yesterday!
    const income = Object.values(m.income).reduce((x, y) => x + y, 0) - m.spent.gacha
    const all = levers(s, setupOf(s))!
    const fast = all.find((l) => l.id === 'terminal+fast+swarm')!
    expect(fast.day!).toBeLessThan(forecast(s)!.day!)
    expect(needOf(fast, income)).toBeLessThanOrEqual(s.money.balance) // the money rule alone carries it
    expect(fast.burn - Math.max(0, income - fast.stream) + fast.price).toBeGreaterThan(s.money.balance)
    const l = advice(s, setupOf(s))!.lever!
    expect(l.id).not.toBe(fast.id)
    expect(l.stream).toBeGreaterThan(0)
    expect(l.price + l.burn - Math.max(0, income - l.stream)).toBeLessThanOrEqual(s.money.balance)
  })

  // The brief (build-bench-w3o): "The bench never names ... Climbing on day 2". On the person's day 2, Builder + Builder
  // on one terminal, every lever left adds typing. verify-bench-w3o-r1: offered beside its cost ("Sooner, at a cost to
  // the stream: Buy the Swarm ..."), it made the person more points and less income on all 16 day-2 benches of seeds
  // 4601-4608; and with the money short, "once you can pay for it" named Fast or a terminal. Now none is named, under any
  // heading: the bench says that each adds typing, and what a day sooner needs.
  // The first night and day 2 (build-lever-w3q): Builder + Builder on one terminal, every lever left adds typing. Wave 3o
  // named none of them and said each adds typing; measured to publishing each brought the day sooner. Now the bench
  // names one with its button and its cost, and with no money for any, the one that needs least and what earns it.
  it('names a lever on day 2 that adds typing, with its button and its cost, or the one to save for', () => {
    for (const balance of [120_000, 0]) {
      const s = careful(2, 600, 600, balance, 60_000)
      s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['builder', 'builder'] }
      const all = levers(s, setupOf(s))!
      expect(all.flatMap((l) => l.ids)).not.toContain('climbing')
      expect(all.every((l) => l.stream > 0)).toBe(true)
      const tip = advice(s, setupOf(s))!
      expect(tip.costly).toBeNull()
      const l = tip.lever ?? tip.wanting?.lever
      expect(l, String(balance)).toBeTruthy()
      expect(balance > 0 ? tip.lever : tip.wanting).not.toBeNull()
      const panel = text(renderToStaticMarkup(<PacePanel s={s} />))
      expect(panel).toContain(balance > 0 ? LEVER_TEXT.sooner : LEVER_TEXT.wanting)
      expect(panel).toContain(leverLine(l!))
      expect(panel).toContain('It adds prompts to type, and chat pays less while you type.')
      expect(panel).not.toContain('lever')
    }
  })

  // verify-lever-w3q-r1: "Open a third terminal" to save for, "$12,663 short", opened the terminal at a click: the
  // button pulled what its line said the money could not carry yet. Now such a lever with nothing to buy is a line and
  // not a button; one with a part to buy keeps a button, which opens that part's shop row and pulls nothing.
  it('gives a lever the money cannot carry yet no button that pulls it', () => {
    const decode = (h: string): string => h.replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
    const buttons = (s: GameState): string[] =>
      [...renderToStaticMarkup(<PacePanel s={s} />).matchAll(/<button class="bn-lever-go[^"]*">([^<]*)</g)].map((m) => decode(m[1]!))
    const broke = careful(2, 600, 600, 0, 60_000)
    broke.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['builder', 'builder'] }
    const want = advice(broke, setupOf(broke))!.wanting!.lever
    expect(want.buy).toEqual([])
    expect(want.act.length).toBeGreaterThan(0) // pulled, it would open the terminal now
    expect(buttons(broke)).toEqual([])
    expect(decode(text(renderToStaticMarkup(<PacePanel s={broke} />)))).toContain(leverLine(want))
    const rich = careful(2, 600, 600, 120_000, 60_000)
    rich.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['builder', 'builder'] }
    expect(buttons(rich).length).toBe(1)
    // A part to buy, short of the money: a button that opens its shop row (act is empty: it pulls nothing).
    const s = careful(6, 2_000, 700, 42_000, 120_000)
    act(s, { type: 'agents/open' }, { type: 'agents/open' })
    s.agents.cards.push('planner', 'swarm', 'tester')
    s.agents.strap = 'chestRig'
    s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'swarm', 'builder', 'tester'] }
    const w = advice(s, setupOf(s))!.wanting!.lever
    expect(w.buy).toEqual(['conductor'])
    expect(w.act).toEqual([])
    expect(buttons(s)).toEqual([leverLine(w)])
  })

  // verify-lever-w3q-r1: on personMic seed 5206's day 2 the bench named the second, third and fourth terminals with
  // $37,475 in hand; the person's own shop then spent the money (Auto-Spin among it), four terminals ran it to $2 at about
  // 190 s, jobs waited for money, and the stream died at 199 s. Nothing on the bench had said the desk now outran the
  // money. A desk grown at the bench (terminals, Fast) is weighed, after the shop, by the end of the day of the rule a
  // lever is named by; not a purchase alone, nor by the start-of-day share, which called a careful player's purchases on
  // one terminal short (12 and 46 of 88 benches, whose jobs then waited 2 to 3 s a day for money).
  it('says when the changes made on the bench leave a desk the money no longer carries all day', () => {
    const s = createGame(5206)
    const bot = makeBot(PROFILES.personMic, 5206)
    while (!(s.clock.phase === 'bench' && s.clock.day === 2)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    const from = setupOf(s)
    const panel = (x: GameState): string => text(renderToStaticMarkup(<PacePanel s={x} from={from} />))
    const l = advice(s, from)!.lever!
    expect(l.ids).toContain('terminals3')
    act(s, ...l.rest)
    expect(advice(s, from)!.short).toBeNull() // the lever the money carries, taken: nothing to say
    expect(panel(s)).not.toContain('This desk can burn')
    act(s, { type: 'mods/buy', id: 'autoSpin' })
    const short = advice(s, from)!.short!
    expect(short.have).toBe(s.money.balance + s.money.credit)
    expect(short.need).toBeGreaterThan(short.have)
    expect(panel(s)).toContain(`This desk can burn more than you have tonight: ${fmtMoney(short.need)} in hand lasts it to midnight, `)
    // The same purchase with the one terminal the bench opened with: the money still carries that desk.
    for (const t of s.agents.terminals.slice(from.terms)) act(s, { type: 'agents/close', term: t.id })
    expect(s.agents.terminals.length).toBe(from.terms)
    expect(advice(s, from)!.short).toBeNull()
    expect(panel(s)).not.toContain('This desk can burn')
    // A careful player's own purchases on its one terminal, the desk as it opened: its jobs waited 0 s for money on
    // both days (shopshort.ts).
    const c = createGame(5201)
    const careful = makeBot(PROFILES.careful, 5201)
    for (const [day, ids] of [
      [2, ['planner', 'climbing', 'tester']],
      [7, ['chestRig']],
    ] as const) {
      while (!(c.clock.phase === 'bench' && c.clock.day === day)) {
        if (c.clock.phase === 'summary') dispatch(c, { type: 'clock/nextDay' })
        else playDay(c, careful)
      }
      const b = structuredClone(c)
      const opened = setupOf(b)
      for (const id of ids) act(b, { type: 'agents/buy', id })
      expect(b.money.today.spent.upgrades, `day ${day}`).toBeGreaterThan(0)
      expect(advice(b, opened)!.short, `day ${day}`).toBeNull()
    }
  }, 120_000)

  // build-lever-w3q: "Income lost on the way is a cost to state, not a veto, unless the run goes broke for it." On person
  // seed 5702's day-2 bench the soonest lever by the model was a second terminal, Fast and the Swarm; taken, its money ran
  // out within two minutes, its first day built 519 points (1,302 with the money topped up), and the next bench said day
  // 19 where it had said 10. A lever that adds typing is named only when the money in hand and the income it leaves
  // carry its desk all day in its own mode.
  it('names no lever that adds typing whose desk the money and the income it leaves cannot carry all day', () => {
    const s = createGame(5702)
    const bot = makeBot(PROFILES.person, 5702)
    while (!(s.clock.phase === 'bench' && s.clock.day === 2)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    const m = s.money.yesterday!
    const income = Object.values(m.income).reduce((x, y) => x + y, 0) - m.spent.gacha
    const all = levers(s, setupOf(s))!
    const fast = all.find((l) => l.id === 'terminal+fast+swarm')!
    expect(fast.day!).toBeLessThan(forecast(s)!.day!)
    expect(needOf(fast, income)).toBeLessThanOrEqual(s.money.balance) // the money rule alone carries it
    expect(fast.burn - Math.max(0, income - fast.stream) + fast.price).toBeGreaterThan(s.money.balance)
    const l = advice(s, setupOf(s))!.lever!
    expect(l.id).not.toBe(fast.id)
    expect(l.stream).toBeGreaterThan(0)
    expect(l.price + l.burn - Math.max(0, income - l.stream)).toBeLessThanOrEqual(s.money.balance)
  })

  // The brief (build-bench-w3o): "The bench never names ... Climbing on day 2". verify-bench-w3o-r1: offered beside its
  // cost ("Sooner, at a cost to the stream: Buy the Swarm ..."), it made the person more points and less income on all
  // 16 day-2 benches of seeds 4601-4608. Under wave 3o's rule none is named, under any heading: the bench says that each
  // adds typing, and what a day sooner needs.
  it('under wave 3o\'s rule, names no lever on day 2 and says each adds typing', () => {
    for (const balance of [120_000, 0]) {
      const s = careful(2, 600, 600, balance, 60_000)
      s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['builder', 'builder'] }
      const tip = advice(s, setupOf(s), 'keeps')!
      expect(tip).toMatchObject({ lever: null, wanting: null, maxed: false })
      // verify-bench-w3o-r2: "Each lever that brings it sooner ..." named no lever and said "lever", a word explained
      // nowhere; a broke player heard nothing of money. It names them, and with no money for one, that chat pays.
      expect(tip.costly).toEqual({ kinds: ['a second terminal', 'Fast', 'the Swarm'], paid: balance > 0 })
      expect(costlyLine(tip.costly!)).toBe(
        balance > 0
          ? 'A second terminal, Fast or the Swarm would bring the day sooner, but each adds prompts to type while chat waits.'
          : 'A second terminal, Fast or the Swarm would bring the day sooner once chat pays for them, but each adds prompts to type while chat waits.',
      )
      expect(tip.needs).not.toBeNull()
    }
    for (const x of [personBench(), careful(4, 1300, 400, 120_000), careful(3, 600, 300, 0)]) {
      const a = advice(x, setupOf(x), 'keeps')!
      for (const l of [a.lever, a.wanting?.lever]) if (l) expect(l.stream, l.id).toBe(0)
    }
  })

  it('buys in the shop and then names the recipe that puts the cards to work', () => {
    const s = personBench()
    const l = advice(s, setupOf(s), 'keeps')!.lever!
    expect(l.act).toEqual([]) // nothing free in it: its button goes to the shop
    expect(l.shop).toBe('[data-unlock="swarm"]')
    act(s, { type: 'agents/buy', id: 'swarm' }, { type: 'agents/buy', id: 'climbing' })
    const next = advice(s, setupOf(s), 'keeps')!
    expect(next.lever!.ids).toEqual(['fill'])
    expect(leverLine(next.lever!)).toMatch(/^Fill harness 1 from its COOK IT recipe: about day \d+/)
    act(s, ...next.lever!.act)
    expect(s.agents.harnesses[0]!.slots).toEqual(['swarm', 'builder', 'builder'])
  })

  // play3-season: "Day 4 bench: 'day 10, On time' and no lever line, on the day a player aiming at Early most wants one."
  // The person's desk of days 4 to 6 (three terminals, the Climbing Harness with a Planner and a Tester), On time.
  it('names a lever under an On time forecast too, and how many days sooner it makes it', () => {
    const s = careful(7, 6000, 1300, 400_000, 120_000)
    s.agents.cards.push('planner', 'tester')
    s.agents.strap = 'climbing'
    s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'builder', 'tester'] }
    act(s, { type: 'agents/open' }, { type: 'agents/open' })
    expect(forecast(s)!.word).toBe('onTime')
    const l = advice(s, setupOf(s))!.lever
    expect(l).not.toBeNull()
    expect(l!.stream).toBe(0)
    expect(leverLine(l!)).toMatch(/about day \d+, (1 day|\d+ days) sooner/)
    expect(l!.sooner).toBe(forecast(s)!.day! - l!.day!)
  })

  // verify-bench-w3o-r2 (v-person-4712-d4, the Chest Rig bought and filled as the bench advised, $25,720 in hand): the
  // bench never weighed the Conductor, on sale beside it at $20,000, and said "Each lever that brings it sooner adds
  // prompts to type while chat waits."; on keys 4743's day 9 "No lever left brings it sooner.". Taken, the Conductor
  // made the person more points and more income on 18 of 18 benches (seeds 4771-4776). COOK IT's recipe leaves the head
  // ring empty, so the lever puts it there.
  it('weighs the Conductor once the Chest Rig is owned: bought, then put on the head ring, and kept there by a fill', () => {
    const rig = (balance: number): GameState => {
      const s = careful(6, 2_000, 700, balance, 120_000)
      act(s, { type: 'agents/open' }, { type: 'agents/open' })
      s.agents.cards.push('planner', 'swarm', 'tester')
      s.agents.strap = 'chestRig'
      s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'swarm', 'builder', 'tester'] }
      return s
    }
    const s = rig(300_000)
    const all = levers(s, setupOf(s))!
    const c = all.find((l) => l.id === 'conductor')!
    expect(c.stream).toBe(0) // it takes the typing off the hands
    expect(c.day!).toBeLessThan(forecast(s)!.day!)
    const tip = advice(s, setupOf(s))!
    expect(tip.lever!.ids).toContain('conductor')
    expect(tip.costly).toBeNull()
    expect(tip.maxed).toBe(false)
    expect(renderToStaticMarkup(<PacePanel s={s} />)).not.toContain('adds prompts to type')
    expect(leverLine(c)).toMatch(/^Buy the Conductor, then put it on harness 1's head ring: about day \d+, \d+ days? sooner, \$40,000 in the shop/)
    // Bought in the shop, the next lever is the ring, and its button puts the Conductor on it.
    act(s, { type: 'agents/buy', id: 'conductor' })
    const ring = advice(s, setupOf(s))!.lever!
    expect(ring.ids).toContain('ring')
    expect(leverLine(ring)).toMatch(/put the Conductor on harness 1's head ring/i)
    act(s, ...ring.act)
    expect(s.agents.harnesses[0]!.head).toBe(true)
    // A fill of COOK IT's recipe (its ring is empty) keeps the Conductor on.
    s.agents.harnesses[0]!.slots = ['builder', 'builder', null, null]
    const fill = levers(s, setupOf(s))!.find((l) => l.id === 'fill')!
    expect(leverLine(fill)).toMatch(/^Fill harness 1 from its COOK IT recipe: about day/) // nothing of a ring kept
    expect(fill.work).toEqual([
      { type: 'agents/spell', harness: 1, spell: 'COOK IT', preset: true },
      { type: 'agents/head', harness: 1, on: true },
    ])
    act(s, ...fill.act)
    expect(s.agents.harnesses[0]).toMatchObject({ head: true, slots: ['planner', 'swarm', 'builder', 'tester'] })
    // Short of the money it needs, Late, it is the one to save for under wave 3o's rule, never "each adds prompts".
    const short = rig(42_000)
    const want = advice(short, setupOf(short), 'keeps')!
    expect(want.lever).toBeNull()
    expect(want.wanting?.lever.ids).toContain('conductor')
    expect(want.costly).toBeNull()
  })

  // fix-bench-w3o-r2 (gaugecheck.ts on the catalogue's Conductor benches): with the Conductor on and the worker cap of 4,
  // a Swarm put in made the day later, and the line named no gauge: Hands read 0 both ways and Speed was better. Under
  // the cap a point that takes more agent time is fewer points, and the line says so.
  it('names Cost when the worker cap makes a change later', () => {
    const s = careful(6, 2_000, 700, 300_000, 120_000)
    act(s, { type: 'agents/open' }, { type: 'agents/open' })
    s.agents.cards.push('planner', 'swarm', 'tester', 'conductor')
    s.agents.strap = 'chestRig'
    s.agents.harnesses[0] = { spell: 'COOK IT', head: true, slots: ['planner', 'builder', 'tester', 'builder'] }
    const from = setupOf(s)
    s.agents.harnesses[0]!.slots = ['swarm', 'builder', 'swarm', 'builder']
    const today = advice(s, from)!.today!
    expect(today.day!).toBeGreaterThan(forecast(s)!.day!)
    expect(capped(setupOf(s))).toBe(true)
    expect(today.later).toBe('cost')
    expect(todayLine(today)).toMatch(/Later: each point takes more agent time, and the worker cap holds the agents \(Cost\)\.$/)
  })

  // verify-bench-w3o-r2 (person 4701 day 4, On time, $17,207): the only lever the money carried was a terminal, which
  // adds typing; the Swarm, which keeps the stream, needed more. The panel said only what a day sooner needs. It names
  // the terminal with what it costs the stream, as no advice and with no button.
  it('under wave 3o\'s rule, names without advising it a lever in reach that costs the stream when none that keeps it is', () => {
    const s = careful(7, 6000, 1300, 18_000, 120_000)
    s.agents.cards.push('planner', 'tester')
    s.agents.strap = 'climbing'
    s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'builder', 'tester'] }
    act(s, { type: 'agents/open' }, { type: 'agents/open' })
    expect(forecast(s)!.word).toBe('onTime')
    const tip = advice(s, setupOf(s), 'keeps')!
    expect(tip.lever).toBeNull()
    expect(tip.costly).toMatchObject({ paid: true })
    expect(costlyLine(tip.costly!)).toMatch(/^(A fourth terminal|Fast).* would bring the day sooner, but (it|each) adds prompts to type while chat waits\.$/)
  })

  // verify-bench-w3o-r3: an On time bench (personBest 4872 d5) said Fast would bring the day sooner and not by how much;
  // and on 10 of 52 On time benches it named Fast "once chat pays for it" and nothing of the Conductor out of reach. Now
  // the lever in reach is named with its day, and with none in reach the one to save for, whatever the word.
  it('on an On time bench names the lever in reach with its day, or the one to save for', () => {
    const bench = (balance: number): GameState => {
      const s = careful(7, 6000, 1300, balance, 120_000)
      s.agents.cards.push('planner', 'tester')
      s.agents.strap = 'climbing'
      s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'builder', 'tester'] }
      act(s, { type: 'agents/open' }, { type: 'agents/open' })
      return s
    }
    const s = bench(120_000)
    expect(forecast(s)!.word).toBe('onTime')
    const tip = advice(s, setupOf(s))!
    expect(tip.costly).toBeNull()
    expect(tip.lever).not.toBeNull()
    expect(leverLine(tip.lever!)).toMatch(/about day \d+, (1 day|\d+ days) sooner/)
    const broke = bench(0)
    expect(forecast(broke)!.word).toBe('onTime')
    const want = advice(broke, setupOf(broke))!
    expect(want.lever).toBeNull()
    expect(want.wanting).not.toBeNull()
    expect(text(renderToStaticMarkup(<PacePanel s={broke} />))).toContain(LEVER_TEXT.wanting)
  })

  // play3-holes: two terminals held on one Allow card for two days heard "No lever left brings it sooner. Keep a prompt
  // in every terminal." The bench says what a day sooner takes, which is true whatever holds the build.
  // verify-bench-w3o-r1 (word-keys-4201-d6): "No lever left brings it sooner." beside the terminals line saying the worker
  // cap holds the desk, the one lever the bench never names: under the cap the panel says only what a day sooner needs.
  it('says what a day sooner needs when no lever is left, and nothing about prompts in every terminal', () => {
    const maxedDesk = (cap: 'workers16' | null): GameState => {
      const s = careful(10, 1000, 100, 120_000)
      for (let n = s.agents.terminals.length; n < AGENTS.maxTerminals; n++) act(s, { type: 'agents/open' })
      act(s, { type: 'agents/fast', on: true })
      s.agents.cards.push('swarm', 'planner', 'tester', 'conductor')
      s.agents.strap = 'chestRig'
      s.agents.harnesses[0] = { spell: 'COOK IT', head: true, slots: ['planner', 'swarm', 'builder', 'tester'] }
      if (cap) s.mods.owned.push('workers8', cap)
      return s
    }
    for (const cap of ['workers16', null] as const) {
      const s = maxedDesk(cap)
      const held = capped(setupOf(s))
      expect(held, String(cap)).toBe(cap === null)
      const tip = advice(s, setupOf(s))!
      expect(tip).toMatchObject({ lever: null, wanting: null, costly: null, maxed: !held })
      expect(tip.needs!.day).toBe(forecast(s)!.day! - 1)
      expect(tip.needs!.share).toBeGreaterThan(tip.needs!.pace)
      const panel = renderToStaticMarkup(<PacePanel s={s} />)
      if (held) expect(panel).not.toContain(LEVER_TEXT.maxed)
      else expect(panel).toContain(LEVER_TEXT.maxed)
      expect(panel).toMatch(/Day \d+ needs (about \d+(\.\d)?× this pace|a little more than this pace)\./)
      expect(panel).not.toContain('Keep a prompt')
    }
  })

  // verify-bench-w3o-r1 (nobuilder.ts, person 4601's day 2, 475 points built): harness 1 emptied on the bench, today's
  // line said "With today's changes: still nothing built." beside the gauges' "No Builder on this strap".
  it('says today\'s strap builds nothing when it has no Builder, not that nothing is built', () => {
    const s = careful(3, 600, 300)
    const from = setupOf(s)
    act(s, { type: 'agents/slot', harness: 1, slot: 0, card: null }, { type: 'agents/slot', harness: 1, slot: 1, card: null })
    const today = advice(s, from)!.today!
    expect(today.day).toBeNull()
    expect(todayLine(today)).toBe("With today's changes: nothing more is built. The strap has no Builder.")
    expect(termsLine(s)).toBe('The strap has no Builder: no terminal builds until one is in a sleeve.') // was "about 0×"
    expect(renderToStaticMarkup(<PacePanel s={s} from={from} />)).toContain('nothing more is built')
    const none = careful(3, 0, 0)
    const was = setupOf(none)
    act(none, { type: 'agents/open' })
    expect(todayLine(advice(none, was)?.today ?? { day: null })).toBe("With today's changes: still nothing built.")
  })

  // verify-bench-w3o-r1 (person 4601's day 2): "Day 36 needs about 3% ...; this pace makes 2%" for 2.7555% against
  // 2.7532%, rounded up against down; and its pace counted agents' work beside a "Yesterday" in build points.
  it('says what a day sooner needs as a multiple of this pace, with no gap made by rounding', () => {
    expect(needsLine({ day: 36, share: 0.027555, pace: 0.027532 })).toBe('Day 36 needs a little more than this pace.')
    expect(needsLine({ day: 9, share: 0.14, pace: 0.11 })).toBe('Day 9 needs about 1.3× this pace.')
    expect(needsLine({ day: 9, share: 0.22, pace: 0.11 })).toBe('Day 9 needs about 2× this pace.')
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
    expect(w.have).toBe(0)
    expect(w.need).toBeGreaterThan(0)
    expect(w.earned).toBe(1_234)
    const line = wantingLine(w)
    const need = fmtMoney(w.need)
    expect(line).toContain(`Running it till midnight takes ${need} in hand, ${need} more than you have.`)
    expect(line).toContain(`the last stream made ${fmtMoney(1_234)}.`)
    expect(line).not.toContain('Regular')
  })

  // land-screens-w3i held a93e080: a careful player with $13,684 and Fast on was told a free second terminal was
  // affordable; opened, its jobs waited 135 s for money and the publish day came 2 days later. Money was the limit
  // (user, 2026-12-14: "money is your primary limit"): the bench says what it needs and the cheaper point.
  it('calls a lever affordable only when the money and a day\'s income run its desk all day in Regular', () => {
    const fastBench = (balance: number): GameState => {
      const s = careful(3, 600, 300, balance, 16_000)
      act(s, { type: 'agents/fast', on: true })
      return s
    }
    const terminal = (s: GameState) => levers(s, setupOf(s))!.find((l) => l.id === 'terminal')!
    const l = terminal(fastBench(0))
    const need = needOf(l, 16_000)
    expect(need).toBe(Math.max(l.daily / 8, l.daily - 16_000, l.carry - 16_000))
    const short = fastBench(need - 1)
    const tip = advice(short, setupOf(short))!
    expect(tip.lever?.ids ?? []).not.toContain('terminal')
    const point = +(AGENTS.fastSpeed / AGENTS.fastCost).toFixed(2)
    if (tip.wanting?.lever.id === 'terminal') {
      const line = wantingLine(tip.wanting)
      expect(line).toContain(`Running it till midnight takes ${fmtMoney(need)} in hand, $1 more than you have.`)
      expect(line).toContain(`in Regular a point costs ${point}×, so the same money builds more.`)
    }
    const enough = fastBench(need)
    expect(levers(enough, setupOf(enough))!.some((x) => x.id === 'terminal' && needOf(x, 16_000) <= need)).toBe(true)
  })

  // Found while fixing verify-teach-w3g-r1: a careful player with $17,705 was sent to a $15,000 worker cap; the day's
  // income arrives as the day goes, so the next day's jobs starved at $1 and it made 231 points.
  it('names nothing to pull whose price leaves less than half a day of its tokens in hand', () => {
    const rich = personBench()
    const bought = levers(rich, setupOf(rich))!.filter((l) => l.price > 0)
    expect(bought.length).toBeGreaterThan(0)
    for (const l of bought) expect(needOf(l, 1e9)).toBeGreaterThanOrEqual(l.price + l.daily / 2)
    const least = Math.min(...bought.map((l) => needOf(l, 60_000)))
    const thin = personBench()
    thin.money.balance = least - 1
    const after = advice(thin, setupOf(thin))!
    expect(after.lever?.price ?? 0).toBe(0)
  })

  it('every lever it offers makes the forecast sooner than the desk as it stands', () => {
    for (const s of [personBench(), careful(4, 1300, 400, 120_000)]) {
      const f = forecast(s)!
      for (const l of levers(s, setupOf(s))!) expect(l.day ?? Infinity, l.id).toBeLessThan(f.day ?? Infinity)
    }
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
    Object.assign(s.money.yesterday!, { creditUsed: 0 })
    s.money.yesterday!.spent.tokens = 0
    s.money.balance = 392
    expect(forecast(s)!.word).toBe('late')
    const tip = advice(s, setupOf(s))!
    expect(tip.lever).toBeNull()
    expect(tip.wanting!.need).toBeGreaterThan(392)
  })
})

// play3-season: "Bench readouts disagree: the Planner improves every gauge but makes the forecast later". Measured, the
// Planner left the Hands gauge worse (Builder+Builder 133 s per 1k points, Planner+Builder 164: a 50 s job where two
// Builders run 90 s, so more prompts). The model reads Speed and Hands and nothing else, rising with the one and falling
// with the other, so a change that makes every gauge better never makes the forecast later; one that makes it later
// says which gauge did it.
describe('one model behind every number on the bench', () => {
  const CARDS: (SlotCard | null)[] = [null, 'builder', 'planner', 'tester', 'judge', 'swarm']
  const harnesses = (n: number): Harness[] => {
    let out: (SlotCard | null)[][] = [[]]
    for (let i = 0; i < n; i++) out = out.flatMap((x) => CARDS.map((c) => [...x, c]))
    return out.filter((x) => x.includes('builder')).map((slots) => ({ spell: 'COOK IT', head: false, slots }))
  }

  it('a harness better on every gauge never makes the forecast later, on any desk', () => {
    const hs = [...harnesses(2), ...harnesses(3)]
    const s = newGame(3)
    for (const terms of [1, 2, 3, 4])
      for (const fast of [false, true]) {
        const desk = (h: Harness) => ({ ...setupOf(s), terms, fast, h })
        const g = hs.map((h) => measureGauges(h, { fast, cap: 4, price: 1 }))
        let pairs = 0
        for (let i = 0; i < hs.length; i++)
          for (let j = 0; j < hs.length; j++) {
            const [a, b] = [g[i]!, g[j]!]
            const better =
              b.perSec >= a.perSec && b.costPerPoint <= a.costPerPoint && b.bugsPer1000 <= a.bugsPer1000 && b.handsPer1000 <= a.handsPer1000
            if (!better || i === j) continue
            pairs++
            expect(paceRatio(desk(hs[j]!), desk(hs[i]!)), `${hs[i]!.slots} -> ${hs[j]!.slots}`).toBeGreaterThanOrEqual(1 - 1e-9)
          }
        expect(pairs).toBeGreaterThan(100)
      }
  })

  // verify-bench-w3o-r3: on person seed 4885's day-6 bench, Planner, Builder, Tester made Planner, Judge, Builder read
  // "1.0 pts/s" both ways (0.994 -> 1.012), Cost and Bugs worse and Hands the same, and the day came one sooner. Here the
  // same change on a bench whose forecast sits where 1.3% more pace crosses a day: the gauges or the line must say why.
  it('a day sooner shows in a printed gauge, or the line names the gauge', () => {
    const bench = (made: number): GameState => {
      const s = careful(7, 4_000, made, 400_000, 120_000)
      s.agents.cards.push('planner', 'tester', 'judge')
      s.agents.strap = 'climbing'
      s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'builder', 'tester'] }
      return s
    }
    const changed = (s: GameState): GameState => {
      const x = structuredClone(s)
      x.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'judge', 'builder'] }
      return x
    }
    const shown = (s: GameState): { speed: number; cost: number; hands: number } => {
      const h = s.agents.harnesses[0]!
      function Shown() {
        return <Gauges s={s} h={h} m={useGauges(s, h)} />
      }
      const html = text(renderToStaticMarkup(<Shown />))
      return {
        speed: Number(/Speed ([\d.]+) pts\/s/.exec(html)![1]),
        cost: Number(/Cost \$([\d.]+) a point/.exec(html)![1]),
        hands: Number(/Hands ([\d.]+) s per 1k pts/.exec(html)![1]),
      }
    }
    // The bench whose forecast is one day later than the changed desk's: yesterday's points, stepped up to the edge.
    let made = 700
    for (; made < 3_000; made += 2) {
      const s = bench(made)
      const f = forecast(s)!
      if (dayAt(s, f.perDay * paceRatio(setupOf(changed(s)), setupOf(s)))! < f.day!) break
    }
    const s = bench(made)
    const from = setupOf(s)
    const x = changed(s)
    const today = advice(x, from)!.today!
    expect(today.day, `made ${made}`).toBe(forecast(s)!.day! - 1)
    const [was, now] = [shown(s), shown(x)]
    const seen = now.speed > was.speed || now.cost < was.cost || now.hands < was.hands
    const said = /Sooner: .*\((Speed|Cost|Hands)\)/.test(text(renderToStaticMarkup(<PacePanel s={x} from={from} />)))
    expect(seen || said, JSON.stringify({ was, now, line: todayLine(today) })).toBe(true)
  })

  it('the Planner on three terminals: if the forecast comes later, the Hands gauge is said to be why', () => {
    const s = careful(3, 600, 300, 120_000, 60_000)
    s.agents.cards.push('planner')
    s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['builder', 'builder'] }
    act(s, { type: 'agents/open' }, { type: 'agents/open' })
    const from = setupOf(s)
    s.agents.harnesses[0] = { spell: 'COOK IT', head: false, slots: ['planner', 'builder'] }
    const [was, now] = [measureGauges(from.h, { cap: 4 }), measureGauges(setupOf(s).h, { cap: 4 })]
    expect(now.perSec).toBeGreaterThan(was.perSec)
    expect(now.costPerPoint).toBeLessThan(was.costPerPoint)
    expect(now.bugsPer1000).toBeLessThan(was.bugsPer1000)
    expect(now.handsPer1000).toBeGreaterThan(was.handsPer1000)
    const today = advice(s, from)!.today!
    if (today.day! > forecast(s)!.day!) {
      expect(today.later).toBe('hands')
      expect(todayLine(today)).toContain('more prompts to type for the same points (Hands)')
    }
  })
})
