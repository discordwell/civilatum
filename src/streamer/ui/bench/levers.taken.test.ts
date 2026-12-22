// The lever the bench names helps one pair of hands (build-bench-w3o item 1, build-lever-w3q item 5). The score is the
// day of publishing; measured to the end (scripts/balance/lever-publish.ts, notes/lever-to-publishing.md) the lever the
// bench names brought the person's publishing day sooner on every bench it named one, and one that adds typing costs the
// stream income on the way, which its line says. Here the person and personMic play to the benches of days 2, 4 and 6;
// on each, the lever the bench names is taken and no other, against taking none, over the next three days, each played
// by the same player buying nothing more (taken.testkit daysAfter, as scripts/balance/levers.ts plays a lever): a
// cheaper look than playing to publishing, which the script does.
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { createGame, dispatch } from '../../sim/core'
import { addsTyping, advice, leverLine, setupOf } from './levers'
import { daysAfter } from './taken.testkit'

interface Taken {
  where: string
  line: string
  adds: boolean // the lever's desk types more than the desk as it stands, by the model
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
      adds: addsTyping(l),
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

  it('names one on the first night\'s bench, day 2, whenever the money carries one', () => {
    expect(taken.filter((t) => t.where.includes('day 2')).length).toBeGreaterThanOrEqual(PERSONS.length * SEEDS.length * 0.75)
  })

  // A lever's first days can run short of money (lever-to-publishing.md: the person's day after Fast and a second
  // terminal ran its money to a few hundred dollars and built less than the days after it), so this holds the pool.
  it('builds more over the next three days than taking none, on at least 3 benches in 4', () => {
    expect(taken.length).toBeGreaterThanOrEqual(24)
    const more = taken.filter((t) => t.dPoints > 0)
    expect(more.length / taken.length, JSON.stringify(taken, null, 1)).toBeGreaterThanOrEqual(0.75)
  })

  // build-lever-w3q: income lost on the way is a cost to say, not a veto. Measured to publishing, a stream day's income
  // fell on every bench a lever that adds typing was taken on.
  it('says what a lever that adds typing costs the stream, and only of such a lever', () => {
    for (const t of taken) {
      if (t.adds) expect(t.line, t.where).toMatch(/It adds prompts to type, and chat pays less while you type\.$/)
      else expect(t.line, t.where).not.toContain('prompts to type')
    }
    expect(taken.filter((t) => t.adds && t.dIncome < 0).length).toBeGreaterThan(taken.filter((t) => t.adds).length / 2)
  })

  // What the lever said against what came: the next bench's forecast after its day is played. One day of a person is a
  // noisy sample (a guest, a playtest, a purchase's first day), so this holds the pool's mean, not each bench.
  it('lands near the day it said, on the pool\'s mean', () => {
    const read = taken.filter((t) => t.next !== null)
    const off = read.reduce((a, t) => a + (t.next! - t.said), 0) / read.length
    expect(Math.abs(off), JSON.stringify(read.map((t) => [t.where, t.said, t.next]))).toBeLessThanOrEqual(LANDS_WITHIN)
  })
})
