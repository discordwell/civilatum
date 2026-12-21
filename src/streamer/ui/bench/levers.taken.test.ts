// The lever the bench names helps one pair of hands (build-bench-w3o item 1). play3-season's whole run on keys took the
// bench's first lever each morning, a third terminal, Fast, a fourth, and each made the stream worse; the scripted person
// (sim/person.ts) took each lever alone on the benches of days 2, 4 and 6 and only what makes a prompt do more (the
// Swarm, the Chest Rig) gained both points and income, while the bench named a terminal or Fast first on 47 of 48
// benches (fix-person-w3m-r2 item 4). Here the person and personMic play to the benches of days 2, 4 and 6; on each, the
// lever the bench names is taken and no other, against taking none, over the next three days, each played by the same
// player buying nothing more (taken.testkit daysAfter, as scripts/balance/levers.ts plays a lever).
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { createGame, dispatch } from '../../sim/core'
import { advice, leverLine, setupOf } from './levers'
import { daysAfter } from './taken.testkit'

interface Taken {
  where: string
  line: string
  stream: number
  dPoints: number
  dIncome: number
  said: number // the day the lever said
  next: number | null // the next bench's forecast, the lever taken and its day played
}

const PERSONS: BotProfile[] = [PROFILES.person, PROFILES.personMic]
// Seeds of its own: the model was fitted on 4301-4312 and measured on 4201-4208 (notes/build-bench-w3o.md).
const SEEDS = [4241, 4242, 4243, 4244, 4245, 4246]
const DAYS = [2, 4, 6]
const HORIZON = 3
// Measured on seeds 4201-4208 (notes/build-bench-w3o.md, item 2).
const LANDS_WITHIN = 2

function play(profile: BotProfile, seed: number): Taken[] {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const out: Taken[] = []
  for (const day of DAYS) {
    while (s.clock.phase !== 'won' && !(s.clock.phase === 'bench' && s.clock.day === day)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    if (s.clock.phase === 'won') break
    const l = advice(s, setupOf(s))?.lever
    if (!l) continue
    const base = daysAfter(s, profile, seed, null, HORIZON)
    const took = daysAfter(s, profile, seed, l, HORIZON)
    out.push({
      where: `${profile.name} seed ${seed} day ${day}: ${l.id}`,
      line: leverLine(l),
      stream: l.stream,
      dPoints: took.points - base.points,
      dIncome: took.income - base.income,
      said: l.day!,
      next: took.next,
    })
  }
  return out
}

describe('the lever the bench names, for one pair of hands', () => {
  let taken: Taken[] = []
  beforeAll(() => {
    taken = PERSONS.flatMap((p) => SEEDS.flatMap((seed) => play(p, seed)))
  }, 900_000)

  it('builds more over the next three days than taking none, on every bench that names one', () => {
    // A bench names a lever only when one keeps the stream and the money carries it: on day 2, Builder + Builder on one
    // terminal, none does (every lever adds typing), so the pool is mostly the benches of days 4 and 6.
    expect(taken.length).toBeGreaterThanOrEqual(10)
    for (const t of taken) expect(t.dPoints, `${t.where}: ${JSON.stringify(t)}`).toBeGreaterThan(0)
  })

  it('leaves the person with more points and no less income on at least 3 benches in 4', () => {
    const both = taken.filter((t) => t.dPoints > 0 && t.dIncome >= 0)
    expect(both.length / taken.length, JSON.stringify(taken, null, 1)).toBeGreaterThanOrEqual(0.75)
  })

  // verify-bench-w3o-r1: the lever offered beside its cost ("Sooner, at a cost to the stream") made more points and less
  // income on every one of its 16 benches. None is named now, under any heading.
  it('never names a lever that adds typing, by the model', () => {
    for (const t of taken) expect(t.stream, t.where).toBe(0)
  })

  // What the lever said against what came: the next bench's forecast after its day is played. One day of a person is a
  // noisy sample (a guest, a playtest, a purchase's first day), so this holds the pool's mean, not each bench.
  it('lands near the day it said, on the pool\'s mean', () => {
    const read = taken.filter((t) => t.next !== null)
    const off = read.reduce((a, t) => a + (t.next! - t.said), 0) / read.length
    expect(Math.abs(off), JSON.stringify(read.map((t) => [t.where, t.said, t.next]))).toBeLessThanOrEqual(LANDS_WITHIN)
  })
})
