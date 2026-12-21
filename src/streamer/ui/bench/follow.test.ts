// The bench's lever followed to its end, as a player follows it on the page: its button, then the shop row it opens,
// and the lever the bench names next, until it names none (verify-bench-w3o-r3, the defect the unit bench landed
// with: from personMic's day-4 bench on seed 4886 the button opened a fourth terminal before anything was bought, what
// was left of the lever then failed the money rule, the Conductor was never named again, and the day the first line
// said was never reached). The sim has moved since (the unit dip landed): the same defect shows on the same seed's
// day-6 bench, which this test plays to.
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { createGame, dispatch } from '../../sim/core'
import type { Action, GameState } from '../../sim/types'
import { typingOf } from './hands'
import { advice, leverLine, levers, setupOf } from './levers'
import type { Lever, Setup } from './levers'
import { forecast } from './pace'

/** A profile's own bench, as its run reaches it. */
function bench(seed: number, day: number, profile: BotProfile = PROFILES.personMic): GameState {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  while (!(s.clock.phase === 'bench' && s.clock.day === day)) {
    if (s.clock.phase === 'won') throw new Error(`seed ${seed} published before day ${day}`)
    if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
    else playDay(s, bot)
  }
  return s
}

/** The desk a lever's line describes: what it names bought, the terminal and Fast it names, and the harness put to work. */
function described(s0: GameState, l: Lever): GameState {
  const s = structuredClone(s0)
  for (const id of l.buy) dispatch(s, { type: 'agents/buy', id })
  const opened = l.ids.includes('terminal') ? 1 : l.ids.includes('terminals2') ? 2 : l.ids.includes('terminals3') ? 3 : 0
  for (let i = 0; i < opened; i++) dispatch(s, { type: 'agents/open' })
  if (l.ids.includes('fast')) dispatch(s, { type: 'agents/fast', on: true })
  for (const a of l.work) dispatch(s, a)
  return s
}

/** As the page does it: the lever's button, then the first part it names bought at the shop row the button opened. */
function follow(s: GameState, from: Setup): Lever[] {
  const steps: Lever[] = []
  for (let l = advice(s, from)?.lever; l && steps.length < 8; l = advice(s, from)?.lever) {
    steps.push(l)
    for (const a of l.act) dispatch(s, a)
    if (l.buy.length > 0) dispatch(s, { type: 'agents/buy', id: l.buy[0]! } as Action)
  }
  return steps
}

const deskOf = (s: GameState) => ({
  terminals: s.agents.terminals.length,
  fast: s.agents.fast,
  strap: s.agents.strap,
  cards: [...s.agents.cards].sort(),
  harness: s.agents.harnesses[0],
})

describe('the lever followed by its button and its shop rows', () => {
  let s: GameState
  let from: Setup
  let first: Lever
  let steps: Lever[]
  beforeAll(() => {
    s = bench(4886, 6)
    from = setupOf(s)
    first = advice(s, from)!.lever!
    steps = follow(structuredClone(s), from)
  }, 120_000)

  it('starts with a lever that buys parts and opens a terminal', () => {
    expect(first.buy.length, leverLine(first)).toBeGreaterThan(0)
    expect(first.ids, leverLine(first)).toContain('terminal')
  })

  it('ends on the desk its first line described, at the day it said', () => {
    const end = structuredClone(s)
    follow(end, from)
    const said = described(s, first)
    expect(deskOf(end), steps.map(leverLine).join('\n')).toEqual(deskOf(said))
    expect(end.agents.harnesses[0]!.head).toBe(true)
    const tip = advice(end, from)
    expect(tip?.lever ?? null, steps.map(leverLine).join('\n')).toBeNull()
    expect(tip?.today?.day).toBe(first.day)
  })

  it('pulls nothing free while a part is left to buy', () => {
    for (const l of steps.filter((x) => x.buy.length > 0)) expect(l.act, leverLine(l)).toEqual([])
  })

  // verify-bench-w3o-r3: the line said "Open a fourth terminal and buy ..." and the button opened it first; and a line
  // that said "then fill harness 1" was followed by steps that never filled.
  it('says the steps in the order they are taken: what to buy, then what the button does', () => {
    const line = leverLine(first)
    const at = (part: RegExp): number => line.search(part)
    expect(at(/^Buy the Chest Rig and the Conductor, then /), line).toBe(0)
    expect(at(/open a fourth terminal/), line).toBeGreaterThan(at(/^Buy/))
    expect(at(/fill harness 1/), line).toBeGreaterThan(at(/open a fourth terminal/))
    expect(at(/head ring/), line).toBeGreaterThan(at(/fill harness 1/))
    for (const l of steps.slice(1)) expect(leverLine(l), leverLine(l)).toMatch(/fill harness 1/)
  })
})

// The same on other benches, whatever kind of lever the first line names: on person seed 4201's day-2 bench, "Open the
// second, third and fourth terminals" (build-lever-w3q: a lever may open more than one, so that one opened never leaves
// another to be named next, a desk the first line did not describe).
describe('any lever the bench names, followed to its end', () => {
  for (const [name, seed, day] of [
    ['person', 4201, 2],
    ['personMic', 4201, 4],
    ['person', 4501, 8],
  ] as const) {
    it(`${name} seed ${seed} day ${day}: ends on the first line's desk, at its day, with no lever left to pull`, () => {
      const s = bench(seed, day, PROFILES[name])
      const from = setupOf(s)
      const first = advice(s, from)!.lever!
      expect(first, name).toBeTruthy()
      const end = structuredClone(s)
      const steps = follow(end, from)
      expect(deskOf(end), steps.map(leverLine).join('\n')).toEqual(deskOf(described(s, first)))
      const tip = advice(end, from)
      expect(tip?.lever ?? null, steps.map(leverLine).join('\n')).toBeNull()
      expect(tip?.today?.day).toBe(first.day)
    }, 120_000)
  }
})

// verify-lever-w3q-r1: on personMic seed 5205's day-4 bench the bench named "Turn on Fast"; once it was on, the bench
// named the Chest Rig to save for and said "It adds prompts to type", though with Fast on the Chest Rig takes typing off
// the hands (the model: 221 s a day with Fast, 151 s with Fast and the Chest Rig; the sim, a stream day: 161 s and
// 123 s). The line charged the lever with the typing of the Fast already turned on, a cost the money rule weighs it
// with so that the whole and the rest of a lever weigh the same, but not one it adds.
describe('a lever followed one step: what its next line says of typing', () => {
  it('says a lever adds prompts to type only when doing what it says leaves more to type than the desk as it stands', () => {
    const s = bench(5205, 4)
    const from = setupOf(s)
    const first = advice(s, from)!.lever!
    expect(first.id, leverLine(first)).toBe('fast')
    for (const a of first.act) dispatch(s, a)
    const tip = advice(s, from)!
    const next = tip.lever ?? tip.wanting?.lever ?? null
    expect(next?.ids, next ? leverLine(next) : 'none').toContain('chestRig')
    expect(leverLine(next!)).not.toContain('prompts to type')
    const perDay = forecast(s)!.perDay
    const typed = (x: GameState): number => typingOf(setupOf(x), from, perDay)
    for (const l of levers(s, from)!) {
      const more = typed(described(s, l)) - typed(s)
      if (leverLine(l).includes('It adds prompts to type')) expect(more, leverLine(l)).toBeGreaterThan(0)
      else expect(more, leverLine(l)).toBeLessThanOrEqual(5)
    }
  }, 120_000)
})
